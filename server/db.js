import "dotenv/config";
import pg from "pg";
import { readFileSync } from "node:fs";
if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL in .env");
export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const migrate = () =>
  db.query(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
