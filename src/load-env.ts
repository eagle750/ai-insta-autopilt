import dotenv from "dotenv";
import path from "path";

export function loadEnv(): void {
  dotenv.config({
    path: path.resolve(process.cwd(), ".env.agent"),
    override: true,
  });
}

// Default: load when this module is imported (e.g. from index.ts)
loadEnv();
