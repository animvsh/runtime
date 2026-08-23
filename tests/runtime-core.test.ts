import { describe, expect, test } from "bun:test";
import {
  buildSkillBundle,
  decryptSession,
  deterministicCompile,
  encryptSession,
  recordingEventSchema,
} from "@runtime/core";

const events = [
  { sequence: 1, occurredAt: "2026-08-23T18:00:00.000Z", source: "custom-tool", kind: "navigate", route: "/", target: {}, fields: { page: "grant-project-access" } },
  { sequence: 2, occurredAt: "2026-08-23T18:00:02.000Z", source: "custom-tool", kind: "select", route: "/", target: {}, fields: { field: "employee", value: "Maya Chen" } },
  { sequence: 3, occurredAt: "2026-08-23T18:00:04.000Z", source: "custom-tool", kind: "submit", route: "/", target: {}, fields: { employee: "Maya Chen", project: "Project Atlas", role: "editor", days: 30, justification: "Customer project collaboration" } },
  { sequence: 4, occurredAt: "2026-08-23T18:00:05.000Z", source: "custom-tool", kind: "api-result", route: "/", target: {}, fields: {}, result: { status: 201, entityId: "grant-1", outcome: "success" } },
  { sequence: 5, occurredAt: "2026-08-23T18:00:06.000Z", source: "custom-tool", kind: "verification", route: "/", target: {}, fields: { employee: "Maya Chen", project: "Project Atlas", role: "editor" }, result: { status: 200, entityId: "grant-1", outcome: "success" } },
].map((event) => recordingEventSchema.parse(event));

describe("Runtime capability compiler", () => {
  test("emits a bounded, confirmation-gated T-Bone capability", () => {
    const output = deterministicCompile(events);
    expect(output.slug).toBe("tbone-grant-project-access");
    expect(output.risk).toBe("high");
    expect(output.requiredConfirmation).toBe(true);
    expect(output.steps.every((step) => step.evidenceSequences.length > 0)).toBe(true);
    expect(output.steps.at(-1)?.action).toContain("verify");
  });

  test("builds a stable Codex skill bundle with the required approval contract", async () => {
    const output = deterministicCompile(events);
    const bundle = await buildSkillBundle({
      capabilityId: "11111111-1111-4111-8111-111111111111",
      capabilityVersionId: "22222222-2222-4222-8222-222222222222",
      version: 1,
      output,
    });
    expect(bundle.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(bundle.files["SKILL.md"]).toContain("--dry-run");
    expect(bundle.files["SKILL.md"]).toContain("--execution-id");
    expect(bundle.files["SKILL.md"]).toContain("--confirm");
    expect(bundle.files["SKILL.md"]).not.toContain("password");
  });
});

describe("Runtime browser session", () => {
  test("round-trips through authenticated encryption", async () => {
    const secret = "this-is-a-demo-secret-with-at-least-thirty-two-bytes";
    const encoded = await encryptSession({ accessToken: "token", expiresAt: Date.now() + 60_000 }, secret);
    expect(encoded).not.toContain("token");
    expect((await decryptSession(encoded, secret)).accessToken).toBe("token");
    await expect(decryptSession(encoded, secret + "-wrong")).rejects.toThrow();
  });
});
