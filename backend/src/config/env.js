import dotenv from 'dotenv';
import { z } from 'zod';

const required = z.string().trim().min(1);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce
    .number({ error: 'must be a port number (1-65535)' })
    .int('must be a port number (1-65535)')
    .min(1, 'must be a port number (1-65535)')
    .max(65535, 'must be a port number (1-65535)')
    .default(5000),

  MONGODB_URI: required.regex(
    /^mongodb(\+srv)?:\/\//,
    'must start with mongodb:// or mongodb+srv://',
  ),

  JWT_ACCESS_SECRET: required.min(32, 'must be at least 32 characters'),
  JWT_REFRESH_SECRET: required.min(32, 'must be at least 32 characters'),

  // Comma-separated frontend addresses allowed to call the API from a browser, e.g.
  // "https://loop-book.netlify.app,http://localhost:2500". The first is the public site:
  // tracking links use it. Kept as origins (no path or trailing slash).
  CLIENT_URL: z
    .string()
    .transform((value) =>
      value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    )
    .pipe(
      z
        .array(z.url({ protocol: /^https?$/, error: 'must be http(s) URLs, separated by commas' }))
        .min(1),
    )
    .transform((urls) => [...new Set(urls.map((url) => new URL(url).origin))]),
  // Optional. "true" also lets the Netlify site's deploy previews call the API.
  ALLOW_DEPLOY_PREVIEWS: z
    .enum(['true', 'false'], { error: 'must be true or false' })
    .default('false')
    .transform((value) => value === 'true'),

  CLOUDINARY_CLOUD_NAME: required,
  CLOUDINARY_API_KEY: required,
  CLOUDINARY_API_SECRET: required,

  // Optional, but set both or neither. Sends password reset emails through Brevo.
  // Without them, forgot-password answers 503 (in development it logs the link instead).
  BREVO_API_KEY: z.string().trim().optional(),
  EMAIL_FROM: z.email({ error: 'must be an email address' }).optional(),

  // Optional. Password for the seed's demo accounts (npm run seed). Shown publicly on the demo.
  DEMO_PASSWORD: z.string().min(10, 'must be at least 10 characters').optional(),

  // Optional. Comma-separated DNS servers for Node to use, e.g. "8.8.8.8,1.1.1.1".
  // Only for machines where Node can't resolve mongodb+srv:// (querySrv ECONNREFUSED).
  DNS_SERVERS: z
    .string()
    .optional()
    .transform((value) =>
      value
        ? value
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
    )
    .pipe(z.array(z.union([z.ipv4(), z.ipv6()], { error: 'must be IP addresses' }))),
});

/**
 * Validates a set of variables (process.env by default).
 * Empty strings count as missing. Throws one error listing every problem.
 */
export function parseEnv(source = process.env) {
  const cleaned = Object.fromEntries(
    Object.keys(envSchema.shape).map((key) => {
      const value = source[key];
      const isEmpty = value === undefined || value === null || String(value).trim() === '';
      return [key, isEmpty ? undefined : value];
    }),
  );

  const result = envSchema.safeParse(cleaned);
  if (result.success) {
    const env = result.data;
    if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) {
      throw new Error(
        'Invalid environment variables:\n  - JWT_REFRESH_SECRET must differ from JWT_ACCESS_SECRET',
      );
    }
    if (Boolean(env.BREVO_API_KEY) !== Boolean(env.EMAIL_FROM)) {
      const missing = env.BREVO_API_KEY ? 'EMAIL_FROM' : 'BREVO_API_KEY';
      throw new Error(
        `Invalid environment variables:\n  - ${missing} is missing (set both BREVO_API_KEY and EMAIL_FROM, or neither)`,
      );
    }
    return Object.freeze(env);
  }

  const lines = result.error.issues.map((issue) => {
    const key = String(issue.path[0]);
    return cleaned[key] === undefined ? `  - ${key} is missing` : `  - ${key} ${issue.message}`;
  });
  throw new Error(`Invalid environment variables:\n${lines.join('\n')}`);
}

/**
 * Loads backend/.env (if present, never overriding real env vars), then validates.
 * On failure prints what is wrong and stops the process.
 */
let loaded;

export function loadEnv() {
  dotenv.config({ quiet: true });
  try {
    loaded = parseEnv(process.env);
    return loaded;
  } catch (err) {
    console.error(`${err.message}\nCopy .env.example to .env and fill in the values.`);
    process.exit(1);
  }
}

/** The validated config, for code that runs after startup (services, middleware). */
export function getEnv() {
  if (!loaded) throw new Error('getEnv() called before loadEnv()');
  return loaded;
}
