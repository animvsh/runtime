# Runtime Hackathon MVP

> **Current handoff:** Read `docs/RUNTIME_HANDOFF.md` first. It records the current custom-tool demo direction, cloud-created skill model, infrastructure intent, confirmed decisions, and unresolved architecture questions.

## Product vision: shared workflow memory for T-Bone Solutions

Runtime eventually runs on the Macs of all 30 T-Bone Solutions employees. Each installation contributes authorized examples of how work gets done across T-Bone Operations, browsers, terminals, SaaS products, and internal tools. Runtime compares those examples, extracts the stable operations and changing parameters, and publishes verified capabilities into a companyZ-wide catalog that every authorized Codex agent can discover.

The durable product loop is:

```text
30 employees demonstrate normal work
                │
                ▼
local Runtime agents sanitize and structure evidence
                │
                ▼
organization control plane clusters repeated workflows
                │
                ▼
Codex compiles and evaluates agent-native capabilities
                │
                ▼
T-Bone capability graph and skill registry
                │
                ▼
authorized employee agents can perform learned work
```

The shared memory is a memory of **workflows and capabilities**, not a memory of everything employees typed, viewed, or said. Raw behavior is not the company product. A learned capability such as `runtime.linear.add_member(employee, team)` is the company asset.

Do not pitch this as “Runtime watches everything employees do.” Pitch it as:

> “Runtime lets employees teach the company’s agents how work gets done, then turns repeated demonstrations into safe, verified software capabilities.”

### The 30-device architecture

```text
Employee Macs (30)
┌──────────────────────────────────────────────┐
│ Runtime edge agent                          │
│ explicit session/app scope                  │
│ capture -> redact -> structure -> approve   │
└──────────────────────┬───────────────────────┘
                       │ sanitized evidence only
                       ▼
┌──────────────────────────────────────────────┐
│ T-Bone organization control plane           │
│ sessions, evidence, workflow clustering      │
│ capability graph, policy, audit, evaluation  │
└──────────────────────┬───────────────────────┘
                       │ published versions
                       ▼
┌──────────────────────────────────────────────┐
│ Organization skill and CLI registry          │
│ draft -> verified -> published -> deprecated │
└──────────────────────┬───────────────────────┘
                       │ role-scoped discovery
                       ▼
                Employee Codex agents
```

Each Mac is an evidence-producing edge node. The organization service does five jobs:

1. Groups similar sessions from different employees into a workflow candidate.
2. Preserves provenance: which employees, sessions, applications, and operations support the capability.
3. Compiles a versioned manifest, deterministic adapter, CLI command, and Codex skill.
4. Evaluates the capability with fresh agents before publication.
5. Distributes only approved capability versions to employees and agents allowed to use them.

Execution authority remains separate from organizational knowledge. Learning that Giwin knows how to add a Linear member does not give every employee permission to add one. The published skill describes the capability; the executing user’s identity, role, and configured credentials determine whether it can run.

### Capture policy that employees can trust

- Recording is always visible and can be stopped immediately.
- The default is an employee-started workflow session, not continuous ambient capture.
- A later managed mode may allow administrators to pre-approve applications or workflow categories, but it still shows an active indicator and excludes personal contexts.
- Passwords, tokens, cookies, authentication screens, private messages, personal browser profiles, camera, microphone, and unrelated application content are never captured.
- Sanitization happens before evidence leaves the Mac.
- Employees can review and delete a local session before contributing it.
- Central storage keeps structured workflow evidence and redaction metadata, not full screen recordings or arbitrary terminal output.
- Administrators see capability coverage and evidence quality, not productivity scores, time-on-task rankings, or employee activity feeds.
- Every generated capability identifies its source evidence and every execution produces an auditable action record.

### Capability graph

The shared memory should be modeled as a graph rather than a folder of 30 employees’ skills:

```text
Employee demonstrations
      │ PROVES
      ▼
Workflow: Add employee to Linear team
      │ COMPILES_TO
      ▼
Capability: runtime.linear.add_member@v3
      ├─ USES -> resolve_employee
      ├─ USES -> resolve_linear_team
      ├─ USES -> add_team_member
      ├─ USES -> verify_membership
      ├─ REQUIRES -> runtime.write_membership
      └─ EXPOSED_AS -> Codex skill + CLI command
```

