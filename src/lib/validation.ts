import { z } from "zod";

export const addToCartSchema = z.object({
  productId: z.string().min(1, "Mahsulot ID kiritilishi shart"),
  quantity: z.number().int().min(1).max(20).default(1),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0).max(20),
});

export const toggleFavoriteSchema = z.object({
  productId: z.string().min(1, "Mahsulot ID kiritilishi shart"),
});

export const demoLoginSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Ism kamida 2 ta harfdan iborat bo'lsin")
    .max(60, "Ism juda uzun"),
  email: z
    .string()
    .trim()
    .email("To'g'ri email manzil kiriting")
    .max(100, "Email juda uzun")
    .transform((v) => v.toLowerCase()),
});

export const checkoutOrderSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Ism kamida 2 ta harfdan iborat bo'lsin")
    .max(60),
  customerEmail: z
    .string()
    .trim()
    .email("To'g'ri email manzil kiriting")
    .max(100)
    .transform((v) => v.toLowerCase()),
  note: z.string().trim().max(300).optional(),
  confirmedByUser: z.literal(true, {
    errorMap: () => ({
      message: "Buyurtma foydalanuvchi tomonidan alohida tasdiqlanishi shart",
    }),
  }),
});

export const webauthnRegisterOptionsSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z
    .string()
    .trim()
    .email()
    .max(100)
    .transform((v) => v.toLowerCase()),
  deviceName: z.string().trim().max(60).optional(),
});

export const webauthnLoginOptionsSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(100)
    .transform((v) => v.toLowerCase())
    .optional(),
});

const webauthnBaseResponseSchema = z
  .object({
    id: z.string().min(1, "Credential ID kiritilishi shart"),
    rawId: z.string().min(1, "Credential rawId kiritilishi shart"),
    type: z.literal("public-key"),
    response: z.record(z.unknown()),
  })
  .passthrough();

export const webauthnRegisterVerifySchema = z.object({
  email: z
    .string()
    .trim()
    .email("To'g'ri email manzil kiriting")
    .max(100, "Email juda uzun")
    .transform((v) => v.toLowerCase()),
  deviceName: z.string().trim().max(60).optional(),
  response: webauthnBaseResponseSchema,
});

export const webauthnLoginVerifySchema = z.object({
  response: webauthnBaseResponseSchema,
  challenge: z.string().min(1).optional(),
});
