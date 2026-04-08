import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateB } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

router.use(authenticateB);

// GET /api/b/company - 企业详情
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const company = await prisma.company.findUnique({
      where: { id: companyId },
      include: {
        companyUsers: {
          select: { id: true, name: true, phone: true, role: true, createdAt: true },
        },
      },
    });

    if (!company) throw new AppError('企业不存在', 404);

    res.json({ success: true, data: { company } });
  } catch (err) {
    next(err);
  }
});

// PUT /api/b/company - 更新企业信息
router.put('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const schema = z.object({
      name: z.string().min(1).max(100).optional(),
      description: z.string().max(5000).optional(),
      logoUrl: z.string().url().optional(),
      foundedAt: z.string().datetime().optional(),
      accessibilityFacilities: z.array(z.string()).optional(),
    });

    const data = schema.parse(req.body);

    const company = await prisma.company.update({
      where: { id: companyId },
      data: {
        ...data,
        foundedAt: data.foundedAt ? new Date(data.foundedAt) : undefined,
      },
    });

    res.json({ success: true, message: '企业信息更新成功', data: { company } });
  } catch (err) {
    next(err);
  }
});

// POST /api/b/company/verify - 提交企业认证资料
router.post('/verify', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const schema = z.object({
      businessLicenseUrl: z.string().url('营业执照URL格式不正确'),
      creditCode: z.string().length(18, '统一社会信用代码必须18位'),
    });

    const { businessLicenseUrl, creditCode } = schema.parse(req.body);

    const company = await prisma.company.update({
      where: { id: companyId },
      data: { businessLicenseUrl, creditCode, status: 'PENDING' },
    });

    res.json({ success: true, message: '认证资料提交成功，等待审核', data: { company } });
  } catch (err) {
    next(err);
  }
});

export default router;
