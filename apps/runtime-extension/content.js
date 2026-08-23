const allowedFields = new Set(["employee", "project", "role", "days", "justification", "page"]);

function sanitize(event) {
  if (!event || typeof event !== "object") return null;
  const fields = {};
  for (const [key, value] of Object.entries(event.fields || {})) {
    if (allowedFields.has(key) && ["string", "number", "boolean"].includes(typeof value)) fields[key] = String(value).slice(0, 500);
  }
  return {
    sequence: Number(event.sequence),
    occurredAt: String(event.occurredAt),
    source: "custom-tool",
    kind: String(event.kind),
    route: location.pathname.slice(0, 500),
    target: {},
    fields,
    ...(event.result ? { result: { status: Number(event.result.status), entityId: event.result.entityId ? String(event.result.entityId).slice(0, 160) : undefined, outcome: event.result.outcome } } : {}),
  };
}

window.addEventListener("message", (message) => {
  if (message.source !== window || message.data?.source !== "runtime-tbone") return;
  const event = sanitize(message.data.event);
  if (event) chrome.runtime.sendMessage({ type: "runtime-event", event });
});

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "runtime-state") window.postMessage({ source: "runtime-extension", recording: message.state.recording }, "*");
});

chrome.runtime.sendMessage({ type: "runtime-get-state" }, (state) => window.postMessage({ source: "runtime-extension", recording: Boolean(state?.recording) }, "*"));
