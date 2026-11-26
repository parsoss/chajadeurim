import { z } from 'zod';

const optionalUrl = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.url().optional(),
);

const environmentSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  HOST: z.string().trim().min(1).default('127.0.0.1'),
  DATABASE_URL: z
    .url()
    .refine(
      (value) =>
        value.startsWith('postgresql://') || value.startsWith('postgres://'),
      {
        message: 'DATABASE_URL은 PostgreSQL 연결 주소여야 합니다.',
      },
    ),
  WEB_URL: z.url().refine((value) => {
    const url = new URL(value);
    return (
      url.protocol === 'https:' ||
      (url.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(url.hostname))
    );
  }, 'WEB_URL은 HTTPS 주소 또는 로컬 개발 주소여야 합니다.'),
  SMTP_URL: optionalUrl,
  UPLOAD_DIR: z.string().trim().min(1).default('./uploads'),
  MAIL_FROM: z
    .string()
    .trim()
    .min(3)
    .default('찾아드림 <accounts@local.chajadeurim.test>'),
});

type Environment = z.infer<typeof environmentSchema>;

export function validateEnvironment(
  values: Record<string, unknown>,
): Environment {
  return environmentSchema.parse(values);
}
