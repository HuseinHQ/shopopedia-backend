import { Reflector } from '@nestjs/core';
import { ZodType } from 'zod';

export const Schema = Reflector.createDecorator<ZodType>();
