import { describe, expect, it } from "vitest";

import {
  birthFormOf,
  birthProfileFromRow,
  checkBirthForm,
  emptyBirthForm,
  placeFromRow,
} from "@/lib/birth-profiles";
import { formatPhone, normalizePhone } from "@/lib/phone";

describe("phone numbers", () => {
  it.each([
    ["98765 43210", "+919876543210"],
    ["09876543210", "+919876543210"],
    ["919876543210", "+919876543210"],
    ["+91 (987) 654-3210", "+919876543210"],
    ["+1 415 555 2671", "+14155552671"],
    ["12345", null],
    ["5876543210", null],
    ["+9112345", null],
  ])("%s", (input, out) => expect(normalizePhone(input)).toBe(out));
  it("shows them spaced", () => {
    expect(formatPhone("919876543210")).toBe("+91 98765 43210");
    expect(formatPhone("14155552671")).toBe("+14155552671");
  });
});

describe("birth details", () => {
  const today = "2026-12-29";
  const place = placeFromRow({ name: "Delhi", admin1: "Delhi", country: "India", lat: "28.6", lng: "77.2", tz: "Asia/Kolkata" });
  const ok = { name: " Priya ", gender: "female" as const, dob: "1995-03-21", tob: "10:30", tobUnknown: false, place };

  it("names places once", () => {
    expect(place).toMatchObject({ label: "Delhi, India", lat: 28.6 });
  });
  it("asks for everything", () => {
    expect(checkBirthForm(emptyBirthForm, today).errors).toEqual({
      name: "msgEnterName",
      gender: "msgChooseOption",
      dob: "msgChooseDob",
      tob: "msgChooseTob",
      place: "msgChoosePlace",
    });
  });
  it("accepts complete details, with or without a time", () => {
    expect(checkBirthForm(ok, today)).toEqual({
      details: { name: "Priya", gender: "female", dob: "1995-03-21", tob: "10:30", place },
    });
    expect(checkBirthForm({ ...ok, tobUnknown: true }, today)).toMatchObject({ details: { tob: null } });
  });
  it("refuses future dates and long names", () => {
    expect(checkBirthForm({ ...ok, dob: "2026-12-30" }, today).errors).toEqual({ dob: "msgChooseDob" });
    expect(checkBirthForm({ ...ok, name: "x".repeat(81) }, today).errors).toEqual({ name: "msgNameTooLong" });
  });
  it("fills the form from a saved person", () => {
    const p = birthProfileFromRow({ id: "1", name: "A", gender: "male", dob: "1990-01-02", tob: "04:05:00", place_name: "Pune, India", lat: 1, lng: 2, tz: "Asia/Kolkata", is_primary: true });
    expect(birthFormOf(p)).toMatchObject({ tob: "04:05", tobUnknown: false, place: { label: "Pune, India" } });
  });
});
