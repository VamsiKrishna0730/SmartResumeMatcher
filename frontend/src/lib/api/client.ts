import { env } from "@/lib/env";

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    request_id?: string;
    timestamp?: string;
    details?: Array<{ field?: string; message?: string; type?: string }> | null;
  };
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;
  readonly isAborted: boolean;
  readonly isTimeout: boolean;

  constructor(
    message: string,
    options: {
      status: number;
      code: string;
      requestId?: string;
      isAborted?: boolean;
      isTimeout?: boolean;
    }
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = options.status;
    this.code = options.code;
    this.requestId = options.requestId;
    this.isAborted = Boolean(options.isAborted);
    this.isTimeout = Boolean(options.isTimeout);
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
}

function buildUrl(path: string): string {
  const base = env.NEXT_PUBLIC_API_BASE_URL.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = "GET",
    body,
    headers = {},
    timeoutMs = env.NEXT_PUBLIC_REQUEST_TIMEOUT_MS,
    signal,
  } = options;

  const controller = new AbortController();
  let timedOut = false;

  const timeoutHandle = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutHandle);
      throw new ApiClientError("Request cancelled.", {
        status: 0,
        code: "request_cancelled",
        isAborted: true,
      });
    }
    signal.addEventListener("abort", forwardAbort, { once: true });
  }

  try {
    const response = await fetch(buildUrl(path), {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");
    const parsedBody = isJson ? ((await response.json()) as unknown) : null;

    if (!response.ok) {
      const apiError = (parsedBody as ApiErrorPayload | null)?.error;
      throw new ApiClientError(
        apiError?.message ?? `Request failed with status ${response.status}`,
        {
          status: response.status,
          code: apiError?.code ?? `http_${response.status}`,
          requestId: apiError?.request_id ?? response.headers.get("x-request-id") ?? undefined,
        }
      );
    }

    return parsedBody as T;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiClientError(
        timedOut ? "Request timed out while contacting backend." : "Request cancelled.",
        {
          status: 0,
          code: timedOut ? "request_timeout" : "request_cancelled",
          isAborted: !timedOut,
          isTimeout: timedOut,
        }
      );
    }
    throw new ApiClientError(
      error instanceof Error ? error.message : "Network error while contacting backend.",
      {
        status: 0,
        code: "network_error",
      }
    );
  } finally {
    clearTimeout(timeoutHandle);
    signal?.removeEventListener("abort", forwardAbort);
  }
}
