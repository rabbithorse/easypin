import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateB } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

router.use(authenticateB);

const jobSchema = z.object({
  title: z.string().min(1, '职位名称不能为空').max(100),
  salaryMin: z.number().int().min(0).optional(),
  salaryMax: z.number().int().min(0).optional(),
  salaryNegotiable: z.boolean().default(false),
  city: z.string().max(50).optional(),
  remoteOk: z.boolean().default(false),
  description: z.string().max(10000).optional(),
  accessibilitySupport: z.array(z.string()).optional(),
  disabilityTypes: z.array(z.string()).optional(),
  disabilityLevels: z.array(z.string()).optional(),
  educationRequired: z.string().max(50).optional(),
  experienceRequired: z.string().max(50).optional(),
  skillTags: z.array(z.string()).optional(),
});

// GET /api/b/jobs - 企业职位列表
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const schema = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(50).default(20),
      status: z.enum(['PENDING', 'ACTIVE', 'CLOSED']).optional(),
      keyword: z.string().optional(),
    });

    const { page, pageSize, status, keyword } = schema.parse(req.query);

    const where: Record<string, unknown> = { companyId };
    if (status) where.status = status;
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
          _count: { select: { applications: true } },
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

// POST /api/b/jobs - 发布职位
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const company = await prisma.company.findUnique({ where: { id: companyId } });
    if (!company || company.status !== 'ACTIVE') {
      throw new AppError('企业尚未通过审核，无法发布职位', 403);
    }

    const data = jobSchema.parse(req.body);

    const job = await prisma.job.create({
      data: { ...data, companyId, status: 'PENDING' },
    });

    res.status(201).json({ success: true, message: '职位已提交审核', data: { job } });
  } catch (err) {
    next(err);
  }
});

// GET /api/b/jobs/:id - 职位详情
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const job = await prisma.job.findFirst({
      where: { id: req.params.id, companyId },
      include: {
        _count: { select: { applications: true } },
      },
    });

    if (!job) throw new AppError('职位不存在', 404);

    res.json({ success: true, data: { job } });
  } catch (err) {
    next(err);
  }
});

// PUT /api/b/jobs/:id - 编辑职位（仅 PENDING 或 CLOSED 可编辑）
router.put('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const job = await prisma.job.findFirst({ where: { id: req.params.id, companyId } });
    if (!job) throw new AppError('职位不存在', 404);

    if (job.status === 'ACTIVE') {
      throw new AppError('已上架的职位不可直接修改，请先关闭后再编辑', 400);
    }

    const data = jobSchema.partial().parse(req.body);

    const updated = await prisma.job.update({
      where: { id: job.id },
      data: { ...data, status: 'PENDING' },
    });

    res.json({ success: true, message: '职位已更新，重新提交审核', data: { job: updated } });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/b/jobs/:id - 关闭/下架职位
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const job = await prisma.job.findFirst({ where: { id: req.params.id, companyId } });
    if (!job) throw new AppError('职位不存在', 404);

    if (job.status === 'CLOSED') {
      throw new AppError('职位已下架', 400);
    }

    const updated = await prisma.job.update({
      where: { id: job.id },
      data: { status: 'CLOSED' },
    });

    res.json({ success: true, message: '职位已下架', data: { job: updated } });
  } catch (err) {
    next(err);
  }
});

export default router;
