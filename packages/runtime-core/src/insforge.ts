import { createAdminClient, createClient } from "@insforge/sdk";
import type { RuntimeConfig } from "./config";

export function createRuntimeAdmin(config: RuntimeConfig) {
  return createAdminClient({
    baseUrl: config.INSFORGE_BASE_URL,
    apiKey: config.INSFORGE_API_KEY,
  });
}

export function createRuntimeUser(config: RuntimeConfig, accessToken: string) {
  return createClient({
    baseUrl: config.INSFORGE_BASE_URL,
    anonKey: config.INSFORGE_ANON_KEY,
    accessToken,
  });
}

export function createRuntimeAuth(config: RuntimeConfig) {
  return createClient({
    baseUrl: config.INSFORGE_BASE_URL,
    anonKey: config.INSFORGE_ANON_KEY,
    isServerMode: true,
  });
}

export function assertData<T>(result: { data: T | null; error: unknown }): T {
  if (result.error || result.data === null) {
    const message = typeof result.error === "object" && result.error && "message" in result.error
      ? String((result.error as { message: unknown }).message)
      : "InsForge operation failed";
    throw new Error(message);
  }
  return result.data;
}
