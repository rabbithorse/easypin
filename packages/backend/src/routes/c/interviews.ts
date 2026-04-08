import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateC } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

router.use(authenticateC);

// GET /api/c/interviews - 面试列表
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const schema = z.object({
      status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED']).optional(),
    });

    const { status } = schema.parse(req.query);

    const where: Record<string, unknown> = { userId };
    if (status) where.status = status;

    const interviews = await prisma.interview.findMany({
      where,
      include: {
        job: { select: { id: true, title: true } },
        company: { select: { id: true, name: true, logoUrl: true } },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    res.json({ success: true, data: { interviews } });
  } catch (err) {
    next(err);
  }
});

// GET /api/c/interviews/:id - 面试详情
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const interview = await prisma.interview.findFirst({
      where: { id: req.params.id, userId },
      include: {
        job: true,
        company: { select: { id: true, name: true, logoUrl: true } },
        application: { select: { id: true, status: true } },
      },
    });

    if (!interview) throw new AppError('面试邀请不存在', 404);

    res.json({ success: true, data: { interview } });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/c/interviews/:id/confirm - 确认面试
router.patch('/:id/confirm', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const interview = await prisma.interview.findFirst({
      where: { id: req.params.id, userId, status: 'PENDING' },
    });

    if (!interview) throw new AppError('面试邀请不存在或无法确认', 404);

    const updated = await prisma.interview.update({
      where: { id: interview.id },
      data: { status: 'CONFIRMED' },
    });

    res.json({ success: true, message: '面试已确认', data: { interview: updated } });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/c/interviews/:id/cancel - 取消面试
router.patch('/:id/cancel', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const schema = z.object({
      reason: z.string().max(200).optional(),
    });

    const { reason } = schema.parse(req.body);

    const interview = await prisma.interview.findFirst({
      where: { id: req.params.id, userId, status: { in: ['PENDING', 'CONFIRMED'] } },
    });

    if (!interview) throw new AppError('面试不存在或无法取消', 404);

    const updated = await prisma.interview.update({
      where: { id: interview.id },
      data: {
        status: 'CANCELLED',
        notes: reason ? `求职者取消原因: ${reason}` : interview.notes,
      },
    });

    res.json({ success: true, message: '面试已取消', data: { interview: updated } });
  } catch (err) {
    next(err);
  }
});

export default router;
