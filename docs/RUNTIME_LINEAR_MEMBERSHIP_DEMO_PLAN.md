# Runtime: Linear Team Membership Demo Plan

> **Superseded:** Runtime's current demo uses the custom T-Bone Access Console, not Linear. Read `docs/RUNTIME_HANDOFF.md` before using any material in this document. Infrastructure, safety, synchronization, and testing ideas may be reused only after replacing the Linear-specific workflow.

## Demo in one sentence

Giwin adds an employee to a Linear team on Laptop A; Runtime observes the workflow, turns it into a reusable organization skill, publishes it through Railway, and a fresh Codex session on Laptop B uses that skill to add a different employee to a different Linear team—with Laptop C showing the live Runtime audit trail and the verified Linear result.

## 1. The demo contract

This demo proves one narrow idea end to end:

> One employee teaches Runtime a real business workflow once, and another employee can safely repeat it without being taught manually.

The workflow is specifically:

> Add an existing Linear workspace user to an existing Linear team.

The demo is successful only if all of the following are true:

1. Giwin performs the workflow through the visible T-Bone Operations app.
2. Runtime captures enough evidence to understand the intent and the important inputs.
3. Runtime generates a human-readable workflow description and a machine-executable capability.
4. Giwin can inspect and approve the generated capability before it is shared.
5. The capability is published to the T-Bone Solutions organization.
6. Laptop B receives the generated Codex skill automatically.
7. A brand-new Codex process on Laptop B discovers and uses the skill.
8. The second run uses Animesh's Linear identity—not Giwin's credentials or session.
9. Runtime requires a confirmation before the membership-changing action.
10. Linear shows the new team membership, and Runtime records a complete audit trail.

The demo does not need to prove arbitrary desktop automation, general computer vision, or support for every SaaS product.

## 2. The three laptops

| Laptop | Person | Role in demo | What is visible |
|---|---|---|---|
| A | Giwin | Teacher | T-Bone Operations app, Runtime recorder, generated workflow review |
| B | Animesh | Learner/executor | Runtime agent, local skill directory, fresh Codex session |
| C | Aditya | Admin/display | Runtime organization dashboard and Linear verification |

Each laptop has its own Runtime user and device record. Giwin and Animesh each connect their own Linear account. No OAuth token is copied between machines.

## 3. Demo topology

```text
Laptop A: Giwin
  T-Bone Operations app
           |
           | sanitized workflow events
           v
Railway
  runtime-control
    - authentication and device pairing
    - capture ingestion
    - workflow analyzer/compiler
    - capability registry
    - skill bundle delivery
    - guarded execution adapter
    - audit event stream
  tbone-operations
    - demo employee/team UI
  PostgreSQL
           |
           | published bundle + hash
           v
Laptop B: Animesh
  Runtime Mac agent
    -> ~/.agents/skills/runtime-tbone-linear/
    -> fresh Codex session
    -> runtime linear add-member ...
           |
           | execution request using Animesh's connection
           v
Railway runtime-control
  -> Executor-backed Linear operation
  -> Linear GraphQL API
  -> verification query

Laptop C: Aditya
  Runtime dashboard + Linear team page
```

Use HTTPS for ordinary requests and Server-Sent Events for publication and audit updates. If SSE becomes unstable during the hackathon, poll every two seconds; that does not change the product contract.

## 4. Architecture decision: how Executor fits

Executor is useful here, but it is not Runtime itself.

### Runtime owns

- workflow recording and event sanitization;
- turning evidence into a workflow model;
- organization membership and device pairing;
- capability versions and publication state;
- generated `SKILL.md` files;
- cross-device skill synchronization;
- Runtime's user-facing approval and audit experience;
- deciding which actions are safe, risky, or prohibited.

### Executor owns

- the catalog of callable operations;
- the deterministic execution boundary;
- policy checks before tool execution;
- pause/approve/resume behavior;
- credential-provider integration;
- the final Linear API call and normalized result.

### What not to do for this demo

- Do not fork Executor.
- Do not expose Executor as the user-facing product.
- Do not deploy the full Executor self-hosted UI and authentication stack unless the embedded-package spike fails and it is demonstrably faster.
- Do not let Codex issue arbitrary Linear GraphQL.
- Do not generate and execute arbitrary JavaScript from a recorded session.

### Integration spike and fallback

Time-box the Executor integration spike to 45 minutes.

The spike passes when a minimal Railway-compatible service can:

1. initialize the published Executor SDK;
2. expose one typed Linear operation;
3. pause for an approval decision;
4. resume idempotently;
5. return a normalized success or error result.

