import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthPayload } from '../../domain/auth/auth.types';

export const CurrentUser = createParamDecorator(
                                                 (data: string, ctx: ExecutionContext): any => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    
    if (data && user) {
      return user[data];
    }
    
    return user;
  },
);
