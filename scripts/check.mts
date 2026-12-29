/**
 * Runs lint, typecheck and unit tests: npm run check
 * Side by side when there's memory to spare, one after another when not.
 */
import { spawn } from "node:child_process";
import { freemem } from "node:os";

const run = (name: string) =>
  new Promise<boolean>((resolve) => {
    const started = Date.now();
    let out = "";
    const child = spawn(`npm run --silent ${name}`, { shell: true });
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => {
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`${code === 0 ? "PASS" : "FAIL"} ${name} (${seconds}s)`);
      if (code !== 0) console.log(out);
      resolve(code === 0);
    });
  });

const jobs = ["lint", "typecheck", "test"];
const results: boolean[] = [];
if (freemem() > 2.5 * 1024 ** 3) results.push(...(await Promise.all(jobs.map(run))));
else for (const job of jobs) results.push(await run(job));
process.exit(results.every(Boolean) ? 0 : 1);
