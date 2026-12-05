export function getUserTimeZone(): { id: string; shortLabel: string } {
  const id = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: id,
    timeZoneName: "short",
  }).formatToParts(new Date());
  const short = parts.find((p) => p.type === "timeZoneName")?.value || id;
  return { id, shortLabel: `${id.replace(/_/g, " ")} (${short})` };
}

/**
 * Normalizes slot start/end strings into valid ISO Date objects.
 * Supports full ISO timestamps ("2026-12-10T09:00:00Z") or HH:mm fallback with dateStr.
 */
export function parseSlotDateTime(slotValue: string, dateStr: string): Date {
  if (slotValue.includes("T")) {
    return new Date(slotValue);
  }
  // Fallback if API ever returns "09:00" or "09:00:00"
  return new Date(`${dateStr}T${slotValue}`);
}

export function formatSlotTime(
  slotValue: string,
  dateStr: string,
  timeZone?: string
): string {
  const date = parseSlotDateTime(slotValue, dateStr);
  if (Number.isNaN(date.getTime())) return slotValue;
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone,
  }).format(date);
}

export function formatSlotWithTimeZone(
  isoDateTime: string,
  timeZone?: string
): string {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return isoDateTime;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone,
  }).format(date);
}

export function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

export function getMonthLabel(year: number, month: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function getLeadingEmptyDays(year: number, month: number): number {
  // 0 = Sunday .. 6 = Saturday
  return new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}