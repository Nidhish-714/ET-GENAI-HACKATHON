import { useMutation, useQueryClient } from "@tanstack/react-query";
import { post } from "@/react-app/api/client";
import { queryKeys } from "@/react-app/hooks/queryKeys";
import type { LifeEventAdvisorInput, LifeEventAdvisorResponse } from "@/shared/types";
import toast from "react-hot-toast";

export function useLifeEventAdvisor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LifeEventAdvisorInput) => post<LifeEventAdvisorResponse>("/api/life-event-advisor", payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(queryKeys.lifeEvents(variables), data);
      localStorage.setItem("lifeEvent:lastResult", JSON.stringify(data));
      localStorage.setItem("lifeEvent:lastInput", JSON.stringify(variables));
      toast.success("Life event plan ready");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to generate life event plan");
    },
  });
}
