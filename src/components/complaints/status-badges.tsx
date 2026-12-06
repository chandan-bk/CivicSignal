import { Badge } from "@/components/ui/badge";
import { formatStatusLabel } from "@/lib/utils/cn";
import type { AiStatus, ComplaintStatus, PriorityLevel } from "@/types/civic";

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const variant =
    priority === "Critical"
      ? "critical"
      : priority === "High"
        ? "high"
        : priority === "Medium"
          ? "medium"
          : "low";
  return <Badge variant={variant}>{priority}</Badge>;
}

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const colorClass =
    status === "resolved"
      ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
      : status === "in_progress"
        ? "border-[#b9f33d]/35 bg-[#b9f33d]/10 text-[#b9f33d]"
        : status === "assigned"
          ? "border-sky-500/35 bg-sky-500/15 text-sky-300"
          : status === "under_review"
            ? "border-amber-500/35 bg-amber-500/15 text-amber-300"
            : status === "rejected"
              ? "border-red-500/35 bg-red-500/10 text-red-300"
              : "border-[#2f443b] bg-[#16221d] text-[#c7d4cd]";

  return <Badge className={colorClass}>{formatStatusLabel(status)}</Badge>;
}

export function AiStatusBadge({ aiStatus }: { aiStatus: AiStatus }) {
  if (aiStatus === "completed") {
    return <Badge variant="default">AI Triaged</Badge>;
  }
  if (aiStatus === "pending") {
    return <Badge variant="high">AI Pending</Badge>;
  }
  return <Badge variant="critical">AI Unavailable</Badge>;
}

export function DemoDataBadge() {
  return (
    <Badge
      variant="muted"
      title="Seeded demonstration record for platform evaluation"
    >
      Sample Data
    </Badge>
  );
}
