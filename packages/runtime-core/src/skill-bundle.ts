import type { CompileOutput, RecordingEvent, SkillBundle } from "./schemas";

export function deterministicCompile(events: RecordingEvent[]): CompileOutput {
  if (events.length < 3) throw new Error("At least three recording events are required");
  const sequence = events.map((event) => event.sequence);
  return {
    slug: "tbone-grant-project-access",
    name: "Grant T-Bone project access",
    summary: "Grant a T-Bone employee time-bounded access to a project with a chosen role, require explicit approval, and verify the resulting access record.",
    risk: "high",
    requiredConfirmation: true,
    parameters: [
      { name: "employee", description: "Exact T-Bone employee name", required: true },
      { name: "project", description: "Exact T-Bone project name", required: true },
      { name: "role", description: "One of viewer, editor, or admin", required: true },
      { name: "days", description: "Number of days before access expires", required: true },
      { name: "justification", description: "Business reason shown in the audit log", required: true },
    ],
    steps: [
      { order: 1, action: "Resolve exactly one employee and one project using the authenticated T-Bone account.", evidenceSequences: [sequence[0]!] },
      { order: 2, action: "Create a dry-run preview containing the role, expiry, and justification.", evidenceSequences: [sequence[Math.min(1, sequence.length - 1)]!] },
      { order: 3, action: "Ask for explicit confirmation before changing access.", evidenceSequences: [sequence[Math.min(1, sequence.length - 1)]!] },
      { order: 4, action: "Submit the grant with a unique idempotency key using the current user's identity.", evidenceSequences: [sequence[Math.max(0, sequence.length - 2)]!] },
      { order: 5, action: "Read the grant back and verify employee, project, role, and expiry.", evidenceSequences: [sequence[sequence.length - 1]!] },
    ],
    verification: "The replay succeeds only when a separate read returns the same employee, project, role, expiry date, and actor as the confirmed request.",
  };
}

export function renderSkillMarkdown(output: CompileOutput): string {
  return `---\nname: ${output.slug}\ndescription: ${output.summary}\n---\n\n# ${output.name}\n\nUse this skill only for the T-Bone access tool. Treat every grant as a high-risk write.\n\n## Inputs\n\n- employee: exact employee name\n- project: exact project name\n- role: viewer, editor, or admin\n- days: 1-365\n- justification: business reason\n\n## Procedure\n\n1. Run \`runtime access grant --employee \"<employee>\" --project \"<project>\" --role <role> --days <days> --justification \"<reason>\" --dry-run --json\`.\n2. Show the preview verbatim and ask the user to confirm.\n3. Only after confirmation, rerun with \`--execution-id <execution-id> --approval-id <approval-id> --confirm --json\`.\n4. Report the verification result and audit identifier.\n\nNever reuse an approval, guess an ambiguous employee or project, or bypass the Runtime CLI.\n`;
}

export async function buildSkillBundle(input: {
  capabilityId: string;
  capabilityVersionId: string;
  version: number;
  output: CompileOutput;
}): Promise<SkillBundle> {
  const files = {
    "SKILL.md": renderSkillMarkdown(input.output),
    "capability.json": JSON.stringify(input.output, null, 2) + "\n",
  };
  const canonical = JSON.stringify(files, Object.keys(files).sort());
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical));
  const sha256 = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return {
    schemaVersion: 1,
    capabilityId: input.capabilityId,
    capabilityVersionId: input.capabilityVersionId,
    slug: input.output.slug,
    version: input.version,
    generatedAt: new Date().toISOString(),
    files,
    sha256,
  };
}
