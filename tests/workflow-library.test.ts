import { describe, expect, test } from "bun:test";
import { dashboardPage } from "../apps/runtime-cloud/src/html.ts";

describe("Tigon workflow library demo", () => {
  test("keeps operator shortcuts hidden while showing Giwin's live team state", () => {
    const html = dashboardPage();

    expect(html).toContain('data-member="giwin"');
    expect(html).toContain("Team members");
    expect(html).toContain("Giwin is online");
    expect(html).toContain("Recording a workflow");
    expect(html).not.toContain("Press F");
    expect(html).not.toContain("Clear · C");
    expect(html).not.toContain("<kbd");
    expect(html).not.toContain("Jiven");
    expect(html).toContain(".recognizer{position:relative;display:none");
    expect(html).toContain("body[data-state=running] .recognizer");
    expect(html).toContain('els.announce.textContent=""');
    expect(html).toContain("Processing video");
    expect(html).toContain("Processing recording");
    expect(html).toContain("Creating skill");
    expect(html).toContain("Deploying skill");
    expect(html).toContain("Live capture");
    expect(html).toContain("Screen + system activity");
    expect(html).toContain("event-count");
    expect(html).toContain("confidence");
    expect(html).toContain("setInterval(updateClock,30000)");
    expect(html).toContain("@keyframes wave");
  });

  test("guards the secret recording controls to Giwin", () => {
    const html = dashboardPage();

    expect(html).toContain('els.body.dataset.member!=="giwin"');
    expect(html).toContain('if(key==="f")');
    expect(html).toContain('if(key==="c")');
  });
});
