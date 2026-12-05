import { z } from "zod";

export const authUserSchema = z.object({
  uuid: z.string().min(1),
  name: z.string(),
  last_name: z.string(),
  job_title: z.string().nullable().optional(),
  hired_at: z.string().nullable().optional(),
  email: z.string().email(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  birth_date: z.string().nullable().optional(),
  photo_url: z.string().nullable().optional(),
  role: z.enum(["admin", "hr", "employee"]),
  is_active: z.boolean(),
  email_verified_at: z.string().nullable(),
  last_login_at: z.string().nullable(),
});

export const backendLoginResponseSchema = z.object({
  message: z.string(),
  user: authUserSchema,
  access_token: z.string().min(1),
  token_type: z.string(),
  expires_in: z.number().positive(),
});

export const backendMeResponseSchema = z.object({
  user: authUserSchema,
});
