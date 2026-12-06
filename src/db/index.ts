import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

// Pooled Neon URL + node-postgres, with the pool handed to Vercel Fluid so idle
// clients are closed before an instance suspends (Neon's guidance for Vercel).
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
attachDatabasePool(pool);

export const db = drizzle(pool, { schema });
export { schema };