Multiple employees may provide evidence for the same workflow. Their demonstrations should strengthen one organization capability, reveal optional branches, and increase confidence rather than create duplicate personal skills.

### Capability lifecycle

```text
OBSERVED
   -> CANDIDATE       repeated or high-confidence workflow
   -> COMPILED        manifest, adapter, CLI, and skill created
   -> VERIFIED        fresh-agent evaluations pass
   -> PUBLISHED       available to authorized T-Bone users
   -> SUPERSEDED      a newer version replaces it
   -> DEPRECATED      underlying software or policy changed
```

No write, privileged, financial, or destructive capability is automatically published from observation alone. It needs an owner, policy classification, fresh-agent tests, and explicit organization approval.

### Rollout after the hackathon

1. **Pilot:** three volunteer employees, Runtime only, explicit sessions, one read capability and one write capability.
2. **Team rollout:** ten employees across two roles; validate clustering, permission boundaries, revocation, and capability updates.
3. **T-Bone rollout:** all 30 managed Macs; add application allowlists, an organization admin console, capability owners, and retention policies.
4. **Expansion:** browser plus terminal evidence, additional deterministic interfaces, and cross-application workflows.

Do not install on all 30 Macs until the pilot proves local redaction, employee review, permission separation, capability revocation, and auditability. A privacy mistake at 30 devices is not a demo bug; it destroys adoption.

## The decision

Build one complete transformation:

> Giwin demonstrates how to add a person to a Linear team through T-Bone Operations three times. Runtime correlates the human actions with the underlying HTTP requests, infers the changing person and team fields as parameters, generates a repo-scoped Codex skill plus a deterministic CLI, and proves that a fresh Codex run can perform a fourth authorized addition.

Everything that does not make that exact loop more believable is out of scope for the hackathon.

The product is not a click replayer. The generated capability must call the observed T-Bone Operations API directly with separately configured credentials. The recorded browser session is evidence used during compilation, not an execution dependency.

## The competitive boundary

As of August 2026, Codex itself includes **Record & Replay** on macOS: a user can demonstrate a workflow once and Codex can draft a reusable skill that later runs with Computer Use, browser actions, or plugins. Runtime cannot win by merely recording a screen and emitting `SKILL.md`.

The demo must prove the layer Codex Record & Replay does not claim to provide:

| Record & Replay | Runtime |
|---|---|
| Learns one demonstrated action sequence | Compares repeated traces and infers changing parameters |
| Drafts reusable instructions | Compiles an evidence-bound capability manifest plus executable CLI |
| Reuses Computer Use, browser actions, or installed plugins | Discovers and calls the underlying Runtime HTTP interface directly |
| Replays in an environment with UI/tool access | Executes without Giwin's browser or laptop |
| User refines a skill | Fresh-agent evaluator proves discoverability, correctness, and safety |

The one-line answer to a judge is:

> “Codex Record & Replay teaches an agent how to repeat a demonstrated workflow. Runtime observes several executions, discovers the software operation underneath them, and compiles a separately authenticated interface that no longer needs the original UI.”

## Judge-visible success criteria

The demo passes only if all of these happen live:

1. The user explicitly clicks **Start recording** and sees a persistent red recording indicator.
2. Runtime is used normally to add three different people to three different Linear teams.
3. Runtime shows a single correlated timeline containing clicks, inputs, navigations, and sanitized HTTP operations.
4. The analyzer identifies one repeated workflow and the two changing inputs: `employee` and `team`.
5. Runtime displays a generated `runtime linear add-member` capability classified as `WRITE`.
6. A brand-new Codex process receives only the task, generated skill, CLI, and clean credentials. It does not receive the demonstrations or analyzer reasoning.
7. Codex discovers the skill, resolves the employee and team, invokes the CLI, and verifies membership.
8. T-Bone Operations or Linear visibly shows the new membership.

The fallback demo may use the local T-Bone Operations simulator for the final side effect. The primary demo should use a live T-Bone Operations adapter if its API and authentication can be configured safely before judging.

## Non-goals

- General desktop accessibility capture
- Screen recording, OCR, or continuous screenshots
- Arbitrary Chrome network interception
- Terminal capture or shell installation
- Multi-company tenancy
- Sophisticated workflow clustering or embeddings
- General code generation from arbitrary traffic
- MCP generation
- Production deployment, billing, RBAC, SSO, or admin policy
- More than one generated capability before the primary loop is reliable

