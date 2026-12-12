import { AppError } from "../errors/app-error.ts";

// ISO 4217 currency minor-unit exponents (zero-decimal and three-decimal currencies handled explicitly)
const CURRENCY_EXPONENTS: Record<string, number> = {
  BIF: 0,
  CLP: 0,
  DJF: 0,
  GNF: 0,
  JPY: 0,
  KMF: 0,
  KRW: 0,
  MGA: 0,
  PYG: 0,
  RWF: 0,
  UGX: 0,
  VND: 0,
  VUV: 0,
  XAF: 0,
  XOF: 0,
  XPF: 0,
  BHD: 3,
  IQD: 3,
  JOD: 3,
  KWD: 3,
  LYD: 3,
  OMR: 3,
  TND: 3,
};

export function normalizeCurrency(currency: string): string {
  const code = currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) {
    throw AppError.badRequest(`Invalid ISO 4217 currency code: ${currency}`);
  }
  return code;
}

export function getCurrencyExponent(currency: string): number {
  const code = normalizeCurrency(currency);
  return CURRENCY_EXPONENTS[code] ?? 2;
}

export function toMinorUnits(majorAmount: number, currency: string): number {
  const exponent = getCurrencyExponent(currency);
  const factor = 10 ** exponent;
  return Math.round(majorAmount * factor);
}

export function fromMinorUnits(minorAmount: number, currency: string): number {
  const exponent = getCurrencyExponent(currency);
  const factor = 10 ** exponent;
  return minorAmount / factor;
}

export function formatMinorUnits(minorAmount: number, currency: string): string {
  const code = normalizeCurrency(currency);
  const exponent = getCurrencyExponent(code);
  const major = fromMinorUnits(minorAmount, code);
  return `${code} ${major.toFixed(exponent)}`;
}

export function calculateDepositMinor(totalMinor: number, depositPercent: number): number {
  if (!Number.isInteger(totalMinor) || totalMinor <= 0) {
    throw AppError.badRequest("Order total must be a positive integer in minor units");
  }
  if (depositPercent <= 0 || depositPercent > 100) {
    throw AppError.badRequest("Deposit percent must be between 1 and 100");
  }
  return Math.round((totalMinor * depositPercent) / 100);
}
