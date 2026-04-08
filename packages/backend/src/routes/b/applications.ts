import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateB } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

router.use(authenticateB);

// GET /api/b/applications - 收到的投递列表
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const schema = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(50).default(20),
      jobId: z.string().uuid().optional(),
      status: z.enum(['APPLIED', 'VIEWED', 'INTERVIEW', 'REJECTED', 'HIRED']).optional(),
    });

    const { page, pageSize, jobId, status } = schema.parse(req.query);

    const where: Record<string, unknown> = {
      job: { companyId },
    };
    if (jobId) where.jobId = jobId;
    if (status) where.status = status;

    const [total, applications] = await Promise.all([
      prisma.application.count({ where }),
      prisma.application.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              age: true,
              gender: true,
              education: true,
              avatarUrl: true,
              disabilityTypes: true,
              disabilityLevels: true,
            },
          },
          job: { select: { id: true, title: true } },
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

// GET /api/b/applications/:id - 投递详情（含简历）
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const application = await prisma.application.findFirst({
      where: { id: req.params.id, job: { companyId } },
      include: {
        user: {
          include: {
            resume: { include: { workExperiences: true } },
            jobPreference: true,
          },
        },
        job: { select: { id: true, title: true } },
        interview: true,
      },
    });

    if (!application) throw new AppError('投递记录不存在', 404);

    // 自动标记为已查看
    if (application.status === 'APPLIED') {
      await prisma.application.update({
        where: { id: application.id },
        data: { status: 'VIEWED' },
      });
    }

    // 隐藏密码等敏感字段
    const { passwordHash: _, ...safeUser } = application.user;

    res.json({
      success: true,
      data: { application: { ...application, user: safeUser } },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/b/applications/:id/status - 更新投递状态
router.put('/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const schema = z.object({
      status: z.enum(['VIEWED', 'INTERVIEW', 'REJECTED', 'HIRED']),
      notes: z.string().max(500).optional(),
    });

    const { status } = schema.parse(req.body);

    const application = await prisma.application.findFirst({
      where: { id: req.params.id, job: { companyId } },
    });

    if (!application) throw new AppError('投递记录不存在', 404);

    const updated = await prisma.application.update({
      where: { id: application.id },
      data: { status },
    });

    res.json({ success: true, message: '投递状态已更新', data: { application: updated } });
  } catch (err) {
    next(err);
  }
});

// POST /api/b/applications/:id/interview - 安排面试
router.post('/:id/interview', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const schema = z.object({
      type: z.enum(['ONSITE', 'VIDEO', 'PHONE']).default('ONSITE'),
      scheduledAt: z.string().datetime(),
      location: z.string().max(200).optional(),
      videoLink: z.string().url().optional(),
      contactName: z.string().max(50).optional(),
      contactPhone: z.string().optional(),
      accessibilityArrangement: z.string().max(500).optional(),
      notes: z.string().max(500).optional(),
    });

    const data = schema.parse(req.body);

    const application = await prisma.application.findFirst({
      where: { id: req.params.id, job: { companyId } },
    });

    if (!application) throw new AppError('投递记录不存在', 404);

    const existing = await prisma.interview.findUnique({
      where: { applicationId: application.id },
    });
    if (existing) throw new AppError('已为该投递安排过面试', 409);

    const interview = await prisma.$transaction(async (tx) => {
      const inv = await tx.interview.create({
        data: {
          applicationId: application.id,
          companyId,
          userId: application.userId,
          jobId: application.jobId,
          type: data.type,
          scheduledAt: new Date(data.scheduledAt),
          location: data.location ?? null,
          videoLink: data.videoLink ?? null,
          contactName: data.contactName ?? null,
          contactPhone: data.contactPhone ?? null,
          accessibilityArrangement: data.accessibilityArrangement ?? null,
          notes: data.notes ?? null,
          status: 'PENDING',
        },
      });

      await tx.application.update({
        where: { id: application.id },
        data: { status: 'INTERVIEW' },
      });

      return inv;
    });

    res.status(201).json({ success: true, message: '面试已安排', data: { interview } });
  } catch (err) {
    next(err);
  }
});

export default router;
