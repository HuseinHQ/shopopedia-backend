import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Res,
  UsePipes,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { RegisterRequest } from './auth.model';
import { ValidationPipe } from '../validation/validation.pipe';
import type { Response } from 'express';

@Controller('api/auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private usersService: UsersService,
  ) {}

  @Post('register')
  @UsePipes(ValidationPipe)
  async register(@Body() user: RegisterRequest) {
    return this.authService.register(user);
  }

  @Get('verify')
  async verify(@Query('token') token: string) {
    await this.authService.verify(token);

    return {
      statusCode: 200,
      message: 'Email successfully verified.',
    };
  }

  @Post('login')
  async login(
    @Body('email') email: string,
    @Body('password') password: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const data = await this.authService.login(email, password);

    if (!data) {
      return {
        statusCode: 401,
        message: 'Invalid email or password',
      };
    }

    const { accessToken, refreshToken } = data;
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production', // aktifkan hanya di https
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 hari
    });

    return {
      statusCode: 200,
      message: 'Login successful',
      data: { accessToken },
    };
  }
}
