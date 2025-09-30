import { User } from 'generated/prisma';
import z from 'zod';
import { Schema } from '../validation/validation.decorator';

const registerSchema = z
  .object({
    name: z.string().min(3).max(100),
    email: z.email(),
    password: z.string().min(6).max(100),
    passwordConfirmation: z.string().min(6).max(100),
    role: z.enum(['user', 'merchant']),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: "Passwords don't match",
    path: ['passwordConfirmation'],
  });

@Schema(registerSchema)
export class RegisterRequest {
  name: string;
  password: string;
  passwordConfirmation: string;
  email: string;
  role: User['role'];
}
