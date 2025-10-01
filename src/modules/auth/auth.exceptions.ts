import { HttpException, HttpStatus } from '@nestjs/common';

export class TokenValidationException extends HttpException {
  constructor(message: string = 'Token validation failed') {
    super(
      {
        statusCode: HttpStatus.UNAUTHORIZED,
        error: 'TokenValidationFailed',
        message,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class TokenExpiredException extends HttpException {
  constructor(message: string = 'Token has expired') {
    super(
      {
        statusCode: HttpStatus.UNAUTHORIZED,
        error: 'TokenExpired',
        message,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}
