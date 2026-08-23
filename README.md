# Runtime

Runtime is a Mac desktop application and agent harness for shared company workflow memory. One employee explicitly records a workflow in an internal tool, Runtime compiles the sanitized semantic trace into a detailed cloud-hosted Codex skill, a publisher approves it, and another employee can sync and safely replay it through a fresh Codex task.

This repository implements the T-Bone Solutions three-laptop demo:

1. Giwin presses `fn` in the Runtime Mac app and grants Maya Chen editor access to Project Atlas for 30 days in the built-in T-Bone Access Desk.
2. The native tool sends only allowlisted semantic events directly to Runtime; no browser extension is required.
3. Runtime Cloud stores the trace in InsForge, compiles it with the cost-sensitive `gpt-5.6-luna` model when a valid API key is configured (with a bounded deterministic fallback), and creates a draft Codex skill in the cloud registry.
4. Giwin publishes the skill.
5. Animesh syncs the skill to `~/.agents/skills/tbone-grant-project-access` and asks Runtime to grant Noah Williams viewer access to Project Beacon for 7 days.
6. Runtime launches Codex. Codex invokes the Runtime CLI for a dry-run and stops.
7. After Animesh confirms the exact preview, the same Codex session resumes, executes under Animesh's InsForge identity, and verifies the result with a separate read.
8. Aditya can watch the organization audit timeline from the Runtime dashboard.

## Architecture

```text
T-Bone native tool -> semantic recorder -> Runtime Mac
                                            |
                                            v
Codex skill folder <- cloud registry <- Runtime Cloud -> InsForge/Postgres/RLS
       |                                      |
       v                                      v
Runtime CLI -> preview -> human approval -> T-Bone API -> read-back verification
```

- `apps/runtime-mac`: self-contained SwiftUI app with the native T-Bone tool, `fn` monitor, semantic recorder, Keychain auth, skill sync, Runtime CLI, and Codex harness runner.
- `apps/runtime-extension`: optional Manifest V3 bridge for later external-browser workflows; it is not needed for this demo.
- `apps/runtime-cloud`: Runtime API, cloud compiler/registry, approval state machine, audit dashboard, and execution orchestrator.
- `apps/tbone-tool`: custom T-Bone Access Desk and authenticated access-grant API.
- `packages/runtime-core`: contracts, encrypted sessions, InsForge clients, deterministic compiler fallback, and skill bundling.
- `infra/insforge/migrations`: schema, tenant RLS, append-only evidence, capabilities, approvals, audit, and T-Bone RPC.

## Local checks

```bash
bun install
bun run check
swift build --package-path apps/runtime-mac
./scripts/build-mac-app.sh
```

The release script creates an ad-hoc signed app at `dist/Runtime.app`. Developer ID signing, notarization, and an updater remain distribution work; they are not required for the three controlled demo laptops.

The Codex execution harness requires Codex CLI 0.149.0 or newer for `gpt-5.6-luna`.

## Local services

Copy `.env.example` to `.env`, provide the InsForge and OpenAI values, then run:

```bash
bun run dev:cloud
bun run dev:tbone
```

Runtime Cloud defaults to `http://localhost:8787`; T-Bone defaults to `http://localhost:8788`.

## Optional external-browser bridge

The three-laptop demo is entirely inside `Runtime.app`. For a later workflow that must run in an external browser, open `chrome://extensions`, enable Developer Mode, choose **Load unpacked**, and select `apps/runtime-extension`. The bridge is limited to the configured T-Bone domain and can only deliver events while the local Runtime relay says a recording is active.

## Live demo verification

The end-to-end test intentionally uses different teaching and replay identities and different workflow inputs:

```bash
GIWIN_PASSWORD='...' ANIMESH_PASSWORD='...' bun run test:e2e

# Require the external model path instead of allowing the offline fallback:
REQUIRE_MODEL=1 GIWIN_PASSWORD='...' ANIMESH_PASSWORD='...' bun run test:e2e
```

On the configured demo Mac, the generated passwords are stored in macOS Keychain under service `com.runtime.demo.accounts`; they are never committed.

## Security contract

- InsForge Auth is the identity authority. The admin key exists only in Runtime Cloud.
- Every public table has RLS. Cross-table helpers are `SECURITY DEFINER`, schema-qualified, and use a pinned search path.
- Recording is visible and explicit. Native events stay in-process; the optional browser bridge is restricted to `127.0.0.1:47635` with a per-device pairing token.
- The model receives the sanitized event trace and uses Structured Outputs with `store: false`.
- Generated output is declarative (`SKILL.md` plus JSON), never arbitrary executable code.
- A grant requires exact entity resolution, a ten-minute single-use approval, idempotency, execution under the current user, and read-back verification.
- Cloud bundles carry a SHA-256 integrity value; public-key bundle signing is a post-demo hardening gate.

## Deployment

The demo uses an isolated Railway project with the official four-service InsForge topology (InsForge, Postgres, PostgREST, and Deno), plus `runtime-cloud` and `tbone-tool`. Root Dockerfiles are `Dockerfile.runtime-cloud` and `Dockerfile.tbone-tool`.

- Runtime Cloud: <https://runtime-cloud-production.up.railway.app>
- T-Bone Access Desk: <https://tbone-tool-production.up.railway.app>
- InsForge health: <https://insforge-production-fe22.up.railway.app/api/health>

See [the implementation handoff](docs/RUNTIME_HANDOFF.md) and [the detailed MVP plan](docs/RUNTIME_MVP_PLAN.md) for the broader 30-employee rollout boundary.
