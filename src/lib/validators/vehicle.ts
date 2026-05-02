import { z } from "zod";

export const countrySchema = z.enum(["AU", "NZ"]);

const regoSchema = z
  .string()
  .trim()
  .min(1, "Registration is required.")
  .max(32, "Registration must be 32 characters or fewer.")
  .transform((value) => value.toUpperCase());

export const createVehicleSchema = z.object({
  rego: regoSchema,
  country: countrySchema,
});

export const updateVehicleSchema = z
  .object({
    rego: regoSchema.optional(),
    country: countrySchema.optional(),
  })
  .refine((value) => value.rego !== undefined || value.country !== undefined, {
    message: "Provide at least one field to update.",
  });

export const vehicleIdSchema = z.string().uuid("Invalid vehicle id.");
