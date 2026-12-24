import { report } from "./reports.js";
import { readings } from "./readings.js";
import express from "express";
import { auth, requireUser } from "./auth.js";
export const app = express();
app.use(
  "/api",
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.headers["sec-fetch-site"] === "cross-site")
      return res.sendStatus(403);
    next();
  },
  express.json({ limit: "12kb" }),
);
app.use("/api/auth", auth);
app.use("/api", requireUser);
app.use("/api/readings", readings);
app.get("/api/reports/:period", report);
app.use("/api", (req, res) =>
  res.status(404).json({ error: "Unknown endpoint." }),
);
app.use(express.static("dist"));
app.use((err, req, res, next) => {
  if (err.status === 400)
    return res.status(400).json({ error: "Invalid request." });
  console.error(err.message);
  res
    .status(500)
    .json({ error: "Could not complete the request. Please try again." });
});
