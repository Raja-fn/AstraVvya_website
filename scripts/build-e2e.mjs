// Builds the copy of the site that the browser tests use (mock backend).
import { spawnSync } from "node:child_process";

const { status } = spawnSync("npx next build", {
  shell: true,
  stdio: "inherit",
  env: {
    ...process.env,
    NEXT_DIST_DIR: ".next-e2e",
    NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54399",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "test",
  },
});
process.exit(status ?? 1);
