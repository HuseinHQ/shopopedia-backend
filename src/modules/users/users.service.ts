import { Injectable } from '@nestjs/common';
import { User } from 'generated/prisma';
import z from 'zod';
import { ValidationService } from '../validation/validation.service';
import { PrismaService } from 'src/prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    private validation: ValidationService,
    private prisma: PrismaService,
  ) {}

  private saltOrRounds = 10;

  async createUser(user: {
    name: string;
    email: string;
    password: string;
    role: User['role'];
  }) {
    const schema = z.object({
      name: z.string().min(3).max(100),
      email: z.email(),
      password: z.string().min(6).max(100),
      role: z.enum(['user', 'merchant']),
    });

    const validatedUser = this.validation.validate(schema, user);
    validatedUser.password = await this.hashPassword(validatedUser.password);

    await this.prisma.user.create({ data: validatedUser });

    return {
      statusCode: 201,
      message: 'User created successfully',
    };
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
}
