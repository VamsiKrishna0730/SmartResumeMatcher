import { apiRequest } from "@/lib/api/client";
import { env } from "@/lib/env";

export type ServiceState = "healthy" | "configured" | "unconfigured" | "unavailable";

export interface ComponentHealth {
  status: ServiceState;
  checked: boolean;
  detail: string;
}

export interface BackendHealthResponse {
  status: "ok" | "degraded";
  service: string;
  environment: string;
  version: string;
  timestamp: string;
  request_id: string;
  services: Record<string, ComponentHealth>;
  ai_providers: Record<string, ComponentHealth>;
}

export async function fetchBackendHealth(signal?: AbortSignal): Promise<BackendHealthResponse> {
  return apiRequest<BackendHealthResponse>(`/api/${env.NEXT_PUBLIC_API_VERSION}/health`, {
    signal,
  });
}
