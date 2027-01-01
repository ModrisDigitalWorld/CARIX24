const tone: Record<string, string> = {
  published: "bg-green-100 text-green-800", verified: "bg-green-100 text-green-800", active: "bg-green-100 text-green-800", completed: "bg-green-100 text-green-800", confirmed: "bg-green-100 text-green-800", resolved: "bg-green-100 text-green-800",
  pending: "bg-amber-100 text-amber-800", under_review: "bg-amber-100 text-amber-800", requested: "bg-amber-100 text-amber-800", new: "bg-amber-100 text-amber-800", unverified: "bg-amber-100 text-amber-800",
  rejected: "bg-red-100 text-red-800", suspended: "bg-red-100 text-red-800", cancelled: "bg-red-100 text-red-800"
};
export default function StatusBadge({ value }: { value: string }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${tone[value] ?? "bg-slate-200 text-slate-700"}`}>{String(value).replace(/_/g, " ")}</span>;
}
