import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateC } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

router.use(authenticateC);

// GET /api/c/conversations - 会话列表
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const conversations = await prisma.conversation.findMany({
      where: { userId },
      include: {
        company: { select: { id: true, name: true, logoUrl: true } },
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

// GET /api/c/conversations/:id/messages - 消息列表
router.get('/:id/messages', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const schema = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(50),
    });

    const { page, pageSize } = schema.parse(req.query);

    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, userId },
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

// POST /api/c/conversations/:id/messages - 发送消息
router.post('/:id/messages', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const schema = z.object({
      content: z.string().min(1).max(2000),
      type: z.enum(['TEXT', 'QUICK_REPLY']).default('TEXT'),
    });

    const { content, type } = schema.parse(req.body);

    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, userId },
    });

    if (!conversation) throw new AppError('会话不存在', 404);

    const [message] = await prisma.$transaction([
      prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderId: userId,
          senderType: 'USER',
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

// POST /api/c/conversations - 发起会话
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const schema = z.object({
      companyId: z.string().uuid(),
      jobId: z.string().uuid().optional(),
      firstMessage: z.string().min(1).max(2000),
    });

    const { companyId, jobId, firstMessage } = schema.parse(req.body);

    const company = await prisma.company.findUnique({ where: { id: companyId, status: 'ACTIVE' } });
    if (!company) throw new AppError('企业不存在', 404);

    let conversation = await prisma.conversation.findFirst({
      where: { userId, companyId, jobId: jobId ?? null },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: { userId, companyId, jobId: jobId ?? null },
      });
    }

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: userId,
        senderType: 'USER',
        content: firstMessage,
        type: 'TEXT',
      },
    });

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: new Date() },
    });

    res.status(201).json({ success: true, data: { conversation, message } });
  } catch (err) {
    next(err);
  }
});

export default router;
