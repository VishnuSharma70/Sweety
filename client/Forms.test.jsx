// @vitest-environment jsdom
import React from "react";
import { afterEach, test, expect, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { ReadingForm } from "./Forms";
afterEach(cleanup);
function enter(value) {
  const save = vi.fn();
  render(
    <ReadingForm initial={{ date: "2020-01-01", slot: 1 }} onSave={save} />,
  );
  fireEvent.change(screen.getByLabelText(/Glucose value/), {
    target: { value },
  });
  fireEvent.click(screen.getByText("Save reading"));
  return save;
}
test.each(["", "23", "601", "119.7"])('reject invalid value "%s"', (value) => {
  expect(enter(value)).not.toHaveBeenCalled();
  expect(screen.getByRole("alert").textContent).toMatch(
    value ? "whole number" : "enter a glucose value",
  );
});
test("submit numeric fields and date", () => {
  expect(enter("108")).toHaveBeenCalledWith({
    date: "2020-01-01",
    slot: 1,
    value: 108,
  });
});