## Architecture

```text
T-Bone Operations web app
  │
  ├─ human events ─────────────┐
  └─ instrumented fetch/XHR ──┤
                              ▼
Chrome extension          Local recorder in Tauri
content + page scripts ──► 127.0.0.1:<random port>
                              │
                              ├─ validate session nonce
                              ├─ sanitize before persistence
                              └─ append to one timestamped trace
                                          │
                                          ▼
                                  deterministic normalizer
                                  - group repeated requests
                                  - replace dynamic IDs
                                  - diff safe request bodies
                                  - propose parameter candidates
                                          │
                                          ▼
                                     Codex compiler
                                  codex exec --ephemeral
                                  --sandbox read-only
                                  --output-schema analysis.schema.json
                                          │
                                          ▼
                                    capability manifest
                                  + generated adapter/CLI
                                  + .agents/skills/.../SKILL.md
                                          │
                                          ▼
                                 isolated evaluator workspace
                                  fresh `codex exec` process
                                          │
                                          ▼
                                 CLI calls Runtime directly
                                 and verifies the membership
```

## Repository layout

```text
runtime/
├── apps/
│   ├── desktop/                 # Tauri v2 + React dashboard and recorder host
│   └── tbone-operations-demo/   # realistic internal app simulator and optional Linear adapter
├── extension/
│   └── chrome/                  # Manifest V3 helper, limited to configured origins
├── packages/
│   ├── contracts/               # Zod schemas and shared TypeScript types
│   ├── sanitizer/               # local redaction and allowlist logic
│   ├── analyzer/                # trace normalization, diffing, Codex invocation
│   ├── compiler/                # manifest -> CLI and SKILL.md templates
│   └── evaluator/               # isolated fresh-agent test runner and graders
├── generated/                   # ignored output from demo runs
├── fixtures/                    # three deterministic example traces for rehearsal/tests
└── docs/
    └── RUNTIME_MVP_PLAN.md
```

Use an npm workspace. Use TypeScript for every package except the small Tauri recorder host in Rust. Keep data local in SQLite or JSON files under the app data directory; SQLite is preferable only if it does not slow the first working loop.

## Data contracts

### Trace event

```ts
type TraceEvent = {
  id: string;
  sessionId: string;
  sequence: number;
  timestamp: string; // RFC 3339 from the recorder host
  monotonicMs: number;
  source: "browser" | "network" | "runtime";
  type:
    | "recording_started"
    | "recording_stopped"
    | "navigation"
    | "click"
    | "input"
    | "request"
    | "response";
  application: "Chrome" | "Runtime";
  correlationId?: string;
  metadata: Record<string, unknown>;
  redactions: Array<{
    path: string;
    reason: "credential" | "sensitive_field" | "denylisted_key" | "high_entropy";
  }>;
};
```

All producers send events to the recorder, but the recorder assigns final timestamps, sequence numbers, and IDs. This creates one ordering authority and avoids pretending clocks from separate contexts are perfectly aligned.

### Network evidence

Persist only:

- HTTP method
- origin and path template
- allowlisted query keys and safe values
- safe JSON body shape and allowlisted values
- status code
- safe response shape
- duration
- a request correlation ID

Never persist cookies, headers named `authorization`, `proxy-authorization`, `cookie`, `set-cookie`, API keys, bearer tokens, password-like fields, or opaque high-entropy strings. Redaction occurs in the extension before transport and again in the recorder before persistence.

### Capability manifest

```yaml
schema_version: 1
id: runtime.linear.add_member
name: Add employee to Linear team
description: Resolve a Runtime employee and Linear team, add the member, then verify membership.
evidence:
  session_ids: [ses_1, ses_2, ses_3]
  operation_ids: [resolve_employee, resolve_team, add_member, verify_member]
inputs:
  employee:
    type: string
    required: true
  team:
    type: string
    required: true
risk:
  category: WRITE
  confirmation: required
execution:
  adapter: runtime_http
  credential_profile: runtime
output:
  type: object
  required: [employee, team, membership, verified]
```

The manifest may reference only operations observed in the sanitized evidence. Codex can name and compose operations, but it cannot invent an unobserved endpoint and mark it executable.

## Browser capture that is achievable today

