import { useMutation, useQueryClient } from "@tanstack/react-query";
import { post } from "@/react-app/api/client";
import { queryKeys } from "@/react-app/hooks/queryKeys";
import type { TaxWizardInput, TaxWizardResponse } from "@/shared/types";
import toast from "react-hot-toast";

export function useTaxWizard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: TaxWizardInput) => post<TaxWizardResponse>("/api/tax-wizard", payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(queryKeys.taxWizard(variables), data);
      localStorage.setItem("taxWizard:lastResult", JSON.stringify(data));
      localStorage.setItem("taxWizard:lastInput", JSON.stringify(variables));
      toast.success("Tax comparison ready");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to run tax wizard");
    },
  });
}
