import { z } from 'zod';
import { CONFIG } from './config';
import { parseUsdToCents } from './money';

const str = (min, max) => z.string().trim().min(min).max(max);
const url = z.string().trim().url().max(300).refine((u) => /^https?:\/\//i.test(u), 'Must start with http:// or https://');

export const registerSchema = z.object({
  name: str(2, 80),
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(72),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(72),
});

export const sellerApplicationSchema = z.object({
  studioName: str(3, 60),
  portfolioUrl: url,
  specialty: str(3, 120),
  country: str(2, 60),
  pitch: str(30, 1500),
});

export const storeProfileSchema = z.object({
  tagline: z.string().trim().max(120),
  about: z.string().trim().max(3000),
  portfolioUrl: url,
  specialty: str(3, 120),
});

export const sellerSignupSchema = registerSchema.merge(sellerApplicationSchema);

export const productSchema = z.object({
  title: str(5, 120),
  categoryId: str(1, 50),
  summary: str(20, 300),
  description: str(50, 8000),
  techSpecs: str(3, 500),
  demoUrl: z.union([url, z.literal('')]).optional(),
  price: z.string().transform((v, ctx) => {
    const c = parseUsdToCents(v);
    if (c === null || c < CONFIG.minPriceCents || c > CONFIG.maxPriceCents) {
      ctx.addIssue({
        code: 'custom',
        message: `Price must be between $${CONFIG.minPriceCents / 100} and $${CONFIG.maxPriceCents / 100}.`,
      });
      return z.NEVER;
    }
    return c;
  }),
});

export const payoutSchema = z.object({
  amount: z.string(),
  method: z.enum(['Payoneer', 'Bank Transfer', 'Wise', 'JazzCash/Easypaisa', 'PayPal']),
  accountDetail: str(5, 300),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: str(5, 1000),
});

// Returns { data } or { error } so actions can show a friendly message.
export function parseForm(schema, formData) {
  const result = schema.safeParse(Object.fromEntries(formData));
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue?.path?.[0] ? `${String(issue.path[0])}: ` : '';
    return { error: `${field}${issue?.message || 'Invalid input.'}` };
  }
  return { data: result.data };
}
