export type PortfolioActivityType = "cash_credit" | "cash_debit" | "position_snapshot";

export interface PortfolioActivity {
  eventId: string;
  portfolioId: string;
  activityType: PortfolioActivityType;
  effectiveDate: string;
  currency: string;
  amountMinor: number;
}

export interface AcceptedRow {
  row: number;
  activity: PortfolioActivity;
}

export interface RejectedRow {
  row: number;
  errors: string[];
}

export interface BatchValidation {
  accepted: AcceptedRow[];
  rejected: RejectedRow[];
}

const ACTIVITY_TYPES = new Set<PortfolioActivityType>(["cash_credit", "cash_debit", "position_snapshot"]);
const CURRENCY = /^[A-Z]{3}$/;
const FIELDS = ["activityType", "amountMinor", "currency", "effectiveDate", "eventId", "portfolioId"];
const MAX_ROWS = 10_000;

export function validateActivityBatch(input: unknown): BatchValidation {
  if (!Array.isArray(input)) throw new TypeError("batch must be an array of activity rows");
  if (input.length > MAX_ROWS) throw new RangeError(`batch cannot exceed ${MAX_ROWS} rows`);

  const accepted: AcceptedRow[] = [];
  const rejected: RejectedRow[] = [];
  const seenEventIds = new Set<string>();

  for (let index = 0; index < input.length; index += 1) {
    const value: unknown = input[index];
    const row = index + 1;
    const errors: string[] = [];
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      rejected.push({ row, errors: ["row must be an object"] });
      continue;
    }

    const record = value as Record<string, unknown>;
    if (Object.keys(record).sort().join(",") !== FIELDS.join(",")) {
      errors.push("row must contain exactly the documented activity fields");
    }
    const eventId = typeof record.eventId === "string" ? record.eventId.trim() : "";
    const portfolioId = typeof record.portfolioId === "string" ? record.portfolioId.trim() : "";
    const activityType = record.activityType;
    const effectiveDate = record.effectiveDate;
    const currency = record.currency;
    const amountMinor = record.amountMinor;

    if (!eventId || eventId.length > 100) errors.push("eventId must be 1-100 characters");
    if (!portfolioId || portfolioId.length > 100) errors.push("portfolioId must be 1-100 characters");
    if (typeof activityType !== "string" || !ACTIVITY_TYPES.has(activityType as PortfolioActivityType)) {
      errors.push("activityType is unsupported");
    }
    if (typeof effectiveDate !== "string" || !isIsoCalendarDate(effectiveDate)) {
      errors.push("effectiveDate must be a valid YYYY-MM-DD date");
    }
    if (typeof currency !== "string" || !CURRENCY.test(currency)) {
      errors.push("currency must be three uppercase letters");
    }
    if (!Number.isSafeInteger(amountMinor) || (amountMinor as number) < 0) {
      errors.push("amountMinor must be a non-negative safe integer");
    }
    if (eventId && seenEventIds.has(eventId)) errors.push("eventId is duplicated in this batch");
    if (errors.length > 0) {
      rejected.push({ row, errors });
      continue;
    }

    seenEventIds.add(eventId);
    accepted.push({
      row,
      activity: {
        eventId,
        portfolioId,
        activityType: activityType as PortfolioActivityType,
        effectiveDate: effectiveDate as string,
        currency: currency as string,
        amountMinor: amountMinor as number
      }
    });
  }

  return { accepted, rejected };
}

function isIsoCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const candidate = new Date(0);
  candidate.setUTCFullYear(year, month - 1, day);
  candidate.setUTCHours(0, 0, 0, 0);
  return candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day;
}
