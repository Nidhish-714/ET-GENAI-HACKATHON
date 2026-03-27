import { useMutation, useQueryClient } from "@tanstack/react-query";
import { post } from "@/react-app/api/client";
import { queryKeys } from "@/react-app/hooks/queryKeys";
import type { FirePlannerInput, FirePlannerResponse } from "@/shared/types";
import toast from "react-hot-toast";

export function useFirePlanner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: FirePlannerInput) => post<FirePlannerResponse>("/api/fire-planner", payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(queryKeys.firePlanner(variables), data);
      localStorage.setItem("firePlanner:lastResult", JSON.stringify(data));
      localStorage.setItem("firePlanner:lastInput", JSON.stringify(variables));
      toast.success("FIRE plan ready");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to generate FIRE plan");
    },
  });
}
