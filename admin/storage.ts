import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { validateAliases, validateBook } from '../scripts/validate.ts';
import type { Aliases, Book } from '../shared/types.ts';

/** A file's content, with a version that changes whenever the file does. */
export interface Stored<T> {
  data: T;
  version: string;
}

export interface AllData {
  books: Stored<Book>[];
  aliases: Stored<Aliases> | null;
  /** Files that cannot be edited here until they are corrected by hand. */
  errors: string[];
}

export class SaveError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const versionOf = (content: string) => createHash('sha256').update(content).digest('hex');

function read<T>(
  file: string,
  validate: (data: unknown) => string[],
  errors: string[],
): Stored<T> | null {
  try {
    const content = readFileSync(file, 'utf8');
    const data: unknown = JSON.parse(content);
    const problems = validate(data);
    errors.push(...problems.map((problem) => `${file}: ${problem}`));
    return problems.length === 0 ? { data: data as T, version: versionOf(content) } : null;
  } catch (error) {
    errors.push(`${file}: ${(error as Error).message}`);
    return null;
  }
}

export function readAll(dataDir: string): AllData {
  const errors: string[] = [];
  const dir = join(dataDir, 'books');
  const books = readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .flatMap((name) => {
      const id = basename(name, '.json');
      return read<Book>(join(dir, name), (data) => validateBook(data, id), errors) ?? [];
    });
  const aliases = read<Aliases>(join(dataDir, 'aliases.json'), validateAliases, errors);
  return { books, aliases, errors };
}

/**
 * Saves only if the file is unchanged since `version` was read, so that edits
 * made in VS Code are not overwritten. A null version means a new file.
 */
function save(file: string, data: unknown, version: string | null, problems: string[]): string {
  if (problems.length > 0) throw new SaveError(422, problems.join('\n'));
  const current = existsSync(file) ? versionOf(readFileSync(file, 'utf8')) : null;
  if (current !== version) {
    throw new SaveError(409, version === null
      ? 'Det finnes allerede en bok med denne id-en.'
      : 'Filen er endret et annet sted. Last siden på nytt før du lagrer.');
  }
  const content = `${JSON.stringify(data, null, 2)}\n`;
  const temporary = `${file}.tmp`;
  writeFileSync(temporary, content);
  renameSync(temporary, file);
  return versionOf(content);
}

export function saveBook(
  dataDir: string,
  id: string,
  data: unknown,
  version: string | null,
): string {
  if (!SLUG.test(id)) throw new SaveError(400, 'Ugyldig id.');
  return save(join(dataDir, 'books', `${id}.json`), data, version, validateBook(data, id));
}

export function saveAliases(dataDir: string, data: unknown, version: string): string {
  return save(join(dataDir, 'aliases.json'), data, version, validateAliases(data));
}
