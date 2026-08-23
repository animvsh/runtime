function escapeHtml(value: unknown): string {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function shell(title: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} · T-Bone</title><style>
  :root{color-scheme:light;--ink:#15211b;--muted:#6d776f;--line:#dbe3dc;--paper:#f5f7f4;--brand:#116149;--accent:#ddff72}*{box-sizing:border-box}body{margin:0;color:var(--ink);background:var(--paper);font:15px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text",sans-serif}header{height:70px;background:#fff;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;padding:0 32px}.brand{font-size:20px;font-weight:780;letter-spacing:-.04em}.brand span{color:var(--brand)}main{max-width:1100px;margin:0 auto;padding:42px 24px}.hero{display:flex;justify-content:space-between;align-items:end;margin-bottom:24px}h1{font-size:38px;line-height:1.05;letter-spacing:-.045em;margin:5px 0}h2{font-size:18px;margin:0 0 18px}.muted,p{color:var(--muted)}.eyebrow{text-transform:uppercase;letter-spacing:.11em;color:var(--brand);font-size:11px;font-weight:700}.grid{display:grid;grid-template-columns:.9fr 1.1fr;gap:18px}.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:22px;box-shadow:0 15px 45px #23402b0d}label{font-size:12px;font-weight:650;color:var(--muted);display:block;margin:12px 0 5px}select,input,textarea{width:100%;font:inherit;border:1px solid var(--line);border-radius:9px;background:#fff;padding:11px}textarea{min-height:78px;resize:vertical}button{margin-top:18px;width:100%;border:0;border-radius:9px;padding:12px;background:var(--brand);color:white;font:inherit;font-weight:700;cursor:pointer}button:disabled{opacity:.55}.banner{display:none;margin-top:14px;padding:12px;border-radius:9px;background:#eff8e5;color:#315524}.recording{display:inline-flex;align-items:center;gap:7px;padding:7px 10px;background:#fff;border:1px solid var(--line);border-radius:999px;font-size:12px}.dot{width:7px;height:7px;border-radius:50%;background:#c9d1cb}.recording.on .dot{background:#e84949;box-shadow:0 0 0 4px #e8494920}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:11px 7px;border-bottom:1px solid var(--line)}th{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}@media(max-width:760px){.grid{grid-template-columns:1fr}.hero{display:block}}
  </style></head><body><header><div class="brand"><span>T‑Bone</span> access desk</div><div id="recording" class="recording"><i class="dot"></i><span>Runtime recorder idle</span></div></header><main>${body}</main></body></html>`;
}

export function loginPage(error?: string): string {
  return shell("Sign in", `<div class="grid"><section><div class="eyebrow">Internal operations</div><h1>Project access,<br>without the ticket maze.</h1><p>Sign in with your company account.</p></section><section class="card"><h2>Sign in</h2>${error ? `<p style="color:#b42318">${escapeHtml(error)}</p>` : ""}<form method="post" action="/auth/login"><label>Email</label><input name="email" type="email" required><label>Password</label><input name="password" type="password" required><button>Continue</button></form></section></div>`);
}

export function accessPage(input: {
  memberName: string;
  employees: Array<{ name: string }>;
  projects: Array<{ name: string }>;
  grants: Array<Record<string, unknown>>;
}): string {
  const employees = input.employees.map((item) => `<option>${escapeHtml(item.name)}</option>`).join("");
  const projects = input.projects.map((item) => `<option>${escapeHtml(item.name)}</option>`).join("");
  const rows = input.grants.map((grant) => `<tr><td>${escapeHtml(grant.employee_name ?? grant.employee_id)}</td><td>${escapeHtml(grant.project_name ?? grant.project_id)}</td><td>${escapeHtml(grant.role)}</td><td>${escapeHtml(String(grant.expires_at ?? "").slice(0, 10))}</td></tr>`).join("");
  return shell("Access desk", `<div class="hero"><section><div class="eyebrow">Welcome, ${escapeHtml(input.memberName)}</div><h1>Grant project access</h1><p>Every change is tied to your identity and retained in the audit log.</p></section></div><div class="grid"><section class="card"><h2>New grant</h2><form id="grant-form"><label>Employee</label><select name="employee" data-runtime-field="employee">${employees}</select><label>Project</label><select name="project" data-runtime-field="project">${projects}</select><label>Role</label><select name="role" data-runtime-field="role"><option value="viewer">Viewer</option><option value="editor">Editor</option><option value="admin">Admin</option></select><label>Duration</label><select name="days" data-runtime-field="days"><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option></select><label>Justification</label><textarea name="justification" data-runtime-field="justification" required>Customer project collaboration</textarea><button id="submit">Grant access</button><div id="result" class="banner"></div></form></section><section class="card"><h2>Recent grants</h2><table><thead><tr><th>Employee</th><th>Project</th><th>Role</th><th>Expires</th></tr></thead><tbody>${rows || '<tr><td colspan="4">No grants yet.</td></tr>'}</tbody></table></section></div><script>
  let sequence = 0;
  const emit = (kind, fields, result) => window.postMessage({ source: 'runtime-tbone', event: { sequence: ++sequence, occurredAt: new Date().toISOString(), source: 'custom-tool', kind, route: location.pathname, target: {}, fields, ...(result ? { result } : {}) } }, '*');
  emit('navigate', { page: 'grant-project-access' });
  document.querySelectorAll('[data-runtime-field]').forEach((element) => element.addEventListener('change', () => emit('select', { field: element.dataset.runtimeField, value: element.value })));
  window.addEventListener('message', (event) => { if (event.data?.source !== 'runtime-extension') return; const badge = document.getElementById('recording'); badge.classList.toggle('on', Boolean(event.data.recording)); badge.querySelector('span').textContent = event.data.recording ? 'Runtime is recording' : 'Runtime recorder idle'; });
  document.getElementById('grant-form').addEventListener('submit', async (event) => {
    event.preventDefault(); const form = new FormData(event.currentTarget); const payload = { employee: form.get('employee'), project: form.get('project'), role: form.get('role'), days: Number(form.get('days')), justification: form.get('justification'), idempotencyKey: crypto.randomUUID() };
    emit('submit', { employee: payload.employee, project: payload.project, role: payload.role, days: payload.days, justification: payload.justification });
    const button = document.getElementById('submit'); button.disabled = true;
    const response = await fetch('/api/access-grants', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }); const body = await response.json();
    emit('api-result', {}, { status: response.status, entityId: body.grant?.id, outcome: response.ok ? 'success' : 'failure' });
    if (response.ok && body.verified) emit('verification', { employee: body.grant.employee, project: body.grant.project, role: body.grant.role }, { status: 200, entityId: body.grant.id, outcome: 'success' });
    const result = document.getElementById('result'); result.style.display='block'; result.textContent = response.ok ? 'Access granted and verified.' : (body.error || 'Grant failed'); button.disabled = false;
    if (response.ok) setTimeout(() => location.reload(), 900);
  });
  </script>`);
}
