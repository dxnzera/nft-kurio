import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import { pages, profiles, targets } from "./lighthouse.config.mjs";

const baseURL = process.env.AUDIT_URL || "http://127.0.0.1:4173";
const output = new URL("../reports/lighthouse/", import.meta.url);
const median = (values) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const selected = process.argv.slice(2);
const results = [];
await mkdir(output, { recursive: true });
for (const [page, path] of Object.entries(pages)) {
  for (const [profile, settings] of Object.entries(profiles)) {
    if (selected.length && !selected.includes(`${page}-${profile}`)) continue;
    const runs = [];
    for (let run = 1; run <= 3; run++) {
      const chrome = await launch({
        chromePath: chromium.executablePath(),
        chromeFlags: [
          "--headless=new",
          "--no-sandbox",
          "--disable-dev-shm-usage",
        ],
      });
      try {
        const result = await lighthouse(new URL(path, baseURL).href, {
          port: chrome.port,
          logLevel: "error",
          output: ["html", "json"],
          onlyCategories: Object.keys(targets),
          throttlingMethod: "simulate",
          ...settings,
        });
        if (!result || result.lhr.runtimeError)
          throw new Error(
            result?.lhr.runtimeError?.message || "Auditoria sem resultado",
          );
        const name = `${page}-${profile}-${run}`;
        await writeFile(new URL(`${name}.html`, output), result.report[0]);
        await writeFile(new URL(`${name}.json`, output), result.report[1]);
        const lhr = result.lhr;
        runs.push({
          run,
          scores: Object.fromEntries(
            Object.entries(lhr.categories).map(([key, value]) => [
              key,
              Math.round(value.score * 100),
            ]),
          ),
          lcp: lhr.audits["largest-contentful-paint"].numericValue,
          cls: lhr.audits["cumulative-layout-shift"].numericValue,
          tbt: lhr.audits["total-blocking-time"].numericValue,
          lighthouseVersion: lhr.lighthouseVersion,
          browser: lhr.environment.hostUserAgent,
        });
        console.log(name, JSON.stringify(runs.at(-1).scores));
      } finally {
        await chrome.kill();
      }
    }
    results.push({
      page,
      profile,
      url: new URL(path, baseURL).href,
      runs,
      median: {
        scores: Object.fromEntries(
          Object.keys(targets).map((key) => [
            key,
            median(runs.map((run) => run.scores[key])),
          ]),
        ),
        lcp: median(runs.map((run) => run.lcp)),
        cls: median(runs.map((run) => run.cls)),
        tbt: median(runs.map((run) => run.tbt)),
      },
    });
  }
}
const report = {
  date: new Date().toISOString(),
  environment: {
    node: process.version,
    os: `${os.type()} ${os.release()} ${os.arch()}`,
    cpu: os.cpus()[0].model,
    build: "Vite production build",
    mocks: "MSW ativo, cenário success, REST 90 ms, Socket.IO ativo",
    conditions:
      "Perfil limpo por medição; imagens e fontes locais; throttling simulado, sem simplificações de conteúdo.",
  },
  targets,
  profiles,
  results,
};
const suffix = selected.length ? "-" + selected.join("_") : "";
await writeFile(
  new URL(`summary${suffix}.json`, output),
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify(
    results.map(({ page, profile, median }) => ({ page, profile, ...median })),
    null,
    2,
  ),
);
if (
  results.some((result) =>
    Object.entries(targets).some(
      ([key, target]) => result.median.scores[key] < target,
    ),
  )
)
  process.exitCode = 1;
