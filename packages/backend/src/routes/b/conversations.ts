import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateB } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

router.use(authenticateB);

// GET /api/b/conversations - 企业会话列表
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const conversations = await prisma.conversation.findMany({
      where: { companyId },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        job: { select: { id: true, title: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { lastMessageAt: 'desc' },
    });

    res.json({ success: true, data: { conversations } });
  } catch (err) {
    next(err);
  }
});

// GET /api/b/conversations/:id/messages - 消息记录
router.get('/:id/messages', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const schema = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(50),
    });

    const { page, pageSize } = schema.parse(req.query);

    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, companyId },
    });

    if (!conversation) throw new AppError('会话不存在', 404);

    const [total, messages] = await Promise.all([
      prisma.message.count({ where: { conversationId: conversation.id } }),
      prisma.message.findMany({
        where: { conversationId: conversation.id },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    res.json({
      success: true,
      data: {
        messages: messages.reverse(),
        pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/b/conversations/:id/messages - 发送消息
router.post('/:id/messages', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;
    const companyUserId = req.user!.id;

    const schema = z.object({
      content: z.string().min(1, '消息内容不能为空').max(2000),
      type: z.enum(['TEXT']).default('TEXT'),
    });

    const { content, type } = schema.parse(req.body);

    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, companyId },
    });

    if (!conversation) throw new AppError('会话不存在', 404);

    const [message] = await prisma.$transaction([
      prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderId: companyUserId,
          senderType: 'COMPANY',
          content,
          type,
        },
      }),
      prisma.conversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: new Date() },
      }),
    ]);

    res.status(201).json({ success: true, data: { message } });
  } catch (err) {
    next(err);
  }
});

// POST /api/b/conversations - 发起新会话或获取已有会话
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const companyId = req.user!.companyId!;

    const schema = z.object({
      userId: z.string().uuid('用户ID格式不正确'),
      jobId: z.string().uuid().optional(),
    });

    const { userId, jobId } = schema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('用户不存在', 404);

    const conversation = await prisma.conversation.upsert({
      where: {
        userId_companyId_jobId: {
          userId,
          companyId,
          jobId: jobId ?? null,
        },
      },
      create: {
        userId,
        companyId,
        jobId: jobId ?? null,
      },
      update: {},
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        job: { select: { id: true, title: true } },
      },
    });

    res.status(201).json({ success: true, data: { conversation } });
  } catch (err) {
    next(err);
  }
});

export default router;
