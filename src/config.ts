import fs from "fs";
import os from "os";
import path from "path";

export type Config = {
  dbUrl: string;
  currentUserName?: string;
};

type RawConfig = {
  db_url?: unknown;
  current_user_name?: unknown;
};

function getConfigFilePath(): string {
  return path.join(os.homedir(), ".gatorconfig.json");
}

function writeConfig(cfg: Config): void {
  const rawToSave = {
    db_url: cfg.dbUrl,
 
    ...(cfg.currentUserName ? { current_user_name: cfg.currentUserName } : {}),
  };

  fs.writeFileSync(getConfigFilePath(), JSON.stringify(rawToSave, null, 2), {
    encoding: "utf-8",
  });
}

function validateConfig(rawConfig: any): Config {
  const raw = rawConfig as RawConfig;

  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid config: not an object");
  }

  if (typeof raw.db_url !== "string" || raw.db_url.length === 0) {
    throw new Error("Invalid config: db_url must be a non-empty string");
  }

  if (
    raw.current_user_name !== undefined &&
    typeof raw.current_user_name !== "string"
  ) {
    throw new Error("Invalid config: current_user_name must be a string");
  }

  return {
    dbUrl: raw.db_url,
    currentUserName:
      typeof raw.current_user_name === "string" ? raw.current_user_name : undefined,
  };
}

export function readConfig(): Config {
  const filePath = getConfigFilePath();
  const rawText = fs.readFileSync(filePath, { encoding: "utf-8" });
  const parsed = JSON.parse(rawText) as any;
  return validateConfig(parsed);
}

export function setUser(userName: string): void {
  const cfg = readConfig();
  cfg.currentUserName = userName;
  writeConfig(cfg);
}