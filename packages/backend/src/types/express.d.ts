import { TokenPayload } from '../lib/jwt';

declare global {
  namespace Express {
    interface Request {
      /**
       * 认证后挂载的用户信息
       * C端: role='C', id=userId
       * B端: role='B', id=companyUserId, companyId=companyId
       * P端: role='P', id=adminUserId
       */
      user?: TokenPayload;
    }
  }
}

export {};
