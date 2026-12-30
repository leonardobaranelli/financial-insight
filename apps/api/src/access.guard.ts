import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { timingSafeEqual } from 'crypto';

@Injectable()
export class AccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env.ACCESS_PASSWORD;
    if (!expected) return true;

    const request = context.switchToHttp().getRequest<{ header: (name: string) => string | undefined }>();
    const received = request.header('x-access-password') ?? '';
    if (received.length === expected.length && timingSafeEqual(Buffer.from(received), Buffer.from(expected))) {
      return true;
    }

    throw new UnauthorizedException({ code: 'UNAUTHORIZED' });
  }
}
