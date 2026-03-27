import { useQuery } from "@tanstack/react-query";
import { get } from "@/react-app/api/client";

interface HealthResponse {
  status: string;
  service: string;
}

interface ToolsResponse {
  tools: Array<{ name: string; description: string }>;
}

export function useBackendHealth() {
  return useQuery({
    queryKey: ["backend-health"],
    queryFn: () => get<HealthResponse>("/health"),
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
}

export function useBackendTools() {
  return useQuery({
    queryKey: ["backend-tools"],
    queryFn: () => get<ToolsResponse>("/api/tools"),
    staleTime: 5 * 60_000,
  });
}
