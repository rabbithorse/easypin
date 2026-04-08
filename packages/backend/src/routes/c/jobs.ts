import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateC } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

// GET /api/c/jobs - 职位列表（无需登录）
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(50).default(20),
      city: z.string().optional(),
      keyword: z.string().optional(),
      salaryMin: z.coerce.number().int().min(0).optional(),
      salaryMax: z.coerce.number().int().min(0).optional(),
      remoteOk: z.coerce.boolean().optional(),
      disabilityType: z.string().optional(),
    });

    const { page, pageSize, city, keyword, salaryMin, salaryMax, remoteOk } =
      schema.parse(req.query);

    const where: Record<string, unknown> = { status: 'ACTIVE' };

    if (city) where.city = city;
    if (remoteOk !== undefined) where.remoteOk = remoteOk;
    if (salaryMin !== undefined) where.salaryMax = { gte: salaryMin };
    if (salaryMax !== undefined) where.salaryMin = { lte: salaryMax };
    if (keyword) {
      where.OR = [
        { title: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    const [total, jobs] = await Promise.all([
      prisma.job.count({ where }),
      prisma.job.findMany({
        where,
        include: {
          company: {
            select: { id: true, name: true, logoUrl: true, trustScore: true },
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
        jobs,
        pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/c/jobs/:id - 职位详情
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const job = await prisma.job.findUnique({
      where: { id: req.params.id, status: 'ACTIVE' },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
            description: true,
            trustScore: true,
            accessibilityFacilities: true,
          },
        },
      },
    });

    if (!job) throw new AppError('职位不存在', 404);

    res.json({ success: true, data: { job } });
  } catch (err) {
    next(err);
  }
});

// GET /api/c/jobs/recommend - 推荐职位（需登录）
router.get('/recommend/list', authenticateC, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const preference = await prisma.jobPreference.findUnique({ where: { userId } });

    const where: Record<string, unknown> = { status: 'ACTIVE' };

    if (preference?.city) where.city = preference.city;
    if (preference?.remoteOk) where.remoteOk = true;

    const jobs = await prisma.job.findMany({
      where,
      include: {
        company: {
          select: { id: true, name: true, logoUrl: true, trustScore: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    res.json({ success: true, data: { jobs } });
  } catch (err) {
    next(err);
  }
});

export default router;
