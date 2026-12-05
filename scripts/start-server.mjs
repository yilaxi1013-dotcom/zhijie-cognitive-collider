import { spawn } from "node:child_process";

const port = process.env.PORT || "3006";
const host = process.env.PORT ? "0.0.0.0" : process.env.HOST || "127.0.0.1";

const child = spawn(
  process.execPath,
  ["./node_modules/next/dist/bin/next", "start", "-H", host, "-p", port],
  { stdio: "inherit" }
);

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
