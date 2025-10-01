import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';

@Catch(JsonWebTokenError, TokenExpiredError)
export class JwtExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const status = HttpStatus.UNAUTHORIZED;
    let message = 'Authentication failed';
    let error = 'Unauthorized';

    if (exception instanceof TokenExpiredError) {
      message = 'Token has expired';
      error = 'TokenExpired';
    } else if (exception instanceof JsonWebTokenError) {
      if (exception.message?.includes('invalid signature')) {
        message = 'Invalid token signature';
        error = 'InvalidSignature';
      } else if (exception.message?.includes('jwt malformed')) {
        message = 'Malformed token';
        error = 'MalformedToken';
      } else if (exception.message?.includes('invalid token')) {
        message = 'Invalid token';
        error = 'InvalidToken';
      } else {
        message = 'Token verification failed';
        error = 'TokenVerificationFailed';
      }
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    } else if (exception && exception.name === 'NotBeforeError') {
      message = 'Token not active yet';
      error = 'TokenNotActive';
    }

    response.status(status).json({
      statusCode: status,
      error,
      message,
      timestamp: new Date().toISOString(),
    });
  }
}
