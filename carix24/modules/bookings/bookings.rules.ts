export const SLOTS = [10, 12, 14, 16, 18] as const; // two-hour windows starting at these India Standard Time hours
export const slotLabel = (h: number) => `${h}:00 – ${h + 2}:00`;
/** Builds the preferred time in IST. Throws Error with a user-facing message when the slot is not bookable. */
export function buildSlot(date: string, hour: number, now = new Date()): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !(SLOTS as readonly number[]).includes(hour)) throw new Error("Choose a valid date and time slot");
  const d = new Date(`${date}T${String(hour).padStart(2, "0")}:00:00+05:30`);
  if (Number.isNaN(d.getTime())) throw new Error("Choose a valid date");
  if (d.getTime() < now.getTime() + 3 * 3600_000) throw new Error("Choose a slot at least 3 hours from now");
  if (d.getTime() > now.getTime() + 60 * 86400_000) throw new Error("Choose a date within the next 60 days");
  return d;
}

export type BookingStatus = "requested" | "confirmed" | "rescheduled" | "cancelled" | "completed";
export const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = { requested: ["confirmed", "rescheduled", "cancelled"], confirmed: ["completed", "rescheduled", "cancelled"], rescheduled: ["confirmed", "completed", "cancelled"], cancelled: [], completed: [] };
export const canMoveBooking = (from: BookingStatus, to: BookingStatus) => BOOKING_TRANSITIONS[from]?.includes(to) ?? false;
