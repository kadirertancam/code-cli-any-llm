import { spawn } from 'child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

let cachedVersion: string | null = null;

export function loadCliVersion(): string {
  if (cachedVersion) {
    return cachedVersion;
  }

  const packageJsonPath = resolve(__dirname, '../../package.json');
  try {
    const content = readFileSync(packageJsonPath, 'utf8');
    const parsed = JSON.parse(content) as { version?: string };
    cachedVersion = parsed.version ?? 'unknown';
  } catch {
    cachedVersion = 'unknown';
  }

  return cachedVersion;
}

export async function runUpgradeCommand(command: string): Promise<boolean> {
  // Validate command against an allowlist of safe patterns to prevent injection
  const ALLOWED_COMMANDS = /^(npm|pnpm|yarn|npx)\s/;
  if (!ALLOWED_COMMANDS.test(command)) {
    return false;
  }

  const parts = command.split(/\s+/);
  const cmd = parts[0];
  const args = parts.slice(1);

  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      shell: false,
      stdio: 'inherit',
    });

    child.on('exit', (code) => {
      resolve(code === 0);
    });

    child.on('error', () => {
      resolve(false);
    });
  });
}