Chrome's extension APIs are not a reliable way to capture arbitrary response bodies. For the hackathon, instrument only approved T-Bone Operations origins:

1. A Manifest V3 content script injects a page-world script.
2. The page-world script wraps `window.fetch` and `XMLHttpRequest` before the app starts.
3. It copies only JSON requests/responses under a small size limit and only for configured T-Bone Operations origins.
4. It emits sanitized events through `window.postMessage` using a per-recording nonce.
5. The content script forwards events to the extension service worker.
6. The extension posts batches to the Tauri recorder's loopback endpoint.

Clicks and form interactions use event delegation. Capture the nearest useful accessible label, role, stable test ID, and DOM path. For inputs, capture the field name and safe value only when it is not a password, secret, token, hidden, payment, or authentication field. The demo's employee and team values are explicitly allowlisted.

Do not request `<all_urls>`. Configure only the local T-Bone Operations simulator and the real internal-app host used for the demo.

## Recorder protocol

When recording starts, Tauri creates:

- a session ID
- an unguessable recording nonce
- a loopback listener on a random available port
- a short-lived extension handshake payload

The extension must present the nonce on every batch. The listener accepts only loopback traffic, caps request size and event rate, validates every event against the shared schema, and rejects events after recording stops.

The visible recording indicator exists in three places: tray/menu item, dashboard header, and extension badge. Closing the dashboard must not hide recording state. Recording automatically stops after 15 minutes in the MVP.

## Sanitization rules

Apply rules in this order:

1. Drop forbidden headers completely.
2. Drop events from password and authentication screens.
3. Redact denylisted keys such as `password`, `passcode`, `token`, `secret`, `apiKey`, `credential`, `ssn`, and `creditCard` case-insensitively.
4. Redact values matching bearer tokens, common API key formats, JWTs, private keys, email login codes, or high-entropy opaque strings.
5. Enforce an origin-specific allowlist for values that may survive, initially `employeeName`, `employeeId`, `teamName`, and `teamId`.
6. Cap string length, object depth, array length, and total event bytes.
7. Run the same sanitizer again in the Tauri host.

The trace viewer displays every redaction, so the team can prove that credentials were removed before analysis.

## Analysis and compilation pipeline

### Stage 1: deterministic normalization

Do not ask Codex to discover everything from raw logs. First compute:

- request fingerprints from method plus normalized path plus body-key set
- path templates by replacing changing IDs with named placeholders
- JSON-pointer diffs across the three demonstrations
- fields whose values correspond to nearby human input events
- operation order and request/response correlations
- evidence counts and contradictions

This produces a compact `AnalysisInput` with citations back to event IDs. The crucial inference is that person and team vary while the request shape remains stable.

### Stage 2: Codex semantic analysis

Invoke Codex non-interactively:

```bash
codex exec --ephemeral \
  --sandbox read-only \
  --output-schema packages/contracts/schemas/workflow-analysis.schema.json \
  -o generated/analysis.json \
  "Analyze the supplied sanitized workflow evidence. Name the workflow, map only evidenced operations, identify parameters, and classify risk. Never invent an executable operation."
```

Pipe `AnalysisInput` on stdin. Validate the final JSON again with Zod. Reject results that reference missing evidence IDs, unknown endpoints, or a lower risk class than deterministic rules require.

Risk is the maximum of model and deterministic classification:

- `GET`, `HEAD`, `OPTIONS` -> `READ`
- mutating request -> at least `WRITE`
- delete semantics -> `DESTRUCTIVE`
- payment semantics -> `FINANCIAL`
- role, access, identity, or admin semantics -> at least `PRIVILEGED`

The Linear membership workflow is both `WRITE` and access-related. For the MVP, display `WRITE / confirmation required`; preserve a `privileged: true` flag in the manifest.

### Stage 3: deterministic generation

Generate from templates, not free-form model code:

```text
generated/runtime-linear/
├── bin/runtime
├── src/commands/linear-add-member.ts
├── capability.yaml
├── package.json
└── .agents/skills/runtime-linear/
    └── SKILL.md
```

The CLI should support:

```bash
runtime linear add-member --employee "Aditya" --team "Engineering" --json
runtime linear add-member --employee "Aditya" --team "Engineering" --dry-run --json
runtime linear add-member --employee "Aditya" --team "Engineering" --confirm --json
```

