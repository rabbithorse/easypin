import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateP } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

router.use(authenticateP);

// GET /api/p/users - 用户列表
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(20),
      keyword: z.string().optional(),
      status: z.enum(['PENDING', 'ACTIVE', 'REJECTED', 'BANNED']).optional(),
      disabilityCertStatus: z.enum(['certified', 'uncertified']).optional(),
    });

    const { page, pageSize, keyword, status, disabilityCertStatus } = schema.parse(req.query);

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { phone: { contains: keyword } },
      ];
    }
    // disabilityCertStatus 基于 idCardNo / disabilityCertUrl 字段是否存在
    if (disabilityCertStatus === 'certified') {
      where.idCardNo = { not: null };
      where.disabilityCertUrl = { not: null };
    } else if (disabilityCertStatus === 'uncertified') {
      where.OR = [{ idCardNo: null }, { disabilityCertUrl: null }];
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: {
          id: true,
          phone: true,
          name: true,
          gender: true,
          age: true,
          education: true,
          avatarUrl: true,
          idCardNo: true,
          disabilityCertUrl: true,
          disabilityCertNo: true,
          disabilityTypes: true,
          disabilityLevels: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/p/users/:id - 用户详情（含简历）
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: {
        resume: { include: { workExperiences: true } },
        jobPreference: true,
        _count: { select: { applications: true } },
      },
    });

    if (!user) throw new AppError('用户不存在', 404);

    const { passwordHash: _, ...safeUser } = user;

    res.json({ success: true, data: { user: safeUser } });
  } catch (err) {
    next(err);
  }
});

// POST /api/p/users/:id/review - 审核用户认证
router.post('/:id/review', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const adminId = req.user!.id;

    const schema = z.object({
      action: z.enum(['approve', 'reject']),
      note: z.string().max(500).optional(),
    });

    const { action, note } = schema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) throw new AppError('用户不存在', 404);

    const newStatus = action === 'approve' ? 'ACTIVE' : 'REJECTED';

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { status: newStatus },
      }),
      prisma.auditLog.create({
        data: {
          adminId,
          action: `USER_REVIEW_${action.toUpperCase()}`,
          targetType: 'User',
          targetId: user.id,
          detail: { note, previousStatus: user.status, newStatus },
          ip: req.ip ?? null,
        },
      }),
    ]);

    res.json({
      success: true,
      message: action === 'approve' ? '用户认证已通过' : '用户认证已拒绝',
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/p/users/:id/ban - 封禁用户
router.post('/:id/ban', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const adminId = req.user!.id;

    const schema = z.object({
      reason: z.string().min(1, '封禁原因不能为空').max(500),
    });

    const { reason } = schema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) throw new AppError('用户不存在', 404);

    if (user.status === 'BANNED') throw new AppError('用户已被封禁', 400);

    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { status: 'BANNED' } }),
      prisma.auditLog.create({
        data: {
          adminId,
          action: 'USER_BAN',
          targetType: 'User',
          targetId: user.id,
          detail: { reason, previousStatus: user.status },
          ip: req.ip ?? null,
        },
      }),
    ]);

    res.json({ success: true, message: '用户已封禁' });
  } catch (err) {
    next(err);
  }
});

// POST /api/p/users/:id/unban - 解除封禁
router.post('/:id/unban', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const adminId = req.user!.id;

    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) throw new AppError('用户不存在', 404);

    if (user.status !== 'BANNED') throw new AppError('用户未被封禁', 400);

    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { status: 'ACTIVE' } }),
      prisma.auditLog.create({
        data: {
          adminId,
          action: 'USER_UNBAN',
          targetType: 'User',
          targetId: user.id,
          detail: { previousStatus: 'BANNED' },
          ip: req.ip ?? null,
        },
      }),
    ]);

    res.json({ success: true, message: '用户封禁已解除' });
  } catch (err) {
    next(err);
  }
});

export default router;
