import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateC } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

router.use(authenticateC);

// GET /api/c/profile
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        resume: {
          include: { workExperiences: true },
        },
        jobPreference: true,
      },
    });

    if (!user) throw new AppError('用户不存在', 404);

    const { passwordHash: _, ...safeUser } = user;

    res.json({ success: true, data: { user: safeUser } });
  } catch (err) {
    next(err);
  }
});

// PUT /api/c/profile
router.put('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const schema = z.object({
      name: z.string().max(20).optional(),
      gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
      age: z.number().int().min(16).max(80).optional(),
      education: z.string().optional(),
      school: z.string().optional(),
      disabilityTypes: z.array(z.string()).optional(),
      disabilityLevels: z.array(z.string()).optional(),
      avatarUrl: z.string().url().optional(),
    });

    const data = schema.parse(req.body);

    const user = await prisma.user.update({
      where: { id: userId },
      data,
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
        updatedAt: true,
      },
    });

    res.json({ success: true, message: '更新成功', data: { user } });
  } catch (err) {
    next(err);
  }
});

// PUT /api/c/profile/resume
router.put('/resume', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const schema = z.object({
      skills: z.array(z.string()).optional(),
      certificates: z.array(z.string()).optional(),
      selfDescription: z.string().max(2000).optional(),
    });

    const data = schema.parse(req.body);

    const resume = await prisma.userResume.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
      include: { workExperiences: true },
    });

    res.json({ success: true, message: '简历更新成功', data: { resume } });
  } catch (err) {
    next(err);
  }
});

// POST /api/c/profile/resume/experience
router.post('/resume/experience', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const schema = z.object({
      companyName: z.string().min(1),
      position: z.string().min(1),
      startDate: z.string().datetime(),
      endDate: z.string().datetime().optional(),
      description: z.string().max(1000).optional(),
    });

    const data = schema.parse(req.body);

    let resume = await prisma.userResume.findUnique({ where: { userId } });
    if (!resume) {
      resume = await prisma.userResume.create({ data: { userId } });
    }

    const experience = await prisma.workExperience.create({
      data: {
        resumeId: resume.id,
        ...data,
        startDate: new Date(data.startDate),
        endDate: data.endDate ? new Date(data.endDate) : null,
      },
    });

    res.status(201).json({ success: true, message: '工作经历添加成功', data: { experience } });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/c/profile/resume/experience/:id
router.delete('/resume/experience/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    const resume = await prisma.userResume.findUnique({ where: { userId } });
    if (!resume) throw new AppError('简历不存在', 404);

    const experience = await prisma.workExperience.findFirst({
      where: { id, resumeId: resume.id },
    });
    if (!experience) throw new AppError('工作经历不存在', 404);

    await prisma.workExperience.delete({ where: { id } });

    res.json({ success: true, message: '工作经历删除成功' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/c/profile/preference
router.put('/preference', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const schema = z.object({
      industries: z.array(z.string()).optional(),
      salaryMin: z.number().int().min(0).optional(),
      salaryMax: z.number().int().min(0).optional(),
      workType: z.string().optional(),
      city: z.string().optional(),
      remoteOk: z.boolean().optional(),
      accessibilityNeeds: z.array(z.string()).optional(),
      educationRequirement: z.string().optional(),
      companySize: z.string().optional(),
    });

    const data = schema.parse(req.body);

    const preference = await prisma.jobPreference.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });

    res.json({ success: true, message: '求职偏好更新成功', data: { preference } });
  } catch (err) {
    next(err);
  }
});

export default router;
