import { Hono } from "hono";
import type { Context, Next } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import {
  accessGrantInputSchema,
  assertData,
  buildSkillBundle,
  createRecordingSchema,
  createRuntimeAdmin,
  createRuntimeAuth,
  createRuntimeUser,
  decryptSession,
  encryptSession,
  getConfig,
  previewExecutionSchema,
  recordingEventSchema,
  type BrowserSession,
  type RecordingEvent,
} from "@runtime/core";
import { compileRecording } from "./compiler";
import { dashboardPage, loginPage } from "./html";

type AuthContext = {
  accessToken: string;
  user: { id: string; email?: string | null };
  member: { org_id: string; role: string; display_name: string };
  client: ReturnType<typeof createRuntimeUser>;
};

type Variables = { auth: AuthContext };
const config = getConfig();
const app = new Hono<{ Variables: Variables }>();
const admin = createRuntimeAdmin(config);

function firstRow<T>(data: T[] | T | null): T {
  if (Array.isArray(data)) {
    if (!data[0]) throw new Error("Expected a database row");
    return data[0];
  }
  if (!data) throw new Error("Expected a database row");
  return data;
}

function tokenFromRequest(c: Context): Promise<string | null> {
  const authorization = c.req.header("authorization");
  if (authorization?.startsWith("Bearer ")) return Promise.resolve(authorization.slice(7));
  const cookie = getCookie(c, "runtime_session");
  if (!cookie) return Promise.resolve(null);
  return decryptSession(cookie, config.SESSION_SECRET).then((session) => session.accessToken).catch(() => null);
}

async function requireAuth(c: Context<{ Variables: Variables }>, next: Next) {
  const accessToken = await tokenFromRequest(c);
  if (!accessToken) return c.req.path.startsWith("/api/") ? c.json({ error: "unauthorized" }, 401) : c.redirect("/login");
  try {
    const client = createRuntimeUser(config, accessToken);
    const current = assertData(await client.auth.getCurrentUser());
    if (!current.user) throw new Error("Authenticated user is missing");
    const user = current.user;
    const membership = await client.database.from("organization_members").select("org_id, role, display_name").limit(1);
    const member = firstRow(assertData(membership) as Array<{ org_id: string; role: string; display_name: string }>);
    c.set("auth", { accessToken, user, member, client });
    await next();
  } catch (error) {
    console.error("[runtime-auth]", error instanceof Error ? error.message : "unknown authentication error");
    deleteCookie(c, "runtime_session");
    return c.req.path.startsWith("/api/") ? c.json({ error: "unauthorized" }, 401) : c.redirect("/login");
  }
}

async function audit(auth: AuthContext, eventType: string, subjectType: string, subjectId?: string, details: Record<string, unknown> = {}) {
  const result = await admin.database.from("audit_events").insert({
    org_id: auth.member.org_id,
    actor_user_id: auth.user.id,
    event_type: eventType,
    subject_type: subjectType,
    subject_id: subjectId ?? null,
    details,
  }).select();
  assertData(result);
}

app.onError((error, c) => {
  console.error(error);
  const message = error instanceof Error ? error.message : "Unexpected error";
  return c.req.path.startsWith("/api/") ? c.json({ error: message }, 500) : c.html(loginPage(message), 500);
});

app.get("/health", (c) => c.json({ ok: true, service: "runtime-cloud", compilerModel: config.OPENAI_MODEL, modelConfigured: Boolean(config.OPENAI_API_KEY) }));
app.get("/login", (c) => c.html(loginPage(c.req.query("error"))));

app.post("/auth/login", async (c) => {
  const body = await c.req.parseBody();
  const email = String(body.email ?? "");
  const password = String(body.password ?? "");
  const result = await createRuntimeAuth(config).auth.signInWithPassword({ email, password });
  if (result.error || !result.data?.accessToken) return c.redirect(`/login?error=${encodeURIComponent(result.error?.message ?? "Sign in failed")}`);
  const session: BrowserSession = {
    accessToken: result.data.accessToken,
    refreshToken: result.data.refreshToken,
    expiresAt: Date.now() + 50 * 60 * 1000,
  };
  setCookie(c, "runtime_session", await encryptSession(session, config.SESSION_SECRET), {
    httpOnly: true,
    secure: config.RUNTIME_PUBLIC_URL.startsWith("https://"),
    sameSite: "Lax",
    path: "/",
    maxAge: 50 * 60,
  });
  return c.redirect("/dashboard");
});

