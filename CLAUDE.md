# Bygdebok index - project brief

A small web app that catalogues Norwegian "bygdebøker" (local history books) and the farms
in each one, with deep links to the scanned pages on nb.no. Hobby genealogy project with one
maintainer. Starts with one book; may grow to about 100 books with about 100 farms each.

## How to work on this

- Build one phase at a time (see "Build phases"). Stop after each phase, say what to check,
  and wait for a go-ahead.
- Ask when something is unclear. Never invent books, farms, page numbers, years or authors.
  Leave unknown values out. Test data belongs in `tests/fixtures/`, never in `data/`.
- Use current stable versions. Ask before adding a dependency not named here.
- Code: TypeScript, small functions, few abstractions.
- Code comments and docs: British English. UI text: Norwegian bokmål,
  with "gård", never "gard". Names and titles keep the book's own spelling.
- No emojis or icons. Use " - ", never an em dash. No curly quotes or other Unicode that
  VS Code flags. The letters æ, ø and å are required and must be written correctly.

## Architecture

- Fully static site: no backend, database, login or serverless functions in production.
  Nothing may depend on Vercel-specific features, because the host may change.
- One npm project at the repo root. Vite + React + TypeScript + Zustand + React Router (plain
  client-side routing). Plain CSS with custom properties. Data loading is `fetch` in the
  Zustand store; no TanStack Query.
- Dev dependencies: Ajv (JSON Schema validation), Vitest, and Express (admin tool only).
- Source data is JSON in git, under `data/`. The build validates it and writes what the
  browser needs to `public/generated/`, which is git-ignored and never edited by hand.
- The site is served from the root of its (sub)domain, so Vite `base` stays `/`.

```
data/books/<id>.json     one file per book, farms nested inside
data/aliases.json        spelling groups shared across all books
data/site.json           site name and optional family tree link
schemas/                 JSON Schemas for the files above
scripts/build-data.ts    validates data/, writes public/generated/
shared/                  pure functions and types used by app, script and admin
src/                     the React app
admin/                   local-only editing tool, never deployed
tests/                   Vitest tests, with fixtures/
vercel.json
```

`build-data` writes:

- `public/generated/index.json`: site settings, alias groups, letters in use, all book metadata except
  `about`, `otherCopy` and `sections`, and for each farm its book id, `name`, `otherNames`, `about`, Rygh forms and page data.
  Named places among the `parts` are there too, as `places`.
  This is everything search results need, including what it takes to build links.
- `public/generated/books/<id>.json`: the full book, fetched only when that book is opened.

npm scripts: `dev` (build-data, then Vite), `build` (build-data, type check, Vite build),
`test`, `admin`. The build must fail, naming the file and field, on a schema violation, a
duplicate book id, an id that differs from its filename, `offsetChanges` that are unsorted or repeat a page, or a spelling that appears in more
than one alias group.

## Data model

