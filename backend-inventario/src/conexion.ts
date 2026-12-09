import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

export function conectarBaseDatos(direccion: string) {
  const adaptador = new PrismaPg({ connectionString: direccion });
  return new PrismaClient({ adapter: adaptador });
}
