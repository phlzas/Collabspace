import {
  format as formatDateFns,
  formatDistanceToNowStrict,
  isBefore,
  parseISO,
} from "date-fns";

export function toDate(value: string | Date): Date {
  return value instanceof Date ? value : parseISO(value);
}

export function formatDate(value: string | Date, pattern = "MMM d, yyyy"): string {
  return formatDateFns(toDate(value), pattern);
}

export function formatDateTime(value: string | Date): string {
  return formatDateFns(toDate(value), "MMM d, yyyy 'at' h:mm a");
}

export function formatTime(value: string | Date): string {
  return formatDateFns(toDate(value), "h:mm a");
}

export function timeAgo(value: string | Date): string {
  return `${formatDistanceToNowStrict(toDate(value))} ago`;
}

export function isOverdue(value: string | Date, reference: Date = new Date()): boolean {
  return isBefore(toDate(value), reference);
}
