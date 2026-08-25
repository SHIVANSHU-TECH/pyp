import { fromZonedTime, toZonedTime, formatInTimeZone } from "date-fns-tz";
import { DEFAULT_TIMEZONE } from "@/lib/constants";

export function defaultTimezone(): string {
  return DEFAULT_TIMEZONE;
}

export function zonedDateTime(date: Date, timeHHmm: string, timeZone: string): Date {
  const [hours, minutes] = timeHHmm.split(":").map((part) => Number.parseInt(part, 10));
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const naive = `${y}-${m}-${d}T${hh}:${mm}:00`;
  return fromZonedTime(naive, timeZone);
}

export function formatInZone(
  date: Date | string,
  pattern: string,
  timeZone = DEFAULT_TIMEZONE,
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return formatInTimeZone(d, timeZone, pattern);
}

export function calendarDateInZone(date: Date, timeZone = DEFAULT_TIMEZONE): string {
  return formatInTimeZone(date, timeZone, "yyyy-MM-dd");
}

export function nowInZone(timeZone = DEFAULT_TIMEZONE): Date {
  return toZonedTime(new Date(), timeZone);
}

export function timezoneLabel(timeZone = DEFAULT_TIMEZONE): string {
  try {
    const parts = new Intl.DateTimeFormat("en-IN", {
      timeZone,
      timeZoneName: "shortOffset",
    }).formatToParts(new Date());
    const tz = parts.find((p) => p.type === "timeZoneName")?.value ?? "";
    return `${timeZone} (${tz})`;
  } catch {
    return timeZone;
  }
}
