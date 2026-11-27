import { STATUS_LABEL, type Status } from "@/data/apartments";

export const STATUS_STYLE: Record<Status, { dot: string; badge: string; cell: string }> = {
  lire: {
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
    cell: "bg-emerald-500/85 hover:bg-emerald-400 text-white",
  },
  rezervuar: {
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-800 ring-amber-600/20",
    cell: "bg-amber-400/90 hover:bg-amber-300 text-amber-950",
  },
  shitur: {
    dot: "bg-rose-500",
    badge: "bg-rose-50 text-rose-800 ring-rose-600/20",
    cell: "bg-rose-500/80 hover:bg-rose-400 text-white",
  },
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[status].badge}`}
    >
      <span className={`size-1.5 rounded-full ${STATUS_STYLE[status].dot}`} />
      {STATUS_LABEL[status]}
    </span>
  );
}
