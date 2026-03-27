import { useMutation, useQueryClient } from "@tanstack/react-query";
import { post } from "@/react-app/api/client";
import { queryKeys } from "@/react-app/hooks/queryKeys";
import type { CouplesPlannerInput, CouplesPlannerResponse } from "@/shared/types";
import toast from "react-hot-toast";

export function useCouplesPlanner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CouplesPlannerInput) => post<CouplesPlannerResponse>("/api/couples-planner", payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(queryKeys.couplesPlanner(variables), data);
      localStorage.setItem("couples:lastResult", JSON.stringify(data));
      localStorage.setItem("couples:lastInput", JSON.stringify(variables));
      toast.success("Couples plan generated");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to generate couples plan");
    },
  });
}
