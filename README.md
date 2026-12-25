# Sweety — blood glucose tracker

A React diary with an Express API and PostgreSQL storage. Each signed-in user has four daily slots. The dashboard combines a seven-day trend with the selected day's readings. History supports filtering, editing, deletion and pagination.

Public repository: [github.com/VishnuSharma70/Sweety](https://github.com/VishnuSharma70/Sweety)

![Dashboard](screenshots/dashboard.png)

## Screen recording

<video src="./recordings/sweety-screen-recording.mp4" controls="controls" width="100%">
  [Download the running project screen recording](recordings/sweety-screen-recording.mp4)
</video>

## Quick start with Docker Desktop

Run these commands in the extracted project folder with Docker Desktop running. The app waits for PostgreSQL and creates the tables automatically.

~~~sh
docker compose up -d --build
docker compose exec app npm run seed
~~~

Open http://localhost:3000 and sign in with **demo@sweety.test** and **SweetyDemo24!** or create an account. The optional seed inserts 63 days of fictional records once, leaving the latest dinner slot free. Running it again refuses to overwrite the existing account. For a new empty diary skip the seed.

~~~sh
docker compose exec app npm test
docker compose down
~~~

The database persists in a named volume. The Compose database credentials are for local development only. Compose supplies the environment directly and needs no .env file.

## Local setup without Docker

Use Node.js 24 with npm and a running PostgreSQL server. In pgAdmin, open the Query Tool on the postgres database and execute the following once, or run it in psql as a user with database creation privileges.

~~~sql
CREATE DATABASE sweety;
~~~

In PowerShell, open the folder containing package.json and run the following.

~~~powershell
Copy-Item .env.example .env
npm ci
~~~

On macOS or Linux use `cp .env.example .env` instead. `.env.example` lists every variable needed for a local run:

| Variable | Purpose | Example value |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/sweety` |
| `PORT` | Port used by the Express server | `3000` |

Update DATABASE_URL to match your database username, password, host, port and database name. URL-encode special characters in the password. Keep `.env` private; the example values are for local development only, not production credentials. The database user must be able to create tables. Both startup and seed apply server/schema.sql automatically.

~~~sh
npm run seed
npm run build
npm start
~~~

Open http://localhost:3000. `npm start` runs the Express server and serves the built React client. For development, run `npm start` in one terminal and `npm run dev` in a second terminal. Open the Vite URL it prints; Vite proxies `/api` requests to Express. Restart Express after server edits. Rebuild with `npm run build` to serve client edits on port 3000.

## Tests

Run `npm test` with PostgreSQL available. Use a development database. The API tests create two temporary accounts and delete those accounts with their related rows during cleanup. No demo data or running HTTP server is required. The React tests run in jsdom.

- `node --test tests/api.test.js` checks registration, authentication, account isolation, invalid input, concurrent writes, edit and delete, pagination, date boundaries and rounding.
- `npx vitest run` checks the reading form with React Testing Library.

## How to try it

1. Sign in with the demo account. Choose Add beside After dinner. Enter 32 to see the validation message, then save 123.
2. Edit the saved value and check the summary. Delete the reading to return to three slots.
3. Open Reports and compare Daily, Month-to-date and Monthly. For 15 October, these cover 15 October, 1–15 October and 1–30 September respectively.
4. Try the date filter in History. Sign out and register another account to see an empty diary.

## API

All paths are under /api. Send JSON and retain the session cookie. Registration signs the new user in. Responses use an error field for validation and conflict messages.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /auth/register | name, email, password |
| POST | /auth/login | email, password |
| GET | /auth/me | Current user |
| POST | /auth/logout | Revoke session |
| GET | /readings?page=1&limit=20 | Current user's history with optional date filter, max limit 100 |
| POST | /readings | Create a reading |
| PUT | /readings/:id | Replace a reading |
| DELETE | /readings/:id | Delete a reading |
| GET | /reports/:period?date=2026-10-15 | daily, mtd, monthly or week |

Example reading body

~~~json
{"date":"2026-10-15","slot":2,"value":132}
~~~

## Notes

- Dates use the India calendar day (Asia/Kolkata). Slot IDs 0–3 mean morning fasting, after breakfast, after lunch and after dinner. Values are whole numbers from 40 to 600 mg/dL inclusive.
- shared.js contains common validation. PostgreSQL checks slot and value bounds. A unique key on user, day and slot prevents duplicates and thereby limits each day to four entries even under concurrent requests.
- Passwords use bcrypt with cost 12. A random 24-hour HttpOnly, SameSite=Strict cookie identifies a server-side session. Only its digest is stored. Queries use the session owner rather than accepting a user ID in the body.
- Reports average all individual readings and display one decimal place. The SVG trend plots daily means with gaps for missing days. The dashboard uses seven days ending on the selected date. Empty periods have count zero and null statistics.
- Optional work includes pagination, SVG charts, Docker Compose and React tests. With more time I would add per-account time zones, password recovery, login throttling and automated end-to-end tests.
- This is a local assignment demo. Use fictional data. Before handling real patient records, review privacy requirements, HTTPS, session configuration, backup policies and access auditing.

## Screenshots

[Login](screenshots/login.png) · [Mobile](screenshots/mobile.png) · [Monthly report](screenshots/monthly.png) · [History](screenshots/history.png) · [Validation](screenshots/validation.png)
