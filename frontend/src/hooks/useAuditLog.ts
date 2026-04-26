"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { AuditLogRecord } from "@/types/entities";

export function useAuditLog() {
  return useQuery({
    queryKey: qk.auditLog(),
    queryFn: async () => (await fetcher<AuditLogRecord[]>("/audit-log")).data,
  });
}
