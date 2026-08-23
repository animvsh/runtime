import { dashboardPage } from "../apps/runtime-cloud/src/html.ts";

const outputDir = new URL("../dist-pages/", import.meta.url);
await Bun.$`mkdir -p ${outputDir.pathname}`;
await Bun.write(new URL("index.html", outputDir), dashboardPage());

console.log(`Exported Cloudflare Pages site to ${outputDir.pathname}`);
