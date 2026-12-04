import * as os from 'node:os';
import * as path from 'node:path';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { SuiteConfig } from './types';

/**
 * Darwin major version of macOS 15. Apple went from macOS 15 (Darwin 24)
 * straight to macOS 26 (Darwin 25).
 */
const DARWIN_MACOS_15 = 24;

/**
 * Returns the browsers folder to use on this machine instead of the bundle's
 * default Cache/, or undefined to keep the default.
 *
 * Playwright builds WebKit separately for each macOS version but installs every
 * build into the same webkit-<revision>/ folder, and macOS 15 and 26 share the
 * revision. The arm64 macOS bundle's Cache/ therefore holds only the mac26
 * WebKit. macOS 15 would find that folder and run the mac26 build, whose
 * networking process crashes on the first HTTPS request. The bundle also ships
 * Cache-mac15/ with the mac15 WebKit (the other browsers are symlinks to
 * Cache/), which macOS 15 must use. macOS 14 keeps Cache/: Playwright pins its
 * WebKit to an older revision that neither folder holds, and its other browsers
 * are the same in both. Bundles without Cache-mac15/ (Windows, amd64 macOS)
 * keep their default.
 */
export function macOS15BrowsersPath(
  bundleDir: string,
  platform: string = process.platform,
  release: string = os.release(),
): string | undefined {
  if (platform !== 'darwin') {
    return undefined;
  }
  const darwinMajor = parseInt(release.split('.')[0], 10);
  if (darwinMajor !== DARWIN_MACOS_15) {
    return undefined;
  }
  const browsersPath = path.join(bundleDir, 'Cache-mac15');
  return existsSync(browsersPath) ? browsersPath : undefined;
}

export function getAbsolutePath(pathToDir: string) {
  if (path.isAbsolute(pathToDir)) {
    return pathToDir;
  }
  return path.join(process.cwd(), pathToDir);
}

/**
 * Convert a camel-case or snake-case string into a hyphenated one
 */
export function toHyphenated(str: string) {
  const out: string[] = [];
  for (let i = 0; i < str.length; i++) {
    const char = str.charAt(i);
    if (char.toUpperCase() === char && char.toLowerCase() !== char) {
      out.push('-');
      out.push(char.toLowerCase());
    } else {
      out.push(char);
    }
  }
  return out.join('');
}

export function replaceLegacyKeys(config: SuiteConfig) {
  const args: Record<string, unknown> = {};

  let k: keyof SuiteConfig;

  for (k in config) {
    args[k] = config[k];
  }
  // browserName => browser
  if ('browserName' in args) {
    if (!('browser' in args)) {
      args.browser = args.browserName;
    }
    delete args.browserName;
  }
  // headful => headed
  if ('headful' in args) {
    if (!('headed' in args)) {
      args.headed = args.headful;
    }
    delete args.headful;
  }
  return args;
}

export function setEnvironmentVariables(
  envVars: Record<string, string | undefined> = {},
) {
  if (!envVars) {
    return;
  }
  for (const [key, value] of Object.entries(envVars)) {
    process.env[key] = value;
  }
}

/**
 * Check project's module type from an included package.json and return true
 * if configured for ESM.
 */
export async function isEsmProject(projectPath?: string) {
  if (!projectPath) {
    console.warn('Project path expected, but is undefined');
    return false;
  }

  const packagePath = path.join(projectPath, 'package.json');
  let packageJson: unknown;
  try {
    const contents = await readFile(packagePath, { encoding: 'utf-8' });
    packageJson = JSON.parse(contents);
  } catch {
    return false;
  }

  return (
    packageJson &&
    typeof packageJson === 'object' &&
    'type' in packageJson &&
    packageJson.type === 'module'
  );
}
