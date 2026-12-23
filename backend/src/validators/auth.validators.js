import { z } from 'zod';

import { SIGNUP_ROLES } from '../models/User.js';

export const emailField = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Enter a valid email address' }).max(254));

// bcrypt only uses the first 72 bytes, so longer passwords are refused rather than cut.
const newPassword = z
  .string({ error: 'Password is required' })
  .min(8, 'Use at least 8 characters')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Use at most 72 characters');

export const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(1, 'Name is required')
    .max(60, 'Use at most 60 characters'),
  email: emailField,
  password: newPassword,
  role: z.enum(SIGNUP_ROLES, { error: 'Choose customer or crocheter' }).default('customer'),
  remember: z.boolean({ error: 'Must be true or false' }).default(false),
});

// Login only checks the shape; wrong values get the generic "Email or password is wrong".
export const loginSchema = z.object({
  email: emailField,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required').max(200),
  // "Keep me signed in"
  remember: z.boolean({ error: 'Must be true or false' }).default(false),
});

export const forgotPasswordSchema = z.object({ email: emailField });

export const resetPasswordSchema = z.object({
  // From the emailed link. Any wrong value gets the same "expired or already used" answer.
  token: z.string({ error: 'Reset token is required' }).min(1, 'Reset token is required').max(200),
  password: newPassword,
});

// Admin sessions are never remembered, so there is no `remember` here.
export const adminLoginSchema = z.object({
  email: emailField,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required').max(200),
  code: z
    .string({ error: 'Code is required' })
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code from your authenticator app'),
});
