import { db } from "./db.js";
import { dateError } from "../shared.js";
const iso = (d) => d.toISOString().slice(0, 10);
export function range(period, date) {
  const first = date.slice(0, 8) + "01";
  if (period === "week")
    return [iso(new Date(Date.parse(date) - 6 * 86400000)), date];
  if (period === "daily") return [date, date];
  if (period === "mtd") return [first, date];
  if (period === "monthly") {
    const end = iso(new Date(Date.parse(first) - 86400000));
    return [end.slice(0, 8) + "01", end];
  }
}
export async function report(req, res) {
  const { date } = req.query;
  if (dateError(date)) return res.status(400).json({ error: dateError(date) });
  const dates = range(req.params.period, date);
  if (!dates) return res.status(400).json({ error: "Unknown report." });
  const [start, end] = dates;
  // With four slots per day a report has at most 124 rows.
  const { rows } = await db.query(
    "SELECT id,day::text AS date,slot,value FROM readings WHERE user_id=$1 AND day BETWEEN $2 AND $3 ORDER BY day,slot",
    [req.user.id, start, end],
  );
  const values = rows.map((r) => r.value);
  const count = values.length;
  res.json({
    start,
    end,
    items: rows,
    count,
    highest: count ? Math.max(...values) : null,
    lowest: count ? Math.min(...values) : null,
    average: count
      ? Math.round((values.reduce((a, b) => a + b, 0) * 10) / count) / 10
      : null,
  });
}
