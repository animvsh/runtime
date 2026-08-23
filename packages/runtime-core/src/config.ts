import { z } from "zod";

const envSchema = z.object({
  INSFORGE_BASE_URL: z.string().url(),
  INSFORGE_ANON_KEY: z.string().min(1),
  INSFORGE_API_KEY: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-5.6-luna"),
  RUNTIME_PUBLIC_URL: z.string().url().default("http://localhost:8787"),
  TBONE_PUBLIC_URL: z.string().url().default("http://localhost:8788"),
  DEMO_ORG_SLUG: z.string().default("tbone-solutions"),
  CAPABILITY_SIGNING_PRIVATE_JWK: z.string().optional(),
  CAPABILITY_SIGNING_PUBLIC_JWK: z.string().optional(),
});

export type RuntimeConfig = z.infer<typeof envSchema>;

let cachedConfig: RuntimeConfig | undefined;

export function getConfig(env: Record<string, string | undefined> = process.env): RuntimeConfig {
  if (!cachedConfig || env !== process.env) {
    cachedConfig = envSchema.parse(env);
  }
  return cachedConfig;
}

export function clearConfigCache(): void {
  cachedConfig = undefined;
}
