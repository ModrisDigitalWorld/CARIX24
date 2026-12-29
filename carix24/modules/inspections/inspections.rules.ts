export const RESULTS = ["ok", "attention", "fail"] as const;
export type Result = (typeof RESULTS)[number];
/** Default checklist shown to inspectors. */
export const CHECKLIST: Record<string, string[]> = {
  Exterior: ["Body panels", "Paint finish", "Glass and lights"], Interior: ["Seats and upholstery", "Dashboard and controls", "AC and heating"],
  Engine: ["Engine condition", "Fluids and leaks", "Battery"], "Tyres and brakes": ["Tyre tread", "Brakes", "Suspension"], Electricals: ["Infotainment", "Power windows", "Warning lights"]
};
/** ok = 1, attention = 0.5, fail = 0; rounded percentage. */
export const scoreOf = (items: { result: Result }[]) => (items.length ? Math.round((items.reduce((a, i) => a + (i.result === "ok" ? 1 : i.result === "attention" ? 0.5 : 0), 0) / items.length) * 100) : 0);
export function groupBySection<T extends { section: string }>(items: T[]) { const m = new Map<string, T[]>(); for (const i of items) m.set(i.section, [...(m.get(i.section) ?? []), i]); return [...m].map(([section, items]) => ({ section, items })); }
