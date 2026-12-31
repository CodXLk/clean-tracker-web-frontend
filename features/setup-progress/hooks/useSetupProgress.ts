"use client";

import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { clientApi } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { SetupProgressSchema, type SetupKind, type SetupProgress } from "@/features/setup-progress/lib/progress";

/** The setup checklist of every running site, or of every work order that isn't completed. Management only. */
export function useSetupProgress(kind: SetupKind, enabled: boolean) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["setup-progress", kind],
    enabled,
    staleTime: 0,
    queryFn: async () => z.array(SetupProgressSchema).parse((await clientApi.get(ENDPOINTS.setupProgress[kind])).data),
  });

  // The checklist draws on people, tasks, amounts and documents, so anything saved while it is shown can change it.
  useEffect(() => {
    if (!enabled) return;
    return queryClient.getMutationCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "success") {
        void queryClient.invalidateQueries({ queryKey: ["setup-progress"] });
      }
    });
  }, [enabled, queryClient]);

  const byId = useMemo(() => new Map<string, SetupProgress>((query.data ?? []).map((p) => [p.id, p])), [query.data]);
  return { list: query.data ?? [], byId };
}
