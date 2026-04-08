import { Request, Response, NextFunction } from 'express';
import { extractBearerToken, verifyToken } from '../lib/jwt';

function createAuthMiddleware(expectedRole: 'C' | 'B' | 'P') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const token = extractBearerToken(req.headers.authorization);

    if (!token) {
      res.status(401).json({
        success: false,
        message: '未提供认证令牌',
      });
      return;
    }

    try {
      const payload = verifyToken(token);

      if (payload.role !== expectedRole) {
        res.status(403).json({
          success: false,
          message: '无访问权限',
        });
        return;
      }

      req.user = payload;
      next();
    } catch {
      res.status(401).json({
        success: false,
        message: '令牌无效或已过期',
      });
    }
  };
}

/** C端（求职者）认证中间件 */
export const authenticateC = createAuthMiddleware('C');

/** B端（企业）认证中间件 */
export const authenticateB = createAuthMiddleware('B');

/** P端（平台管理）认证中间件 */
export const authenticateP = createAuthMiddleware('P');