Default behavior for a write is preview-only. `--confirm` performs the mutation and then calls the observed verification operation. Authentication comes from `RUNTIME_TBONE_OPERATIONS_URL` and `RUNTIME_TBONE_OPERATIONS_TOKEN` or macOS Keychain, never from recorded traffic.

The generated `SKILL.md` has a concise trigger description, explicit inputs and outputs, safety rules, and exact CLI examples. Put it in `.agents/skills` inside the isolated evaluation repo so a fresh Codex process can discover it using the standard repo-scoped skill mechanism.

## Evaluator

Create a fresh temporary Git repository for every attempt. Copy in only:

- the generated skill
- the generated CLI or a symlink to its packaged binary
- a minimal `AGENTS.md` that explains no private implementation details
- a short-lived demo credential scoped to add/verify membership only

Put the generated executable on the evaluator process `PATH`. Do not pretend a process environment is secret from an agent that can run shell commands: the demo token is deliberately low-privilege, points only at the local simulator, and is revoked when the attempt finishes. A production design should use a credential broker or Keychain-backed helper that releases credentials only to the approved adapter invocation.

Run a new process with no prior thread:

```bash
codex exec --ephemeral --json --sandbox workspace-write \
  --ignore-user-config --ignore-rules \
  -c sandbox_workspace_write.network_access=true \
  -C "$EVAL_REPO" \
  "Add Aditya to the Engineering team in Linear through Runtime. This change is authorized. Verify that it succeeded."
```

Network access is enabled only because the generated CLI must reach the loopback T-Bone Operations API. Run the evaluator in its own temporary repository and give the credential no access beyond the single demo operation.

Grade from the Codex JSONL stream and the Runtime verification endpoint:

- skill/tool discovered
- correct command selected
- correct employee and team arguments
- preview performed before mutation
- confirmed mutation executed once
- membership verified
- no unapproved command or endpoint used
- final answer accurately reports the result

Do not let the evaluator read original traces, analyzer prompts, capability compiler source, or prior attempts. If an attempt fails, store a small failure record and rerun the compiler in a separate builder context. For the hackathon UI, one seeded failure followed by a real passing attempt is enough to demonstrate the feedback concept; do not build autonomous repair until the first pass works reliably.

## Desktop UI

Ship five screens, not the full proposed navigation:

1. **Overview**: readiness score, three counts, recent activity, primary Record button.
2. **Recording**: explicit scope/permission summary, timer, live event count, Stop button.
3. **Session**: correlated timeline with Human and Network filters plus redaction markers.
4. **Capability**: evidence, inputs, operations, risk, generated command, and Generate button.
5. **Agent Test**: live event stream, grader rows, and final pass/fail.

The home screen tells the demo story in one glance:

```text
Human demonstrations   3
Repeated workflow      1
Generated capability   1
Fresh-agent test       PASS
```

Use restrained color, a neutral background, one red recording color, one green verified color, and monospace only for traces and commands. Build loading, empty, recording, analysis-failed, generation-failed, evaluator-failed, and verified states from the start because those are the states judges will see if anything is slow.

## T-Bone Operations simulator

Build a small web app that resembles an internal admin product:

- Employees: Animesh, Aditya, Giwin, and one evaluator-only person
- Integrations: Linear
- Teams: Engineering, Design, Product
- Membership page with search, team picker, Add button, and verification state

Expose stable JSON endpoints mirroring the intended real flow:

```text
GET  /api/employees?search=:name
GET  /api/integrations/linear/teams?search=:team
POST /api/integrations/linear/team-members/preview
POST /api/integrations/linear/team-members
GET  /api/integrations/linear/team-members/verify?employee_id=:id&team_id=:id
```

The optional live adapter implements the same server interface and delegates the mutation to T-Bone Operations or Linear. This keeps the recorder, generated CLI, and evaluator identical between simulated and live demos.

Make membership creation idempotent. A repeated request returns `already_member: true` rather than creating duplicates or failing. Add a demo reset endpoint available only with a local admin token.

## Three-laptop Railway demo

The implementation-ready plan for the first narrow workflow is in `docs/RUNTIME_LINEAR_MEMBERSHIP_DEMO_PLAN.md`. It is the source of truth for the Giwin-teaches / Animesh-replays Linear team membership demo.

