chrome.storage.local.get(["pairingToken"], (result) => { document.getElementById("token").value = result.pairingToken || ""; });
document.getElementById("save").addEventListener("click", async () => {
  await chrome.storage.local.set({ pairingToken: document.getElementById("token").value.trim() });
  const status = document.getElementById("status"); status.className = "ok"; status.textContent = "Pairing saved.";
});
