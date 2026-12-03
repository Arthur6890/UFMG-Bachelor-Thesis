import { z } from 'zod';

// Mesmo limite da API para o Número de série; vale para o que o Leitor envia e para o que a tela recebe.
export const cardReadSchema = z.object({ serialNumber: z.string().trim().min(1).max(64) });
