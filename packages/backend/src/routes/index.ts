import { Router } from 'express';

// C端路由
import cAuthRouter from './c/auth';
import cProfileRouter from './c/profile';
import cJobsRouter from './c/jobs';
import cApplicationsRouter from './c/applications';
import cConversationsRouter from './c/conversations';
import cInterviewsRouter from './c/interviews';

// B端路由
import bAuthRouter from './b/auth';
import bCompanyRouter from './b/company';
import bJobsRouter from './b/jobs';
import bApplicationsRouter from './b/applications';
import bConversationsRouter from './b/conversations';

// P端路由
import pAuthRouter from './p/auth';
import pUsersRouter from './p/users';
import pCompaniesRouter from './p/companies';
import pJobsRouter from './p/jobs';
import pDashboardRouter from './p/dashboard';
import pConfigRouter from './p/config';

const router = Router();

// ========================
// C端 - 求职者小程序
// ========================
router.use('/api/c/auth', cAuthRouter);
router.use('/api/c/profile', cProfileRouter);
router.use('/api/c/jobs', cJobsRouter);
router.use('/api/c/applications', cApplicationsRouter);
router.use('/api/c/conversations', cConversationsRouter);
router.use('/api/c/interviews', cInterviewsRouter);

// ========================
// B端 - 企业Web
// ========================
router.use('/api/b/auth', bAuthRouter);
router.use('/api/b/company', bCompanyRouter);
router.use('/api/b/jobs', bJobsRouter);
router.use('/api/b/applications', bApplicationsRouter);
router.use('/api/b/conversations', bConversationsRouter);

// ========================
// P端 - 平台管理后台
// ========================
router.use('/api/p/auth', pAuthRouter);
router.use('/api/p/users', pUsersRouter);
router.use('/api/p/companies', pCompaniesRouter);
router.use('/api/p/jobs', pJobsRouter);
router.use('/api/p/dashboard', pDashboardRouter);
router.use('/api/p/config', pConfigRouter);

export default router;