Pin exact package versions after the spike; do not depend on floating `latest` versions during the demo.

If package or Effect-version friction prevents the spike from passing, keep the same `ExecutionAdapter` interface and implement the adapter with `@linear/sdk`. This is an implementation fallback, not a product change. Runtime's skill, approval, audit, and API contracts remain identical, and Executor can replace the adapter after the demo.

## 5. The user-facing T-Bone Operations app

The visible app should be intentionally small and believable. It has three pages:

### Employees

- employee name;
- work email;
- Linear account status;
- current teams;
- `Manage teams` action.

### Add employee to team

- searchable employee selector;
- searchable Linear team selector;
- membership preview;
- `Add to team` button;
- success state with employee and team names.

### Activity

- who performed the action;
- what changed;
- when it happened;
- whether Runtime was recording.

The app should call Runtime's backend, which performs the Linear action through the same execution adapter later used by the generated skill. That creates one reliable path for both teaching and replay.

## 6. Accounts and setup

### Runtime

Create one organization:

- Organization: `T-Bone Solutions`
- Slug: `tbone-solutions`

Create three users:

- Giwin — member and workflow publisher;
- Animesh — member and workflow executor;
- Aditya — organization admin.

Pair one device to each account using a short-lived, single-use code. The Mac app stores only its device refresh token in Keychain.

### Linear

Create or choose:

- one Linear workspace accessible to Giwin and Animesh;
- at least two teams;
- at least two existing users who are not initially members of the chosen target teams;
- a Linear OAuth application with the Railway callback URL.

Giwin and Animesh must separately authorize Runtime. Before rehearsal, verify both accounts have permission to manage the target teams.

### Demo records

Prepare two non-overlapping examples:

- Teaching: add `Maya Chen` to `Customer Success`.
- Replay: add `Noah Williams` to `Revenue Operations`.

Never replay the exact employee/team pair used during teaching. That makes it visually obvious that Runtime learned a reusable procedure instead of replaying coordinates or copying the original request.

## 7. Railway deployment

Use one Railway project with these resources:

### `runtime-control`

A single Node/Bun service containing:

- API;
- OAuth callback;
- capture ingestion;
- analyzer and compiler worker;
- registry and bundle endpoints;
- dashboard;
- SSE publication/audit stream;
- Executor-backed `ExecutionAdapter`.

It must bind to `0.0.0.0` and use Railway's `PORT` variable.

### `tbone-operations`

The small teaching UI. It talks to `runtime-control` over the Railway private network where possible.

### PostgreSQL

Use Railway Postgres and `DATABASE_URL`. Do not add a persistent volume to the app services for this demo.

### Required environment variables

```text
DATABASE_URL
PUBLIC_APP_URL
TBONE_APP_URL
SESSION_SECRET
DEVICE_TOKEN_SECRET
LINEAR_CLIENT_ID
LINEAR_CLIENT_SECRET
LINEAR_REDIRECT_URI
OAUTH_ENCRYPTION_KEY
CODEX_API_KEY
CODEX_MODEL
CAPABILITY_SIGNING_KEY
```

### Deployment checks

- `GET /health` returns `200` only after the database is reachable.
- OAuth redirect URLs use the final Railway public domain.
- SSE reconnects with a last-event ID.
- CORS allows only the T-Bone app and local Runtime agent origins.
- Production logs never print OAuth tokens, captured text fields, or authorization headers.

## 8. Minimal data model

| Table | Essential fields |
|---|---|
| `organizations` | `id`, `name`, `slug` |
| `users` | `id`, `organization_id`, `email`, `display_name`, `role` |
| `devices` | `id`, `user_id`, `name`, `public_key`, `last_seen_at` |
| `oauth_connections` | `id`, `user_id`, `provider`, encrypted tokens, scopes, expiry |
| `recording_sessions` | `id`, `user_id`, app, status, started/ended timestamps |
| `recording_events` | `id`, `session_id`, sequence, sanitized payload, timestamp |
| `capabilities` | `id`, `organization_id`, `slug`, current version, status |
| `capability_versions` | `id`, `capability_id`, version, manifest, content hash, evidence |
| `publications` | `id`, `version_id`, publisher, published timestamp |
| `device_syncs` | `device_id`, `version_id`, state, installed hash, timestamp |
| `executions` | `id`, `version_id`, actor, inputs, state, approval state, result |
| `audit_events` | `id`, `organization_id`, actor, event type, redacted payload, timestamp |

Do not store raw screenshots, cookies, authorization headers, passwords, or full page HTML.

