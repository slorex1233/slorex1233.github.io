import { rm } from "node:fs/promises";
for (const folder of [".next", "out", "coverage"]) {
  await rm(folder, { recursive: true, force: true });
}
console.log("Removed generated build, export and coverage folders.");