Book. Required: `id`, `title`, `nbUrl`, `pageOffset`, `farms`. Everything else is optional.
`pageOffset` may be left out while no farm has a `pageNumber` or `parts` and there are no `sections`, for a book that cannot be opened yet.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | Lowercase ASCII slug (`a-z`, `0-9`, `-`), same as the filename |
| `title` | string | |
| `nbUrl` | string | nb.no item URL without a query string |
| `area` | string | Parish, municipality or district covered |
| `region` | string | Only where the book belongs under another region than its area does in `site.json` |
| `author`, `about` | string | `about` is our own text |
| `otherCopy` | object | Only where the publisher has put the book out elsewhere too: `{ "name": "Yumpu", "url": "https://..." }`. Shown as a link after `about` |
| `yearReleased` | integer | Publication year, not the period covered |
| `coverageFrom`, `coverageTo` | integer or null | Period covered, see below |
| `coverageNote` | string | For fuzzy cases, for example "mest 1800-1900" |
| `indexPage` | integer | Printed page number of the book's farm index, or of the index of persons or family lines in a family book |
| `indexPageOffsetOverride` | integer | Only where the book's offset does not apply to the farm index |
| `pageOffset` | integer | Differs from book to book, so it has no default. May be 0 or negative |
| `offsetChanges` | array | Only where the offset shifts inside the book: `[{ "fromPage": 209, "offset": 7 }]`, sorted by `fromPage`. Each offset is the whole offset from that printed page until the next change |
| `available` | boolean | Default true. False: not readable online, so show no scan links |
| `restricted` | boolean | Default false. True: readers must log in and be granted access by nb.no. Marked "Krever tilgang hos nb.no" and with a light red background in lists, and in a box of the same colour above the links on the book page. Links are kept |
| `kind` | string | Only for books that are not about farms: `history` for a general history, a biography or a booklet of corrections, `family` for a book about one family. Lists leave out the period and the number of farms. A family book without an `area` is listed under "Slektsbøker", after the regions |
| `sections` | array | Only for books not divided by farms, such as the branches of a family: `[{ "name": "Finnesgreini", "pageNumber": 11, "parts": [...] }]`, with `about`, `pageOffsetOverride` and `parts` as for a farm. Shown on the book page only, never counted or searched as farms |

Farm. Only `name` is required.

| Field | Type | Meaning |
|---|---|---|
| `name` | string | As spelled in this book |
| `otherNames` | string[] | Other spellings found in this book |
| `about` | string | Our own text |
| `pageNumber` | integer | Printed page number, not the web page number |
| `pageOffsetOverride` | integer | Only where the book's offset does not apply |
| `parts` | array | Optional: `[{ "label": "Bnr. 1", "pageNumber": 229 }]`, places inside a long chapter. May have `pageOffsetOverride`. Shown folded on the book page. Named places are found by search, but not labels such as "Husmenn" and "Bnr. 1" |
| `rygh` | object | Optional: `ref`, `url`, `forms: [{ "form": string, "year"?: integer }]` |

First real book (these are the only confirmed facts):

```json
{
  "id": "os-3",
  "title": "Bygdebok Os 3",
  "nbUrl": "https://www.nb.no/items/URN:NBN:no-nb_digibok_2018030748082",
  "pageOffset": 3,
  "farms": [{ "name": "Heggland", "pageNumber": 687 }]
}
```

`data/aliases.json`: `{ "groups": [["Tvedt", "Tveit"], ["Hauge", "Haug", "Hauga"]] }`

`data/site.json`: `{ "siteName": "Gardsregister", "siteUrl": "https://...", "treeUrl": null, "email": "..." }`. The name is a
placeholder. `siteUrl` is where the site is published, used wherever a full address is needed. `email` is the project's own address, and is kept only there. While `treeUrl` is null, the footer shows no tree link. It will later be an
`http://` address; do not rewrite it to https.

`data/site.json` may also have `regions`: `[{ "name": "Sunnfjord", "areas": ["Askvoll", "Fjaler"] }]`.
A region is a main heading above the areas in the list of all books, shown with "Kommer" until it has any.
Regions in Rogaland (Haugalandet, Ryfylke, Jæren) and Møre og Romsdal (Sunnmøre, Romsdal)
are added only when their first book comes. Dalane and Nordmøre are not planned for now. Areas are spelled as in the
books' `area`, and may be listed before they have a book. An area in no region stands on its own.
The build fails if an area is in two regions. Where an area is split, as Haus is, the books that
belong elsewhere name their own `region`.

### Page links

Books are scanned with extra pages, so printed and web page numbers differ:

    web page = pageNumber + offset
    link     = nbUrl + "?page=" + web page

The offset is the first of these that is set: `pageOffsetOverride`, the last entry in `offsetChanges` with
`fromPage` at or before the page, and the book's `pageOffset`. The same goes for `parts` and `sections`, and for
`indexPage` with `indexPageOffsetOverride`. This is in `shared/links.ts`.

