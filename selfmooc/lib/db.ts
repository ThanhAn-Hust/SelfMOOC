import { Pool } from 'pg';
import { MongoClient, Db } from 'mongodb';

const globalForPg = globalThis as unknown as { pgPool?: Pool };

export function getPgPool(): Pool {
  if (!globalForPg.pgPool) {
    const pgConnectionString = process.env.DATABASE_URL;
    if (!pgConnectionString) {
      throw new Error('Thiếu DATABASE_URL trong biến môi trường');
    }
    globalForPg.pgPool = new Pool({
      connectionString: pgConnectionString,
      max: 15,
      idleTimeoutMillis: 30000,
    });
  }
  return globalForPg.pgPool;
}

export const pgPool: Pool = new Proxy({} as Pool, {
  get(_target, prop) {
    const pool = getPgPool();
    const value = Reflect.get(pool, prop, pool);
    return typeof value === 'function' ? value.bind(pool) : value;
  },
});

const globalForMongo = globalThis as unknown as {
  _mongoClientPromise?: Promise<MongoClient>;
};

export async function getMongoClientPromise(): Promise<MongoClient> {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('Thiếu MONGODB_URI trong biến môi trường');
  }

  if (!globalForMongo._mongoClientPromise) {
    const client = new MongoClient(mongoUri);
    globalForMongo._mongoClientPromise = client.connect().catch((err) => {
      globalForMongo._mongoClientPromise = undefined;
      throw err;
    });
  }
  return globalForMongo._mongoClientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const client = await getMongoClientPromise();
  return client.db('lms_db');
}
