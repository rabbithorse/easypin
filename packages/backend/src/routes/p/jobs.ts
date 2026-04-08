import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateP } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

router.use(authenticateP);

// GET /api/p/jobs - 职位列表（审核用）
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(20),
      keyword: z.string().optional(),
      status: z.enum(['PENDING', 'ACTIVE', 'CLOSED']).default('PENDING'),
      companyId: z.string().uuid().optional(),
    });

    const { page, pageSize, keyword, status, companyId } = schema.parse(req.query);

    const where: Record<string, unknown> = { status };
    if (companyId) where.companyId = companyId;
    if (keyword) {
      where.OR = [
        { title: { contains: keyword, mode: 'insensitive' } },
        { company: { name: { contains: keyword, mode: 'insensitive' } } },
      ];
    }

    const [total, jobs] = await Promise.all([
      prisma.job.count({ where }),
      prisma.job.findMany({
        where,
        include: {
          company: { select: { id: true, name: true, status: true, trustScore: true } },
          _count: { select: { applications: true } },
        },
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    res.json({
      success: true,
      data: {
        jobs,
        pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/p/jobs/:id - 职位详情
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const job = await prisma.job.findUnique({
      where: { id: req.params.id },
      include: {
        company: { select: { id: true, name: true, status: true, logoUrl: true, trustScore: true } },
        _count: { select: { applications: true } },
      },
    });

    if (!job) throw new AppError('职位不存在', 404);

    res.json({ success: true, data: { job } });
  } catch (err) {
    next(err);
  }
});

// POST /api/p/jobs/:id/audit - 审核职位
router.post('/:id/audit', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const adminId = req.user!.id;

    const schema = z.object({
      action: z.enum(['approve', 'reject']),
      note: z.string().max(500).optional(),
    });

    const { action, note } = schema.parse(req.body);

    const job = await prisma.job.findUnique({ where: { id: req.params.id } });
    if (!job) throw new AppError('职位不存在', 404);
    if (job.status !== 'PENDING') throw new AppError('仅待审核职位可以操作', 400);

    const newStatus = action === 'approve' ? 'ACTIVE' : 'CLOSED';

    await prisma.$transaction([
      prisma.job.update({
        where: { id: job.id },
        data: { status: newStatus as 'ACTIVE' | 'CLOSED' },
      }),
      prisma.auditLog.create({
        data: {
          adminId,
          action: `JOB_AUDIT_${action.toUpperCase()}`,
          targetType: 'Job',
          targetId: job.id,
          detail: { note, jobTitle: job.title, newStatus },
          ip: req.ip ?? null,
        },
      }),
    ]);

    res.json({
      success: true,
      message: action === 'approve' ? '职位审核通过' : '职位审核已拒绝',
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/p/jobs/batch-audit - 批量审核职位
router.post('/batch-audit', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const adminId = req.user!.id;

    const schema = z.object({
      ids: z.array(z.string().uuid()).min(1, '至少选择一个职位').max(100),
      action: z.enum(['approve', 'reject']),
      note: z.string().max(500).optional(),
    });

    const { ids, action, note } = schema.parse(req.body);

    const newStatus = action === 'approve' ? 'ACTIVE' : 'CLOSED';

    // 仅操作 PENDING 状态的职位
    const jobs = await prisma.job.findMany({
      where: { id: { in: ids }, status: 'PENDING' },
      select: { id: true, title: true },
    });

    if (jobs.length === 0) {
      throw new AppError('没有可操作的待审核职位', 400);
    }

    const jobIds = jobs.map((j) => j.id);

    await prisma.$transaction([
      prisma.job.updateMany({
        where: { id: { in: jobIds } },
        data: { status: newStatus as 'ACTIVE' | 'CLOSED' },
      }),
      prisma.auditLog.create({
        data: {
          adminId,
          action: `JOB_BATCH_AUDIT_${action.toUpperCase()}`,
          targetType: 'Job',
          targetId: jobIds.join(','),
          detail: { note, count: jobIds.length, newStatus, jobIds },
          ip: req.ip ?? null,
        },
      }),
    ]);

    res.json({
      success: true,
      message: `已${action === 'approve' ? '通过' : '拒绝'} ${jobs.length} 个职位`,
      data: { processed: jobs.length, skipped: ids.length - jobs.length },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