app.post("/auth/logout", (c) => { deleteCookie(c, "runtime_session"); return c.redirect("/login"); });

app.post("/api/auth/mobile-login", async (c) => {
  const body = await c.req.json<{ email?: string; password?: string }>();
  const result = await createRuntimeAuth(config).auth.signInWithPassword({ email: body.email ?? "", password: body.password ?? "" });
  if (result.error || !result.data?.accessToken) return c.json({ error: result.error?.message ?? "Sign in failed" }, 401);
  return c.json({
    accessToken: result.data.accessToken,
    refreshToken: result.data.refreshToken ?? null,
    user: result.data.user,
    expiresAt: Date.now() + 50 * 60 * 1000,
  });
});

app.use("/api/*", async (c, next) => {
  if (c.req.path === "/api/auth/mobile-login") return next();
  return requireAuth(c, next);
});

app.get("/", (c) => c.html(dashboardPage()));
app.get("/dashboard", (c) => c.html(dashboardPage()));

app.get("/api/me", (c) => {
  const auth = c.get("auth");
  return c.json({ user: auth.user, member: auth.member });
});

app.post("/api/devices/register", async (c) => {
  const auth = c.get("auth");
  const body = await c.req.json<{ name?: string; appVersion?: string }>();
  if (!body.name?.trim()) return c.json({ error: "Device name is required" }, 400);
  const existing = await auth.client.database.from("devices").select("*").eq("name", body.name.trim()).maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) {
    const updated = await auth.client.database.from("devices").update({ last_seen_at: new Date().toISOString(), app_version: body.appVersion ?? "0.1.0" }).eq("id", existing.data.id).select();
    return c.json(firstRow(assertData(updated)));
  }
  const inserted = await auth.client.database.from("devices").insert({
    org_id: auth.member.org_id,
    user_id: auth.user.id,
    name: body.name.trim(),
    app_version: body.appVersion ?? "0.1.0",
  }).select();
  const device = firstRow(assertData(inserted) as Array<Record<string, unknown>>);
  await audit(auth, "device.registered", "device", String(device.id), { name: body.name.trim() });
  return c.json(device, 201);
});

app.post("/api/recordings", async (c) => {
  const auth = c.get("auth");
  const input = createRecordingSchema.parse(await c.req.json());
  const inserted = await auth.client.database.from("recording_sessions").insert({
    org_id: auth.member.org_id,
    user_id: auth.user.id,
    device_id: input.deviceId,
    title: input.title,
    target_origin: input.targetOrigin,
  }).select();
  const recording = firstRow(assertData(inserted) as Array<Record<string, unknown>>);
  await audit(auth, "recording.started", "recording", String(recording.id), { title: input.title, targetOrigin: input.targetOrigin });
  return c.json(recording, 201);
});

app.post("/api/recordings/:id/events", async (c) => {
  const auth = c.get("auth");
  const body = await c.req.json<{ events?: unknown[] }>();
  const events = (body.events ?? []).map((event) => recordingEventSchema.parse(event));
  if (!events.length || events.length > 500) return c.json({ error: "Send between 1 and 500 events" }, 400);
  const rows = events.map((event) => ({
    recording_id: c.req.param("id"), org_id: auth.member.org_id, user_id: auth.user.id,
    sequence: event.sequence, occurred_at: event.occurredAt, source: event.source,
    kind: event.kind, route: event.route, target: event.target, fields: event.fields, result: event.result ?? null,
  }));
  const result = await auth.client.database.from("recording_events").upsert(rows, { onConflict: "recording_id,sequence" }).select();
  return c.json({ accepted: (assertData(result) as unknown[]).length });
});

