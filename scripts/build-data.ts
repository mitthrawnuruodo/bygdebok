import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lettersInUse } from '../shared/letters.ts';
import { placesOf } from '../shared/search.ts';
import type { Aliases, Book, IndexBook, IndexFarm, Site, SiteIndex } from '../shared/types.ts';
import { validateAliases, validateBook, validateSite } from './validate.ts';

/** Reads and validates one file, adding any problems to `errors`. */
function readFile<T>(
  file: string,
  validate: (data: unknown) => string[],
  errors: string[],
): T | null {
  try {
    const data: unknown = JSON.parse(readFileSync(file, 'utf8'));
    const problems = validate(data);
    errors.push(...problems.map((problem) => `${file}: ${problem}`));
    return problems.length === 0 ? (data as T) : null;
  } catch (error) {
    errors.push(`${file}: ${(error as Error).message}`);
    return null;
  }
}

function readBooks(dir: string, errors: string[]): Book[] {
  const files = readdirSync(dir).filter((name) => name.endsWith('.json')).sort();
  const fileById = new Map<string, string>();
  return files.flatMap((name) => {
    const file = join(dir, name);
    const checkBook = (data: unknown) => {
      const problems = validateBook(data, basename(name, '.json'));
      const id = (data as Partial<Book> | null)?.id;
      if (typeof id !== 'string') return problems;
      const other = fileById.get(id);
      if (other) problems.push(`id: "${id}" is already used in ${other}`);
      else fileById.set(id, file);
      return problems;
    };
    const book = readFile<Book>(file, checkBook, errors);
    return book ? [book] : [];
  });
}

function toIndexBook({ about: _about, otherCopy: _otherCopy, sections: _sections, farms: _farms, ...metadata }: Book): IndexBook {
  return metadata;
}

function toIndexFarms(book: Book): IndexFarm[] {
  return book.farms.map((farm) => ({
    bookId: book.id,
    name: farm.name,
    otherNames: farm.otherNames,
    about: farm.about,
    ryghForms: farm.rygh?.forms,
    places: placesOf(farm),
    pageNumber: farm.pageNumber,
    pageOffsetOverride: farm.pageOffsetOverride,
  }));
}

/** Validates everything first, so a broken file never leaves partial output. */
export function buildData(dataDir: string, outDir: string): SiteIndex {
  const errors: string[] = [];
  const site = readFile<Site>(join(dataDir, 'site.json'), validateSite, errors);
  const aliases = readFile<Aliases>(join(dataDir, 'aliases.json'), validateAliases, errors);
  const books = readBooks(join(dataDir, 'books'), errors);
  const regions = site?.regions?.map(({ name }) => name) ?? [];
  for (const { id, region } of site ? books : []) {
    if (region === undefined || regions.includes(region)) continue;
    errors.push(`${join(dataDir, 'books', `${id}.json`)}: region: "${region}" is not in site.json`);
  }
  if (!site || !aliases || errors.length > 0) throw new Error(errors.join('\n'));

  const farms = books.flatMap(toIndexFarms);
  const index: SiteIndex = {
    site,
    aliasGroups: aliases.groups,
    letters: lettersInUse(farms, aliases.groups),
    books: books.map(toIndexBook),
    farms,
  };
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(join(outDir, 'books'), { recursive: true });
  writeFileSync(join(outDir, 'index.json'), JSON.stringify(index));
  for (const book of books) {
    writeFileSync(join(outDir, 'books', `${book.id}.json`), JSON.stringify(book));
  }
  return index;
}

// Runs only when started as a script, not when imported by a test. Other folders
// can be given, to try the site with fixtures: build-data.ts <data> <output>
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [dataDir = 'data', outDir = 'public/generated'] = process.argv.slice(2);
  try {
    const { books, farms } = buildData(dataDir, outDir);
    console.log(`build-data: ${books.length} book(s), ${farms.length} farm(s)`);
  } catch (error) {
    console.error(`build-data failed:\n${(error as Error).message}`);
    process.exit(1);
  }
}
