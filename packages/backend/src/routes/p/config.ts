import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import redis from '../../lib/redis';
import { authenticateP } from '../../middlewares/auth';

const router = Router();

router.use(authenticateP);

const CONFIG_KEY = 'platform:config';

// 平台配置默认值
const DEFAULT_CONFIG = {
  platformName: 'EasyPin 残疾人求职平台',
  maxFileSize: 5242880,
  allowedFileTypes: ['image/jpeg', 'image/png', 'application/pdf'],
  jobAutoExpireDays: 60,
  supportPhone: '',
  supportEmail: '',
  iosAppVersion: '1.0.0',
  androidAppVersion: '1.0.0',
  maintenanceMode: false,
  maintenanceMessage: '',
};

// GET /api/p/config - 获取平台配置
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const raw = await redis.get(CONFIG_KEY);
    const config = raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : DEFAULT_CONFIG;

    res.json({ success: true, data: { config } });
  } catch (err) {
    next(err);
  }
});

// PUT /api/p/config - 更新平台配置
router.put('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      platformName: z.string().max(50).optional(),
      maxFileSize: z.number().int().min(1024).max(52428800).optional(),
      allowedFileTypes: z.array(z.string()).optional(),
      jobAutoExpireDays: z.number().int().min(1).max(365).optional(),
      supportPhone: z.string().optional(),
      supportEmail: z.string().email().optional(),
      iosAppVersion: z.string().optional(),
      androidAppVersion: z.string().optional(),
      maintenanceMode: z.boolean().optional(),
      maintenanceMessage: z.string().max(500).optional(),
    });

    const updates = schema.parse(req.body);

    const raw = await redis.get(CONFIG_KEY);
    const current = raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : DEFAULT_CONFIG;
    const merged = { ...current, ...updates };

    await redis.set(CONFIG_KEY, JSON.stringify(merged));

    res.json({ success: true, message: '配置更新成功', data: { config: merged } });
  } catch (err) {
    next(err);
  }
});

export default router;
