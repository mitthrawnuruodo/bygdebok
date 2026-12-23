const collator = new Intl.Collator('nb');

/** Norwegian order: Z, Æ, Ø, Å, with "Aa" sorted as "Å". */
export function compareNames(a: string, b: string): number {
  return collator.compare(a, b);
}
