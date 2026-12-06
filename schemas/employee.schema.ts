import { z } from "zod";

export const employeeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Saisissez le prénom de l’employé.")
    .max(255, "Le prénom ne peut pas dépasser 255 caractères."),
  last_name: z
    .string()
    .trim()
    .min(2, "Saisissez le nom de famille de l’employé.")
    .max(255, "Le nom ne peut pas dépasser 255 caractères."),
  job_title: z.string().trim().min(2, "Saisissez le poste occupé.").max(255),
  hired_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Saisissez une date d’embauche valide.").refine((value) => {
    const today = new Date();
    const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && value <= localToday;
  }, "La date d’embauche ne peut pas être dans le futur."),
  email: z
    .string()
    .trim()
    .email("Saisissez une adresse e-mail valide.")
    .max(255, "L’adresse e-mail ne peut pas dépasser 255 caractères."),
  phone: z
    .string()
    .trim()
    .regex(/^(?=(?:\D*\d){7})[0-9+().\s-]{7,30}$/, "Saisissez un numéro de téléphone valide."),
  address: z
    .string()
    .trim()
    .min(5, "Saisissez l’adresse de l’employé.")
    .max(2000, "L’adresse ne peut pas dépasser 2 000 caractères."),
  birth_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Saisissez une date de naissance valide.")
    .refine((value) => {
      const today = new Date();
      const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      const date = new Date(`${value}T00:00:00Z`);
      return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && value < localToday;
    }, "La date de naissance doit être antérieure à aujourd’hui."),
  workdays: z
    .array(z.number().int().min(1).max(5))
    .min(1, "Sélectionnez au moins un jour de travail.")
    .max(5)
    .refine((days) => new Set(days).size === days.length, "Un même jour ne peut être sélectionné qu’une seule fois."),
  work_site_id: z.string().uuid("Sélectionnez le site de travail."),
  department_id: z.union([z.string().uuid(), z.literal("")]).optional(),
});

export const employeeEditSchema = employeeSchema.omit({
  work_site_id: true,
  workdays: true,
}).extend({
  job_title: z.string().trim().max(255, "Le poste ne peut pas dépasser 255 caractères."),
  hired_at: z.union([employeeSchema.shape.hired_at, z.literal("")]),
});

export type EmployeeFormValues = z.infer<typeof employeeSchema>;
export type EmployeeEditFormValues = z.infer<typeof employeeEditSchema>;
