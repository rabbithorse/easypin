import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';

import router from './routes';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';

const app: Application = express();

// ========================
// 安全 & 基础中间件
// ========================
app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
      // 开发环境允许所有来源，生产环境应配置白名单
      if (process.env.NODE_ENV !== 'production') {
        callback(null, true);
        return;
      }
      const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? '').split(',').filter(Boolean);
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: origin ${origin} not allowed`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// ========================
// 请求日志
// ========================
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ========================
// Body 解析
// ========================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ========================
// 静态文件
// ========================
const uploadDir = process.env.UPLOAD_DIR ?? './uploads';
app.use('/uploads', express.static(path.resolve(uploadDir)));

// ========================
// 健康检查
// ========================
app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV ?? 'development',
  });
});

// ========================
// 业务路由
// ========================
app.use(router);

// ========================
// 404 & 错误处理
// ========================
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
