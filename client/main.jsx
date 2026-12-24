import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  ChartColumn,
  History,
  LogOut,
  Plus,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { today, slots, dateError } from "../shared";
import { api } from "./api";
import { Logo, Auth, Modal } from "./Forms";
import { Stats, Slots, Chart, Table, format } from "./Reports";
import "@fontsource-variable/manrope/index.css";
import "./styles.css";

function App() {
  const [user, login] = useState();
  useEffect(() => {
    api("auth/me")
      .then(login)
      .catch(() => login(null));
    const expired = () => login(null);
    window.addEventListener("expired", expired);
    return () => window.removeEventListener("expired", expired);
  }, []);
  if (user === undefined) return <main>Loading Sweety…</main>;
  return user ? (
    <Dashboard user={user} logout={() => login(null)} />
  ) : (
    <Auth onLogin={login} />
  );
}
const sections = ["Dashboard", "Reports", "History"];
const periods = { daily: "Daily", mtd: "Month-to-date", monthly: "Monthly" };
function Dashboard({ user, logout }) {
  const [tab, setTab] = useState(0),
    [date, setDate] = useState(today),
    [filter, setFilter] = useState(""),
    [period, setPeriod] = useState("daily");
  const [page, setPage] = useState(1),
    [item, open] = useState(null),
    [version, update] = useState(0);
  const [data, setData] = useState(null),
    [error, warn] = useState("");
  const history = tab === 2;
  const selected = history ? filter : date;
  const invalid = !history || filter ? dateError(selected) : null;
  useEffect(() => {
    let current = true;
    setData(null);
    warn("");
    if (invalid) return;
    const report = (p) => api("reports/" + p + "?date=" + date);
    const load = history
      ? api(
          "readings?page=" +
            page +
            "&limit=8" +
            (filter ? "&date=" + filter : ""),
        ).then((r) => [r])
      : tab === 0
        ? Promise.all([report("daily"), report("week")])
        : Promise.all([report(period)]);
    load
      .then(([result, week]) => {
        if (!current) return;
        if (history && !result.items.length && page > 1) {
          setPage(page - 1);
          return;
        }
        setData({ result, week });
      })
      .catch((err) => {
        if (current) warn(err.message);
      });
    return () => {
      current = false;
    };
  }, [tab, date, filter, period, page, version, invalid]);
  function refresh(day) {
    if (day && !history) setDate(day);
    if (day && history) {
      setFilter(day);
      setPage(1);
    }
    update((v) => v + 1);
  }
  const result = data?.result;
  const firstFree = slots.findIndex(
    (_, i) => !result?.items.some((r) => r.date === selected && r.slot === i),
  );
  async function signOut() {
    try {
      await api("auth/logout", "POST");
      logout();
    } catch (err) {
      warn(err.message);
    }
  }
  return (
    <>
      <header>
        <div className="wrap">
          <Logo />
          <nav>
            {[LayoutDashboard, ChartColumn, History].map((Icon, i) => (
              <button
                key={i}
                className={tab === i ? "active" : ""}
                onClick={() => setTab(i)}
              >
                <Icon />
                {sections[i]}
              </button>
            ))}
          </nav>
          <div className="account">
            <b>
              {user.name
                .split(/\s+/)
                .slice(0, 2)
                .map((n) => n[0])
                .join("")
                .toUpperCase()}
            </b>
            <span>{user.name}</span>
            <button title="Sign out" aria-label="Sign out" onClick={signOut}>
              <LogOut />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="hero">
          <h1>
            {
              [
                "Hello, " + user.name.split(" ")[0] + "!",
                "Glucose reports",
                "Reading history",
              ][tab]
            }
          </h1>
          <p>
            {
              [
                "Here’s your daily glucose overview.",
                "Review a day, the month so far or the previous month.",
                "View and manage your saved readings.",
              ][tab]
            }
          </p>
          <button
            className="primary"
            onClick={() =>
              open({
                date: invalid ? today() : selected || today(),
                slot: Math.max(0, firstFree),
              })
            }
          >
            <Plus />
            Add reading
          </button>
        </div>
        <div className="row bar">
          <h2>
            {history
              ? "All readings"
              : tab === 1
                ? "Report period"
                : date === today()
                  ? "Today’s summary"
                  : "Daily summary"}
          </h2>
          <div className="controls">
            {history && filter && (
              <button
                className="link"
                onClick={() => {
                  setFilter("");
                  setPage(1);
                }}
              >
                Clear
              </button>
            )}
            <input
              type="date"
              aria-label="Select date"
              value={selected}
              max={today()}
              onChange={(e) => {
                const v = e.target.value;
                if (history) {
                  setFilter(v);
                  setPage(1);
                } else setDate(v);
              }}
            />
            {!history && date !== today() && (
              <button className="link" onClick={() => setDate(today())}>
                Today
              </button>
            )}
          </div>
        </div>
        {tab === 1 && (
          <div className="tabs">
            {Object.entries(periods).map(([p, label]) => (
              <button
                key={p}
                className={p === period ? "active" : ""}
                onClick={() => setPeriod(p)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {(invalid || error) && <p role="alert">{invalid || error}</p>}
        {!data && !invalid && !error && <p>Loading readings…</p>}
        {data && !history && (
          <>
            {tab === 1 && (
              <p>
                {format(result.start)}
                {result.end !== result.start && " – " + format(result.end)}
              </p>
            )}
            <Stats report={result} />
            <div className="grid">
              {data.week && <Chart report={data.week} />}
              {data.week || period === "daily" ? (
                <Slots report={result} open={open} />
              ) : (
                <Chart report={result} />
              )}
              {!data.week && period !== "daily" && (
                <article className="panel reportTable">
                  <h2>Readings by date</h2>
                  <Table items={result.items} open={open} />
                </article>
              )}
            </div>
          </>
        )}
        {data && history && (
          <article className="panel">
            <Table items={result.items} open={open} />
            <div className="row pagination">
              <small>{result.total} readings</small>
              <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft />
                Previous
              </button>
              {page} / {Math.max(1, Math.ceil(result.total / 8))}
              <button
                disabled={page * 8 >= result.total}
                onClick={() => setPage(page + 1)}
              >
                Next
                <ChevronRight />
              </button>
            </div>
          </article>
        )}
        {item && (
          <Modal item={item} close={() => open(null)} refresh={refresh} />
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
