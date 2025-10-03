import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import {
  PrismaClientInitializationError,
  PrismaClientKnownRequestError,
} from 'generated/prisma/runtime/library';

@Catch(PrismaClientKnownRequestError, PrismaClientInitializationError)
export class PrismaExceptionFilter
  implements ExceptionFilter<PrismaClientKnownRequestError>
{
  catch(
    exception: PrismaClientKnownRequestError | PrismaClientInitializationError,
    host: ArgumentsHost,
  ) {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();

    let status = 500;
    let message = 'Internal server error';

    if (exception instanceof PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002':
          status = HttpStatus.CONFLICT;
          message = `${
            Array.isArray(exception.meta?.target)
              ? (exception.meta.target as string[]).join(', ')
              : 'field'
          } already exists`;
          break;
        case 'P2025':
          status = HttpStatus.NOT_FOUND;
          message = 'Record not found';
          break;
        case 'P2003':
          status = HttpStatus.BAD_REQUEST;
          message = 'Invalid reference to related record';
          break;
        case 'P2014':
          status = HttpStatus.BAD_REQUEST;
          message = 'Required relation is missing';
          break;
        default:
          message = exception.message;
      }
    } else if (exception instanceof PrismaClientInitializationError) {
      status = HttpStatus.SERVICE_UNAVAILABLE; // 503
      message = 'Database is offline. Please try again later.';
    }

    response.status(status).json({
      statusCode: status,
      message,
      error: exception,
      timestamp: new Date(),
    });
  }
}
