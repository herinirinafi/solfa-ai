import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUserId = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  return ctx.switchToHttp().getRequest().headers['x-user-id'] ?? process.env.DEV_USER_ID ?? '00000000-0000-0000-0000-000000000001';
});
