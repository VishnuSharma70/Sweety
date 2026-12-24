export const slots = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];
// Use the same calendar day on the server and in the browser.
export function today() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
}
export function dateError(date) {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    date < "0002-01-01" ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    return "Choose a valid date.";
  if (date > today()) return "Date cannot be in the future.";
}
export function validate({ date, slot, value }) {
  if (value == null || value === "") return "Please enter a glucose value.";
  if (!Number.isInteger(value) || value < 40 || value > 600)
    return "Value must be a whole number between 40 and 600 mg/dL.";
  if (!Number.isInteger(slot) || !slots[slot]) return "Choose a time slot.";
  return dateError(date);
}
