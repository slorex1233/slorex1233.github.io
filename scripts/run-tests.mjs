import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const project = process.cwd();
const output = await mkdtemp(join(tmpdir(), "neurodesk-tests-"));
const typescriptCli = resolve(project, "node_modules/typescript/bin/tsc");
const sourceFiles = [
  "src/lib/types.ts",
  "src/lib/workspace.ts",
  "src/lib/storage.ts",
  "src/lib/ai.ts",
  "src/lib/workspace.test.ts",
  "src/lib/storage.test.ts",
  "src/lib/ai.test.ts",
];

function run(command, args) {
  const result = spawnSync(command, args, { cwd: project, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Command failed with exit code ${result.status ?? "unknown"}: ${command}`);
}

try {
  run(process.execPath, [
    typescriptCli,
    "--outDir", output,
    "--target", "ES2022",
    "--module", "CommonJS",
    "--moduleResolution", "Node",
    "--lib", "ES2022,DOM,DOM.Iterable",
    "--types", "node",
    "--strict",
    "--skipLibCheck",
    "--esModuleInterop",
    ...sourceFiles,
  ]);
  run(process.execPath, [
    "--test",
    join(output, "workspace.test.js"),
    join(output, "storage.test.js"),
    join(output, "ai.test.js"),
  ]);
} finally {
  await rm(output, { recursive: true, force: true });
}