app.post("/api/recordings/:id/finalize", async (c) => {
  const auth = c.get("auth");
  const recordingId = c.req.param("id");
  await auth.client.database.from("recording_sessions").update({ status: "compiling", ended_at: new Date().toISOString() }).eq("id", recordingId).select();
  const eventResult = await auth.client.database.from("recording_events").select("sequence, occurred_at, source, kind, route, target, fields, result").eq("recording_id", recordingId).order("sequence", { ascending: true });
  const raw = assertData(eventResult) as Array<Record<string, unknown>>;
  const events: RecordingEvent[] = raw.map((event) => recordingEventSchema.parse({
    sequence: event.sequence, occurredAt: event.occurred_at, source: event.source, kind: event.kind,
    route: event.route, target: event.target, fields: event.fields, result: event.result ?? undefined,
  }));
  const compiled = await compileRecording({ events, apiKey: config.OPENAI_API_KEY, model: config.OPENAI_MODEL });

  const existing = await admin.database.from("capabilities").select("*").eq("org_id", auth.member.org_id).eq("slug", compiled.output.slug).maybeSingle();
  if (existing.error) throw existing.error;
  let capability = existing.data as Record<string, unknown> | null;
  if (!capability) {
    capability = firstRow(assertData(await admin.database.from("capabilities").insert({
      org_id: auth.member.org_id, slug: compiled.output.slug, name: compiled.output.name,
      summary: compiled.output.summary, risk: compiled.output.risk, created_by: auth.user.id,
    }).select()) as Array<Record<string, unknown>>);
  }
  const versions = await admin.database.from("capability_versions").select("version").eq("capability_id", capability.id).order("version", { ascending: false }).limit(1);
  const current = (assertData(versions) as Array<{ version: number }>)[0]?.version ?? 0;
  const versionId = crypto.randomUUID();
  const bundle = await buildSkillBundle({ capabilityId: String(capability.id), capabilityVersionId: versionId, version: current + 1, output: compiled.output });
  const version = firstRow(assertData(await admin.database.from("capability_versions").insert({
    id: versionId, capability_id: capability.id, org_id: auth.member.org_id, source_recording_id: recordingId,
    version: current + 1, status: "draft", compiler_model: compiled.model, compiled_spec: compiled.output,
    files: bundle.files, sha256: bundle.sha256, created_by: auth.user.id,
  }).select()) as Array<Record<string, unknown>>);
  assertData(await admin.database.from("recording_sessions").update({ status: "compiled", compiler_mode: compiled.mode }).eq("id", recordingId).select());
  await audit(auth, "capability.compiled", "capability_version", versionId, { compilerMode: compiled.mode, model: compiled.model, recordingId });
  return c.json({ capability, version, bundle, compilerMode: compiled.mode }, 201);
});

app.post("/api/capability-versions/:id/publish", async (c) => {
  const auth = c.get("auth");
  if (!['owner', 'publisher'].includes(auth.member.role)) return c.json({ error: "Publisher role required" }, 403);
  const updated = await admin.database.from("capability_versions").update({ status: "published", published_at: new Date().toISOString() }).eq("id", c.req.param("id")).eq("org_id", auth.member.org_id).select();
  const version = firstRow(assertData(updated) as Array<Record<string, unknown>>);
  await audit(auth, "capability.published", "capability_version", c.req.param("id"));
  return c.json(version);
});

app.get("/api/skills/manifest", async (c) => {
  const auth = c.get("auth");
  const result = await auth.client.database.from("capability_versions").select("id, capability_id, version, files, sha256, signature, published_at").eq("status", "published").order("published_at", { ascending: false });
  const versions = assertData(result) as Array<Record<string, unknown>>;
  const capabilities = await auth.client.database.from("capabilities").select("id, slug, name, summary, risk");
  const byId = new Map((assertData(capabilities) as Array<Record<string, unknown>>).map((item) => [item.id, item]));
  const seen = new Set<unknown>();
  const latest = versions.filter((version) => {
    if (seen.has(version.capability_id)) return false;
    seen.add(version.capability_id);
    return true;
  });
  return c.json({ generatedAt: new Date().toISOString(), skills: latest.map((version) => ({ ...version, capability: byId.get(version.capability_id) })) });
});