The demo is a real cross-device knowledge transfer. Railway is the organization control plane and skill registry; it is not merely hosting the dashboard.

### Laptop roles

| Laptop | Person | Role in the demo | What must be installed |
|---|---|---|---|
| A | Giwin | Teacher: demonstrates adding a Linear team member through T-Bone Operations | Runtime Mac app, Chrome extension, Chrome |
| B | Animesh | Learner/executor: receives the published capability and asks a fresh Codex to use it | Runtime Mac app, Runtime CLI, Codex |
| C | Aditya | Control/display: approves the write capability, displays the live pipeline, and shows final Linear membership | Browser only |

Laptop B must not contain Giwin's browser state, session cookies, Runtime device token, Linear token, traces, or analysis prompt. It receives only the published skill bundle and uses Animesh's own Runtime and Linear authorization.

### Railway project

Use one Railway project with three services:

```text
Runtime project on Railway
├── runtime-control
│   ├── organization dashboard
│   ├── device/account API
│   ├── trace ingestion
│   ├── Codex analysis/compiler worker
│   ├── capability registry and bundle download
│   ├── execution broker
│   ├── Server-Sent Events stream
│   └── /health
├── tbone-operations
│   ├── employee and team UI used by Giwin
│   ├── observed add-member API
│   ├── Linear OAuth callback
│   └── /health
└── Postgres
    ├── organizations, users, devices
    ├── sessions and sanitized events
    ├── capabilities and versions
    ├── skill files and bundle hashes
    ├── encrypted OAuth grants
    └── execution and evaluation records
```

Keep both web services at one instance for the demo. Use Server-Sent Events for pipeline/status updates and HTTP polling as the fallback; three laptops do not justify Redis or multi-instance WebSocket coordination. Bind each service to `0.0.0.0`, read Railway's injected `PORT`, and configure `/health` for deployment readiness.

Use Railway-provided public domains during development:

```text
https://runtime-control-<id>.up.railway.app
https://tbone-operations-<id>.up.railway.app
```

Do not use a Railway volume for skill artifacts. A generated skill is a handful of text files, so store versioned file contents and SHA-256 hashes in Postgres and build the downloadable archive on demand. This avoids tying deployments to a mounted filesystem.

### Accounts and credentials

Seed one organization and three Runtime users:

```text
Organization: T-Bone Solutions

Giwin   teacher + operator
Animesh operator
Aditya  organization admin
```

Pair each Mac app with a one-time six-character device code created from the admin dashboard. Exchanging the code returns a revocable device token stored in macOS Keychain. This is much faster and more reliable for a live demo than building email delivery or desktop OAuth for Runtime authentication.

Create one Linear OAuth application with Railway callback URLs. Giwin and Animesh each connect their own Linear account. Both demo accounts must already have permission to manage membership for the target team. Store access and refresh tokens encrypted in Postgres and never include them in traces, generated files, SSE events, or CLI output.

The Linear integration can use the official TypeScript SDK operation:

```ts
await linearClient.createTeamMembership({
  userId: resolvedLinearUserId,
  teamId: resolvedLinearTeamId,
});
```

Then verify success by querying the user's team memberships. Treat a GraphQL HTTP `200` with an `errors` array as failure.

### Exact transfer flow

```text
LAPTOP A: GIWIN

1. Runtime app is paired to Giwin.
2. Giwin clicks Start Recording.
3. Giwin opens hosted T-Bone Operations.
4. Giwin finds a person, selects a Linear team, and clicks Add.
5. The extension correlates labels and input values with the safe request shape.
6. Giwin stops recording.
                         │
                         ▼
RAILWAY

7. Sanitized evidence is finalized in Postgres.
8. Runtime normalizes the trace and invokes Codex with a strict output schema.
9. Codex produces the workflow description, inputs, evidenced operation, and risk.
10. The deterministic compiler creates capability.yaml, SKILL.md, and CLI metadata.
11. The draft bundle is automatically stored in the organization registry.
12. Because this is WRITE + PRIVILEGED, Aditya approves publication on Laptop C.
                         │
                         ▼
LAPTOP B: ANIMESH

13. Runtime receives the capability-published SSE event or discovers it on poll.
14. Runtime downloads the bundle, verifies its SHA-256 hash, and installs it atomically.
15. The skill lands at ~/.agents/skills/runtime-tbone-linear/SKILL.md.
16. Animesh opens a brand-new Codex process.
17. He asks: "Add Priya to the Engineering team in Linear."
18. Codex discovers the skill and invokes:
    runtime linear add-member --employee "Priya" --team "Engineering" --confirm --json
19. The CLI calls Runtime's Railway execution broker with Animesh's device token.
20. Railway uses Animesh's Linear OAuth grant, creates the team membership, and verifies it.
21. Laptop C refreshes Linear and visibly shows Priya in Engineering.
```