- Check: in Os 3, Heggland is on printed page 687, so the link ends in `?page=690`. nb.no
  shows two-page spreads: 689 and 690 both open the spread with printed pages 686-687.
- No `pageNumber`: link to the book itself. `available: false`: no link, show
  "Ikke tilgjengelig på nett".

### Period covered

- One null or missing end means open-ended: `coverageTo: 1800` alone is "til 1800".
- Both missing means unknown, not "all periods". Show "Periode ikke registrert".
- Lists show only the years. `coverageNote` is shown on the book page, and in lists only when there
  are no years.
- A book without farms yet says "Gårdene er ikke registrert ennå" in lists, instead of a number, and
  leaves out an unknown period. Its own page has no list of farms, so `about` should say why.
- Filter "Før 1800": `coverageFrom` is missing or below 1800. Filter "Etter 1800":
  `coverageTo` is missing or above 1800. A book spanning 1800 appears in both, and so does a
  book with an unknown period, so that nothing is silently hidden.

### Names and identity

- The same name does not mean the same farm. There are many unrelated farms called Hauge.
  Never merge farms across books; `area` and period tell them apart.
- `otherNames` is for one farm in one book. `aliases.json` is only for spellings that should
  always find each other. `rygh` holds forms from O. Rygh, "Norske Gaardnavne", for one
  specific farm; never copy them into `aliases.json`. Do not copy Rygh's commentary.

## Adding a book

The maintainer sends an nb.no link or a citation, and usually screenshots of the farm index.

1. Check that the book is not there already. Two books may share one scan; then
   say so in `about`, or use a scan of its own if there is one.
2. Use a short id from area and volume number (`fana-4`), and the full title with the volume
   number, which citations often leave out.
3. Choose the `area` and region that fit best, as in `data/site.json`, and mention the choice. A new
   area in a region we have is added there. Ask only if it is totally new and fits no region.
4. Enter the farms as printed. Never guess a name, page number or year: list what is uncertain.
   Add spelling variants of names in other books to `data/aliases.json`, oldest first.
   Tell farms with the same name in one book apart by place in `about`, written "på Varaldsøy" or
   "i Mauranger": small first letter and no full stop, since it follows the name on the same line.
5. Find `pageOffset` (Norwegian: "forskyvning"), and have the maintainer confirm it at the first and
   the last farm. nb.no's page counter ("36-37/473") is one higher than `?page=`, so from a screenshot
   the offset is the counter number of the page, minus the printed number, minus 1. In Vanylven 1,
   printed page 1 is at counter 37, so the offset is 35. If the last farm is off, test in between to find where it shifts, often at
   unnumbered picture pages, and add it to `offsetChanges`. `pageOffsetOverride` is for single exceptions
   (Hjelmeland 1-3 and Askvoll 3 are older, and use it throughout). Colour
   sheets often shift it in pairs, 16 pages apart: in Hjelmeland 1 it grows by 2 after printed
   pages 32 and 48, 96 and 112, and so on. One known break then gives the next.
6. Run the tests and the build, and give the links to try. Commit and push only when told to.

Small print in a screenshot: enlarge it before entering names, one column or half a page at a time, about
3 times. Pillow and ImageMagick are not installed, and `sips` cannot write its files in the sandbox. Write a
short Swift script in the scratchpad instead, with ImageIO and CoreGraphics: `CGImageSourceCreateWithURL`
(reads webp), `cropping(to:)`, draw in a larger `CGContext`, and save as PNG with `CGImageDestination`.
Compile it once with `swiftc -module-cache-path <scratchpad>/mc`, which takes about half a minute, and use it
for all the crops. The `xcrun_db` error from `swiftc` is harmless. Let the crops overlap a little, so that no
line is lost.

## Norwegian text

