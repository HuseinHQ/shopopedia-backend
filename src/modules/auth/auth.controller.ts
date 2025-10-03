/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  Res,
  UsePipes,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { RegisterRequest } from './auth.model';
import { ValidationPipe } from '../validation/validation.pipe';
import type { Response, Request } from 'express';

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
    await this.authService.verifyEmail(token);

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

    res.cookie('refresh_token', data.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production', // aktifkan hanya di https
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 hari
    });

    return {
      statusCode: 200,
      message: 'Login successful',
      data: {
        name: data.name,
        accessToken: data.accessToken,
      },
    };
  }

  @Get('refresh-token')
  async refreshToken(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const oldRefreshToken = req.cookies['refresh_token'];
    const data = await this.authService.refreshToken(oldRefreshToken);

    if (!data) {
      return {
        statusCode: 401,
        message: 'Session expired. Please log in again.',
      };
    }

    res.cookie('refresh_token', data.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      statusCode: 200,
      message: 'Token refreshed successfully',
      data: {
        name: data.name,
        accessToken: data.accessToken,
      },
    };
  }

  // Get profile based on access Token sub (id)
  @Get('profile')
  async getProfile(@Req() req: Request) {
    const token = this.authService.getAccessToken(req);
    const payload = this.authService.verifyToken(token);
    const user = await this.usersService.findUserById(payload.sub);

    return {
      statusCode: 200,
      message: 'Profile retrieved successfully',
      data: user,
    };
  }

  @Get('logout')
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    res.cookie('refresh_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0,
    });

    return {
      statusCode: 200,
      message: 'Logout successful',
    };
  }
}
