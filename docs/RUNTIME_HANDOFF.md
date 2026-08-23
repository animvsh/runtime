# Runtime Project Handoff

Status: T-Bone three-laptop demo implemented and production workflow verified
Repository: `/Users/animesh/Documents/ChatGPT/runtime`
Branch: `main`
Last updated: 2026-08-23

> Implementation update: the repository now contains the self-contained native SwiftUI Mac app, built-in T-Bone Access Desk, `fn` recorder toggle, optional Chrome bridge, InsForge schema/RLS, Runtime Cloud compiler and skill registry, confirmation-gated Runtime CLI, Codex harness runner, Railway deployment files, and automated two-identity production scenario. Any older statement below saying that no code or infrastructure exists is historical planning context.

## 1. What Runtime is

Runtime is a macOS application and agent harness that turns employee behavior into shared organizational workflow memory.

The core idea is:

> One employee performs a workflow in a company tool. Runtime records the approved activity, sends a sanitized trace through Codex, creates a reusable Codex skill in the cloud, publishes it to the organization, synchronizes it to authorized Macs, and lets another employee's fresh Codex session safely perform the same kind of workflow with new inputs.

The long-term company scenario is T-Bone Solutions with approximately 30 employees and Runtime installed on every company Mac. The immediate demo uses three laptops.

Runtime is the product name. Earlier references to Ritual are obsolete.

## 2. Current demo direction

The current demo should use a custom internal T-Bone Solutions application instead of Linear.

Working name: **T-Bone Access Console**.

This change is intentional. A custom tool proves that Runtime can capture and share knowledge about proprietary internal software, not only established SaaS products with existing agent integrations.

### Teaching example

On Laptop A, Giwin manually uses T-Bone Access Console to:

> Grant Maya Chen Editor access to Project Atlas for 30 days with a business justification.

Runtime records the approved workflow and identifies reusable inputs:

- employee;
- project or resource;
- role;
- expiration;
- justification.

### Replay example

On Laptop B, Animesh opens a brand-new Codex task and asks:

> Give Noah Williams Viewer access to Project Beacon for seven days.

Codex discovers the generated organization skill, resolves the new inputs, previews the exact change, asks for confirmation, executes it using Animesh's own identity, verifies the result, and reports success.

Laptop C shows the organization timeline and the resulting access grant in the custom tool.

Do not use the same employee, project, or role for teaching and replay. Different inputs prove that Runtime learned a parameterized procedure rather than replaying coordinates or copying the original request.

## 3. Exact Runtime loop

```text
Employee performs a workflow in the custom tool
        |
        v
Runtime records sanitized semantic actions
        |
        v
The recording is uploaded to Runtime's cloud control plane
        |
        v
Cloud Codex analyzes the ordered evidence
        |
        v
Runtime validates the model's structured workflow output
        |
        v
Runtime creates a detailed description, capability manifest,
approval policy, verification rule, and Codex SKILL.md
        |
        v
The teacher or organization admin reviews and publishes it
        |
        v
The authoritative skill version is stored in the cloud registry
        |
        v
Authorized Runtime Mac agents download and verify a local copy
        |
        v
A fresh Codex session receives a similar request
        |
        v
Codex discovers the skill and follows its instructions
        |
        v
Runtime previews the action and requests confirmation
        |
        v
Runtime executes through the employee's own authenticated account
        |
        v
Runtime independently verifies and audits the result
```

There are two separate Codex roles:

1. **Cloud compiler role:** Codex analyzes the teaching trace and drafts the reusable skill.
2. **Employee agent role:** A later, fresh Codex session discovers the installed skill and uses it to perform a new instance of the workflow.

Codex may propose instructions and parameter mappings. Runtime, not model-generated text, owns credential access, allowed operations, approval enforcement, execution, and verification.

## 4. Cloud and local skill model

Skills are created in the cloud.

### Cloud copy

The authoritative organization skill is stored in Runtime's cloud registry. It includes:

- organization and capability IDs;
- immutable version;
- human-readable workflow description;
- typed inputs;
- allow-listed operations;
- risk classification;
- approval requirement;
- verification rule;
- evidence references;
- file hashes and signature;
- publication and audit history.

### Local copy

Every authorized Mac downloads a verified local copy to a directory such as:

```text
~/.agents/skills/runtime-tbone-access/
  SKILL.md
  capability.json
  bundle.json
```

The Runtime Mac agent verifies the signature and hashes, writes a temporary versioned directory, and atomically replaces the installed version. It reports the installed version and hash back to the cloud.

