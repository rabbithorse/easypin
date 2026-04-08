import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateC } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

router.use(authenticateC);

// GET /api/c/applications - 我的投递列表
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const schema = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(50).default(20),
      status: z.enum(['APPLIED', 'VIEWED', 'INTERVIEW', 'REJECTED', 'HIRED']).optional(),
    });

    const { page, pageSize, status } = schema.parse(req.query);

    const where: Record<string, unknown> = { userId };
    if (status) where.status = status;

    const [total, applications] = await Promise.all([
      prisma.application.count({ where }),
      prisma.application.findMany({
        where,
        include: {
          job: {
            include: {
              company: { select: { id: true, name: true, logoUrl: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    res.json({
      success: true,
      data: {
        applications,
        pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/c/applications - 投递职位
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const schema = z.object({
      jobId: z.string().uuid('职位ID格式不正确'),
    });

    const { jobId } = schema.parse(req.body);

    const job = await prisma.job.findUnique({ where: { id: jobId, status: 'ACTIVE' } });
    if (!job) throw new AppError('职位不存在或已下架', 404);

    const existing = await prisma.application.findUnique({
      where: { userId_jobId: { userId, jobId } },
    });
    if (existing) throw new AppError('已投递过该职位', 409);

    const application = await prisma.application.create({
      data: { userId, jobId, status: 'APPLIED' },
      include: {
        job: {
          include: {
            company: { select: { id: true, name: true, logoUrl: true } },
          },
        },
      },
    });

    res.status(201).json({ success: true, message: '投递成功', data: { application } });
  } catch (err) {
    next(err);
  }
});

// GET /api/c/applications/:id - 投递详情
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const application = await prisma.application.findFirst({
      where: { id: req.params.id, userId },
      include: {
        job: {
          include: {
            company: { select: { id: true, name: true, logoUrl: true, description: true } },
          },
        },
        interview: true,
      },
    });

    if (!application) throw new AppError('投递记录不存在', 404);

    res.json({ success: true, data: { application } });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/c/applications/:id - 撤回投递
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const application = await prisma.application.findFirst({
      where: { id: req.params.id, userId },
    });

    if (!application) throw new AppError('投递记录不存在', 404);

    if (!['APPLIED', 'VIEWED'].includes(application.status)) {
      throw new AppError('当前状态不支持撤回', 400);
    }

    await prisma.application.delete({ where: { id: application.id } });

    res.json({ success: true, message: '投递已撤回' });
  } catch (err) {
    next(err);
  }
});

export default router;
