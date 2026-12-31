import { describe, expect, it } from "vitest";

import { EMPTY_PAYOUT, payoutProblems } from "@/lib/payout";

const good = {
  holder: "Dev Sharma", account: "123456789012", accountAgain: "123456789012",
  ifsc: "SBIN0001234", pan: "ABCPE1234F", aadhaar: "4321",
};

describe("payout details", () => {
  it("needs every detail", () => {
    expect(payoutProblems(good)).toEqual({});
    // Two empty account numbers do match.
    expect(Object.keys(payoutProblems(EMPTY_PAYOUT))).toEqual(["holder", "account", "ifsc", "pan", "aadhaar"]);
  });

  it.each([
    ["account", "12345678"], ["accountAgain", "123456789013"], ["ifsc", "SBIN1001234"],
    ["ifsc", "SBIN000123"], ["pan", "ABCP11234F"], ["aadhaar", "123"], ["holder", " a "],
  ])("refuses a wrong %s: %s", (field, value) => {
    expect(payoutProblems({ ...good, [field]: value })).toHaveProperty(field);
  });
});