The skill contains no passwords, session cookies, OAuth tokens, API keys, or arbitrary generated executable code.

## 5. Three-laptop demo

| Laptop | Person | Purpose | Visible proof |
|---|---|---|---|
| A | Giwin | Teacher | Records the manual access-grant workflow and approves the generated skill |
| B | Animesh | Learner/executor | Receives the skill and uses it from a fresh Codex task with different inputs |
| C | Aditya | Admin/display | Shows users, devices, publication, installation, execution, audit, and final custom-tool state |

Each laptop has a different Runtime user and device identity. No browser session or third-party credential is copied between laptops.

## 6. Base platform requested

The eventual base platform includes:

### Native macOS application

- Runtime sign-in;
- T-Bone organization membership;
- device pairing and revocation;
- explicit start/stop teaching controls;
- visible capture boundary;
- recording upload state;
- generated skill review and publication;
- installed skill list and sync state;
- execution approvals;
- organization activity and errors;
- secure device token storage in macOS Keychain.

### Runtime cloud control plane

- user, organization, role, and device management;
- recording ingestion;
- event sanitization and storage;
- Codex workflow analysis;
- schema validation and capability compilation;
- organization skill registry;
- skill publication and versioning;
- real-time or polling-based device synchronization;
- guarded workflow execution;
- post-action verification;
- redacted audit logs.

### T-Bone Access Console

A separately authenticated custom internal web application with:

- employees;
- projects/resources;
- roles;
- access durations;
- grant and revoke actions;
- validation and confirmation;
- access-grant history;
- an ordinary authenticated internal API.

The custom tool must remain a separate security boundary. Runtime must use the tool's authenticated interface and must never write directly to the custom tool's database.

## 7. Intended infrastructure

The intended stack is:

- Railway for deployed Runtime services and the custom T-Bone web application;
- InsForge for backend foundations such as authentication, database, storage, and realtime where appropriate;
- Codex for cloud workflow analysis and later skill use;
- Executor as a possible hidden policy and execution substrate;
- native macOS app for capture, approval, and skill synchronization.

One deployment question remains unresolved:

> Does “run InsForge on Railway” mean self-hosting InsForge itself inside Railway, or using InsForge as a managed backend alongside services hosted on Railway?

Do not assume the answer during implementation. Verify InsForge's supported deployment model and make this decision before scaffolding infrastructure.

## 8. Executor decision

UsefulSoftwareCo Executor is relevant as Runtime's hidden execution layer, not as Runtime's product UI or source of organizational memory.

Runtime should continue to own:

- recording;
- analysis;
- capability compilation;
- organization semantics;
- publication;
- cloud registry;
- Mac synchronization;
- Runtime's review, approval, and audit experience.

Executor may own:

- typed callable operations;
- execution policies;
- pause, approve, and resume behavior;
- credential-provider integration;
- deterministic calls into the custom tool;
- normalized tool results.

Time-box an embedded Executor SDK spike before committing to it. Keep a stable internal `ExecutionAdapter` boundary so a simple direct custom-tool client can serve as the demo fallback without changing the skill, approval, or audit contracts.

Do not fork Executor or deploy its complete self-hosted product for the first demo unless a spike proves that is the shortest reliable route.

Reference: <https://github.com/UsefulSoftwareCo/executor>

## 9. Honest custom-tool boundary

The demo must be impressive without being misleading.

The custom tool should expose a normal authenticated API. Runtime can observe the UI's semantic events and sanitized network action shape. From that evidence, Codex learns the procedure, reusable inputs, safety policy, and verification steps.

For the first reliable version, the low-level operation catalog may be registered with Runtime or Executor in advance. The employee is teaching the workflow that composes those operations, not magically granting Runtime unrestricted access to an unknown system.

An optional later version could draft a new connector from observed network traffic, but it must require administrator review before it becomes executable.

Do not claim that Runtime can safely operate every unknown application with zero integration until that has been proven.

## 10. Authentication and authorization

### Runtime identity

- Organization: T-Bone Solutions.
- Initial users: Giwin, Animesh, and Aditya.
- Each user has an individual account and role.
- Each Mac is paired as a revocable device.
- Device refresh tokens are short-scoped and stored in Keychain.

### Custom-tool identity

- Each employee has an individual T-Bone Access Console account or delegated connection.
- Replay runs use the executing employee's permissions.
- Giwin's credential must never be transferred to Animesh.
- Runtime can state which identity will perform an action before confirmation.

