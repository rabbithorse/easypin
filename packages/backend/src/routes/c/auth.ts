import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import redis from '../../lib/redis';
import { signToken } from '../../lib/jwt';
import { authenticateC } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

const registerSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  password: z.string().min(6, '密码至少6位').max(32, '密码最多32位'),
  name: z.string().min(1, '姓名不能为空').max(20).optional(),
});

const loginSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  password: z.string().min(1, '密码不能为空'),
});

// POST /api/c/auth/register
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone, password, name } = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) {
      throw new AppError('该手机号已注册', 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        phone,
        passwordHash,
        name: name ?? null,
        status: 'PENDING',
      },
      select: {
        id: true,
        phone: true,
        name: true,
        status: true,
        createdAt: true,
      },
    });

    const token = signToken({ id: user.id, role: 'C' });

    res.status(201).json({
      success: true,
      message: '注册成功',
      data: { token, user },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/c/auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      throw new AppError('手机号或密码错误', 401);
    }

    if (user.status === 'BANNED') {
      throw new AppError('账号已被封禁，请联系客服', 403);
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) {
      throw new AppError('手机号或密码错误', 401);
    }

    const token = signToken({ id: user.id, role: 'C' });

    res.json({
      success: true,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          phone: user.phone,
          name: user.name,
          avatarUrl: user.avatarUrl,
          status: user.status,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/c/auth/logout
router.post('/logout', authenticateC, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
      // 将 token 加入黑名单，TTL 7天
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

// GET /api/c/auth/me
router.get('/me', authenticateC, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phone: true,
        name: true,
        gender: true,
        age: true,
        education: true,
        school: true,
        disabilityTypes: true,
        disabilityLevels: true,
        avatarUrl: true,
        status: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new AppError('用户不存在', 404);
    }

    res.json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
