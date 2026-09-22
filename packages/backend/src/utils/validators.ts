import { z } from 'zod';

export const usernameSchema = z.string().min(3, 'Username must be at least 3 characters').max(100, 'Username must not exceed 100 characters');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[a-z]/, 'Password must contain lowercase letters')
  .regex(/[A-Z]/, 'Password must contain uppercase letters')
  .regex(/[0-9]/, 'Password must contain numbers')
  .regex(/[!@#$%^&*]/, 'Password must contain special characters');

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string(),
});

export const registerSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
});

export const createMenuItemSchema = z.object({
  categoryId: z.string().uuid('Invalid category ID'),
  name: z.string().min(1, 'Item name is required'),
  description: z.string().optional(),
  sku: z.string().optional(),
  price: z.number().positive('Price must be positive'),
  taxRate: z.number().min(0).max(100).default(0),
  preparationTime: z.number().int().min(1).default(15),
  imageUrl: z.string().url().optional(),
  isAvailable: z.boolean().default(true),
  displayOrder: z.number().int().default(0),
});

export const createOrderSchema = z.object({
  tableId: z.string().uuid('Invalid table ID'),
  waiterId: z.string().uuid('Invalid waiter ID'),
  items: z.array(
    z.object({
      menuItemId: z.string().uuid('Invalid menu item ID'),
      quantity: z.number().int().positive('Quantity must be positive'),
      variantId: z.string().uuid().optional(),
      addOns: z.array(z.string().uuid()).optional().default([]),
      specialInstructions: z.string().optional(),
    })
  ),
  notes: z.string().optional(),
});

export const createPaymentSchema = z.object({
  orderId: z.string().uuid('Invalid order ID'),
  method: z.enum(['cash', 'card', 'bank_transfer', 'mobile_payment', 'other']),
  amount: z.number().positive('Amount must be positive'),
  reference: z.string().optional(),
  notes: z.string().optional(),
});

export const createFeedbackSchema = z.object({
  orderId: z.string().uuid('Invalid order ID'),
  rating: z.number().int().min(1).max(5),
  comment: z.string().optional(),
  foodRating: z.number().int().min(1).max(5),
  serviceRating: z.number().int().min(1).max(5),
  isAnonymous: z.boolean().default(false),
});

export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
});
