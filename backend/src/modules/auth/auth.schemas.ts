import { z } from 'zod'

const password = z.string().min(12).max(128)

export const signupSchema = z.object({
  username: z.string().trim().min(3).max(50),
  email: z.string().trim().email().max(255),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  password,
})

export const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(128),
})

export const forgotPasswordSchema = z.object({ email: z.string().trim().email().max(255) })
export const resetPasswordSchema = z.object({ token: z.string().min(1), password })
