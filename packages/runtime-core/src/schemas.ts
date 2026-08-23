import { z } from "zod";

export const uuidSchema = z.string().uuid();

export const recordingEventSchema = z.object({
  sequence: z.number().int().positive(),
  // Accept UTC "Z" from clients and explicit offsets returned by Postgres.
  occurredAt: z.string().datetime({ offset: true }),
  source: z.enum(["browser-extension", "mac-app", "custom-tool"]),
  kind: z.enum(["navigate", "select", "submit", "api-result", "verification"]),
  route: z.string().max(500),
  target: z.object({
    role: z.string().max(80).optional(),
    label: z.string().max(160).optional(),
    stableId: z.string().max(160).optional(),
  }).default({}),
  fields: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
  result: z.object({
    status: z.number().int().min(100).max(599).optional(),
    entityId: z.string().max(160).optional(),
    outcome: z.enum(["success", "failure", "unknown"]).optional(),
  }).optional(),
});

export type RecordingEvent = z.infer<typeof recordingEventSchema>;

export const createRecordingSchema = z.object({
  title: z.string().min(3).max(160),
  targetOrigin: z.string().url(),
  deviceId: uuidSchema,
});

export const compileCapabilitySchema = z.object({
  recordingId: uuidSchema,
  requestedName: z.string().min(3).max(80).optional(),
});

export const accessGrantInputSchema = z.object({
  employee: z.string().min(1).max(160),
  project: z.string().min(1).max(160),
  role: z.enum(["viewer", "editor", "admin"]),
  days: z.number().int().min(1).max(365),
  justification: z.string().min(3).max(500),
});

export type AccessGrantInput = z.infer<typeof accessGrantInputSchema>;

export const previewExecutionSchema = accessGrantInputSchema.extend({
  capabilityVersionId: uuidSchema,
  deviceId: uuidSchema,
});

export const compileOutputSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(3).max(100),
  summary: z.string().min(20).max(600),
  risk: z.literal("high"),
  requiredConfirmation: z.literal(true),
  parameters: z.array(z.object({
    name: z.enum(["employee", "project", "role", "days", "justification"]),
    description: z.string().min(3).max(300),
    required: z.boolean(),
  })).length(5),
  steps: z.array(z.object({
    order: z.number().int().positive(),
    action: z.string().min(3).max(300),
    evidenceSequences: z.array(z.number().int().positive()).min(1),
  })).min(3).max(12),
  verification: z.string().min(10).max(500),
});

export type CompileOutput = z.infer<typeof compileOutputSchema>;

export const skillBundleSchema = z.object({
  schemaVersion: z.literal(1),
  capabilityId: uuidSchema,
  capabilityVersionId: uuidSchema,
  slug: z.string(),
  version: z.number().int().positive(),
  generatedAt: z.string().datetime(),
  files: z.record(z.string(), z.string()),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  signature: z.string().optional(),
});

export type SkillBundle = z.infer<typeof skillBundleSchema>;
