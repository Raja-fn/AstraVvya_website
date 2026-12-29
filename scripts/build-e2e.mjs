// Builds the copy of the site that the browser tests use (mock backend).
// Public pages read data while building, so the mock has to be running.
import { spawn, spawnSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";

const MOCK = "http://localhost:54399";
const isUp = () =>
  fetch(`${MOCK}/rest/v1/temples`).then((r) => r.ok, () => false);

let mock;
if (!(await isUp())) {
  mock = spawn(process.execPath, ["--import", "tsx", "e2e/backend.mts"], {
    stdio: "inherit",
  });
  for (let i = 0; i < 50 && !(await isUp()); i++) await wait(200);
}
const { status } = spawnSync("npx next build", {
  shell: true,
  stdio: "inherit",
  env: {
    ...process.env,
    NEXT_DIST_DIR: ".next-e2e",
    NEXT_PUBLIC_SUPABASE_URL: MOCK,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "test",
  },
});
mock?.kill();
process.exit(status ?? 1);
