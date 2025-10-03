import { Injectable } from '@nestjs/common';
import z from 'zod';
import { ValidationService } from '../validation/validation.service';
import { PrismaService } from 'src/prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { RegisterRequest } from '../auth/auth.model';

@Injectable()
export class UsersService {
  constructor(
    private validation: ValidationService,
    private prisma: PrismaService,
  ) {}

  private saltOrRounds = 10;

  async createUser(user: RegisterRequest) {
    const schema = z.object({
      name: z.string().min(3).max(100),
      email: z.email(),
      password: z.string().min(6).max(100),
      role: z.enum(['user', 'merchant']),
    });

    const validatedUser = this.validation.validate(schema, user);
    validatedUser.password = await this.hashPassword(validatedUser.password);

    const createdUser = await this.prisma.user.create({ data: validatedUser });
    return createdUser;
  }

  async hashPassword(password: string): Promise<string> {
    if (!password || typeof password !== 'string') {
      throw new Error('Password must be a non-empty string');
    }
    return await bcrypt.hash(password, this.saltOrRounds);
  }

  async comparePasswords(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  async verifyUser(userId: string, token: string) {
    await this.prisma.user.update({
      where: { id: userId, verification_token: token },
      data: { is_verified: true },
    });
  }

  async setVerificationToken(userId: string, token: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { verification_token: token },
    });
  }

  async verifyUserByEmailAndPassword(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      return null;
    }

    const isPasswordValid = await this.comparePasswords(
      password,
      user.password,
    );
    if (!isPasswordValid) {
      return null;
    }

    return user;
  }

  async findUserById(userId: string) {
    return await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });
  }
}
