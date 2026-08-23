import { Hono } from "hono";
import type { Context, Next } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import {
  accessGrantInputSchema,
  assertData,
  createRuntimeAuth,
  createRuntimeUser,
  decryptSession,
  encryptSession,
  getConfig,
  type BrowserSession,
} from "@runtime/core";
import { accessPage, loginPage } from "./html";

type Auth = {
  accessToken: string;
  user: { id: string; email?: string | null };
  member: { org_id: string; role: string; display_name: string };
  client: ReturnType<typeof createRuntimeUser>;
};
type Variables = { auth: Auth };

const config = getConfig();
const app = new Hono<{ Variables: Variables }>();
const grantSchema = accessGrantInputSchema.extend({ idempotencyKey: z.string().uuid() });

function firstRow<T>(data: T[] | T | null): T {
  if (Array.isArray(data)) { if (!data[0]) throw new Error("Expected a row"); return data[0]; }
  if (!data) throw new Error("Expected a row");
  return data;
}

async function requestToken(c: Context): Promise<string | null> {
  const authorization = c.req.header("authorization");
  if (authorization?.startsWith("Bearer ")) return authorization.slice(7);
  const cookie = getCookie(c, "tbone_session");
  if (!cookie) return null;
  return decryptSession(cookie, config.SESSION_SECRET).then((session) => session.accessToken).catch(() => null);
}

async function requireAuth(c: Context<{ Variables: Variables }>, next: Next) {
  const accessToken = await requestToken(c);
  if (!accessToken) return c.req.path.startsWith("/api/") ? c.json({ error: "unauthorized" }, 401) : c.redirect("/login");
  try {
    const client = createRuntimeUser(config, accessToken);
    const current = assertData(await client.auth.getCurrentUser());
    if (!current.user) throw new Error("Authenticated user is missing");
    const user = current.user;
    const memberResult = await client.database.from("organization_members").select("org_id, role, display_name").limit(1);
    const member = firstRow(assertData(memberResult) as Array<{ org_id: string; role: string; display_name: string }>);
    c.set("auth", { accessToken, user, member, client });
    await next();
  } catch (error) {
    console.error("[tbone-auth]", error instanceof Error ? error.message : "unknown authentication error");
    deleteCookie(c, "tbone_session");
    return c.req.path.startsWith("/api/") ? c.json({ error: "unauthorized" }, 401) : c.redirect("/login");
  }
}

app.onError((error, c) => {
  console.error(error);
  return c.req.path.startsWith("/api/") ? c.json({ error: error.message }, 500) : c.html(loginPage(error.message), 500);
});

app.get("/health", (c) => c.json({ ok: true, service: "tbone-tool" }));
app.get("/login", (c) => c.html(loginPage(c.req.query("error"))));
app.post("/auth/login", async (c) => {
  const body = await c.req.parseBody();
  const result = await createRuntimeAuth(config).auth.signInWithPassword({ email: String(body.email ?? ""), password: String(body.password ?? "") });
  if (result.error || !result.data?.accessToken) return c.redirect(`/login?error=${encodeURIComponent(result.error?.message ?? "Sign in failed")}`);
  const session: BrowserSession = { accessToken: result.data.accessToken, refreshToken: result.data.refreshToken, expiresAt: Date.now() + 50 * 60 * 1000 };
  setCookie(c, "tbone_session", await encryptSession(session, config.SESSION_SECRET), { httpOnly: true, secure: config.TBONE_PUBLIC_URL.startsWith("https://"), sameSite: "Lax", path: "/", maxAge: 50 * 60 });
  return c.redirect("/");
});
app.post("/auth/logout", (c) => { deleteCookie(c, "tbone_session"); return c.redirect("/login"); });
app.use("/", requireAuth);
app.use("/api/*", requireAuth);

app.get("/", async (c) => {
  const auth = c.get("auth");
  const [employees, projects, grants] = await Promise.all([
    auth.client.database.from("tbone_employees").select("id, name").eq("active", true).order("name"),
    auth.client.database.from("tbone_projects").select("id, name").eq("active", true).order("name"),
    auth.client.database.from("tbone_access_grants").select("id, employee_id, project_id, role, expires_at, created_at").order("created_at", { ascending: false }).limit(20),
  ]);
  const employeeRows = assertData(employees) as Array<{ id: string; name: string }>;
  const projectRows = assertData(projects) as Array<{ id: string; name: string }>;
  const employeeNames = new Map(employeeRows.map((row) => [row.id, row.name]));
  const projectNames = new Map(projectRows.map((row) => [row.id, row.name]));
  const grantRows = (assertData(grants) as Array<Record<string, unknown>>).map((row) => ({ ...row, employee_name: employeeNames.get(String(row.employee_id)), project_name: projectNames.get(String(row.project_id)) }));
  return c.html(accessPage({ memberName: auth.member.display_name, employees: employeeRows, projects: projectRows, grants: grantRows }));
});

app.get("/api/employees", async (c) => {
  const auth = c.get("auth");
  const q = c.req.query("q") ?? "";
  const result = await auth.client.database.from("tbone_employees").select("id, name, email").ilike("name", `%${q}%`).eq("active", true).limit(20);
  return c.json({ employees: assertData(result) });
});

app.get("/api/projects", async (c) => {
  const auth = c.get("auth");
  const q = c.req.query("q") ?? "";
  const result = await auth.client.database.from("tbone_projects").select("id, name").ilike("name", `%${q}%`).eq("active", true).limit(20);
  return c.json({ projects: assertData(result) });
});

app.post("/api/access-grants", async (c) => {
  const auth = c.get("auth");
  const input = grantSchema.parse(await c.req.json());
  const rpc = await auth.client.database.rpc("grant_tbone_access", {
    p_employee_name: input.employee,
    p_project_name: input.project,
    p_role: input.role,
    p_days: input.days,
    p_justification: input.justification,
    p_idempotency_key: input.idempotencyKey,
  });
  const grant = firstRow(assertData(rpc) as Record<string, unknown> | Array<Record<string, unknown>>);
  const verification = await auth.client.database.from("tbone_access_grants").select("id, employee_id, project_id, role, expires_at, granted_by, idempotency_key").eq("id", grant.id).single();
  const verified = assertData(verification) as Record<string, unknown>;
  if (verified.role !== input.role || verified.idempotency_key !== input.idempotencyKey || verified.granted_by !== auth.user.id) {
    throw new Error("Grant verification did not match the authenticated request");
  }
  return c.json({ grant, verified: true }, 201);
});

app.get("/api/access-grants/:id", async (c) => {
  const auth = c.get("auth");
  const result = await auth.client.database.from("tbone_access_grants").select("*").eq("id", c.req.param("id")).single();
  return c.json({ grant: assertData(result) });
});

const port = Number(process.env.PORT ?? process.env.TBONE_PORT ?? 8788);
console.log(`T-Bone tool listening on ${port}`);
export default { port, fetch: app.fetch };
export { app };
