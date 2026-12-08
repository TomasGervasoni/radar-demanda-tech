// `npm run ml:train`: entrena el modelo propio con el Python del entorno virtual del clasificador.
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const cwd = join(import.meta.dirname, "..", "services", "classifier");
const python = process.platform === "win32" ? join(cwd, ".venv", "Scripts", "python.exe") : join(cwd, ".venv", "bin", "python");
const result = spawnSync(python, ["-m", "ml.train", ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(result.status ?? 1);
