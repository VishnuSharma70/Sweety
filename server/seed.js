import bcrypt from "bcryptjs";
import { db, migrate } from "./db.js";
import { today } from "../shared.js";
await migrate();
const email = "demo@sweety.test";
const password = "SweetyDemo24!";
const client = await db.connect();
try {
  await client.query("BEGIN");
  const { rows } = await client.query(
    "INSERT INTO users(name,email,password_hash) VALUES ('Alex Morgan',$1,$2) ON CONFLICT DO NOTHING RETURNING id",
    [email, await bcrypt.hash(password, 12)],
  );
  if (!rows.length)
    throw Error("Demo email already exists. Existing data left unchanged.");
  for (let i = 0; i < 63; i++) {
    const date = new Date(Date.parse(today()) - i * 86400000)
      .toISOString()
      .slice(0, 10);
    const shift = [0, 12, 4, 18, 10, 3, -6, 1, 13, 7, 16, 6, 0][i % 13];
    const values = i
      ? [91, 127, 145, 119].map((v, s) => v + shift + ((i * s) % 9))
      : [96, 132, 144];
    for (const [slot, value] of values.entries()) {
      await client.query(
        "INSERT INTO readings(user_id,day,slot,value) VALUES ($1,$2,$3,$4)",
        [rows[0].id, date, slot, value],
      );
    }
  }
  await client.query("COMMIT");
  console.log("Demo ready:", email, password);
} catch (error) {
  await client.query("ROLLBACK");
  console.error(error.message);
  process.exitCode = 1;
} finally {
  client.release();
  await db.end();
}