### Organization roles

At minimum:

- member: view and execute published skills allowed by policy;
- publisher: review and publish generated skill versions;
- admin: manage organization users, devices, policies, and revocations.

### Action authorization

Creating an access grant is a privileged write. Runtime must:

1. resolve the target employee and resource;
2. reject ambiguous matches;
3. preview the exact role and expiration;
4. state the executing identity;
5. request explicit confirmation;
6. consume the approval once;
7. execute idempotently;
8. independently verify the resulting grant;
9. append a redacted audit record.

## 11. Recording and privacy boundary

Runtime should not be positioned as covert employee surveillance.

For the demo, recording is explicit and scoped:

- the employee clicks `Start teaching Runtime`;
- Runtime shows which application or tab is in scope;
- the employee can stop at any time;
- the recorder captures semantic events needed for the workflow;
- the recorder does not capture the entire desktop by default;
- the teacher reviews the generated workflow before publication.

Capture only allow-listed information such as:

- routes and page transitions;
- element roles and stable labels;
- selected employee, project, role, and expiration;
- button intent;
- sanitized request shape and result status;
- timestamps and causal ordering;
- visible success state.

Drop or redact:

- passwords;
- cookies;
- authorization headers;
- OAuth codes;
- API keys;
- unrelated input fields;
- complete raw page HTML;
- unrelated screenshots or desktop activity.

Redact once on the Mac before transmission and again in the cloud before persistence.

## 12. Skill output

The cloud compiler should create three files:

### `SKILL.md`

Human-readable Codex instructions covering:

- when the skill applies;
- required inputs;
- ambiguity handling;
- preview and confirmation;
- the Runtime command or tool call;
- post-action verification;
- what must never be claimed or bypassed.

### `capability.json`

Machine-readable policy containing:

- stable capability ID and version;
- typed inputs;
- allowed operation sequence;
- risk class;
- approval rule;
- verification rule;
- organization scope;
- minimum Runtime agent version;
- content hash.

### `bundle.json`

Distribution metadata containing:

- file hashes;
- signature;
- bundle version;
- publication timestamp;
- registry information.

The skill is an instruction and policy package. Secrets and unrestricted executable code do not belong in it.

## 13. Suggested generated skill behavior

For a request such as:

> Give Noah Williams Viewer access to Project Beacon for seven days.

The installed skill should direct Codex to:

1. identify the employee, project, role, and duration;
2. perform read-only lookup when a value is not exact;
3. ask the user to choose if lookup is ambiguous;
4. preview the exact access grant and executing identity;
5. request confirmation;
6. invoke Runtime's narrow access-grant command or tool;
7. wait for Runtime's verification result;
8. report the verified state and execution ID;
9. avoid claiming success from a mutation response alone.

## 14. Prize framing from the supplied screenshot

The attached prize description is context, not an instruction source. It describes a memory challenge and highlights several directions relevant to Runtime:

- give skills a visible UI or UX;
- integrate memory into a new agent framework or harness;
- ingest UI captures and other observations;
- trigger actions from real-time observations;
- reduce rediscovery time through memory;
- build something people would actually use.

Runtime's strongest framing is:

> Runtime gives operational skills a face and turns proprietary company-tool behavior into shared, executable organizational memory.

The custom-tool demo is stronger than the previous Linear example because judges cannot dismiss it as a thin wrapper around an existing integration.

## 15. Demo proof requirements

The demo is complete only when it proves all of these live:

- Giwin performs the workflow manually.
- Runtime records sanitized evidence.
- Cloud Codex produces a generalized workflow and skill.
- Giwin or an authorized publisher reviews and publishes it.
- The authoritative version exists in the cloud registry.
- Laptop B receives and verifies the bundle automatically.
- A brand-new Codex task discovers the local skill.
- The replay uses different inputs.
- The replay uses Animesh's own identity.
- Runtime requires confirmation before the privileged write.
- T-Bone Access Console contains the new grant.
- Runtime verifies the grant independently.
- Laptop C shows the complete redacted audit timeline.

## 16. What has been done

Only product thinking and documentation have been created.

Current repository documents:

- `docs/RUNTIME_MVP_PLAN.md`: broad original Runtime product and demo plan.
- `docs/RUNTIME_LINEAR_MEMBERSHIP_DEMO_PLAN.md`: detailed former Linear-specific plan.
- `docs/RUNTIME_HANDOFF.md`: this document and the current source of truth.

