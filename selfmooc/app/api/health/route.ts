import { NextRequest, NextResponse } from 'next/server';
import { pgPool, getMongoDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  let pgStatus = 'unknown';
  let mongoStatus = 'unknown';

  try {
    const pgRes = await pgPool.query('SELECT 1 as alive');
    pgStatus = pgRes.rowCount ? 'online' : 'unreachable';
  } catch (err) {
    pgStatus = 'error';
    console.error('Healthcheck PostgreSQL error:', err);
  }

  try {
    const mongoDb = await getMongoDb();
    await mongoDb.command({ ping: 1 });
    mongoStatus = 'online';
  } catch (err) {
    mongoStatus = 'error';
    console.error('Healthcheck MongoDB error:', err);
  }

  const healthy = pgStatus === 'online' && mongoStatus === 'online';
  const isWarm = request.nextUrl.searchParams.get('warm') === '1';

  return NextResponse.json(
    {
      status: healthy ? 'healthy' : 'degraded',
      service: 'SelfMOOC LMS',
      timestamp: new Date().toISOString(),
      database: {
        postgres: pgStatus,
        mongodb: mongoStatus,
      },
    },
    { status: healthy || isWarm ? 200 : 503 }
  );
}
