import { z } from "zod";

export const adminProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Saisissez votre nom complet."),
  email: z.string().trim().email("Saisissez une adresse e-mail valide."),
});

export const adminPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Saisissez votre mot de passe actuel."),
    newPassword: z
      .string()
      .min(8, "Le nouveau mot de passe doit contenir au moins 8 caractères."),
    confirmPassword: z
      .string()
      .min(1, "Confirmez votre nouveau mot de passe."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["confirmPassword"],
  });

export type AdminProfileFormValues = z.infer<typeof adminProfileSchema>;
export type AdminPasswordFormValues = z.infer<typeof adminPasswordSchema>;
