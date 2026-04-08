import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateP } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

router.use(authenticateP);

// GET /api/p/companies - 企业列表
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(20),
      keyword: z.string().optional(),
      status: z.enum(['PENDING', 'ACTIVE', 'REJECTED', 'BANNED']).optional(),
    });

    const { page, pageSize, keyword, status } = schema.parse(req.query);

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { creditCode: { contains: keyword } },
      ];
    }

    const [total, companies] = await Promise.all([
      prisma.company.count({ where }),
      prisma.company.findMany({
        where,
        include: {
          _count: { select: { jobs: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    res.json({
      success: true,
      data: {
        companies,
        pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/p/companies/:id - 企业详情（含员工和职位）
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const company = await prisma.company.findUnique({
      where: { id: req.params.id },
      include: {
        companyUsers: {
          select: { id: true, name: true, phone: true, role: true, createdAt: true },
        },
        jobs: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        _count: { select: { jobs: true } },
      },
    });

    if (!company) throw new AppError('企业不存在', 404);

    res.json({ success: true, data: { company } });
  } catch (err) {
    next(err);
  }
});

// POST /api/p/companies/:id/audit - 审核企业
router.post('/:id/audit', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const adminId = req.user!.id;

    const schema = z.object({
      action: z.enum(['approve', 'reject', 'suspend']),
      note: z.string().max(500).optional(),
    });

    const { action, note } = schema.parse(req.body);

    const company = await prisma.company.findUnique({ where: { id: req.params.id } });
    if (!company) throw new AppError('企业不存在', 404);

    const statusMap: Record<string, string> = {
      approve: 'ACTIVE',
      reject: 'REJECTED',
      suspend: 'BANNED',
    };
    const newStatus = statusMap[action];

    await prisma.$transaction([
      prisma.company.update({
        where: { id: company.id },
        data: { status: newStatus as 'ACTIVE' | 'REJECTED' | 'BANNED' },
      }),
      prisma.auditLog.create({
        data: {
          adminId,
          action: `COMPANY_AUDIT_${action.toUpperCase()}`,
          targetType: 'Company',
          targetId: company.id,
          detail: { note, previousStatus: company.status, newStatus },
          ip: req.ip ?? null,
        },
      }),
    ]);

    const messageMap: Record<string, string> = {
      approve: '企业审核通过',
      reject: '企业审核已拒绝',
      suspend: '企业已暂停',
    };

    res.json({ success: true, message: messageMap[action] });
  } catch (err) {
    next(err);
  }
});

// PUT /api/p/companies/:id/trust-score - 调整信任分
router.put('/:id/trust-score', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const adminId = req.user!.id;

    const schema = z.object({
      score: z.number().int().min(0).max(100),
      reason: z.string().min(1, '调整原因不能为空').max(500),
    });

    const { score, reason } = schema.parse(req.body);

    const company = await prisma.company.findUnique({ where: { id: req.params.id } });
    if (!company) throw new AppError('企业不存在', 404);

    await prisma.$transaction([
      prisma.company.update({
        where: { id: company.id },
        data: { trustScore: score },
      }),
      prisma.auditLog.create({
        data: {
          adminId,
          action: 'COMPANY_TRUST_SCORE_UPDATE',
          targetType: 'Company',
          targetId: company.id,
          detail: { reason, previousScore: company.trustScore, newScore: score },
          ip: req.ip ?? null,
        },
      }),
    ]);

    res.json({ success: true, message: '信任分已更新', data: { trustScore: score } });
  } catch (err) {
    next(err);
  }
});

export default router;
