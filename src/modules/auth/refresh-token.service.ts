import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class RefreshTokenService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(user_id: string, token: string, expires_at: Date) {
    return this.prismaService.refreshToken.create({
      data: {
        user_id,
        token,
        expires_at,
      },
    });
  }
}
