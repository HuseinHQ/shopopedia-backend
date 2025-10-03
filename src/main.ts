import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  app.use(cookieParser(configService.get('COOKIE_SECRET')));
  app.enableCors({
    origin: 'http://localhost:3001', // Next.js dev server
    credentials: true, // penting untuk cookie (refreshToken)
  });

  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const loggerService = app.get(WINSTON_MODULE_NEST_PROVIDER);
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  app.useLogger(loggerService);

  await app.listen(String(configService.get('PORT')));
}

void bootstrap();
