type Json = Record<string, any>;

const runtimeURL = process.env.RUNTIME_URL ?? "https://runtime-cloud-production.up.railway.app";
const giwin = { email: process.env.GIWIN_EMAIL ?? "giwin@tbone.example.com", password: process.env.GIWIN_PASSWORD ?? "" };
const animesh = { email: process.env.ANIMESH_EMAIL ?? "animesh@tbone.example.com", password: process.env.ANIMESH_PASSWORD ?? "" };

if (!giwin.password || !animesh.password) throw new Error("GIWIN_PASSWORD and ANIMESH_PASSWORD are required");

async function call(path: string, options: RequestInit = {}, token?: string): Promise<Json> {
  const response = await fetch(`${runtimeURL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = await response.json() as Json;
  if (!response.ok) throw new Error(`${path}: ${body.error ?? response.status}`);
  return body;
}

async function login(identity: { email: string; password: string }) {
  return call("/api/auth/mobile-login", { method: "POST", body: JSON.stringify(identity) });
}

const teacher = await login(giwin);
const runner = await login(animesh);
if (teacher.user.id === runner.user.id) throw new Error("Teaching and replay identities must differ");

const teacherDevice = await call("/api/devices/register", { method: "POST", body: JSON.stringify({ name: "Giwin Demo Mac", appVersion: "0.1.0" }) }, teacher.accessToken);
const recording = await call("/api/recordings", { method: "POST", body: JSON.stringify({ title: "Grant T-Bone project access", targetOrigin: "https://tbone-tool-production.up.railway.app", deviceId: teacherDevice.id }) }, teacher.accessToken);

const at = (offset: number) => new Date(Date.now() + offset * 1000).toISOString();
const events = [
  { sequence: 1, occurredAt: at(0), source: "custom-tool", kind: "navigate", route: "/", target: {}, fields: { page: "grant-project-access" } },
  { sequence: 2, occurredAt: at(1), source: "custom-tool", kind: "select", route: "/", target: {}, fields: { field: "employee", value: "Maya Chen" } },
  { sequence: 3, occurredAt: at(2), source: "custom-tool", kind: "select", route: "/", target: {}, fields: { field: "project", value: "Project Atlas" } },
  { sequence: 4, occurredAt: at(3), source: "custom-tool", kind: "submit", route: "/", target: {}, fields: { employee: "Maya Chen", project: "Project Atlas", role: "editor", days: 30, justification: "Customer project collaboration" } },
  { sequence: 5, occurredAt: at(4), source: "custom-tool", kind: "api-result", route: "/", target: {}, fields: {}, result: { status: 201, entityId: crypto.randomUUID(), outcome: "success" } },
  { sequence: 6, occurredAt: at(5), source: "custom-tool", kind: "verification", route: "/", target: {}, fields: { employee: "Maya Chen", project: "Project Atlas", role: "editor" }, result: { status: 200, entityId: crypto.randomUUID(), outcome: "success" } },
];

await call(`/api/recordings/${recording.id}/events`, { method: "POST", body: JSON.stringify({ events }) }, teacher.accessToken);
const compiled = await call(`/api/recordings/${recording.id}/finalize`, { method: "POST" }, teacher.accessToken);
if (process.env.REQUIRE_MODEL === "1" && compiled.compilerMode !== "model") {
  throw new Error(`Expected live model compiler, got ${compiled.compilerMode}`);
}
await call(`/api/capability-versions/${compiled.version.id}/publish`, { method: "POST" }, teacher.accessToken);

const runnerDevice = await call("/api/devices/register", { method: "POST", body: JSON.stringify({ name: "Animesh Demo Mac", appVersion: "0.1.0" }) }, runner.accessToken);
const manifest = await call("/api/skills/manifest", {}, runner.accessToken);
const skill = manifest.skills.find((item: Json) => item.capability?.slug === "tbone-grant-project-access");
if (!skill?.files?.["SKILL.md"]?.includes("--confirm")) throw new Error("Published Codex skill was not present in the cloud manifest");

const preview = await call("/api/executions/preview", {
  method: "POST",
  body: JSON.stringify({
    capabilityVersionId: skill.id,
    deviceId: runnerDevice.id,
    employee: "Noah Williams",
    project: "Project Beacon",
    role: "viewer",
    days: 7,
    justification: "Partner collaboration for the Beacon launch",
  }),
}, runner.accessToken);
if (!preview.confirmationRequired || preview.preview.employee.name !== "Noah Williams") throw new Error("Preview gate did not resolve the replay input");

const execution = await call(`/api/executions/${preview.executionId}/confirm`, {
  method: "POST",
  body: JSON.stringify({ approvalId: preview.approvalId }),
}, runner.accessToken);
if (execution.status !== "succeeded" || execution.result?.verified !== true) throw new Error("Confirmed grant was not separately verified");

const audit = await call("/api/audit", {}, runner.accessToken);
const expectedEvents = ["recording.started", "capability.compiled", "capability.published", "execution.previewed", "execution.succeeded"];
for (const type of expectedEvents) if (!audit.events.some((event: Json) => event.event_type === type)) throw new Error(`Missing audit event: ${type}`);

console.log(JSON.stringify({
  ok: true,
  teacher: "Giwin",
  runner: "Animesh",
  compilerMode: compiled.compilerMode,
  compilerModel: compiled.version.compiler_model,
  skill: skill.capability.slug,
  skillVersion: skill.version,
  replay: { employee: "Noah Williams", project: "Project Beacon", role: "viewer", days: 7 },
  executionStatus: execution.status,
  verified: execution.result.verified,
  auditEvents: expectedEvents,
}, null, 2));
