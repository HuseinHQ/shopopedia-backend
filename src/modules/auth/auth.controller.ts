import { Body, Controller, Post, UsePipes } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { RegisterRequest } from './auth.model';
import { ValidationPipe } from '../validation/validation.pipe';

@Controller('api/auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private usersService: UsersService,
  ) {}

  @Post('register')
  @UsePipes(ValidationPipe)
  async register(@Body() user: RegisterRequest) {
    return this.usersService.createUser({
      ...user,
    });
  }

  @Post('login')
  login() {}
}
