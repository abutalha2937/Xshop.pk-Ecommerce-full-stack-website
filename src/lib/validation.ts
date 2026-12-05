import { z } from "zod";
import { formatPkPhone } from "@/lib/utils";

export const phoneSchema = z
  .string()
  .transform((v) => formatPkPhone(v))
  .refine((v) => /^03\d{9}$/.test(v), "Enter a valid Pakistani mobile number (03XX-XXXXXXX)");

export const checkoutSchema = z.object({
  name: z.string().min(2, "Full name is required").max(120),
  phone: phoneSchema,
  email: z.string().email().optional().or(z.literal("")),
  city: z.string().min(1, "City is required").max(120),
  area: z.string().max(120).optional().or(z.literal("")),
  address: z.string().min(5, "Complete address is required").max(500),
  landmark: z.string().max(200).optional().or(z.literal("")),
  notes: z.string().max(500).optional().or(z.literal("")),
  paymentMethod: z.enum(["cod", "jazzcash", "easypaisa", "payfast", "raast"]).default("cod"),
  couponCode: z.string().max(50).optional().or(z.literal("")),
  createAccount: z.boolean().optional(),
  password: z.string().min(8, "Password must be at least 8 characters").max(100).optional().or(z.literal("")),
});

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional().nullable(),
  qty: z.number().int().min(1).max(99),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  name: z.string().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional().or(z.literal("")),
  comment: z.string().min(3).max(2000),
});

export const contactSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email().optional().or(z.literal("")),
  phone: phoneSchema.optional().or(z.literal("")),
  subject: z.string().max(200).optional().or(z.literal("")),
  message: z.string().min(5).max(3000),
});

export const newsletterSchema = z.object({
  email: z.string().email(),
});

export const corporateSchema = z.object({
  company: z.string().min(2).max(160),
  contact: z.string().min(2).max(120),
  phone: phoneSchema,
  email: z.string().email().optional().or(z.literal("")),
  qty: z.number().int().min(1).max(100000),
  interest: z.string().max(500).optional().or(z.literal("")),
  message: z.string().max(2000).optional().or(z.literal("")),
});

export const rmaSchema = z.object({
  orderNumber: z.string().max(40).optional().or(z.literal("")),
  name: z.string().min(2).max(120),
  phone: phoneSchema,
  product: z.string().max(300).optional().or(z.literal("")),
  reason: z.string().min(3).max(1000),
});

export const authLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const productSchema = z.object({
  title: z.string().min(2).max(300),
  slug: z.string().max(300).optional(),
  sku: z.string().max(80).optional().or(z.literal("")),
  barcode: z.string().max(80).optional().or(z.literal("")),
  brandId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  shortDesc: z.string().max(500).optional().or(z.literal("")),
  description: z.string().min(1),
  price: z.number().int().min(0),
  compareAtPrice: z.number().int().min(0).optional().nullable(),
  costPrice: z.number().int().min(0).optional().nullable(),
  stock: z.number().int().min(0),
  status: z.enum(["draft", "published", "archived"]),
  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isOnSale: z.boolean().optional(),
  warranty: z.string().max(300).optional().or(z.literal("")),
  seoTitle: z.string().max(300).optional().or(z.literal("")),
  seoDesc: z.string().max(500).optional().or(z.literal("")),
  specs: z.record(z.string(), z.string()).optional(),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().min(1),
        sku: z.string().optional().or(z.literal("")),
        price: z.number().int().min(0).optional().nullable(),
        stock: z.number().int().min(0),
        isActive: z.boolean().optional(),
      })
    )
    .optional(),
});
