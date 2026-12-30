import { PrismaClient } from "@prisma/client";
import { VISTA_PREVIA } from "@/lib/vista-previa";

// En desarrollo, Next.js recarga los módulos en cada guardado. Sin este
// truco se crearía un PrismaClient nuevo cada vez y agotarías las
// conexiones de Postgres. En producción solo existe una instancia.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Un cliente que nunca consulta la base de datos: las listas salen vacías y
 * guardar falla. Ver `vista-previa.ts`.
 */
function crearClienteVacio(): PrismaClient {
  return new PrismaClient().$extends({
    query: {
      async $allOperations({ operation }) {
        if (operation === "findMany") return [];
        if (operation === "count") return 0;
        if (operation === "findFirst" || operation === "findUnique") return null;
        throw new Error(`Vista previa: "${operation}" está desactivado`);
      },
    },
  }) as unknown as PrismaClient;
}

export const prisma =
  globalForPrisma.prisma ??
  (VISTA_PREVIA ? crearClienteVacio() : new PrismaClient());

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