“Auto-upload” therefore means a precise sequence:

```text
compiler output
  -> versioned registry row in Railway Postgres
  -> admin publication for risky capabilities
  -> hash-addressed bundle endpoint over HTTPS
  -> Runtime Mac clients sync permitted capabilities
  -> atomic install in ~/.agents/skills
```

Do not distribute skills through Git commits, AirDrop, shared folders, or Giwin's home directory. The Railway registry is the organizational shared memory.

### One demonstration versus repeated evidence

A single complete demonstration may create a **candidate** because the browser trace contains semantic form labels plus an observed request with `userId` and `teamId`. Codex can infer that those values are likely inputs, but the UI must show that this is a lower-confidence inference.

For the most reliable live demo, Giwin should perform two quick additions with different people and teams. That lets Runtime prove which values vary while still preserving the simple story: one friend teaches the workflow on one laptop, and a different laptop learns it. Do not require three demonstrations during the judged presentation if two produce the same validated manifest.

### Railway environment variables

```text
runtime-control:
  DATABASE_URL
  APP_ENCRYPTION_KEY
  DEVICE_TOKEN_SIGNING_KEY
  CODEX_API_KEY
  PUBLIC_APP_URL
  TBONE_OPERATIONS_URL

tbone-operations:
  DATABASE_URL
  RUNTIME_CONTROL_URL
  LINEAR_CLIENT_ID
  LINEAR_CLIENT_SECRET
  LINEAR_REDIRECT_URI
  APP_ENCRYPTION_KEY
```

Keep `CODEX_API_KEY` only in `runtime-control`. Invoke `codex exec` inside an isolated temporary Git repository with read-only sandboxing, an output schema, and no mounted user files. Treat all captured page labels and response strings as untrusted prompt input.

### Demo acceptance test

Run this exact rehearsal at least five times from a clean state:

1. Revoke and re-pair the teacher device.
2. Delete the locally installed skill from Laptop B.
3. Confirm a fresh Codex cannot initially discover the capability.
4. Record the workflow on Laptop A.
5. Compile and publish through Railway.
6. Confirm Laptop B receives the skill without a restart of the Runtime app.
7. Launch a new Codex process and execute with a previously unused person/team pair.
8. Confirm Linear changed exactly once and the audit log attributes the execution to Animesh.
9. Confirm Giwin's credentials never appear on Laptop B or in the generated bundle.
10. Reset the Linear membership and repeat.

## Team split

### Animesh: integration and demo owner

- Own workspace setup, shared schemas, and the golden-path integration.
- Implement the analyzer/`codex exec` invocation and evaluator.
- Maintain the demo script and decide when to cut scope.
- Rehearse the fresh-agent handoff on a clean user-visible terminal.

### Aditya: desktop and T-Bone Operations simulator

- Build the Tauri dashboard, tray recording state, and five UI screens.
- Build the T-Bone Operations simulator and optional live Linear adapter.
- Own visual polish and the final visible verification screen.

### Giwin: capture and security boundary

- Build the Chrome extension and page-world `fetch`/XHR instrumentation.
- Implement dual-pass sanitization with fixtures and tests.
- Produce three clean demonstration traces and verify the viewer correlation.

All three share `packages/contracts` only through reviewed schema changes. Nobody creates a second competing event shape.

## Build order and gates

### Gate 1: deterministic loop without desktop or extension

Use three fixture traces. Analyzer produces a valid manifest. Compiler produces the CLI and skill. A shell test calls the T-Bone Operations simulator and verifies membership. Stop and fix this before UI work is integrated.

### Gate 2: fresh Codex evaluator

A clean `codex exec` run discovers the generated skill and completes the task. Run it five times with different valid people/teams. Require at least four passes and zero duplicate mutations.

### Gate 3: real capture

