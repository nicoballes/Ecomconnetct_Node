import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Escribe un correo válido.'),
  password: z.string().min(1, 'La contraseña es obligatoria.'),
});
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'La nueva contraseña debe tener al menos 8 caracteres.'),
});