app.post("/api/executions/preview", async (c) => {
  const auth = c.get("auth");
  const input = previewExecutionSchema.parse(await c.req.json());
  const versionResult = await auth.client.database.from("capability_versions").select("id, status, sha256").eq("id", input.capabilityVersionId).single();
  const version = assertData(versionResult) as { id: string; status: string; sha256: string };
  if (version.status !== "published") return c.json({ error: "Capability version is not published" }, 409);
  const [employees, projects] = await Promise.all([
    auth.client.database.from("tbone_employees").select("id, name").ilike("name", input.employee).eq("active", true),
    auth.client.database.from("tbone_projects").select("id, name").ilike("name", input.project).eq("active", true),
  ]);
  const employeeRows = assertData(employees) as Array<{ id: string; name: string }>;
  const projectRows = assertData(projects) as Array<{ id: string; name: string }>;
  if (employeeRows.length !== 1 || projectRows.length !== 1) return c.json({ error: "Employee and project must each resolve exactly once" }, 409);
  const resolved = { employee: employeeRows[0], project: projectRows[0], role: input.role, days: input.days, justification: input.justification };
  const previewJson = JSON.stringify(resolved);
  const previewSha256 = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(previewJson))), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const execution = firstRow(assertData(await auth.client.database.from("executions").insert({
    org_id: auth.member.org_id, capability_version_id: input.capabilityVersionId, user_id: auth.user.id,
    device_id: input.deviceId, input, resolved_input: resolved,
  }).select()) as Array<Record<string, unknown>>);
  const approval = firstRow(assertData(await auth.client.database.from("execution_approvals").insert({
    execution_id: execution.id, org_id: auth.member.org_id, user_id: auth.user.id, preview_sha256: previewSha256,
  }).select()) as Array<Record<string, unknown>>);
  await audit(auth, "execution.previewed", "execution", String(execution.id), { resolved, approvalId: approval.id });
  return c.json({ executionId: execution.id, approvalId: approval.id, expiresAt: approval.expires_at, preview: resolved, confirmationRequired: true });
});

app.post("/api/executions/:id/confirm", async (c) => {
  const auth = c.get("auth");
  const body = await c.req.json<{ approvalId?: string }>();
  if (!body.approvalId) return c.json({ error: "approvalId is required" }, 400);
  const execution = assertData(await auth.client.database.from("executions").select("*").eq("id", c.req.param("id")).single()) as Record<string, unknown>;
  const approval = assertData(await auth.client.database.from("execution_approvals").select("*").eq("id", body.approvalId).eq("execution_id", execution.id).single()) as Record<string, unknown>;
  if (approval.consumed_at) return c.json({ error: "Approval was already consumed" }, 409);
  if (new Date(String(approval.expires_at)).getTime() <= Date.now()) return c.json({ error: "Approval expired" }, 409);
  const approved = await auth.client.database.from("execution_approvals").update({ consumed_at: new Date().toISOString() }).eq("id", approval.id).is("consumed_at", null).select();
  if ((assertData(approved) as unknown[]).length !== 1) return c.json({ error: "Approval could not be consumed" }, 409);
  assertData(await auth.client.database.from("executions").update({ status: "running" }).eq("id", execution.id).select());
  const input = accessGrantInputSchema.parse(execution.input);
  try {
    const response = await fetch(`${config.TBONE_PUBLIC_URL}/api/access-grants`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${auth.accessToken}` },
      body: JSON.stringify({ ...input, idempotencyKey: execution.idempotency_key }),
    });
    const result = await response.json() as Record<string, unknown>;
    if (!response.ok || result.verified !== true) throw new Error(String(result.error ?? "T-Bone verification failed"));
    assertData(await auth.client.database.from("executions").update({ status: "succeeded", result, completed_at: new Date().toISOString() }).eq("id", execution.id).select());
    await audit(auth, "execution.succeeded", "execution", String(execution.id), { result });
    return c.json({ executionId: execution.id, status: "succeeded", result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Execution failed";
    assertData(await auth.client.database.from("executions").update({ status: "failed", error_message: message, completed_at: new Date().toISOString() }).eq("id", execution.id).select());
    await audit(auth, "execution.failed", "execution", String(execution.id), { error: message });
    return c.json({ error: message }, 502);
  }
});

app.get("/api/audit", async (c) => {
  const auth = c.get("auth");
  const result = await auth.client.database.from("audit_events").select("*").order("created_at", { ascending: false }).limit(100);
  return c.json({ events: assertData(result) });
});

const port = Number(process.env.PORT ?? process.env.RUNTIME_PORT ?? 8787);
console.log(`Runtime Cloud listening on ${port}`);
export default { port, fetch: app.fetch };
export { app };
