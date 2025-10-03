import { Inject, Injectable } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { RegisterRequest } from './auth.model';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';
import nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  TokenValidationException,
  TokenExpiredException,
} from './auth.exceptions';
import type { Request } from 'express';

@Injectable()
export class AuthService {
  constructor(
    @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  async register(user: RegisterRequest) {
    const createdUser = await this.usersService.createUser(user);
    const emailResult = await this.sendVerificationEmail(
      createdUser.id,
      createdUser.email,
    );

    return {
      statusCode: 201,
      message:
        'Registration initiated. Please check your email for verification.',
      data: {
        email: user.email,
        emailStatus: emailResult.status,
        previewUrl: emailResult.previewUrl, // For development - you can view the email here
      },
    };
  }

  async sendVerificationEmail(id: string, email: string) {
    const token = this.createToken(id);
    const verificationUrl = this.configService.get(
      'EMAIL_VERIFICATION_URL',
    ) as string;

    const testAccount = await nodemailer.createTestAccount();

    const transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });

    const info = await transporter.sendMail({
      from: `"Shopopedia" <${testAccount.user}>`,
      to: email,
      subject: 'Account Verification ✔',
      text: 'Please verify your account by clicking the link below.',
      html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Account Verification</h2>
            <p>Thank you for registering with Shopopedia!</p>
            <p>Please verify your account by clicking the button below:</p>
            <a href="${verificationUrl}?token=${token}" style="display: inline-block; background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0;">Verify Account</a>
            <p style="color: #666; font-size: 14px;">If you didn't create this account, please ignore this email.</p>
          </div>
        `,
    });

    await this.usersService.setVerificationToken(id, token);
    this.logger.info(`Verification email sent to ${email}`);
    this.logger.info(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`);

    return {
      messageId: info.messageId,
      previewUrl: nodemailer.getTestMessageUrl(info),
      status: 'sent',
    };
  }

  verifyToken(token: string): { sub: string; exp: number } {
    if (!token) {
      throw new TokenValidationException('Token is required');
    }

    const payload: { sub: string; exp: number } = this.jwtService.verify(token);

    const isExpired = payload.exp < Date.now() / 1000;
    if (isExpired) {
      this.logger.warn(`Expired token for user ${payload.sub}`);
      throw new TokenExpiredException();
    }

    this.logger.info(`Token verified successfully for user ${payload.sub}`);
    return payload;
  }

  async verifyEmail(token: string): Promise<boolean> {
    const payload = this.verifyToken(token);
    const userId = payload.sub;

    await this.usersService.verifyUser(userId, token);
    this.logger.info(`Email verified successfully for user ${userId}`);
    return true;
  }

  createToken(userId: string, expiresIn = '1d') {
    const payload = { sub: userId };
    return this.jwtService.sign(payload, {
      expiresIn,
    });
  }

  async login(email: string, password: string) {
    const user = await this.usersService.verifyUserByEmailAndPassword(
      email,
      password,
    );

    if (!user) return null;
    const accessToken = this.createToken(user.id, '1h');
    const refreshToken = this.createToken(user.id, '7d');

    return { accessToken, refreshToken, name: user.name };
  }

  getAccessToken(req: Request) {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) {
      throw new TokenValidationException('Access token is required');
    }

    return token;
  }

  async refreshToken(oldRefreshToken: string) {
    if (!oldRefreshToken) return null;

    try {
      // Use the new verifyToken method
      const payload = this.verifyToken(oldRefreshToken);
      const userId = payload.sub;

      const user = await this.usersService.findUserById(userId);
      if (!user) return null;

      const newAccessToken = this.createToken(user.id, '1h');
      const newRefreshToken = this.createToken(user.id, '7d');

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        name: user.name,
      };
    } catch (error) {
      this.logger.warn('Refresh token verification failed:', error);
      return null;
    }
  }
}