## 9. Recording the teaching run

The browser component captures semantic application events, not the entire screen.

Capture:

- route changes;
- stable element labels and roles;
- selected employee name and stable employee ID;
- selected team name and stable team ID;
- button intent;
- the sanitized request shape;
- the sanitized response status;
- success UI text;
- timestamps and causal ordering.

Redact twice:

1. in the browser before transmission;
2. on the server before persistence.

Drop:

- cookies;
- bearer tokens;
- OAuth codes;
- passwords;
- unrelated input values;
- raw request/response bodies not explicitly allow-listed.

The teaching sequence is:

1. Giwin clicks `Start teaching Runtime`.
2. Runtime shows the current capture boundary.
3. Giwin opens Employees.
4. Giwin chooses Maya Chen.
5. Giwin chooses Customer Success.
6. Giwin reviews the preview.
7. Giwin clicks `Add to team`.
8. Runtime's backend resolves IDs and invokes the Linear membership operation.
9. Linear accepts the mutation.
10. Runtime verifies the resulting membership.
11. The T-Bone app shows success.
12. Giwin clicks `Stop and create skill`.

## 10. Workflow analysis contract

The analyzer receives only sanitized ordered events. It must return structured JSON validated by a schema.

Illustrative output:

```json
{
  "name": "Add an employee to a Linear team",
  "slug": "linear-add-team-member",
  "summary": "Adds an existing Linear workspace user to an existing team and verifies the membership.",
  "inputs": [
    { "name": "employee", "type": "string", "required": true },
    { "name": "team", "type": "string", "required": true }
  ],
  "operations": [
    "resolve_linear_user",
    "resolve_linear_team",
    "preview_team_membership",
    "create_team_membership",
    "verify_team_membership"
  ],
  "risk": "privileged_write",
  "approval": "required",
  "evidence_event_ids": ["evt_04", "evt_07", "evt_09", "evt_10"]
}
```

The server must reject analyzer output that:

- references an operation not present in the allow-listed catalog;
- omits evidence for the mutation;
- marks the membership change as read-only;
- includes secrets or captured credentials;
- hard-codes the demonstrated employee or team as the only allowed values.

## 11. Compiled capability bundle

The compiler produces a deterministic, signed bundle:

```text
runtime-tbone-linear/
  SKILL.md
  capability.json
  bundle.json
```

### `capability.json`

Contains:

- stable capability ID and version;
- organization ID;
- typed inputs;
- allow-listed operation sequence;
- risk classification;
- approval requirement;
- verification rule;
- minimum Runtime agent version;
- content hash.

It contains no OAuth credentials and no executable model-generated code.

### `SKILL.md`

The generated skill should be short and operational:

```markdown
---
name: runtime-tbone-linear
description: Add an existing T-Bone Solutions employee to an existing Linear team using Runtime's approved organization workflow.
---

# Add an employee to a Linear team

Use this skill when a user asks to add, assign, or grant an employee membership in a Linear team.

1. Identify the employee and team from the request.
2. If either is ambiguous, use Runtime's read-only lookup command and ask the user to choose.
3. Preview the exact membership change.
4. Ask for confirmation before execution.
5. Run `runtime linear add-member --employee "<employee>" --team "<team>" --confirm --json`.
6. Report the verified Linear result. Never claim success from the mutation response alone.
```

### `bundle.json`

Contains file hashes, bundle version, signing metadata, publication timestamp, and registry URL.

## 12. CLI contract used by Codex

The local Runtime agent installs a thin CLI. The primary command is:

```bash
runtime linear add-member \
  --employee "Noah Williams" \
  --team "Revenue Operations" \
  --confirm \
  --json
```

Supporting commands:

```bash
runtime linear find-users --query "Noah" --json
runtime linear find-teams --query "Revenue" --json
runtime linear add-member --employee "Noah Williams" --team "Revenue Operations" --dry-run --json
runtime skills status --json
runtime skills sync --json
```

The CLI sends the request to `runtime-control`; it never reads Linear tokens locally. The JSON response has a stable shape:

```json
{
  "execution_id": "exec_123",
  "status": "verified",
  "employee": { "id": "...", "name": "Noah Williams" },
  "team": { "id": "...", "name": "Revenue Operations" },
  "membership_id": "...",
  "verified_at": "2026-08-23T20:00:00Z"
}
```

## 13. Guarded Linear execution

Expose exactly these operations through the execution adapter:

- `linear.users.search`
- `linear.teams.search`
- `linear.teamMembership.preview`
- `linear.teamMembership.create`
- `linear.teamMembership.verify`

