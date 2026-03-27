import { useMutation, useQueryClient } from "@tanstack/react-query";
import { post } from "@/react-app/api/client";
import { queryKeys } from "@/react-app/hooks/queryKeys";
import type { MFXrayInput, MFXrayResponse } from "@/shared/types";
import toast from "react-hot-toast";

export function useMFXray() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: MFXrayInput) => post<MFXrayResponse>("/api/mf-portfolio-xray", payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(queryKeys.mfXray(variables), data);
      localStorage.setItem("mfXray:lastResult", JSON.stringify(data));
      localStorage.setItem("mfXray:lastInput", JSON.stringify(variables));
      toast.success("Portfolio X-Ray complete");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to analyze portfolio");
    },
  });
}