- Sort with `new Intl.Collator('nb')`, never plain `.sort()`. This gives Z, Æ, Ø, Å and also
  sorts "Aa" as "Å", so Aarvik is listed under Å.
- æ, ø and å are separate letters: never fold them to a and o. "Ostby" must not find Østby.
  It may only suggest it, see "Suggestions" under Search.
- "aa" and "å" are equal in search. Normalise to NFC, since pasted text may hold å as two
  code points. Folding is for comparison only; always display the original spelling.

## Search

Put this in `shared/` with tests. It has been tried against the cases below.

```ts
const fold = (s: string) =>
  s.normalize('NFC').trim().toLocaleLowerCase('nb').replaceAll('aa', 'å');

const words = (s: string) => fold(s).split(/[\s,()/-]+/).filter(Boolean);

function matchesName(query: string, name: string, groups: string[][]): boolean {
  const q = words(query);
  const n = words(name);
  return q.length > 0 && q.every((t) => {
    const starts = (a: string) => a === t || (t.length > 1 && a.startsWith(t));
    const aliases = groups.map((g) => g.map(fold)).filter((g) => g.some(starts)).flat();
    return n.some((w) => w.startsWith(t) || aliases.includes(w));
  });
}
```

What was typed matches the start of a word, and also the start of an alias, so that "skje"
finds Skeie while typing. The other spellings in that alias group match whole words only.
Otherwise a search for Hauge would also return every Haugland. A single letter does not match
the start of an alias.

Some old spellings are regular, and equal to the modern ones in search: the endings -vig and -vik,
-næs and -nes, -tvedt or -tved and -tveit, and "houg" for "haug" anywhere in a word. They match
whole words only, are labelled like an alias, and do not need to be listed in `aliases.json`.
"Upp" and "opp" are equal at the start of a word, also in longer names, so that Uppheim finds Oppheimsvangen.

| Query | Finds | Does not find |
|---|---|---|
| Hauge | Hauge, Nedre Hauge, Øvre Haug, Haugen | Haugland |
| Houge | Hauge, Øvre Haug | Haugland |
| Tvedt | Tvedt, Tveit | Tveitane |
| Tved | Tvedt, Tveit | Tveitane |
| Sandvig | Sandvik | Sandviken |
| Haaland | Haaland, Håland | |
| Å | Å, Aa, Åse | |
| empty or spaces | nothing | |

- Test each farm's `name`, then `otherNames`, then Rygh forms, then named places in `parts`. A farm appears once, labelled
  by the first that matched: no label for a direct name match, "Annen navneform" for
  another name in the book, "Lignende skrivemåte" for an alias, "Historisk form (Rygh)" for a
  Rygh form, "Sted under gården" for places, each listed with a link to its own page. Labels that
  are not place names are left out by `placesOf` in `shared/search.ts`; add new ones there. Places
  are not farms: they are not counted as such, and not in the letter pages or suggestions.
- Allow one-letter queries, since farms called Å exist. Exact matches come
  first: books where a name holds what was typed as whole words go before the other books, whatever
  the sort order. Within a book, names that are just what was typed go before those that hold it.
- Highlight the whole matching word. Do not map character positions from folded text back to
  the original, because folding changes the length.
- **Suggestions:** when a search finds nothing at all, compare once more with ø, ö, oe and o as
  equal, æ, ä and ae as equal to both a and e, and å, aa and a as equal, in both the query and the
  names. This does not make a and e equal to each other. Never show these as hits. Suggest up to
  five names, "Mente du Østhus?", each linking to an ordinary search: whole words first, then the
  most common names. Do the same when there are hits, but no name holds what was typed as whole
  words; then suggest only names that fit exactly, in a line above the results. So Bo suggests Bø
  and As suggests Ås, but Hauge, Tveit and Aga suggest nothing. This is in
  `shared/suggestions.ts`, and nothing is added to `aliases.json` for it.

## Pages

