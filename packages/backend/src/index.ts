import 'dotenv/config';
import app from './app';
import prisma from './lib/prisma';
import redis from './lib/redis';

const PORT = parseInt(process.env.PORT ?? '3000', 10);

async function bootstrap(): Promise<void> {
  // 检查数据库连接
  try {
    await prisma.$connect();
    console.log('[Prisma] Database connected');
  } catch (err) {
    console.error('[Prisma] Failed to connect to database:', err);
    process.exit(1);
  }

  // 检查 Redis 连接
  try {
    await redis.ping();
    console.log('[Redis] Redis connected');
  } catch (err) {
    console.error('[Redis] Failed to connect to Redis:', err);
    process.exit(1);
  }

  const server = app.listen(PORT, () => {
    console.log(`[Server] EasyPin backend running on http://localhost:${PORT}`);
    console.log(`[Server] Environment: ${process.env.NODE_ENV ?? 'development'}`);
    console.log(`[Server] Health check: http://localhost:${PORT}/health`);
  });

  // 优雅退出
  const shutdown = async (signal: string): Promise<void> => {
    console.log(`\n[Server] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      redis.disconnect();
      console.log('[Server] All connections closed. Exiting.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    console.error('[Server] Unhandled Promise Rejection:', reason);
  });

  process.on('uncaughtException', (err) => {
    console.error('[Server] Uncaught Exception:', err);
    process.exit(1);
  });
}

bootstrap();
