import Decimal from "decimal.js";
import { z } from "zod";

// Visitor-safe contract. Do not import the private catalogue, formulas or seed here.
export const publicImageSchema = z
  .string()
  .url()
  .refine(
    (value) => /^https?:\/\//i.test(value),
    "Usa una URL de imagen HTTP o HTTPS",
  )
  .nullable();
export const orderWhatsappSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || /^[1-9]\d{7,14}$/.test(value),
    "Captura WhatsApp sólo con dígitos y código de país, de 8 a 15 dígitos",
  );
export const publicCatalogItemSchema = z
  .object({
    modelId: z
      .string()
      .min(1)
      .refine((value) => value !== "_config"),
    code: z.string().optional(),
    name: z.string().trim().min(1),
    presentation: z.string().trim().min(1),
    description: z.string(),
    imageUrl: publicImageSchema.refine(
      (value) => value !== null,
      "Falta la fotografía",
    ),
    retailPrice: z
      .string()
      .regex(/^\d+(\.\d+)?$/)
      .refine(
        (value) => new Decimal(value).isFinite() && new Decimal(value).gt(0),
      ),
    isVisible: z.boolean(),
    sortOrder: z.number().int(),
    updatedAt: z.string().datetime(),
  })
  .strict();
export const publicCatalogConfigSchema = z
  .object({
    businessName: z.string(),
    businessLogoUrl: publicImageSchema,
    whatsappPedidos: z.string().regex(/^(?:[1-9]\d{7,14})?$/),
    updatedAt: z.string().datetime(),
  })
  .strict();
export type PublicCatalogItem = z.infer<typeof publicCatalogItemSchema>;
export type PublicCatalogConfig = z.infer<typeof publicCatalogConfigSchema>;
export interface PublicCatalogData {
  items: PublicCatalogItem[];
  config: PublicCatalogConfig | null;
}
export function parsePublicCatalogConfig(value: unknown): PublicCatalogConfig {
  // Legacy/malformed telephone values must never create a WhatsApp link.
  return publicCatalogConfigSchema
    .extend({
      whatsappPedidos: z
        .string()
        .transform((phone) => (/^[1-9]\d{7,14}$/.test(phone) ? phone : "")),
    })
    .parse(value);
}
export const publicMoney = (value: string) =>
  "$" + new Decimal(value).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
export function publicOrderUrl(
  item: PublicCatalogItem,
  phone: string,
): string | null {
  if (!/^[1-9]\d{7,14}$/.test(phone)) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(`Hola, me interesa la vela ${item.name} (${item.presentation}) de ${publicMoney(item.retailPrice)}. ¿Está disponible?`)}`;
}
export function publicImageUrl(url: string): string {
  const parsed = new URL(url);
  return parsed.hostname === "res.cloudinary.com"
    ? url.replace("/upload/", "/upload/f_auto,q_auto,w_800,c_limit/")
    : url;
}
