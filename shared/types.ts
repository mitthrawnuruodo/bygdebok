export interface RyghForm {
  form: string;
  year?: number;
}

export interface Rygh {
  ref?: string;
  url?: string;
  forms?: RyghForm[];
}

/** A place inside a farm's chapter, such as one holding. */
export interface FarmPart {
  label: string;
  pageNumber: number;
  pageOffsetOverride?: number;
}

export interface Farm {
  name: string;
  otherNames?: string[];
  about?: string;
  pageNumber?: number;
  pageOffsetOverride?: number;
  /** Shown folded on the book page. Those with a place name are also found by search. */
  parts?: FarmPart[];
  rygh?: Rygh;
}

/** A main part of a book that is not divided by farms, such as one branch of a family. */
export type Section = Pick<Farm, 'name' | 'about' | 'pageNumber' | 'pageOffsetOverride' | 'parts'>;

/** From this printed page on, the book has another offset, often after a sheet of unnumbered pictures. */
export interface OffsetChange {
  fromPage: number;
  offset: number;
}

export interface Book {
  id: string;
  title: string;
  nbUrl: string;
  area?: string;
  /** Only where the book belongs to another region than its area does in site.json. */
  region?: string;
  author?: string;
  about?: string;
  /** A copy outside nb.no, shown as a link after `about`. */
  otherCopy?: { name: string; url: string };
  yearReleased?: number;
  coverageFrom?: number | null;
  coverageTo?: number | null;
  coverageNote?: string;
  indexPage?: number;
  indexPageOffsetOverride?: number;
  /** Only missing while `farms` is empty and there are no `sections`. */
  pageOffset?: number;
  /** Sorted by `fromPage`. */
  offsetChanges?: OffsetChange[];
  available?: boolean;
  /** Readers must apply to nb.no for access. */
  restricted?: boolean;
  /** Only for books that are not about farms: a general history or biography, or one family. */
  kind?: 'history' | 'family';
  /** Shown on the book page only, and never counted or found as farms. */
  sections?: Section[];
  farms: Farm[];
}

export type AliasGroups = string[][];

export interface Aliases {
  groups: AliasGroups;
}

/** A larger district that gathers several areas under one heading. */
export interface Region {
  name: string;
  areas: string[];
}

export interface Site {
  siteName: string;
  /** Full address of the front page, without a slash at the end. */
  siteUrl: string;
  treeUrl: string | null;
  /** Where readers report errors and suggest books. */
  email: string;
  regions?: Region[];
}

/** Book metadata as stored in index.json. */
export type IndexBook = Omit<Book, 'about' | 'otherCopy' | 'sections' | 'farms'>;

/** What search results need to know about a farm. */
export interface IndexFarm {
  bookId: string;
  name: string;
  otherNames?: string[];
  about?: string;
  ryghForms?: RyghForm[];
  /** The parts that are named places, see placesOf. */
  places?: FarmPart[];
  pageNumber?: number;
  pageOffsetOverride?: number;
}

export interface SiteIndex {
  site: Site;
  aliasGroups: AliasGroups;
  /** The letters that have at least one farm. */
  letters: string[];
  books: IndexBook[];
  farms: IndexFarm[];
}
