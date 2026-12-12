import { describe, expect, it } from "vitest";
import { OrderStatus } from "../../src/common/constants/enums.ts";
import { AppError } from "../../src/common/errors/app-error.ts";
import {
  calculateDepositMinor,
  fromMinorUnits,
  getCurrencyExponent,
  toMinorUnits,
} from "../../src/common/utils/currency.ts";
import { assertValidOrderTransition } from "../../src/modules/orders/order-state-machine.ts";

describe("Currency minor-unit helpers", () => {
  it("handles 2-decimal, 0-decimal (JPY), and 3-decimal (KWD) currencies accurately", () => {
    expect(getCurrencyExponent("USD")).toBe(2);
    expect(getCurrencyExponent("JPY")).toBe(0);
    expect(getCurrencyExponent("KWD")).toBe(3);

    expect(toMinorUnits(199.95, "USD")).toBe(19995);
    expect(toMinorUnits(15000, "JPY")).toBe(15000);
    expect(toMinorUnits(12.345, "KWD")).toBe(12345);

    expect(fromMinorUnits(19995, "USD")).toBe(199.95);
    expect(fromMinorUnits(15000, "JPY")).toBe(15000);
  });

  it("calculates server-side deposit minor units and rejects invalid inputs", () => {
    expect(calculateDepositMinor(100000, 30)).toBe(30000);
    expect(() => calculateDepositMinor(0, 30)).toThrow(AppError);
    expect(() => calculateDepositMinor(10000, 0)).toThrow(AppError);
  });
});

describe("Order state machine", () => {
  it("blocks AWAITING_DEPOSIT -> CONFIRMED when deposit is not paid", () => {
    expect(() =>
      assertValidOrderTransition({
        from: OrderStatus.AWAITING_DEPOSIT,
        to: OrderStatus.CONFIRMED,
        depositPaid: false,
        amountPaidMinor: 0,
        totalMinor: 100000,
      }),
    ).toThrow(/CONFIRMED before deposit/);
  });

  it("allows AWAITING_DEPOSIT -> CONFIRMED when deposit is paid", () => {
    expect(() =>
      assertValidOrderTransition({
        from: OrderStatus.AWAITING_DEPOSIT,
        to: OrderStatus.CONFIRMED,
        depositPaid: true,
        amountPaidMinor: 30000,
        totalMinor: 100000,
      }),
    ).not.toThrow();
  });

  it("blocks READY_TO_SHIP until full order balance is paid", () => {
    expect(() =>
      assertValidOrderTransition({
        from: OrderStatus.AWAITING_FINAL_PAYMENT,
        to: OrderStatus.READY_TO_SHIP,
        depositPaid: true,
        amountPaidMinor: 30000,
        totalMinor: 100000,
      }),
    ).toThrow(/full balance is paid/);

    expect(() =>
      assertValidOrderTransition({
        from: OrderStatus.AWAITING_FINAL_PAYMENT,
        to: OrderStatus.READY_TO_SHIP,
        depositPaid: true,
        amountPaidMinor: 100000,
        totalMinor: 100000,
      }),
    ).not.toThrow();
  });

  it("rejects illegal backward or skipped state jumps", () => {
    expect(() =>
      assertValidOrderTransition({
        from: OrderStatus.AWAITING_DEPOSIT,
        to: OrderStatus.SHIPPED,
        depositPaid: true,
        amountPaidMinor: 100000,
        totalMinor: 100000,
      }),
    ).toThrow(/Invalid order state transition/);
  });
});
