function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#f3f2ed">
  <title>${escapeHtml(title)} · Tigon</title>
  <style>
    :root{color-scheme:light;--bg:#f3f2ed;--ink:#181916;--muted:#777971;--line:#d9d8d1;--card:#fbfbf8;--green:#55c47f;--green-dark:#286642;--green-soft:#e2f3e8;--orange:#f08358;--purple:#8266d9}
    *{box-sizing:border-box}html{min-width:320px;background:var(--bg)}body{margin:0;min-height:100vh;background:radial-gradient(circle at 78% 0,rgba(85,196,127,.09),transparent 34rem),var(--bg);color:var(--ink);font:15px/1.45 Inter,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
    button,input{font:inherit}.app{display:grid;grid-template-columns:216px minmax(0,1fr);min-height:100vh}.sidebar{position:sticky;top:0;height:100vh;display:flex;flex-direction:column;padding:28px 20px 20px;background:#191a17;color:#f8f8f4}.brand{display:flex;align-items:center;gap:11px;font-size:18px;font-weight:760;letter-spacing:-.04em}.mark{display:grid;place-items:center;width:29px;height:29px;border-radius:9px;background:#f7f7f2;color:#191a17;font:800 14px/1 ui-monospace,monospace}.org{margin:28px 0 20px;padding:12px;border:1px solid #363733;border-radius:12px}.label{color:#898c83;font-size:9px;font-weight:800;letter-spacing:.13em;text-transform:uppercase}.org-name{margin-top:5px;font-size:12px;font-weight:680}.nav{display:grid;gap:5px}.nav-item{display:flex;align-items:center;gap:11px;min-height:42px;padding:0 12px;border-radius:10px;color:#92958d;text-decoration:none;font-size:12px;font-weight:620}.nav-item.active{background:#2d2e2a;color:#fff}.nav svg{width:17px;height:17px}.side-foot{margin-top:auto;padding:14px 8px 0;border-top:1px solid #30312d;color:#85887f;font-size:10px}
    main{min-width:0;padding:32px 42px 56px}.topbar{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;max-width:1200px;margin:0 auto 27px}.eyebrow{color:var(--muted);font-size:9px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}h1{margin:5px 0 0;font-size:clamp(30px,4vw,43px);line-height:1;letter-spacing:-.06em}.online-total{display:flex;align-items:center;gap:7px;color:var(--muted);font-size:11px}.online-total:before{content:"";width:7px;height:7px;border-radius:50%;background:var(--green)}
    .shell{max-width:1200px;margin:0 auto}.recognizer{position:relative;display:none;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:28px;min-height:205px;padding:29px 31px;margin-bottom:27px;overflow:hidden;border:1px solid var(--line);border-radius:21px;background:var(--card);box-shadow:0 18px 48px rgba(35,37,31,.045)}body[data-state=running] .recognizer,body[data-state=complete] .recognizer{display:grid}.recognizer:after{content:"";position:absolute;right:-55px;top:-110px;width:280px;height:280px;border-radius:50%;border:42px solid rgba(85,196,127,.08);pointer-events:none}.rec-copy{position:relative;z-index:1}.state{display:inline-flex;align-items:center;gap:7px;padding:5px 9px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--muted);font-size:9px;font-weight:820;letter-spacing:.09em;text-transform:uppercase}.dot{width:7px;height:7px;border-radius:50%;background:var(--green);box-shadow:0 0 0 4px rgba(85,196,127,.12)}.recognizer h2{max-width:680px;margin:16px 0 8px;font-size:clamp(28px,4vw,45px);line-height:1;letter-spacing:-.055em}.recognizer p{max-width:700px;margin:0;color:var(--muted);font-size:13px}.visual{position:relative;z-index:1;display:grid;place-items:center;width:152px;aspect-ratio:1;border-radius:50%;background:conic-gradient(var(--green) var(--progress,0%),#e4e3dd 0);transform:rotate(-90deg)}.visual:before{content:"";position:absolute;inset:8px;border-radius:50%;background:#fdfdf9}.visual-core{position:relative;display:grid;place-items:center;width:100px;height:100px;border-radius:50%;background:var(--ink);color:#fff;transform:rotate(90deg);box-shadow:0 13px 28px rgba(24,25,22,.2)}.visual-key{font:800 30px/1 ui-monospace,monospace}.visual-sub{margin-top:-14px;color:#9b9e96;font-size:8px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}.timer{position:absolute;right:30px;bottom:20px;color:var(--muted);font:750 11px/1 ui-monospace,monospace;opacity:0}body[data-state=running] .timer,body[data-state=complete] .timer{opacity:1}
    body[data-state=running] .dot{background:var(--orange);box-shadow:0 0 0 5px rgba(240,131,88,.14);animation:pulse 1.25s ease-in-out infinite}body[data-state=running] .visual-core{animation:breathe 1.7s ease-in-out infinite}body[data-state=complete] .dot{background:var(--green);box-shadow:0 0 0 5px rgba(85,196,127,.14)}body[data-state=complete] .visual-core{background:var(--green-dark)}
    .live-strip{position:relative;z-index:1;grid-column:1/-1;display:grid;grid-template-columns:minmax(210px,.8fr) minmax(260px,1.2fr) auto;align-items:center;gap:24px;margin-top:3px;padding-top:20px;border-top:1px solid var(--line)}.signal{display:flex;align-items:center;gap:13px}.wave{display:flex;align-items:center;gap:3px;width:78px;height:28px}.wave span{width:3px;height:5px;border-radius:999px;background:var(--orange);animation:wave 1s ease-in-out infinite}.wave span:nth-child(2n){animation-delay:-.2s}.wave span:nth-child(3n){animation-delay:-.45s}.wave span:nth-child(5n){animation-delay:-.7s}.signal-title{font-size:10px;font-weight:780}.signal-meta{margin-top:2px;color:var(--muted);font-size:8px}.live-event{display:flex;align-items:center;gap:11px;min-width:0}.event-pulse{position:relative;width:10px;height:10px;border-radius:50%;background:var(--orange);flex:0 0 auto}.event-pulse:after{content:"";position:absolute;inset:-5px;border:1px solid rgba(240,131,88,.45);border-radius:50%;animation:ripple 1.5s ease-out infinite}.event-copy{min-width:0}.event-name{font-size:10px;font-weight:760;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.event-detail{margin-top:2px;color:var(--muted);font-size:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.capture-metrics{display:flex;gap:18px}.capture-metric{text-align:right}.capture-metric strong{display:block;font:760 12px/1 ui-monospace,monospace;font-variant-numeric:tabular-nums}.capture-metric span{color:var(--muted);font-size:8px}body[data-state=complete] .wave span{height:3px;animation:none;background:var(--green)}body[data-state=complete] .event-pulse{background:var(--green)}body[data-state=complete] .event-pulse:after{display:none}
    .library-head{display:flex;align-items:center;justify-content:space-between;gap:18px;margin-bottom:14px}.library-title{font-size:16px;font-weight:760;letter-spacing:-.025em}.count{color:var(--muted);font-size:10px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}.workflow{position:relative;min-height:223px;padding:20px;border:1px solid var(--line);border-radius:17px;background:rgba(251,251,248,.78);box-shadow:0 12px 30px rgba(35,37,31,.035);transition:transform .2s ease,box-shadow .2s ease}.workflow:hover{transform:translateY(-2px);box-shadow:0 18px 36px rgba(35,37,31,.07)}.workflow.new{display:none;border-color:rgba(85,196,127,.75);background:linear-gradient(145deg,#f9fff9,#edf8f0)}body[data-state=complete] .workflow.new{display:block;animation:arrive .45s ease-out}.workflow-top{display:flex;align-items:center;justify-content:space-between}.icon{display:grid;place-items:center;width:39px;height:39px;border-radius:11px;background:#ece9df;font:760 15px/1 ui-monospace,monospace}.tag{padding:5px 8px;border-radius:999px;background:#efeee8;color:#70736b;font-size:8px;font-weight:800;letter-spacing:.09em;text-transform:uppercase}.tag.green{background:var(--green-soft);color:var(--green-dark)}.workflow h3{margin:26px 0 7px;font-size:17px;line-height:1.15;letter-spacing:-.035em}.workflow-desc{min-height:36px;color:var(--muted);font-size:10px}.workflow-foot{display:flex;align-items:center;justify-content:space-between;margin-top:22px;padding-top:14px;border-top:1px solid var(--line)}.author{display:flex;align-items:center;gap:8px;font-size:10px;font-weight:700}.avatar{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#1b1c19;color:#fff;font-size:8px;font-weight:850}.avatar.yellow{background:#dcaa50;color:#251d0e}.avatar.purple{background:var(--purple)}.avatar.green{background:var(--green-dark)}.steps{color:var(--muted);font-size:9px}
    .progress-panel{display:none;margin-top:13px;padding:16px 18px;border:1px solid var(--line);border-radius:15px;background:#fafaf6}body[data-state=running] .progress-panel{display:block}.pipeline{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}.phase{padding-top:10px;border-top:2px solid #deddd6;color:#a0a29b}.phase strong{display:block;font-size:9px}.phase span{font-size:8px}.phase.active{border-color:var(--orange);color:var(--ink)}.phase.done{border-color:var(--green);color:var(--green-dark)}
    .team-panel{margin:27px 0;padding:0 19px;border:1px solid var(--line);border-radius:17px;background:rgba(251,251,248,.78)}.team-head{display:flex;align-items:center;justify-content:space-between;padding:17px 1px 13px;border-bottom:1px solid var(--line)}.team-list{display:grid}.member-row{display:grid;grid-template-columns:minmax(170px,.75fr) minmax(220px,1.25fr) auto;align-items:center;gap:18px;min-height:68px;border-bottom:1px solid #e4e3dd}.member-row:last-child{border:0}.member-person{display:flex;align-items:center;gap:10px}.member-avatar{position:relative;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#1b1c19;color:#fff;font-size:9px;font-weight:850}.presence{position:absolute;right:-1px;bottom:-1px;width:9px;height:9px;border:2px solid var(--card);border-radius:50%;background:#aaa}.presence.online{background:var(--green)}.member-name{font-size:11px;font-weight:750}.member-presence{color:var(--muted);font-size:9px}.member-activity{color:var(--muted);font-size:10px}.member-activity strong{display:block;color:var(--ink);font-size:11px}.activity-badge{padding:5px 8px;border-radius:999px;background:#eeede7;color:#74766f;font-size:8px;font-weight:820;letter-spacing:.08em;text-transform:uppercase}.activity-badge.recording{background:#fff0e9;color:#a74a27}.member-row.recording{margin-inline:-19px;padding-inline:19px;background:linear-gradient(90deg,rgba(240,131,88,.07),transparent)}.member-row.recording .member-avatar{box-shadow:0 0 0 4px rgba(240,131,88,.12)}
    .toast{position:fixed;right:22px;bottom:22px;z-index:5;display:flex;align-items:center;gap:9px;padding:12px 15px;border-radius:12px;background:var(--ink);color:#fff;box-shadow:0 18px 45px rgba(20,21,18,.25);opacity:0;transform:translateY(12px);pointer-events:none;transition:.22s ease;font-size:10px}.toast.show{opacity:1;transform:translateY(0)}.toast i{display:grid;place-items:center;width:21px;height:21px;border-radius:50%;background:var(--green);color:#17231a;font-style:normal;font-weight:900}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
    @keyframes pulse{50%{opacity:.5}}@keyframes breathe{50%{transform:rotate(90deg) scale(.95)}}@keyframes wave{0%,100%{height:4px}50%{height:25px}}@keyframes ripple{to{transform:scale(1.7);opacity:0}}@keyframes arrive{from{opacity:0;transform:translateY(12px) scale(.98)}}@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important}}
    @media(max-width:950px){.app{grid-template-columns:76px minmax(0,1fr)}.sidebar{padding-inline:13px}.brand span:last-child,.org,.nav-item span,.side-foot{display:none}.brand,.nav-item{justify-content:center}.nav-item{padding:0}main{padding-inline:24px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:650px){.app{display:block}.sidebar{position:static;height:auto;flex-direction:row;align-items:center;padding:13px 17px}.nav{display:flex;margin-left:auto}.nav-item{width:38px;min-height:38px}main{padding:24px 15px 40px}.recognizer{grid-template-columns:1fr;text-align:center;padding:25px 20px 48px}.rec-copy p{margin-inline:auto}.visual{grid-row:1;width:128px;margin:auto}.timer{right:50%;transform:translateX(50%)}.live-strip{grid-template-columns:1fr;text-align:left}.capture-metrics{justify-content:flex-start}.capture-metric{text-align:left}.grid{grid-template-columns:1fr}.pipeline{grid-template-columns:1fr 1fr;gap:13px 8px}.member-row{grid-template-columns:1fr auto;gap:8px;padding-block:12px}.member-activity{grid-column:1/-1;padding-left:42px}}
  </style>
</head>
<body data-state="idle" data-member="giwin">${body}</body>
</html>`;
}

export function loginPage(error?: string): string {
  return page("Sign in", `<main style="max-width:560px;margin:0 auto;padding:80px 24px"><section class="recognizer" style="display:block;min-height:0"><div class="eyebrow">Tigon Solutions</div><h1 style="margin-bottom:22px">Sign in</h1>${error ? `<p style="color:#a33">${escapeHtml(error)}</p>` : ""}<form method="post" action="/auth/login"><label>Email<input style="width:100%;padding:12px;margin:6px 0 14px" name="email" type="email" required></label><label>Password<input style="width:100%;padding:12px;margin:6px 0 18px" name="password" type="password" required></label><button class="primary">Continue</button></form></section></main>`);
}

export function dashboardPage(): string {
  return page("Workflow library", `
  <div class="app">
    <aside class="sidebar" aria-label="Primary navigation">
      <div class="brand"><span class="mark">T</span><span>Tigon</span></div>
      <div class="org"><div class="label">Organization</div><div class="org-name">Tigon Solutions</div></div>
      <nav class="nav">
        <a class="nav-item active" href="#library" aria-current="page"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v5H4zM14 15h6v5h-6z"/></svg><span>Workflows</span></a>
        <a class="nav-item" href="#team"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20c0-4 2-6 6-6s6 2 6 6M15 15c3 0 5 2 5 5"/></svg><span>People</span></a>
      </nav>
      <div class="side-foot">Shared company workflow library</div>
    </aside>

    <main>
      <header class="topbar"><div><div class="eyebrow">Tigon Solutions</div><h1>Workflow library</h1></div><div class="online-total">2 team members online</div></header>
      <div class="shell">
        <section class="recognizer" aria-labelledby="rec-title">
          <div class="rec-copy">
            <div class="state"><span class="dot"></span><span id="state-label">Giwin is online</span></div>
            <h2 id="rec-title">Giwin is working in Support.</h2>
            <p id="rec-description">He’s resolving customer requests in the Tigon support queue right now.</p>
          </div>
          <div class="visual" aria-hidden="true"><div class="visual-core"><div class="visual-key" id="visual-key">GI</div><div class="visual-sub" id="visual-sub">online</div></div></div>
          <div class="timer" id="timer" aria-label="One minute remaining">01:00</div>
          <div class="live-strip">
            <div class="signal"><div class="wave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div><div><div class="signal-title" id="signal-title">Live capture</div><div class="signal-meta" id="signal-meta">Screen + system activity</div></div></div>
            <div class="live-event"><span class="event-pulse"></span><div class="event-copy"><div class="event-name" id="event-name">Connecting to Giwin’s session</div><div class="event-detail" id="event-detail">Support queue · secure capture</div></div></div>
            <div class="capture-metrics"><div class="capture-metric"><strong id="event-count">0</strong><span>events</span></div><div class="capture-metric"><strong id="confidence">—</strong><span>confidence</span></div><div class="capture-metric"><strong id="capture-time">00:00</strong><span>elapsed</span></div></div>
          </div>
        </section>

        <section class="progress-panel" aria-label="Recognition progress">
          <div class="pipeline">
            <div class="phase" data-phase="0"><strong>01 · Recording</strong><span>Capturing Giwin’s work</span></div>
            <div class="phase" data-phase="1"><strong>02 · Processing video</strong><span>Reading the screen activity</span></div>
            <div class="phase" data-phase="2"><strong>03 · Processing recording</strong><span>Cleaning the captured session</span></div>
            <div class="phase" data-phase="3"><strong>04 · Extracting workflow</strong><span>Finding steps and decisions</span></div>
            <div class="phase" data-phase="4"><strong>05 · Creating skill</strong><span>Packaging reusable knowledge</span></div>
            <div class="phase" data-phase="5"><strong>06 · Deploying skill</strong><span>Sharing with everyone</span></div>
          </div>
        </section>

        <section class="team-panel" id="team">
          <div class="team-head"><div class="library-title">Team members</div><div class="count">Live activity</div></div>
          <div class="team-list">
            <div class="member-row" id="giwin-row"><div class="member-person"><div class="member-avatar" style="background:#8266d9">GI<span class="presence online"></span></div><div><div class="member-name">Giwin</div><div class="member-presence">Online now</div></div></div><div class="member-activity"><strong id="giwin-action">Working in Support</strong><span id="giwin-detail">Resolving customer requests</span></div><span class="activity-badge" id="giwin-badge">Working</span></div>
            <div class="member-row"><div class="member-person"><div class="member-avatar">AN<span class="presence online"></span></div><div><div class="member-name">Animesh</div><div class="member-presence">Online now</div></div></div><div class="member-activity"><strong>Reviewing lead quality</strong><span>Qualified lead list</span></div><span class="activity-badge">Reviewing</span></div>
            <div class="member-row"><div class="member-person"><div class="member-avatar" style="background:#dcaa50;color:#251d0e">AD<span class="presence"></span></div><div><div class="member-name">Adithya</div><div class="member-presence">Away · 12m</div></div></div><div class="member-activity"><strong>Customer release</strong><span>Last active in Operations</span></div><span class="activity-badge">Away</span></div>
          </div>
        </section>

        <section id="library">
          <div class="library-head"><div class="library-title">All workflows</div><div class="count" id="workflow-count">3 workflows · available to everyone</div></div>
          <div class="grid">
            <article class="workflow"><div class="workflow-top"><div class="icon">↗</div><span class="tag">Sales</span></div><h3>Build a qualified lead list</h3><div class="workflow-desc">Find, verify, and organize decision-makers into an outreach-ready list.</div><div class="workflow-foot"><div class="author"><span class="avatar">AN</span>Animesh</div><span class="steps">8 steps</span></div></article>
            <article class="workflow"><div class="workflow-top"><div class="icon">◎</div><span class="tag">Operations</span></div><h3>Publish a customer release</h3><div class="workflow-desc">Prepare release notes, run checks, and publish the approved update.</div><div class="workflow-foot"><div class="author"><span class="avatar yellow">AD</span>Adithya</div><span class="steps">6 steps</span></div></article>
            <article class="workflow"><div class="workflow-top"><div class="icon">＋</div><span class="tag">Support</span></div><h3>Add a support ticket</h3><div class="workflow-desc">Capture an issue, assign the right owner, and confirm it entered the queue.</div><div class="workflow-foot"><div class="author"><span class="avatar purple">GI</span>Giwin</div><span class="steps">5 steps</span></div></article>
            <article class="workflow new" id="new-workflow"><div class="workflow-top"><div class="icon">◇</div><span class="tag green">Just deployed</span></div><h3>Escalate an urgent support issue</h3><div class="workflow-desc">Identify priority, notify the right owner, and verify the escalation reached the queue.</div><div class="workflow-foot"><div class="author"><span class="avatar green">GI</span>Giwin</div><span class="steps">7 steps</span></div></article>
          </div>
        </section>
      </div>
    </main>
  </div>
  <div class="toast" id="toast" role="status" aria-live="polite"><i>✓</i><span>Workflow deployed to everyone</span></div>
  <div class="sr-only" id="announcer" aria-live="polite"></div>
  <script>
    (() => {
      const requested = Number(new URLSearchParams(location.search).get("duration"));
      const DURATION = Number.isFinite(requested) && requested >= 400 ? requested : 60000;
      const copy = [
        ["Giwin is recording","Giwin is recording a workflow.","He’s working through an urgent support escalation while Tigon learns each step."],
        ["Processing video","Processing Giwin’s video","Tigon is reading the screen activity and identifying the important interactions."],
        ["Processing recording","Processing Giwin’s recording","The captured session is being cleaned, organized, and prepared for analysis."],
        ["Extracting workflow","Extracting the workflow","Tigon is identifying the repeatable steps, choices, inputs, and outcomes."],
        ["Creating skill","Creating Giwin’s skill","The workflow is becoming a reusable skill with clear steps and safeguards."],
        ["Deploying skill","Deploying the skill","Giwin’s new skill is rolling out across Tigon Solutions."],
      ];
      const $ = (id) => document.getElementById(id);
      const els = {body:document.body,label:$("state-label"),title:$("rec-title"),desc:$("rec-description"),key:$("visual-key"),sub:$("visual-sub"),timer:$("timer"),count:$("workflow-count"),toast:$("toast"),announce:$("announcer"),giwinRow:$("giwin-row"),giwinAction:$("giwin-action"),giwinDetail:$("giwin-detail"),giwinBadge:$("giwin-badge"),phases:[...document.querySelectorAll(".phase")]};
      let frame=0,startAt=0,lastPhase=-1;
      const time = (ms) => { const s=Math.max(0,Math.ceil(ms/1000)); return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); };
      function phase(index){if(index===lastPhase)return;lastPhase=index;els.label.textContent=copy[index][0];els.title.textContent=copy[index][1];els.desc.textContent=copy[index][2];els.announce.textContent=copy[index][1];els.phases.forEach((p,i)=>{p.classList.toggle("done",i<index);p.classList.toggle("active",i===index)})}
      function reset(){if(els.body.dataset.member!=="giwin")return;cancelAnimationFrame(frame);frame=0;startAt=0;lastPhase=-1;els.body.dataset.state="idle";els.body.style.setProperty("--progress","0%");els.label.textContent="Giwin is online";els.title.textContent="Giwin is working in Support.";els.desc.textContent="He’s resolving customer requests in the Tigon support queue right now.";els.key.textContent="GI";els.sub.textContent="online";els.timer.textContent="01:00";els.count.textContent="3 workflows · available to everyone";els.toast.classList.remove("show");els.phases.forEach(p=>p.classList.remove("done","active"));els.giwinRow.classList.remove("recording");els.giwinAction.textContent="Working in Support";els.giwinDetail.textContent="Resolving customer requests";els.giwinBadge.textContent="Working";els.giwinBadge.classList.remove("recording");els.announce.textContent=""}
      function finish(){cancelAnimationFrame(frame);frame=0;els.body.dataset.state="complete";els.body.style.setProperty("--progress","100%");els.label.textContent="Giwin finished recording";els.title.textContent="Giwin’s workflow is live.";els.desc.textContent="His urgent support escalation workflow is now in the Tigon Solutions library and ready for everyone.";els.key.textContent="✓";els.sub.textContent="live";els.timer.textContent="00:00";els.count.textContent="4 workflows · available to everyone";els.phases.forEach(p=>{p.classList.add("done");p.classList.remove("active")});els.giwinRow.classList.remove("recording");els.giwinAction.textContent="Just deployed a workflow";els.giwinDetail.textContent="Urgent support escalation";els.giwinBadge.textContent="Deployed";els.giwinBadge.classList.remove("recording");els.toast.classList.add("show");els.announce.textContent="Giwin’s workflow deployed to everyone"}
      function tick(now){const elapsed=Math.min(DURATION,now-startAt),ratio=elapsed/DURATION;els.body.style.setProperty("--progress",(ratio*100).toFixed(2)+"%");els.timer.textContent=time(DURATION-elapsed);phase(Math.min(copy.length-1,Math.floor(ratio*copy.length)));if(elapsed>=DURATION)finish();else frame=requestAnimationFrame(tick)}
      function start(){if(els.body.dataset.member!=="giwin"||els.body.dataset.state==="running")return;reset();els.body.dataset.state="running";els.key.textContent="●";els.sub.textContent="recording";els.giwinRow.classList.add("recording");els.giwinAction.textContent="Recording a workflow";els.giwinDetail.textContent="Urgent support escalation";els.giwinBadge.textContent="Recording";els.giwinBadge.classList.add("recording");startAt=performance.now();phase(0);frame=requestAnimationFrame(tick)}
      document.addEventListener("keydown",(event)=>{if(els.body.dataset.member!=="giwin"||event.metaKey||event.ctrlKey||event.altKey||event.repeat)return;const target=event.target;if(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement||target instanceof HTMLSelectElement)return;const key=event.key.toLowerCase();if(key==="f"){event.preventDefault();start()}if(key==="c"){event.preventDefault();reset()}});
      reset();window.__tigonDemo={start,reset,finish};
    })();
  </script>`);
}
