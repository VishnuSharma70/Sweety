import React, { useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Droplet,
  Sunrise,
  Coffee,
  Sun,
  Moon,
  PenLine,
  Trash2,
  Plus,
  ChartSpline,
} from "lucide-react";
import { slots } from "../shared";
export const format = (
  date,
  opts = { day: "numeric", month: "short", year: "numeric" },
) => new Date(date).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
export function Stats({ report }) {
  return (
    <div className="stats">
      {[
        [Activity, "Average", report.average?.toFixed(1)],
        [ArrowUpRight, "Highest", report.highest],
        [ArrowDownRight, "Lowest", report.lowest],
        [Droplet, "Readings", report.count],
      ].map(([Icon, title, value], i) => (
        <article key={title}>
          <span className={"badge c" + i}>
            <Icon />
          </span>
          <div>
            <span>{title}</span>
            <strong>
              {value ?? "—"}{" "}
              <small>
                {i === 3
                  ? report.start === report.end
                    ? "/ 4"
                    : "total"
                  : "mg/dL"}
              </small>
            </strong>
          </div>
        </article>
      ))}
    </div>
  );
}
function Buttons({ r, open }) {
  return (
    <div className="tools">
      <button
        title="Edit reading"
        aria-label="Edit reading"
        onClick={() => open(r)}
      >
        <PenLine />
      </button>
      <button
        title="Delete reading"
        aria-label="Delete reading"
        onClick={() => open({ ...r, remove: true })}
      >
        <Trash2 />
      </button>
    </div>
  );
}
export function Slots({ report, open }) {
  return (
    <article className="panel">
      <div className="row">
        <h2>Daily readings</h2>
        <b className="pill">{report.count} of 4</b>
      </div>
      {!report.count && <p>No readings yet. Choose a slot to get started.</p>}
      {slots.map((label, i) => {
        const Icon = [Sunrise, Coffee, Sun, Moon][i],
          r = report.items.find((x) => x.slot === i);
        return (
          <div className="slot" key={i}>
            <span className={"badge s" + i}>
              <Icon />
            </span>
            <div className="slotlabel">
              {label}
              {r ? (
                <strong>
                  {r.value} <small>mg/dL</small>
                </strong>
              ) : (
                <small>Not recorded</small>
              )}
            </div>
            {r ? (
              <Buttons r={r} open={open} />
            ) : (
              <button
                className="link"
                onClick={() => open({ date: report.start, slot: i })}
              >
                <Plus /> Add
              </button>
            )}
          </div>
        );
      })}
    </article>
  );
}
export function Table({ items, open }) {
  return items.length ? (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Time slot</th>
            <th>Glucose (mg/dL)</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id}>
              <td>{format(r.date)}</td>
              <td>{slots[r.slot]}</td>
              <td>
                <b>{r.value}</b>
              </td>
              <td>
                <Buttons r={r} open={open} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>No readings found for this period. Try another date or add a reading.</p>
  );
}
export function Chart({ report }) {
  const [hover, point] = useState(null);
  const { items, start, end } = report;
  const n = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
  const days = Array.from({ length: n }, (_, i) => {
    const date = new Date(Date.parse(start) + i * 86400000)
      .toISOString()
      .slice(0, 10);
    const readings = items.filter((r) => r.date === date);
    return {
      date,
      value: readings.length
        ? readings.reduce((a, r) => a + r.value, 0) / readings.length
        : null,
    };
  });
  const values = days.map((d) => d.value).filter((x) => x != null);
  const low = Math.max(0, Math.floor((Math.min(...values) - 10) / 10) * 10);
  const step = Math.max(5, Math.ceil((Math.max(...values) + 8 - low) / 20) * 5);
  const x = (i) => (n === 1 ? 250 : 48 + (i * 420) / (n - 1));
  const y = (v) => 212 - ((v - low) * 46) / step;
  const active = days[hover];
  const groups = [];
  days.forEach((d, i) => {
    if (d.value === null) return;
    if (!days[i - 1]?.value) groups.push([]);
    groups.at(-1).push([x(i), y(d.value)]);
  });
  return (
    <article className="panel chart">
      <div className="row">
        <h2>Glucose trend</h2>
        <small>
          {format(start, { day: "numeric", month: "short" })} –{" "}
          {format(end, { day: "numeric", month: "short" })}
        </small>
      </div>
      <p>
        <i /> Daily average · mg/dL{" "}
        {active && (
          <b>
            {" "}
            · {format(active.date, {
              day: "numeric",
              month: "short",
            })} &nbsp; {active.value?.toFixed(1) ?? "—"}
          </b>
        )}
      </p>
      {!values.length ? (
        <div className="empty">
          <ChartSpline size={40} />
          <p>No readings to plot for this period.</p>
        </div>
      ) : (
        <svg
          className="plot"
          viewBox="0 0 500 252"
          role="img"
          aria-label="Average glucose per day"
          onMouseLeave={() => point(null)}
        >
          <defs>
            <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#1cb29c" stopOpacity=".28" />
              <stop offset="1" stopColor="#1cb29c" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((k) => (
            <g key={k}>
              <text x="0" y={217 - 46 * k}>
                {low + k * step}
              </text>
              <path
                d={"M40 " + (212 - 46 * k) + " h440"}
                stroke="#dfe9e7"
                strokeDasharray="4 4"
              />
            </g>
          ))}
          {groups.map((g, i) => (
            <g key={i}>
              <polygon
                points={[...g, [g.at(-1)[0], 212], [g[0][0], 212]].join(" ")}
                fill="url(#fill)"
              />
              <polyline
                points={g.join(" ")}
                stroke="#078978"
                strokeWidth="3.4"
                strokeLinejoin="round"
                fill="none"
              />
            </g>
          ))}
          {days.map(({ date, value }, i) => (
            <g key={date}>
              {(n <= 7 ||
                i === n - 1 ||
                (i % Math.ceil(n / 6) === 0 && i < n - 2)) && (
                <text x={x(i)} y="241" textAnchor="middle">
                  {format(
                    date,
                    n <= 7
                      ? { weekday: "short" }
                      : { day: "numeric", month: "short" },
                  )}
                </text>
              )}
              {value !== null && (
                <circle
                  cx={x(i)}
                  cy={y(value)}
                  r={hover === i ? 7 : n > 12 ? 3 : 5}
                  stroke="#078978"
                  strokeWidth="2.7"
                  fill="white"
                />
              )}
              <rect
                x={x(i) - 210 / Math.max(n - 1, 1)}
                y="0"
                width={420 / Math.max(n - 1, 1)}
                height="225"
                fill="transparent"
                onPointerEnter={() => point(i)}
              />
            </g>
          ))}
        </svg>
      )}
    </article>
  );
}
