import React, { useRef, useState, useEffect } from "react";
import { Eye, EyeOff, X, Droplet, Activity } from "lucide-react";
import { slots, today, validate } from "../shared";
import { api } from "./api";
export function Logo() {
  return (
    <strong className="logo">
      <span>
        <Droplet size={38} fill="currentColor" />
        <Activity size={20} />
      </span>
      Sweety
    </strong>
  );
}
export function Auth({ onLogin }) {
  const [signup, mode] = useState(false),
    [visible, show] = useState(false),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const { name, email, password, confirm } = Object.fromEntries(
      new FormData(e.target),
    );
    if (signup && password !== confirm) return warn("Passwords do not match.");
    wait(true);
    warn("");
    try {
      onLogin(
        await api(signup ? "auth/register" : "auth/login", "POST", {
          name,
          email,
          password,
        }),
      );
    } catch (err) {
      warn(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <main className="auth">
      <section className="welcome">
        <Logo />
        <h1>
          Your glucose diary,
          <br />
          one day at a time.
        </h1>
        <p>Log readings, follow trends and review your month.</p>
      </section>
      <form onSubmit={submit} key={String(signup)}>
        <h1>{signup ? "Create your account" : "Welcome back"}</h1>
        <p>
          {signup
            ? "Start tracking your blood glucose."
            : "Sign in to your Sweety account."}
        </p>
        {signup && (
          <label>
            Full name
            <input required name="name" maxLength={70} autoComplete="name" />
          </label>
        )}
        <label>
          Email address
          <input
            required
            type="email"
            name="email"
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>
        <label>
          Password
          <div className="password">
            <input
              name="password"
              type={visible ? "text" : "password"}
              required
              minLength={8}
              placeholder="At least 8 characters"
              autoComplete={signup ? "new-password" : "current-password"}
            />
            <button
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => show(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </label>
        {signup && (
          <label>
            Confirm password
            <input
              required
              type={visible ? "text" : "password"}
              name="confirm"
              autoComplete="new-password"
            />
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
        </button>
        <center>
          {signup ? "Already have an account?" : "New to Sweety?"}{" "}
          <button
            type="button"
            className="link"
            disabled={busy}
            onClick={() => {
              mode(!signup);
              warn("");
              show(false);
            }}
          >
            {signup ? "Sign in" : "Create account"}
          </button>
        </center>
      </form>
    </main>
  );
}
export function ReadingForm({ initial, onSave, onClose }) {
  const [error, warn] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const { date, slot, value } = Object.fromEntries(new FormData(e.target));
    const data = {
      date,
      slot: +slot,
      value:
        value.trim() === ""
          ? null
          : /^\d+$/.test(value.trim())
            ? Number(value)
            : NaN,
    };
    const message = validate(data);
    if (message) return warn(message);
    wait(true);
    try {
      await onSave(data);
    } catch (err) {
      warn(err.message);
      wait(false);
    }
  }
  return (
    <form onSubmit={submit} noValidate>
      <label>
        Date
        <input
          name="date"
          type="date"
          max={today()}
          defaultValue={initial.date}
        />
      </label>
      <label>
        Time slot
        <select name="slot" defaultValue={initial.slot}>
          {slots.map((s, i) => (
            <option key={s} value={i}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label>
        Glucose value (mg/dL)
        <input
          autoFocus
          name="value"
          placeholder="40–600"
          inputMode="numeric"
          defaultValue={initial.value}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button type="button" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button className="primary" disabled={busy}>
          {busy ? "Saving…" : "Save reading"}
        </button>
      </div>
    </form>
  );
}
export function Modal({ item, close, refresh }) {
  const ref = useRef(null);
  const [error, warn] = useState("");
  useEffect(() => {
    ref.current.showModal();
  }, []);
  async function save(data) {
    await api(
      item.id ? "readings/" + item.id : "readings",
      item.remove ? "DELETE" : item.id ? "PUT" : "POST",
      data,
    );
    refresh(data?.date);
    close();
  }
  return (
    <dialog ref={ref} aria-labelledby="dialogTitle" onCancel={close}>
      <div className="row">
        <h2 id="dialogTitle">
          {item.remove
            ? "Delete reading?"
            : item.id
              ? "Edit reading"
              : "Add reading"}
        </h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {item.remove ? (
        <>
          <p>
            Remove {item.value} mg/dL for {slots[item.slot]} on {item.date}?
            This cannot be undone.
          </p>
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            <button onClick={close}>Cancel</button>
            <button
              className="danger"
              onClick={() => save().catch((err) => warn(err.message))}
            >
              Delete
            </button>
          </div>
        </>
      ) : (
        <ReadingForm initial={item} onSave={save} onClose={close} />
      )}
    </dialog>
  );
}
