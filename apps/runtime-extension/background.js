const relay = "http://127.0.0.1:47635";
let state = { recording: false, recordingId: null };

async function credentials() {
  const stored = await chrome.storage.local.get(["pairingToken"]);
  return stored.pairingToken ? { authorization: `Bearer ${stored.pairingToken}` } : {};
}

async function pollState() {
  try {
    const response = await fetch(`${relay}/state`, { headers: await credentials() });
    if (!response.ok) throw new Error(String(response.status));
    state = await response.json();
  } catch {
    state = { recording: false, recordingId: null };
  }
  const tabs = await chrome.tabs.query({});
  await Promise.allSettled(tabs.map((tab) => tab.id ? chrome.tabs.sendMessage(tab.id, { type: "runtime-state", state }) : Promise.resolve()));
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "runtime-event") {
    if (!state.recording) { sendResponse({ accepted: false, reason: "not-recording" }); return; }
    (async () => {
      const auth = await credentials();
      const response = await fetch(`${relay}/events`, {
        method: "POST",
        headers: { "content-type": "application/json", ...(sender.tab?.url ? { "x-runtime-page": sender.tab.url } : {}), ...auth },
        body: JSON.stringify(message.event),
      });
      sendResponse({ accepted: response.ok });
    })().catch(() => sendResponse({ accepted: false }));
    return true;
  }
  if (message?.type === "runtime-get-state") sendResponse(state);
});

chrome.runtime.onInstalled.addListener(() => chrome.runtime.openOptionsPage());
setInterval(pollState, 1000);
pollState();
