import { $ } from 'bun';
import type { Migration } from './types.ts';

export interface ReleaseHistory {
  // The newest release tag that the commit holds, or null before the first release.
  readonly tag: string | null;

  // The tag of the release before, or null for the first release.
  readonly since: string | null;
  readonly migrations: readonly Migration[];
}

// A release or a prerelease, such as v0.2.0-rc.1, which npm takes too.
const releaseTagPattern = /^v\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u;

// What git says about the newest release that a commit holds. It needs the whole history and every tag.
export async function readReleaseHistory(root: string, commit: string): Promise<ReleaseHistory> {
  const merged = await readLines(root, ['tag', '--merged', commit]);

  const [tag = null, since = null] = merged
    .filter((name) => releaseTagPattern.test(name))
    .toSorted((left, right) => Bun.semver.order(right.slice(1), left.slice(1)));

  const added = await readMigrations(root, commit);

  const released = since === null ? [] : await readMigrations(root, since);

  const known = new Set(released.map((migration) => migration.version));

  return { tag, since, migrations: added.filter((migration) => !known.has(migration.version)) };
}

async function readLines(root: string, args: readonly string[]): Promise<string[]> {
  const output = await $`git -C ${root} ${args}`.quiet().text();

  return output.split('\n').filter((line) => line !== '');
}

const migrationFolder = 'adapters/preview-store-sqlite/src/migrations/';
const migrationPattern = /\/(?<version>\d{4})-(?<name>[^/]+)-migration\.ts$/u;

async function readMigrations(root: string, ref: string): Promise<Migration[]> {
  const paths = await readLines(root, ['ls-tree', '-r', '--name-only', ref, migrationFolder]);

  return paths.flatMap((path) => {
    const found = migrationPattern.exec(path)?.groups;

    return found === undefined
      ? []
      : [{ version: Number(found['version']), name: String(found['name']) }];
  });
}
