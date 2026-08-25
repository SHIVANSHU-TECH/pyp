import { z } from "zod";
import { CATEGORIES } from "@/lib/constants";
import { isOurStorageImageUrl, parseSafeHttpUrl } from "@/lib/urls";

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .or(z.literal(""))
  .transform((v) => (v ? v : undefined));

export const socialLinksSchema = z
  .object({
    twitter: optionalUrl,
    instagram: optionalUrl,
    linkedin: optionalUrl,
    youtube: optionalUrl,
    website: optionalUrl,
  })
  .partial();

export const promotionInputSchema = z.object({
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().min(8).max(500),
  category: z.enum(CATEGORIES),
  imageUrl: z.string().trim().max(2048).optional().or(z.literal("")),
  ctaText: z.string().trim().min(2).max(40).default("Visit Website"),
  destinationUrl: z.string().trim().min(8).max(2048),
  advertiserName: z.string().trim().max(80).optional().or(z.literal("")),
  socialLinks: socialLinksSchema.optional(),
});

export const contactInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
});

export const bookingIntentSchema = z.object({
  slotId: z.number().int().min(1).max(12),
  startAt: z.string().datetime({ offset: true }),
  endAt: z.string().datetime({ offset: true }),
  timezone: z.string().min(1).max(64).default("Asia/Kolkata"),
  promotion: promotionInputSchema,
  contact: contactInputSchema,
  termsAccepted: z.literal(true),
});

export const reportSchema = z.object({
  promotionId: z.string().uuid(),
  reason: z.enum([
    "illegal",
    "malware",
    "phishing",
    "fraud",
    "hate",
    "sexual",
    "dangerous",
    "spam",
    "other",
  ]),
  details: z.string().trim().max(1000).optional(),
});

export const heartbeatSchema = z.object({
  visitorId: z.string().min(8).max(80),
  sessionId: z.string().min(8).max(80),
  page: z.string().max(200).default("/"),
  promotionId: z.string().uuid().optional(),
  isNewPageView: z.boolean().optional(),
});

export const impressionSchema = z.object({
  visitorId: z.string().min(8).max(80),
  sessionId: z.string().min(8).max(80),
  promotionId: z.string().uuid(),
  page: z.string().max(200).default("/"),
});

export function sanitizePlainText(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
}

export function validatePromotionUrls(
  promotion: z.infer<typeof promotionInputSchema>,
  supabaseUrl?: string,
): void {
  parseSafeHttpUrl(promotion.destinationUrl);

  if (promotion.imageUrl) {
    if (!isOurStorageImageUrl(promotion.imageUrl, supabaseUrl)) {
      throw new Error("INVALID_IMAGE_URL");
    }
  }

  const socials = promotion.socialLinks ?? {};
  for (const value of Object.values(socials)) {
    if (value) parseSafeHttpUrl(value);
  }
}
