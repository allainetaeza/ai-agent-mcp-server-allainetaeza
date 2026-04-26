import { z } from "zod";

export const PersonCreateSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email(),
  role: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(2000).optional(),
});

export const PersonUpdateSchema = PersonCreateSchema.partial().extend({
  email: z.string().trim().toLowerCase().email().optional(),
});
