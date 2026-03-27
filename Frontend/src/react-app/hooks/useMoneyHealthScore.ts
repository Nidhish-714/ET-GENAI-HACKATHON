import { useMutation, useQueryClient } from "@tanstack/react-query";
import { post } from "@/react-app/api/client";
import { queryKeys } from "@/react-app/hooks/queryKeys";
import type { MoneyHealthScoreInput, MoneyHealthScoreResponse } from "@/shared/types";
import toast from "react-hot-toast";

export function useMoneyHealthScore() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: MoneyHealthScoreInput) => post<MoneyHealthScoreResponse>("/api/money-health-score", payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(queryKeys.healthScore(variables), data);
      localStorage.setItem("moneyHealth:lastResult", JSON.stringify(data));
      localStorage.setItem("moneyHealth:lastInput", JSON.stringify(variables));
      toast.success("Money health score updated");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to calculate money health score");
    },
  });
}