The write operation receives stable `userId` and `teamId`, equivalent to Linear's team membership creation input. Its policy is:

```text
read-only lookup: allow
preview: allow
create membership: require explicit confirmation
duplicate membership: return a successful no-op with existing membership
ambiguous user/team: stop and request disambiguation
archived team: deny
actor lacks permission: deny with actionable error
token expired: refresh once, otherwise reconnect account
```

Execution order:

1. authenticate the Runtime user and device;
2. load that user's Linear connection;
3. resolve employee and team;
4. reject ambiguity;
5. check current membership;
6. produce a preview and approval request;
7. consume one approval decision;
8. invoke the Linear mutation with an idempotency key at Runtime's boundary;
9. query Linear for the resulting membership;
10. mark the execution verified only after the query succeeds;
11. append redacted audit events.

## 14. Publishing and cross-device sync

After analysis, Laptop A shows:

- workflow name and description;
- generalized inputs;
- exact allowed operations;
- risk level;
- captured evidence summary;
- `Publish to T-Bone Solutions` button.

Publishing creates an immutable capability version and emits an organization event.

Laptop B's agent then:

1. receives the publication event;
2. downloads the bundle over HTTPS;
3. verifies organization, signature, and file hashes;
4. writes to a temporary versioned directory;
5. atomically replaces `~/.agents/skills/runtime-tbone-linear`;
6. reports the installed hash to the server;
7. shows `Skill ready` in the UI.

Do not mutate a skill in place while Codex may be reading it.

## 15. Proving it is shared memory, not session leakage

Before the replay:

- close the Codex process used during development;
- show that Laptop B has no Giwin browser session;
- show that Laptop B is signed into Runtime as Animesh;
- show that the generated skill exists locally;
- start a brand-new Codex task;
- ask only: `add Noah Williams to the Revenue Operations team in Linear`.

Codex must infer the generated skill from its description, obtain confirmation, call the Runtime CLI, and report the verified result.

## 16. Laptop C dashboard

Laptop C shows a simple organization timeline:

```text
Giwin started teaching "Add an employee to a Linear team"
Runtime captured 12 sanitized events
Runtime generated capability v1
Giwin published capability v1
Animesh's Mac installed capability v1
Animesh requested a membership preview
Animesh approved the Linear team membership change
Runtime executed the action as Animesh
Runtime verified Noah Williams -> Revenue Operations
```

Clicking an event may show redacted inputs and IDs, but never tokens or unrelated captured content.

## 17. Build order

Build the risky proof first.

### Gate 0 — real Linear write from Railway

- Complete OAuth as Animesh.
- Resolve a real Linear user and team.
- Create a team membership.
- Verify it with a separate query.
- Remove the test membership.

Do not build recording until this works.

### Gate 1 — hard-coded capability transfer

- Hand-author the final `SKILL.md` and capability manifest.
- Publish it from Railway.
- Auto-install it on Laptop B.
- Use a fresh Codex session to perform the second real Linear mutation.

This produces a thin end-to-end demo before any AI analysis exists.

### Gate 2 — fixture trace to generated bundle

- Feed a checked-in sanitized event fixture to the analyzer.
- Validate structured output.
- Compile the exact same bundle format used in Gate 1.
- Diff generated output against a golden fixture.

### Gate 3 — live recording

- Capture the real teaching flow.
- Show event count and capture boundary.
- Generate the same validated workflow from live evidence.
- Require Giwin's publication approval.

### Gate 4 — presentation polish

- Add the Laptop C timeline.
- Add clear recording, analyzing, published, installed, and verified states.
- Rehearse resets and failure recovery.

## 18. Team split

### Giwin — capture and Mac agent

- browser capture bridge;
- client-side allow-list and redaction;
- recording controls;
- device pairing;
- bundle download, signature verification, and atomic skill installation;
- local CLI packaging.

### Aditya — T-Bone app and admin view

- employee/team teaching UI;
- Runtime account screens;
- Linear OAuth screens and connection status;
- organization activity dashboard;
- demo seed/reset controls.

### Animesh — control plane and execution

- Railway and Postgres;
- ingestion and data model;
- analyzer schema and compiler;
- capability registry/publication;
- Executor integration spike and `ExecutionAdapter` fallback;
- Linear mutation/verification;
- end-to-end integration and rehearsal.

Agree on the event schema, capability schema, and CLI JSON contract before parallel implementation begins.

## 19. Test matrix

### Happy path

