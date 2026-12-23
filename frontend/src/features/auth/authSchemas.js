import { z } from 'zod';

/* Same rules as backend/src/validators/auth.validators.js, so most mistakes show before sending. */
const email = z
  .string()
  .trim()
  .min(1, 'Enter your email address')
  .pipe(z.email('Enter a valid email address').max(254, 'Use at most 254 characters'));

const utf8Bytes = (value) => new TextEncoder().encode(value).length;

const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters')
  // bcrypt on the server only uses 72 bytes, so longer passwords are refused, not cut
  .refine((value) => utf8Bytes(value) <= 72, 'Use at most 72 characters');

export const SIGNUP_ROLES = ['customer', 'crocheter'];

export const signInSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(200, 'Use at most 200 characters'),
  remember: z.boolean(),
});

export const signUpSchema = z.object({
  role: z.enum(SIGNUP_ROLES, 'Choose customer or crocheter'),
  name: z.string().trim().min(1, 'Enter your name').max(60, 'Use at most 60 characters'),
  email,
  password: newPassword,
  remember: z.boolean(),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({ password: newPassword });

export const adminSignInSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(200, 'Use at most 200 characters'),
  code: z
    .string()
    .transform((value) => value.replace(/\s+/g, ''))
    .pipe(z.string().regex(/^\d{6}$/, 'Enter the 6-digit code from your authenticator app')),
});
