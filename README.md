# Bygdebøker på Vestlandet

A small static site that catalogues Norwegian local history books (bygdebøker) and the farms
in each one, with links to the scanned pages on nb.no. The full project brief is in
[CLAUDE.md](CLAUDE.md).

## Run

Needs Node 22.18 or newer.

```bash
npm install
npm run dev
```

The site opens at http://localhost:5173. Restart `npm run dev` after changing anything in
`data/`, because the data is only checked and copied at startup.

| Command | Does |
|---|---|
| `npm run dev` | Checks the data and starts the site locally |
| `npm test` | Runs the tests |
| `npm run build` | Checks the data and types, and builds the site to `dist/` |
| `npm run admin` | Starts the local editing tool |

## Edit with the admin tool

Run `npm run admin` and open http://127.0.0.1:5180. Here you can add and edit books, farms and
spelling groups, calculate `pageOffset` and paste in a list of farms. Everything is checked
before it is saved to `data/`.

The tool has no login and only answers this computer. It is not part of the published site.
Saving does not publish anything: see "Publish" below. Books and farms added by mistake can be
undone with git.

## Add a book by hand

1. Create `data/books/<id>.json`. Keep the id short: the area and volume number, such as `os-3`
   or `fana-4`. It uses only `a-z`, `0-9` and `-`, and must be the same as the filename.
   VS Code suggests fields and underlines mistakes.

   ```json
   {
     "id": "os-3",
     "title": "Bygdebok Os 3",
     "nbUrl": "https://www.nb.no/items/URN:NBN:no-nb_digibok_2018030748082",
     "pageOffset": 3,
     "farms": [
       { "name": "Heggland", "pageNumber": 687 }
     ]
   }
   ```

2. Find `pageOffset`. Open a page of the book on nb.no and compare the number after `?page=`
   with the number printed on the page: `pageOffset` = web page - printed page. nb.no shows two
   pages at a time, so check that you compare the same page.
3. Add the farms, using printed page numbers. Leave out anything you do not know.
4. Run `npm run dev` and try a few of the links.

All fields are described in [schemas/book.schema.json](schemas/book.schema.json).

Spellings that should always find each other, such as Tvedt and Tveit, go in
`data/aliases.json`. Put the spelling to show first in its group, normally the oldest: the letter
pages lead with it. The site name and the family tree link are in `data/site.json`.

## Publish

```bash
npm run build
git add data
git commit -m "Add <book>"
git push
```

Vercel builds and publishes every push to `main`. If the data has a mistake, the build fails
with the file and field named, and the published site stays as it was.

### First-time setup on Vercel

1. Choose "Add New", then "Project", and import the GitHub repository.
2. Check that the build command is `npm run build` and the output directory is `dist`. No
   environment variables are needed.
3. Deploy, then open `/bok/os-3` directly to check that addresses inside the site work.

## Licence

- The code is under the [MIT licence](LICENSE).
- The register in `data/` is under [CC BY 4.0](data/LICENSE.md): use it freely, but give credit.
- The fonts in `src/fonts/` are under the SIL Open Font License, with a licence file for each.

Neither covers the books or the scanned pages at Nasjonalbiblioteket.
