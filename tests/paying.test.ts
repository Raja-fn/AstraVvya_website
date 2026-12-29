import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { addressLine, addressPhone, checkAddress } from "@/lib/addresses";
import { formatBookingTime } from "@/lib/dates";
import { bookingFromRow, bookingProblem, indiaTime, orderFromRow } from "@/lib/orders";
import { checkoutFromJson, indianMobile, isPaidStatus, waitUntil } from "@/lib/payments";
import { cartLines, deliveryFee, productFromRow, subtotalOf } from "@/lib/store";

describe("payments", () => {
  it("only trusts the server's status", () => {
    expect(["paid", "shipped", "confirmed", "used"].every(isPaidStatus)).toBe(true);
    expect(["created", "failed", "cancelled", undefined, null, true].some(isPaidStatus)).toBe(false);
  });
  it("treats anything but Razorpay as a gateway it can't open", () => {
    const reply = { gateway: "razorpay", order_id: "order_1", key_id: "k", amount_paise: 5 };
    expect(checkoutFromJson(reply)).toMatchObject({ gateway: "razorpay", keyId: "k", amountPaise: 5 });
    expect(checkoutFromJson({ ...reply, gateway: undefined }).gateway).toBe("cashfree");
  });
  it("reads Indian mobile numbers", () => {
    for (const ok of ["9876543210", "+91 98765 43210", "09876543210", "919876543210"]) {
      expect(indianMobile(ok)).toBe("9876543210");
    }
    for (const bad of ["12345", "1234567890", "+1 4155550100", ""]) expect(indianMobile(bad)).toBeNull();
  });

  describe("waiting for the server", () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());
    it("keeps asking through errors until it's paid", async () => {
      const check = vi.fn<() => Promise<boolean>>()
        .mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(false).mockResolvedValue(true);
      const done = waitUntil(check);
      await vi.advanceTimersByTimeAsync(4_000);
      expect(await done).toBe(true);
      expect(check).toHaveBeenCalledTimes(3);
    });
    it("gives up after a minute", async () => {
      const check = vi.fn(async () => false);
      const done = waitUntil(check);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(await done).toBe(false);
      expect(check).toHaveBeenCalledTimes(31);
    });
  });
});

describe("cart totals", () => {
  const p = (id: string, price_paise: number, stock: number | null = null) =>
    productFromRow({ id, name: id, price_paise, stock });
  const lines = cartLines([p("a", 10000), p("b", 5000, 1), p("c", 700, 0)], { a: 2, b: 3, c: 1, gone: 4 });
  it("uses today's products and stock", () => {
    expect(lines.map((l) => [l.p.id, l.quantity])).toEqual([["a", 2], ["b", 1], ["c", 0]]);
    expect(subtotalOf(lines)).toBe(25000);
  });
  it("adds delivery below the free amount", () => {
    const rule = { feePaise: 4900, freeFromPaise: 49900 };
    expect([49899, 49900].map((s) => deliveryFee(rule, s))).toEqual([4900, 0]);
  });
});

describe("addresses", () => {
  const a = { name: "Asha", phone: "098765 43210", line1: "12 MG Road", line2: "", city: "Pune", state: "Maharashtra", pincode: "411001" };
  it("checks like the app", () => {
    expect(checkAddress(a)).toEqual({});
    expect(checkAddress({ ...a, name: " ", phone: "12345", pincode: "011001" })).toEqual({
      name: "addressRequired", phone: "addressBadPhone", pincode: "addressBadPincode",
    });
    expect([a.phone, "+1 415 555 0100"].map(addressPhone)).toEqual(["+919876543210", "+14155550100"]);
    expect(addressLine(a)).toBe("12 MG Road, Pune, Maharashtra 411001");
    expect(addressLine({ ...a, line2: "Camp" })).toBe("12 MG Road, Camp, Pune, Maharashtra 411001");
  });
});

describe("pooja bookings", () => {
  const now = Date.parse("2027-01-10T04:30:00Z"); // 10:00 AM in India
  const form = { date: "2027-01-10", time: "13:00", name: "Asha", phone: "9876543210" };
  const problem = (o: Partial<typeof form>, address = false) => bookingProblem({ ...form, ...o }, address, now);
  it("reads the time as India time, wherever the browser is", () => {
    expect(indiaTime("2027-01-10", "06:30")?.toISOString()).toBe("2027-01-10T01:00:00.000Z");
    expect(indiaTime("", "06:30")).toBeNull();
    expect(formatBookingTime("2027-01-10T01:00:00Z", "en")).toBe("Sun, 10 Jan 2027, 6:30 AM");
  });
  it("finds the first problem", () => {
    expect(problem({})).toBeNull();
    expect(problem({ time: "12:59" })).toBe("poojaNeedTime");
    expect(problem({ time: "" })).toBe("poojaNeedTime");
    expect(problem({ date: "2027-07-10" })).toBe("poojaNeedTime"); // over 180 days
    expect(problem({ name: "A" })).toBe("poojaNeedName");
    expect(problem({ phone: "98765" })).toBe("poojaNeedPhone");
    expect(problem({}, true)).toBe("poojaNeedAddress");
  });
  it("only links to web pages", () => {
    const row = { id: "1", title: "x", price_paise: 1, address: { line1: "12 MG Road", line2: null, city: "Pune" } };
    expect(bookingFromRow({ ...row, proof_url: "https://x.test/a" })).toMatchObject({ proofUrl: "https://x.test/a", address: "12 MG Road, Pune" });
    expect(bookingFromRow({ ...row, proof_url: "javascript:alert(1)" }).proofUrl).toBeNull();
    expect(orderFromRow({ id: "1", tracking_url: "data:text/html,x" }).trackingUrl).toBeNull();
  });
});