- Giwin records teaching run.
- Analyzer generates generalized workflow.
- Giwin publishes.
- Laptop B installs.
- fresh Codex finds skill.
- Animesh confirms.
- Linear changes.
- verification and audit succeed.

### Required edge cases

- employee name matches two users;
- team name matches two teams;
- employee is already a member;
- team is archived;
- Linear token expires before execution;
- Linear returns success but verification query does not show membership;
- confirmation is reused or replayed;
- Laptop B loses network during bundle download;
- bundle hash or signature is invalid;
- skill version is published while an execution is in progress;
- capture includes an authorization header;
- analyzer invents an unapproved operation;
- Giwin's connection works but Animesh lacks permission.

## 20. Demo reset procedure

Create an admin-only reset endpoint or script that:

1. removes only the two known demo team memberships;
2. archives previous demo recording sessions;
3. keeps capability v1 available or resets it explicitly;
4. resets device sync acknowledgements if needed;
5. returns a checklist of the expected starting state.

Run the reset at the beginning of every full rehearsal. Never perform live cleanup by manually guessing IDs on stage.

## 21. Failure recovery on stage

| Failure | Recovery |
|---|---|
| Analyzer is slow or unavailable | Load the pre-generated bundle from the sanitized teaching trace and visibly label it as fallback |
| SSE misses the publication | Click `Sync now`; use the same registry endpoint |
| Codex does not discover the skill | Start a fresh process after confirming the installed directory and manifest |
| Executor package integration breaks | Switch the server configuration to the `@linear/sdk` adapter with identical contracts |
| OAuth expires | Reconnect the affected user's account; never substitute another user's token |
| Target is already a member | Use the prepared second target pair or run the reset procedure |
| Railway becomes unreachable | Show the recorded rehearsal only as an emergency fallback; do not claim the live demo succeeded |

## 22. Scope cuts

Cut these before compromising the core proof:

- custom domain;
- native Swift UI polish;
- screen/video recording;
- generic website support;
- arbitrary generated JavaScript;
- separate Executor deployment;
- WebSockets if SSE or polling works;
- automatic publication without review;
- more than one learned workflow;
- all 30 production laptops.

Do not cut:

- real per-user authentication;
- real cross-laptop transfer;
- a fresh Codex session;
- a real Linear side effect;
- approval before the write;
- post-write verification;
- auditability;
- credential isolation.

## 23. Exact presentation script

1. On Laptop C, show three Runtime users and three paired devices in T-Bone Solutions.
2. On Laptop A, Giwin clicks `Start teaching Runtime`.
3. Giwin adds Maya Chen to Customer Success in T-Bone Operations.
4. Show the successful Linear result and stop recording.
5. Runtime shows: `Add an employee to a Linear team`, two generalized inputs, five allowed operations, and `Privileged write — confirmation required`.
6. Giwin clicks `Publish to T-Bone Solutions`.
7. Laptop C shows capability v1 published.
8. Laptop B visibly changes from `Checking for skills` to `runtime-tbone-linear v1 installed`.
9. Start a new Codex task on Laptop B.
10. Type: `add Noah Williams to the Revenue Operations team in Linear`.
11. Codex resolves the names and shows the exact proposed change.
12. Animesh confirms.
13. Runtime executes with Animesh's Linear connection.
14. Codex reports the verified membership.
15. On Laptop C, show the complete audit timeline.
16. Open Linear and show Noah Williams in Revenue Operations.

End with:

> Giwin taught Runtime once. Runtime turned that behavior into shared organizational memory. Animesh's fresh Codex session could safely perform it using Animesh's own access.

## 24. Definition of done

- [ ] Three Runtime users can sign in and pair separate devices.
- [ ] Giwin and Animesh have separate encrypted Linear OAuth connections.
- [ ] A real Linear membership can be created and independently verified from Railway.
- [ ] Runtime captures a sanitized teaching session.
- [ ] The analyzer emits schema-valid, evidence-linked workflow JSON.
- [ ] The compiler emits a deterministic signed bundle with no secrets or arbitrary generated code.
- [ ] Giwin reviews and publishes capability v1.
- [ ] Laptop B installs the bundle automatically and reports the correct hash.
- [ ] A fresh Codex task discovers the generated skill.
- [ ] Codex previews the exact employee/team pair and requires confirmation.
- [ ] Execution uses Animesh's Linear connection.
- [ ] Duplicate execution is safe.
- [ ] Runtime verifies the membership after mutation.
- [ ] Laptop C shows a redacted end-to-end audit trail.
- [ ] The demo can be reset and repeated three times in a row.
- [ ] The Executor adapter fallback has been tested before presentation day.
