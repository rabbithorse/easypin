import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import redis from '../../lib/redis';
import { signToken } from '../../lib/jwt';
import { authenticateB } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

const registerSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  password: z.string().min(6, '密码至少6位').max(32, '密码最多32位'),
  name: z.string().min(1, '联系人姓名不能为空').max(20),
  companyName: z.string().min(1, '企业名称不能为空').max(100),
  creditCode: z.string().length(18, '统一社会信用代码必须18位').optional(),
});

const loginSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  password: z.string().min(1, '密码不能为空'),
});

// POST /api/b/auth/register
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone, password, name, companyName, creditCode } = registerSchema.parse(req.body);

    const existing = await prisma.companyUser.findUnique({ where: { phone } });
    if (existing) {
      throw new AppError('该手机号已注册', 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          name: companyName,
          creditCode: creditCode ?? null,
          status: 'PENDING',
        },
      });

      const companyUser = await tx.companyUser.create({
        data: {
          companyId: company.id,
          phone,
          passwordHash,
          name,
          role: 'OWNER',
        },
        select: {
          id: true,
          phone: true,
          name: true,
          role: true,
          companyId: true,
          createdAt: true,
        },
      });

      return { company, companyUser };
    });

    const token = signToken({
      id: result.companyUser.id,
      role: 'B',
      companyId: result.company.id,
    });

    res.status(201).json({
      success: true,
      message: '注册成功，企业信息待审核',
      data: {
        token,
        user: result.companyUser,
        company: {
          id: result.company.id,
          name: result.company.name,
          status: result.company.status,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/b/auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone, password } = loginSchema.parse(req.body);

    const companyUser = await prisma.companyUser.findUnique({
      where: { phone },
      include: {
        company: {
          select: { id: true, name: true, status: true, logoUrl: true },
        },
      },
    });

    if (!companyUser) {
      throw new AppError('手机号或密码错误', 401);
    }

    if (companyUser.company.status === 'BANNED') {
      throw new AppError('企业账号已被封禁，请联系平台客服', 403);
    }

    const passwordMatch = await bcrypt.compare(password, companyUser.passwordHash);
    if (!passwordMatch) {
      throw new AppError('手机号或密码错误', 401);
    }

    const token = signToken({
      id: companyUser.id,
      role: 'B',
      companyId: companyUser.companyId,
    });

    res.json({
      success: true,
      message: '登录成功',
      data: {
        token,
        user: {
          id: companyUser.id,
          phone: companyUser.phone,
          name: companyUser.name,
          role: companyUser.role,
        },
        company: companyUser.company,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/b/auth/logout
router.post('/logout', authenticateB, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
      await redis.set(`token:blacklist:${token}`, '1', 'EX', 7 * 24 * 60 * 60);
    }

    res.json({
      success: true,
      message: '已退出登录',
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/b/auth/me
router.get('/me', authenticateB, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyUserId = req.user!.id;

    const companyUser = await prisma.companyUser.findUnique({
      where: { id: companyUserId },
      select: {
        id: true,
        phone: true,
        name: true,
        role: true,
        companyId: true,
        createdAt: true,
        company: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
            status: true,
            trustScore: true,
          },
        },
      },
    });

    if (!companyUser) {
      throw new AppError('用户不存在', 404);
    }

    res.json({
      success: true,
      data: { user: companyUser },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
