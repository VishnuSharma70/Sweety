import { Router } from "express";
import { randomBytes, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "./db.js";
export const auth = Router();
const digest = (token) => createHash("sha256").update(token).digest("hex");
const clean = (value) => (typeof value === "string" ? value.trim() : "");
auth.post(["/register", "/login"], async (req, res) => {
  const { name, email, password } = req.body || {};
  const address = clean(email).toLowerCase();
  const register = req.path === "/register";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > 254)
    return res.status(400).json({ error: "Enter a valid email address." });
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  )
    return res
      .status(400)
      .json({
        error:
          "Use at least 8 characters and at most 72 bytes for your password.",
      });
  let user;
  if (register) {
    if (!clean(name) || clean(name).length > 70)
      return res
        .status(400)
        .json({ error: "Enter your name (up to 70 characters)." });
    const result = await db.query(
      "INSERT INTO users(name,email,password_hash) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id,name,email",
      [clean(name), address, await bcrypt.hash(password, 12)],
    );
    if (!result.rowCount)
      return res
        .status(409)
        .json({ error: "That email is already registered." });
    user = result.rows[0];
  } else {
    const { rows } = await db.query("SELECT * FROM users WHERE email=$1", [
      address,
    ]);
    if (
      !rows.length ||
      !(await bcrypt.compare(password, rows[0].password_hash))
    )
      return res.status(401).json({ error: "Incorrect email or password." });
    user = rows[0];
  }
  const token = randomBytes(32).toString("hex");
  await db.query("DELETE FROM sessions WHERE expires_at<=now()");
  await db.query("INSERT INTO sessions(token_hash,user_id) VALUES ($1,$2)", [
    digest(token),
    user.id,
  ]);
  res.cookie("sweety", token, {
    httpOnly: true,
    sameSite: "strict",
    secure: req.secure,
    maxAge: 86400000,
  });
  res
    .status(register ? 201 : 200)
    .json({ id: user.id, name: user.name, email: user.email });
});
export async function requireUser(req, res, next) {
  const token = req.headers.cookie?.match(
    /(?:^|;\s*)sweety=([a-f0-9]{64})/,
  )?.[1];
  req.hash = digest(token || "");
  const result = await db.query(
    "SELECT id,name,email FROM users JOIN sessions ON users.id=sessions.user_id WHERE token_hash=$1 AND expires_at>now()",
    [req.hash],
  );
  if (!result.rowCount)
    return res.status(401).json({ error: "Please sign in again." });
  req.user = result.rows[0];
  next();
}
auth.get("/me", requireUser, (req, res) => res.json(req.user));
auth.post("/logout", requireUser, async (req, res) => {
  await db.query("DELETE FROM sessions WHERE token_hash=$1", [req.hash]);
  res.clearCookie("sweety").sendStatus(204);
});
