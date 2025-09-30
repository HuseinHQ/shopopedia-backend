import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Schema } from './validation.decorator';

@Injectable()
export class ValidationPipe implements PipeTransform {
  constructor(private reflector: Reflector) {}

  transform(value: any, metadata: ArgumentMetadata) {
    if (metadata.type === 'body' && metadata.metatype) {
      const zodSchema = this.reflector.get(Schema, metadata.metatype);

      if (zodSchema && typeof zodSchema.parse === 'function') {
        return zodSchema.parse(value);
      }
    }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return value;
  }
}
