import { Router } from "express";
import { db } from "./db.js";
import { slots, dateError, validate } from "../shared.js";
export const readings = Router();
const fields = "id,day::text AS date,slot,value";
readings.get("/", async (req, res) => {
  const { page = "1", limit = "20", date } = req.query;
  if (
    ![page, limit].every(
      (x) => typeof x === "string" && /^[1-9]\d{0,6}$/.test(x),
    ) ||
    +limit > 100
  )
    return res
      .status(400)
      .json({ error: "Invalid page or limit (maximum 100)." });
  if (date !== undefined && dateError(date))
    return res.status(400).json({ error: dateError(date) });
  const params = [req.user.id, date || null];
  const filter =
    " FROM readings WHERE user_id=$1 AND ($2::date IS NULL OR day=$2)";
  const count = await db.query(
    "SELECT count(*)::int AS total" + filter,
    params,
  );
  const rows = await db.query(
    "SELECT " + fields + filter + " ORDER BY day DESC,slot LIMIT $3 OFFSET $4",
    [...params, +limit, (page - 1) * limit],
  );
  res.json({ total: count.rows[0].total, items: rows.rows });
});
readings.param("id", (req, res, next, id) => {
  if (!/^[1-9]\d{0,9}$/.test(id) || +id > 2147483647)
    return res.status(404).json({ error: "Reading not found." });
  next();
});
async function save(req, res) {
  const data = req.body || {};
  const error = validate(data);
  if (error) return res.status(400).json({ error });
  const { date, slot, value } = data;
  const params = [req.user.id, date, slot, value];
  const id = req.params.id;
  const count = await db.query(
    "SELECT count(*)::int AS n FROM readings WHERE user_id=$1 AND day=$2 AND id IS DISTINCT FROM $3",
    [req.user.id, date, id || null],
  );
  if (count.rows[0].n >= 4)
    return res
      .status(409)
      .json({ error: "You can add only 4 readings per day." });
  try {
    const result = id
      ? await db.query(
          "UPDATE readings SET day=$2,slot=$3,value=$4 WHERE user_id=$1 AND id=$5 RETURNING " +
            fields,
          [...params, id],
        )
      : await db.query(
          "INSERT INTO readings(user_id,day,slot,value) VALUES ($1,$2,$3,$4) RETURNING " +
            fields,
          params,
        );
    if (!result.rowCount)
      return res.status(404).json({ error: "Reading not found." });
    res.status(id ? 200 : 201).json(result.rows[0]);
  } catch (err) {
    // The unique constraint also handles two simultaneous saves.
    if (err.code === "23505")
      return res
        .status(409)
        .json({
          error:
            "You already have a reading for " + slots[slot] + " on this date.",
        });
    throw err;
  }
}
readings.post("/", save);
readings.put("/:id", save);
readings.delete("/:id", async (req, res) => {
  const result = await db.query(
    "DELETE FROM readings WHERE user_id=$1 AND id=$2",
    [req.user.id, req.params.id],
  );
  if (!result.rowCount)
    return res.status(404).json({ error: "Reading not found." });
  res.sendStatus(204);
});
