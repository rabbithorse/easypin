import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { authenticateP } from '../../middlewares/auth';

const router = Router();

router.use(authenticateP);

// GET /api/p/dashboard/stats - 核心 KPI 统计
router.get('/stats', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - 7);

    const [
      totalUsers,
      newUsersToday,
      newUsersWeek,
      pendingUsers,
      totalCompanies,
      pendingCompanies,
      activeCompanies,
      totalJobs,
      pendingJobs,
      activeJobs,
      totalApplications,
      newApplicationsToday,
      totalInterviews,
      totalHired,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: todayStart } } }),
      prisma.user.count({ where: { createdAt: { gte: weekStart } } }),
      prisma.user.count({ where: { status: 'PENDING' } }),
      prisma.company.count(),
      prisma.company.count({ where: { status: 'PENDING' } }),
      prisma.company.count({ where: { status: 'ACTIVE' } }),
      prisma.job.count(),
      prisma.job.count({ where: { status: 'PENDING' } }),
      prisma.job.count({ where: { status: 'ACTIVE' } }),
      prisma.application.count(),
      prisma.application.count({ where: { createdAt: { gte: todayStart } } }),
      prisma.interview.count(),
      prisma.application.count({ where: { status: 'HIRED' } }),
    ]);

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          todayNew: newUsersToday,
          weekNew: newUsersWeek,
          pending: pendingUsers,
        },
        companies: {
          total: totalCompanies,
          pending: pendingCompanies,
          active: activeCompanies,
        },
        jobs: {
          total: totalJobs,
          pending: pendingJobs,
          active: activeJobs,
        },
        applications: {
          total: totalApplications,
          todayNew: newApplicationsToday,
        },
        interviews: { total: totalInterviews },
        hired: { total: totalHired },
        generatedAt: now.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/p/dashboard/trend - 趋势数据（每日新增）
router.get('/trend', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      days: z.coerce.number().int().min(1).max(90).default(30),
    });

    const { days } = schema.parse(req.query);

    const since = new Date();
    since.setDate(since.getDate() - days);
    since.setHours(0, 0, 0, 0);

    // 使用 Prisma 原生查询按日期分组统计
    const [userTrend, companyTrend, jobTrend, applicationTrend] = await Promise.all([
      prisma.$queryRaw<Array<{ date: string; count: bigint }>>`
        SELECT DATE("createdAt") as date, COUNT(*) as count
        FROM "User"
        WHERE "createdAt" >= ${since}
        GROUP BY DATE("createdAt")
        ORDER BY date ASC
      `,
      prisma.$queryRaw<Array<{ date: string; count: bigint }>>`
        SELECT DATE("createdAt") as date, COUNT(*) as count
        FROM "Company"
        WHERE "createdAt" >= ${since}
        GROUP BY DATE("createdAt")
        ORDER BY date ASC
      `,
      prisma.$queryRaw<Array<{ date: string; count: bigint }>>`
        SELECT DATE("createdAt") as date, COUNT(*) as count
        FROM "Job"
        WHERE "createdAt" >= ${since}
        GROUP BY DATE("createdAt")
        ORDER BY date ASC
      `,
      prisma.$queryRaw<Array<{ date: string; count: bigint }>>`
        SELECT DATE("createdAt") as date, COUNT(*) as count
        FROM "Application"
        WHERE "createdAt" >= ${since}
        GROUP BY DATE("createdAt")
        ORDER BY date ASC
      `,
    ]);

    // 将 BigInt count 转换为 number
    const normalize = (rows: Array<{ date: string; count: bigint }>) =>
      rows.map((r) => ({ date: String(r.date), count: Number(r.count) }));

    res.json({
      success: true,
      data: {
        days,
        since: since.toISOString(),
        users: normalize(userTrend),
        companies: normalize(companyTrend),
        jobs: normalize(jobTrend),
        applications: normalize(applicationTrend),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/p/dashboard/audit-logs - 审计日志列表
router.get('/audit-logs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(20),
      adminId: z.string().uuid().optional(),
      action: z.string().optional(),
      targetType: z.string().optional(),
    });

    const { page, pageSize, adminId, action, targetType } = schema.parse(req.query);

    const where: Record<string, unknown> = {};
    if (adminId) where.adminId = adminId;
    if (action) where.action = { contains: action, mode: 'insensitive' };
    if (targetType) where.targetType = targetType;

    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        include: {
          admin: { select: { id: true, name: true, username: true, role: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    res.json({
      success: true,
      data: {
        logs,
        pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
