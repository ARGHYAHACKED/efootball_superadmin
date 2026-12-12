"use client";

import { Wrench } from "lucide-react";
import { useApi } from "@/lib/hooks";

/** Site-wide notice while a super admin has maintenance mode on (writes are blocked server-side for non-staff). */
export function MaintenanceBanner() {
  const s = useApi<{ maintenanceMode: boolean; maintenanceMessage?: string }>("/settings/public");
  if (!s.data?.maintenanceMode) return null;
  return (
    <div role="status" className="flex items-center justify-center gap-2 border-b border-warning/40 bg-warning/10 px-4 py-2 text-center text-sm text-warning">
      <Wrench className="size-4 shrink-0" aria-hidden />
      <span>{s.data.maintenanceMessage || "KickOff Arena is under maintenance. You can browse, but changes are paused for now."}</span>
    </div>
  );
}
