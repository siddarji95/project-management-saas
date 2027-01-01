import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const globalForDb = globalThis as typeof globalThis & { prisma?: PrismaClient };
let prisma = globalForDb.prisma;

/** Returns a shared Prisma client, creating it on first use. */
export function getDb() {
  if (!prisma) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not configured.");
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
    if (process.env.NODE_ENV !== "production") globalForDb.prisma = prisma;
  }
  return prisma;
}