| Route | Content |
|---|---|
| `/` | Large search field, letter strip, list of regions with number of books and a folded list of links to their areas, then "Andre bøker" with "Slektsbøker" |
| `/sok?q=&periode=&sorter=` | Search results |
| `/bokstav/:letter` | Farm names starting with a letter |
| `/boker?visning=&filter=` | All books, alphabetical (default), or grouped by region and area with links to each region (`visning=region`). A filter field on title, area and region works in both. An address with a region or area but no `visning` opens the region view |
| `/bok/:id` | One book and its farms |
| `/om` | About the project, reporting errors, suggesting books, access to books at nb.no, who is behind it, and the version from `package.json` with the build date as "sist oppdatert" and a link to the source code on GitHub |
| anything else | "Fant ikke siden", with a link home |

- **All pages:** header with site name, "Om", "Bla gjennom" and "Alle bøker". Footer: "Lenker går
  til skannede sider hos Nasjonalbiblioteket.", the tree link, if set, an e-mail link for
  reporting errors, and a choice of colours (Auto, Lys, Mørk). Search, filter and
  sort live in the URL, so results can be shared and the back button works. "Til toppen" appears in
  the bottom right corner after scrolling down two screens.
- **Search results:** "23 treff i 9 bøker" and the spellings included through aliases. Group
  by book; each group header has title, area, period and number of hits. Each row has farm
  name, label, `about`, "s. 687" and "Åpne på nb.no". Sort groups by title or period. Show 10 books,
  then "Vis flere bøker". There may be suggestions, see Search. This must stay readable for a name
  found in most of 100 books.
- **Letters:** A to Å, 29 letters; letters without farms are disabled. Each name appears
  once, with its alias spellings and number of books, linking to its search results. Use the
  collator to compare first letters, so that "Aa" belongs under Å.
  A filter field narrows the names on the page, in the same way as on the book page.
- **Book:** metadata, link to the scan, link to the index page if known, a filter field, sort
  by name or page. `about` and other names show under the farm when present.
- **States:** loading, load failure with "Prøv igjen", no hits, and unknown book id. The SPA
  fallback can answer a missing JSON file with `index.html` and status 200, so check the
  content type before parsing, and check the id against the index first.
- Set `lang="nb"`, and a page title and meta description per route. Link previews use the fixed tags in
  `index.html`, the same for every page, with `public/og-image.png`. The build writes `sitemap.xml` and
  `robots.txt`. External links open in a new tab with
  `rel="noopener"`.

## Design

Archive-like but sleek and modern. Search and lists dominate. Flat, with 1px borders and no
shadows, one column up to 864px, generous space. Mobile first. Contrast has been calculated.

```css
:root {
  --bg: #f0f0e3;
  --surface: #f8f7ef;   /* cards */
  --restricted: #f7e2dc; /* books that need access; small text on it uses --link */
  --border: #e4c7b9;    /* dividers and card edges */
  --text: #56453f;
  --muted: #8b645b;     /* on --surface only; too weak on --bg */
  --link: #6e4a42;      /* also for small labels on --bg */
  --accent: #a57765;    /* rules, active tab, input borders, focus; never text */
  --mark: #e4c7b9;      /* highlighted search match */
  --button-bg: #56453f;
  --button-text: #f0f0e3;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #2a211e;
    --surface: #362b27;
    --restricted: #472a27;
    --border: #56453f;
    --text: #f0f0e3;
    --muted: #bbaa93;
    --link: #c39e89;
    --accent: #a57765;
    --mark: #6e4a42;
    --button-bg: #f0f0e3;
    --button-text: #2a211e;
  }
}
```

Fonts, kept in `src/fonts/` with `font-display: swap`, so that readers' browsers never contact Google:

- **Bodoni Moda** 500: site name and page titles only, never below 28px. Fallback
  `Didot, 'Times New Roman', serif`.
- **EB Garamond** 400, 500 and 400 italic: farm names (about 26px), book titles in lists,
  other names (italic), body text (18px or more). Fallback `Garamond, serif`.
