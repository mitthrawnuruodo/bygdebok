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
  /** Shown on the book page only. */
  parts?: FarmPart[];
  rygh?: Rygh;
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
  yearReleased?: number;
  coverageFrom?: number | null;
  coverageTo?: number | null;
  coverageNote?: string;
  indexPage?: number;
  indexPageOffsetOverride?: number;
  /** Only missing while `farms` is empty. */
  pageOffset?: number;
  available?: boolean;
  /** Readers must apply to nb.no for access. */
  restricted?: boolean;
  /** Only for books that are not about farms: a general history or biography, or one family. */
  kind?: 'history' | 'family';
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
export type IndexBook = Omit<Book, 'about' | 'farms'>;

/** What search results need to know about a farm. */
export interface IndexFarm {
  bookId: string;
  name: string;
  otherNames?: string[];
  about?: string;
  ryghForms?: RyghForm[];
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
