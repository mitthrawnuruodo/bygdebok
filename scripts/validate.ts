import { readFileSync } from 'node:fs';
import { Ajv, type ErrorObject, type ValidateFunction } from 'ajv';
import { fold } from '../shared/search.ts';
import type { AliasGroups, Aliases, Book, OffsetChange, Region, Site } from '../shared/types.ts';

const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });

function compile<T>(name: string): ValidateFunction<T> {
  const url = new URL(`../schemas/${name}.schema.json`, import.meta.url);
  return ajv.compile<T>(JSON.parse(readFileSync(url, 'utf8')));
}

const bookSchema = compile<Book>('book');
const aliasesSchema = compile<Aliases>('aliases');
const siteSchema = compile<Site>('site');

/** "/farms/0/name" becomes "farms[0].name". */
function fieldPath(error: ErrorObject): string {
  const extra = error.params.missingProperty ?? error.params.additionalProperty;
  const parts = error.instancePath.split('/').slice(1);
  if (extra !== undefined) parts.push(extra);
  return parts.map((p) => (/^\d+$/.test(p) ? `[${p}]` : `.${p}`)).join('').replace(/^\./, '');
}

function describe(error: ErrorObject): string {
  const field = fieldPath(error) || '(whole file)';
  if (error.keyword === 'required') return `${field}: is required`;
  if (error.keyword === 'additionalProperties') return `${field}: unknown field`;
  return `${field}: ${error.message}`;
}

function schemaErrors(validate: ValidateFunction, data: unknown): string[] {
  if (validate(data)) return [];
  // An "if" error only repeats that one of the errors beside it was found
  return (validate.errors ?? []).filter(({ keyword }) => keyword !== 'if').map(describe);
}

function unsortedChanges(changes: OffsetChange[]): string[] {
  return changes.flatMap(({ fromPage }, i) => {
    const previous = changes[i - 1]?.fromPage;
    if (previous === undefined || fromPage > previous) return [];
    return [`offsetChanges[${i}].fromPage: ${fromPage} must be higher than ${previous} before it`];
  });
}

/** Each validator returns one "field: problem" message per error. */
export function validateBook(data: unknown, expectedId: string): string[] {
  const errors = schemaErrors(bookSchema, data);
  if (errors.length > 0) return errors;
  const { id, coverageFrom, coverageTo, offsetChanges = [] } = data as Book;
  if (id !== expectedId) errors.push(`id: "${id}" differs from the filename "${expectedId}"`);
  if (coverageFrom != null && coverageTo != null && coverageFrom > coverageTo) {
    errors.push(`coverageFrom: ${coverageFrom} is later than coverageTo ${coverageTo}`);
  }
  errors.push(...unsortedChanges(offsetChanges));
  return errors;
}

function repeatedSpellings(groups: AliasGroups): string[] {
  const firstGroup = new Map<string, number>();
  return groups.flatMap((group, g) =>
    group.flatMap((spelling, s) => {
      const first = firstGroup.get(fold(spelling)) ?? g;
      firstGroup.set(fold(spelling), first);
      return first === g
        ? []
        : [`groups[${g}][${s}]: "${spelling}" is already in groups[${first}]`];
    }),
  );
}

export function validateAliases(data: unknown): string[] {
  const errors = schemaErrors(aliasesSchema, data);
  return errors.length > 0 ? errors : repeatedSpellings((data as Aliases).groups);
}

function repeatedAreas(regions: Region[]): string[] {
  const seen = new Map<string, string>();
  return regions.flatMap(({ name, areas }, r) =>
    areas.flatMap((area, a) => {
      const other = seen.get(area);
      seen.set(area, other ?? name);
      return other === undefined ? [] : [`regions[${r}].areas[${a}]: "${area}" is already in ${other}`];
    }),
  );
}

export function validateSite(data: unknown): string[] {
  const errors = schemaErrors(siteSchema, data);
  return errors.length > 0 ? errors : repeatedAreas((data as Site).regions ?? []);
}