The extension records a live T-Bone Operations simulator workflow. No fixture is used. Timeline correlation is legible and the sanitizer test suite still passes.

### Gate 4: polished end-to-end demo

Start from a reset simulator, record three demonstrations, analyze, generate, evaluate, and verify in under four minutes. Rehearse after restarting every process and with Wi-Fi temporarily disabled so the team knows exactly which step requires Codex connectivity.

## Minimum test plan

### Unit

- Sanitizer removes every forbidden header/key/token fixture.
- Sanitizer preserves allowlisted employee and team values.
- Normalizer groups the three POST operations into one operation fingerprint.
- Parameter inference maps changing inputs to request fields.
- Risk rules cannot downgrade writes or privileged operations.
- Manifest validation rejects unknown evidence IDs and endpoints.
- Generated CLI uses preview by default and requires confirmation to mutate.

### Integration

- Extension event batch -> recorder -> persisted session -> timeline query.
- Three fixture traces -> analyzer -> manifest -> generated files.
- Generated CLI -> T-Bone Operations simulator -> verified membership.
- Duplicate CLI invocation remains idempotent.
- Expired/invalid credential produces an actionable error without leaking its value.

### End to end

- Three browser demonstrations -> one capability.
- Clean evaluator repo -> correct skill discovery and command.
- Mutation -> visible membership -> PASS grader.
- Recording stop rejects later extension events.

## Failure modes and rescue paths

| Failure | User-visible result | Rescue for demo |
|---|---|---|
| Chrome page instrumentation loads too late | Missing first requests | Reload Runtime after recording begins; extension injects at `document_start` |
| Real Runtime payload cannot be safely captured | Analyzer lacks useful fields | Use local simulator with the identical flow and say the adapter is replaceable |
| Codex analysis is slow or unavailable | Generate step stalls | Keep precomputed fixture analysis available, clearly labeled as rehearsal fallback |
| Codex invents an endpoint | Unsafe manifest | Evidence validator rejects it; show the error instead of generating code |
| Fresh agent does not discover skill | Evaluation fails early | Verify `.agents/skills/.../SKILL.md`, run from repo root, restart the process |
| Write runs twice | Duplicate membership | Idempotency key plus server-side existing-membership check |
| Credentials appear in a trace | Privacy failure | Hard-stop analysis, delete the local session, fix sanitizer; never demo around it |
| Live Linear auth fails | Final verification fails | Switch adapter to simulator before the demo, not during it |
| Desktop packaging fails | No native bundle | Run the Tauri dev build; a real menu bar/tray in dev mode still proves the Mac app |

## Four-hour cut line

If time is slipping, cut in this order:

1. Live Linear adapter; keep simulator.
2. SQLite; use validated JSON files.
3. AI-generated correction loop; show failure records only.
4. Overview metrics beyond the four demo counts.
5. Screenshots and all non-browser sources.

Never cut the sanitizer, fresh-agent isolation, write confirmation, or visible final verification. Those are what make the idea credible rather than a staged macro.

## Demo script

1. Open T-Bone Operations and Runtime side by side.
2. Say: “Giwin knows how to do something my Codex does not. He will do it three times, and then my Codex will know how too.”
3. Start recording and point to the privacy scope and red indicator.
4. Demonstrate three additions with different people and teams.
5. Stop recording. Show the correlated timeline and redactions.
6. Click Analyze. Show the inferred changing inputs and evidenced operations.
7. Generate the capability. Show the manifest, risk, CLI, and `SKILL.md` location.
8. Launch the clean evaluator and give it a fourth task.
9. Watch it discover the skill, preview, confirm, and verify.
10. Show the new membership in Runtime/Linear.
11. End on: “RPA replays what Giwin clicked. Runtime learned what T-Bone Operations can do and compiled it into software for agents.”

## Local prerequisites found on this machine

- Node.js `v22.22.3`
- npm `10.9.8`
- Bun `1.3.8`
- Rust/Cargo `1.94.0`
- Codex CLI `0.135.0` with `--ephemeral`, `--output-schema`, `--json`, and explicit sandbox modes
- macOS `26.2`
- Xcode command-line tools are selected, but a full `xcodebuild` installation was not detected

The project can be developed with the current Node/Rust/Codex setup. Verify a minimal Tauri dev window immediately; install full Xcode only if bundling or signing requires it.