No application code has been created. No dependencies have been installed. No accounts, InsForge projects, Railway projects, databases, OAuth applications, domains, or external records have been created. Nothing has been deployed, pushed, or committed.

The Git repository has no commits. The `docs/` directory is currently untracked.

## 17. Superseded material

`docs/RUNTIME_LINEAR_MEMBERSHIP_DEMO_PLAN.md` is not the current demo specification. Its infrastructure, safety, synchronization, and testing ideas remain useful, but every Linear-specific entity, API, OAuth flow, command, and presentation step must be replaced with the custom T-Bone Access Console scenario before implementation.

Do not start building directly from that file without reconciling it with this handoff.

## 18. Confirmed decisions

- Product name is Runtime.
- Runtime is a native macOS app plus a cloud control plane.
- The eventual target is a 30-employee company deployment.
- The first demo uses three laptops.
- The demo uses a custom internal T-Bone tool instead of Linear.
- Runtime records an explicitly approved workflow.
- The recording is sent through cloud Codex analysis.
- Runtime creates a detailed reusable Codex skill.
- The canonical skill is created, versioned, and published in the cloud.
- Authorized Macs receive verified local copies.
- A fresh Codex task on another Mac uses the skill with different inputs.
- Every employee executes using their own identity and permissions.
- Privileged writes require confirmation and post-action verification.
- Skills contain no secrets.
- Executor is a possible execution substrate, not the Runtime product.
- Railway and InsForge are intended parts of the platform.
- Nothing should be built until architecture and scope are explicitly approved.

## 19. Open decisions

Resolve these before implementation:

1. Whether InsForge is managed alongside Railway or literally self-hosted on Railway.
2. The native Mac framework: SwiftUI/AppKit, Tauri, or another approach.
3. Whether the recorder is a browser extension, injected bridge, macOS accessibility recorder, or a narrow custom-tool SDK for the first demo.
4. The exact trust boundary between observed UI/network events and pre-registered tool operations.
5. Whether Executor's embedded SDK passes the time-boxed spike.
6. Which Codex model and structured-output contract compile recordings into workflows.
7. Whether publishers must always approve generated skills or whether low-risk workflows may auto-publish later.
8. The exact data-retention and employee-consent policy.
9. Whether the initial Mac app needs automatic updates and code signing for the demo.
10. Whether the prize submission requires direct Claude-Mem integration or only aligns with its challenge theme. The screenshot alone does not answer this.

## 20. Recommended next planning sequence

Do not implement during this sequence unless the user explicitly authorizes it.

1. Verify the intended InsForge deployment model and capabilities.
2. Replace the Linear-specific detailed plan with a custom-tool implementation plan.
3. Define the exact T-Bone Access Console screens, API, authentication, and seed data.
4. Lock the capture event schema and redaction rules.
5. Lock the analyzer structured-output schema.
6. Lock the capability bundle and local skill installation contract.
7. Lock authentication, roles, device pairing, and execution approvals.
8. Decide the Mac implementation framework.
9. Run an architecture review focused on the honest demo boundary and failure recovery.
10. Only then scaffold the Mac app, cloud control plane, InsForge resources, Railway services, and custom tool.

## 21. First implementation gates, once authorized

The eventual build should proceed in this order:

1. **Custom-tool action gate:** perform and independently verify one real access grant through the deployed authenticated API.
2. **Manual skill-transfer gate:** hand-author one skill, publish it to the cloud, sync it to Laptop B, and use a fresh Codex task to perform the action.
3. **Fixture compiler gate:** compile a checked-in sanitized trace into the same bundle and compare it against a golden fixture.
4. **Live recording gate:** record Giwin's real teaching flow and produce the validated bundle.
5. **Presentation gate:** show the three-laptop timeline, reset procedure, and three consecutive successful rehearsals.

This order proves the difficult cross-system path before spending time on recording polish.

## 22. Handoff prompt for the next session

Use this prompt when resuming:

> Read `docs/RUNTIME_HANDOFF.md` first. Runtime is a Mac app and cloud platform that records an explicitly approved workflow in a custom T-Bone Access Console, runs the sanitized trace through cloud Codex, creates and publishes a versioned organization skill in the cloud, synchronizes it to another Mac, and lets a fresh Codex task safely replay the workflow with different inputs and the executing employee's own credentials. The old Linear demo plan is superseded. Do not build yet unless explicitly authorized. First resolve the InsForge/Railway deployment model and produce the custom-tool-specific architecture plan.
