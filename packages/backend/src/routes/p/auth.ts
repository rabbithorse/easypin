import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import redis from '../../lib/redis';
import { signToken } from '../../lib/jwt';
import { authenticateP } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

const loginSchema = z.object({
  username: z.string().min(1, '用户名不能为空'),
  password: z.string().min(1, '密码不能为空'),
});

// POST /api/p/auth/register
// 仅允许超级管理员调用，或首次初始化时使用
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      username: z.string().min(3, '用户名至少3位').max(32),
      password: z.string().min(8, '密码至少8位').max(32),
      name: z.string().min(1, '姓名不能为空').max(20),
      role: z.enum(['SUPER_ADMIN', 'ADMIN', 'REVIEWER']).default('ADMIN'),
    });

    const { username, password, name, role } = schema.parse(req.body);

    // 生产环境下不允许公开注册管理员
    if (process.env.NODE_ENV === 'production') {
      throw new AppError('禁止操作', 403);
    }

    const existing = await prisma.adminUser.findUnique({ where: { username } });
    if (existing) {
      throw new AppError('用户名已存在', 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const admin = await prisma.adminUser.create({
      data: {
        username,
        passwordHash,
        name,
        role,
      },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    const token = signToken({ id: admin.id, role: 'P' });

    res.status(201).json({
      success: true,
      message: '管理员账号创建成功',
      data: { token, user: admin },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/p/auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, password } = loginSchema.parse(req.body);

    const admin = await prisma.adminUser.findUnique({ where: { username } });
    if (!admin) {
      throw new AppError('用户名或密码错误', 401);
    }

    const passwordMatch = await bcrypt.compare(password, admin.passwordHash);
    if (!passwordMatch) {
      throw new AppError('用户名或密码错误', 401);
    }

    const token = signToken({ id: admin.id, role: 'P' });

    // 记录登录审计日志
    await prisma.auditLog.create({
      data: {
        adminId: admin.id,
        action: 'LOGIN',
        targetType: 'AdminUser',
        targetId: admin.id,
        detail: { username: admin.username },
        ip: req.ip ?? null,
      },
    });

    res.json({
      success: true,
      message: '登录成功',
      data: {
        token,
        user: {
          id: admin.id,
          username: admin.username,
          name: admin.name,
          role: admin.role,
          permissions: admin.permissions,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/p/auth/logout
router.post('/logout', authenticateP, async (req: Request, res: Response, next: NextFunction) => {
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

// GET /api/p/auth/me
router.get('/me', authenticateP, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const adminId = req.user!.id;

    const admin = await prisma.adminUser.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        permissions: true,
        createdAt: true,
      },
    });

    if (!admin) {
      throw new AppError('管理员不存在', 404);
    }

    res.json({
      success: true,
      data: { user: admin },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
