import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function getHealthStatus() {
  let dbStatus = 'disconnected';
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch {
    dbStatus = 'error';
  }

  return {
    status: dbStatus === 'connected' ? 'ok' : 'degraded',
    service: 'UniVerse QNU API',
    database: dbStatus,
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
  };
}