- **Inter** 400, 500, 600: labels, buttons, links, metadata and page numbers, with
  `font-variant-numeric: tabular-nums`. Fallback `system-ui, sans-serif`.

Small labels are 12px Inter, uppercase, letter-spacing 0.12em. A 3px `--accent` rule sits
under the header; the active tab or sort option has a 2px `--accent` underline. Farm rows are
name on the left, page number and link on the right, wrapping on small screens.

Accessibility: WCAG AA, semantic HTML, labelled inputs, visible focus, 44px touch targets,
everything usable by keyboard, number of hits announced with `aria-live="polite"`.

## Admin tool

`npm run admin` starts a small Express server with a simple plain HTML and TypeScript page.
It edits the files in `data/`; publishing is still a git commit and push by hand.

- Bind to `127.0.0.1` only. It has no login, so it must never be deployed or included in the
  Vite build. Reject requests whose `Host` or `Origin` is not local.
- Accept only ids that match the slug rule, so a request cannot reach other files.
- Add and edit books, and edit alias groups.
- Help with the offset: enter a printed page number and the web page number that shows it, and
  the form fills in `pageOffset`. Include a test link to check it on nb.no.
- Bulk-add farms from a textarea, one "Name, page" per line. Split on the last comma; the page
  is optional. Preview first, flag invalid lines and names already in the book, and save only
  after confirmation.
- Edit farms inline in the book's list, keeping the file's farm order. Farms have no id and
  two may share a name, so do not use the name as a key.
- Validate against the same schemas before saving. Write to a temporary file, then rename.
  Format with `JSON.stringify(data, null, 2) + "\n"` to keep git diffs small.

## Hosting

**Now: Vercel.** Import the GitHub repo; Vercel builds on every push to `main`. Build command
`npm run build`, output `dist`. No environment variables. `vercel.json`, so that reloading
`/bok/os-3` works, and so that browsers keep the files in `assets/`, whose names change with their
content. A missing file there must give 404, not `index.html`, or browsers would keep the wrong answer:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [{ "source": "/((?!assets/).*)", "destination": "/index.html" }],
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    }
  ]
}
```

**Later: a subdomain of geek.no** (name not decided). Do not build for this yet. When it happens, change
`siteUrl` in `data/site.json` and the address in `data/LICENSE.md`. Two options:

1. Keep Vercel, add the subdomain there and create the CNAME record it asks for at the DNS
   provider. No code changes.
2. Move to the web hotel (ProISP): upload `dist/` to the subdomain's own folder. No Node
   there. This needs an `.htaccess` that sends unknown paths to `index.html`.

## Boundaries

- Link to nb.no only, apart from `otherCopy`, which the maintainer approves for each book. Never embed, proxy, scrape or download its pages. Some books can only
  be read from Norway or with special access.
- No analytics, cookies or tracking. The choice of colours is kept in the reader's own browser
  (`localStorage`) and is never sent anywhere.

## Build phases

1. **Data:** scaffold, schemas, `data/` with Os 3 as above, `build-data`, and the shared
   functions for links, periods, sorting and search. Done when tests cover the search table,
   the 690 link, the period rules and Norwegian sorting, and a broken file fails the build.
2. **Site:** all routes, using fixtures to try many books and a very common name. Done when
   `npm run build` passes and every page works at 375px and 1280px, in light and dark mode.
3. **Deploy:** `vercel.json` and a short README (run, add a book, publish). Done when a direct
   visit to `/bok/os-3` works on Vercel. The maintainer connects the repo.
4. **Admin tool.** Until then, the JSON files are edited in VS Code; map the schemas in
   `.vscode/settings.json` in phase 1 to get validation and autocomplete.

## Not now

Multi-user editing, a backend, linking the same physical farm across books, importing Rygh
data, automatic deployment to the web hotel.
