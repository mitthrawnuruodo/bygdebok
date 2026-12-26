import { pageLink } from '../shared/links.ts';
import type { Aliases, Book, Farm, OffsetChange, Rygh } from '../shared/types.ts';
import { clean, lines, parseFarmLines, parseOffsetChanges, parseRyghForms, withFields } from './parse.ts';
import type { AllData, Stored } from './storage.ts';

type Field = HTMLInputElement | HTMLTextAreaElement;

const app = document.querySelector<HTMLElement>('#app')!;

// Small helpers for building the page

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
}

function formFrom(templateId: string): HTMLFormElement {
  const template = document.querySelector<HTMLTemplateElement>(`#${templateId}`)!;
  const form = template.content.firstElementChild!.cloneNode(true) as HTMLFormElement;
  form.addEventListener('input', () => setDirty(form, true));
  return form;
}

const find = <T extends HTMLElement>(parent: HTMLElement, selector: string): T =>
  parent.querySelector<T>(selector)!;

const field = (form: HTMLFormElement, name: string) => form.elements.namedItem(name) as Field;

const textOf = (form: HTMLFormElement, name: string): string | undefined =>
  clean(field(form, name).value) || undefined;

const numberOf = (form: HTMLFormElement, name: string): number | undefined => {
  const { value } = field(form, name);
  return value === '' ? undefined : Number(value);
};

const listOf = <T>(items: T[]): T[] | undefined => (items.length > 0 ? items : undefined);

/** Skips values that have no field in the form. They are kept when the form is saved. */
function fill(form: HTMLFormElement, values: Record<string, string | number | null | undefined>) {
  for (const [name, value] of Object.entries(values)) {
    const input = form.elements.namedItem(name) as Field | null;
    if (input) input.value = `${value ?? ''}`;
  }
}

// Unsaved changes

function setDirty(form: HTMLFormElement, dirty: boolean) {
  form.toggleAttribute('data-dirty', dirty);
}

window.addEventListener('beforeunload', (event) => {
  if (document.querySelector('[data-dirty]')) event.preventDefault();
});

// Saving

async function put(url: string, data: unknown, version: string | null): Promise<string> {
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data, version }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result.version;
}

/** Runs a save, and shows the result in the form. */
async function report(form: HTMLFormElement, action: () => Promise<string>) {
  const message = find(form, '.message');
  const show = (text: string, failed: boolean) => {
    message.textContent = text;
    message.classList.toggle('error', failed);
  };
  show('Lagrer ...', false);
  try {
    show(await action(), false);
  } catch (error) {
    show(`Ikke lagret:\n${(error as Error).message}`, true);
  }
}

/** The book as last saved. Saves run one at a time, each on the newest version. */
class BookFile {
  book: Book;
  private version: string;
  private queue: Promise<unknown> = Promise.resolve();

  constructor({ data, version }: Stored<Book>) {
    this.book = data;
    this.version = version;
  }

  update(change: (book: Book) => Book): Promise<void> {
    const save = async () => {
      const changed = change(this.book);
      this.version = await put(`/api/books/${changed.id}`, changed, this.version);
      this.book = changed;
    };
    const result = this.queue.then(save);
    this.queue = result.catch(() => undefined);
    return result;
  }
}

// Book details

function readBook(form: HTMLFormElement, original: Partial<Book>): Book {
  const { farms = [], ...metadata } = original;
  const available = field(form, 'available') as HTMLInputElement;
  const restricted = field(form, 'restricted') as HTMLInputElement;
  const fields: Partial<Record<keyof Book, unknown>> = {
    id: textOf(form, 'id'),
    title: textOf(form, 'title'),
    nbUrl: textOf(form, 'nbUrl')?.split(/[?#]/)[0],
    area: textOf(form, 'area'),
    region: textOf(form, 'region'),
    author: textOf(form, 'author'),
    about: textOf(form, 'about'),
    yearReleased: numberOf(form, 'yearReleased'),
    coverageFrom: numberOf(form, 'coverageFrom'),
    coverageTo: numberOf(form, 'coverageTo'),
    coverageNote: textOf(form, 'coverageNote'),
    indexPage: numberOf(form, 'indexPage'),
    indexPageOffsetOverride: numberOf(form, 'indexPageOffsetOverride'),
    pageOffset: numberOf(form, 'pageOffset'),
    offsetChanges: listOf(parseOffsetChanges(field(form, 'offsetChanges').value)),
    // The defaults are true and false, so a default is only kept if the file already says so
    available: available.checked ? original.available || undefined : false,
    restricted: restricted.checked || (original.restricted === false ? false : undefined),
    kind: textOf(form, 'kind'),
  };
  // Farms stay last in the file, also when a field is added
  return { ...withFields(metadata as object, fields), farms } as Book;
}

function connectOffsetHelp(form: HTMLFormElement) {
  const printed = find<HTMLInputElement>(form, '#printed');
  const web = find<HTMLInputElement>(form, '#web');
  const test = find(form, '.test-link');

  const changes = (): OffsetChange[] | null => {
    try {
      return parseOffsetChanges(field(form, 'offsetChanges').value);
    } catch {
      return null;
    }
  };
  // A page after a change says nothing about the book's first offset
  const calculate = () => {
    const first = changes()?.[0]?.fromPage ?? Infinity;
    if (printed.value && web.value && Number(printed.value) < first) {
      field(form, 'pageOffset').value = `${Number(web.value) - Number(printed.value)}`;
    }
  };
  const showTestLink = () => {
    const nbUrl = textOf(form, 'nbUrl')?.split(/[?#]/)[0];
    const pageOffset = numberOf(form, 'pageOffset');
    const offsetChanges = changes();
    test.replaceChildren();
    if (!printed.value || !nbUrl?.startsWith('https://www.nb.no/') || pageOffset === undefined || !offsetChanges) return;
    const href = pageLink({ nbUrl, pageOffset, offsetChanges }, Number(printed.value))!;
    test.append(el('a', { href, target: '_blank', rel: 'noopener' }, `Test trykt side ${printed.value} på nb.no`));
  };
  printed.addEventListener('input', calculate);
  web.addEventListener('input', calculate);
  form.addEventListener('input', showTestLink);
}

function bookForm(original: Partial<Book>, save: (form: HTMLFormElement) => Promise<string>) {
  const form = formFrom('book-form');
  const { farms: _farms, sections: _sections, otherCopy: _otherCopy, offsetChanges, available, restricted, ...values } = original;
  fill(form, {
    ...values,
    offsetChanges: offsetChanges?.map(({ fromPage, offset }) => `${fromPage}, ${offset}`).join('\n'),
  });
  (field(form, 'available') as HTMLInputElement).checked = available !== false;
  (field(form, 'restricted') as HTMLInputElement).checked = restricted === true;
  (field(form, 'id') as HTMLInputElement).readOnly = original.id !== undefined;
  connectOffsetHelp(form);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void report(form, () => save(form));
  });
  return form;
}

// Farms

function readFarm(form: HTMLFormElement, original: Farm): Farm {
  const rygh: Rygh = withFields(original.rygh ?? {}, {
    ref: textOf(form, 'ryghRef'),
    url: textOf(form, 'ryghUrl'),
    forms: listOf(parseRyghForms(field(form, 'ryghForms').value)),
  });
  const fields: Partial<Record<keyof Farm, unknown>> = {
    name: textOf(form, 'name'),
    pageNumber: numberOf(form, 'pageNumber'),
    otherNames: listOf(lines(field(form, 'otherNames').value)),
    pageOffsetOverride: numberOf(form, 'pageOffsetOverride'),
    about: textOf(form, 'about'),
    rygh: Object.keys(rygh).length > 0 ? rygh : undefined,
  };
  return withFields(original as object, fields) as Farm;
}

/**
 * One farm in the list. Farms have no id and may share a name, so the farm
 * object itself is what identifies it in the book.
 */
function farmRow(file: BookFile, initial: Farm, onCountChange: () => void): HTMLLIElement {
  let farm = initial;
  const row = el('li');

  const showLine = (focus = false) => {
    const page = farm.pageNumber === undefined ? 'uten side' : `s. ${farm.pageNumber}`;
    const edit = el('button', { type: 'button', className: 'plain' }, 'Rediger');
    edit.setAttribute('aria-label', `Rediger ${farm.name}`);
    edit.addEventListener('click', showForm);
    row.replaceChildren(
      el('div', { className: 'farm-line' }, el('span', {}, farm.name), el('span', { className: 'meta' }, page), edit),
    );
    if (focus) edit.focus();
  };

  const showForm = () => {
    const form = formFrom('farm-form');
    fill(form, {
      name: farm.name,
      pageNumber: farm.pageNumber,
      otherNames: farm.otherNames?.join('\n'),
      pageOffsetOverride: farm.pageOffsetOverride,
      about: farm.about,
      ryghRef: farm.rygh?.ref,
      ryghUrl: farm.rygh?.url,
      ryghForms: farm.rygh?.forms?.map(({ form: name, year }) => [name, year].filter(Boolean).join(', ')).join('\n'),
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void report(form, async () => {
        const changed = readFarm(form, farm);
        await file.update((book) => ({
          ...book,
          farms: book.farms.map((other) => (other === farm ? changed : other)),
        }));
        farm = changed;
        showLine(true);
        return '';
      });
    });
    find(form, '.cancel').addEventListener('click', () => showLine(true));
    find(form, '.delete').addEventListener('click', () => {
      if (!confirm(`Slette ${farm.name} fra boka?`)) return;
      void report(form, async () => {
        await file.update((book) => ({
          ...book,
          farms: book.farms.filter((other) => other !== farm),
        }));
        row.remove();
        onCountChange();
        return '';
      });
    });
    row.replaceChildren(form);
    field(form, 'name').focus();
  };

  showLine();
  return row;
}

function bulkForm(file: BookFile, onAdded: (farms: Farm[]) => void) {
  const form = formFrom('bulk-form');
  const input = field(form, 'lines');
  const preview = find(form, '.preview');
  const list = find(preview, 'ul');
  const confirmButton = find<HTMLButtonElement>(preview, '.confirm');
  const message = find(form, '.message');
  let rows: { line: string; farm?: Farm; box?: HTMLInputElement }[] = [];

  const chosen = () => rows.flatMap(({ farm, box }) => (farm && box?.checked ? [farm] : []));
  const showCount = () => {
    const { length } = chosen();
    confirmButton.textContent = `Lagre ${length} ${length === 1 ? 'gård' : 'gårder'}`;
    confirmButton.disabled = length === 0;
  };

  // The preview must always match the text
  input.addEventListener('input', () => {
    preview.hidden = true;
    message.textContent = '';
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const parsed = parseFarmLines(input.value, file.book.farms);
    rows = parsed.map(({ line, farm, duplicate }) =>
      farm ? { line, farm, box: el('input', { type: 'checkbox', checked: !duplicate }) } : { line });
    list.replaceChildren(...rows.map(({ line, farm, box }, i) => {
      if (!farm || !box) return el('li', {}, el('strong', {}, 'Ugyldig linje: '), line);
      const page = farm.pageNumber === undefined ? 'uten side' : `s. ${farm.pageNumber}`;
      const note = parsed[i]!.duplicate ? ' - navnet finnes allerede' : '';
      return el('li', {}, el('label', { className: 'check' }, box, `${farm.name}, ${page}${note}`));
    }));
    const invalid = rows.filter(({ farm }) => !farm).length;
    message.classList.remove('error');
    message.textContent = `Linjer: ${rows.length}, ugyldige: ${invalid}. Ingenting er lagret ennå.`;
    showCount();
    preview.hidden = rows.length === 0;
  });
  list.addEventListener('change', showCount);

  confirmButton.addEventListener('click', () => {
    confirmButton.disabled = true;
    const farms = chosen();
    const left = rows.filter(({ box }) => !box?.checked).map(({ line }) => line);
    void report(form, async () => {
      try {
        await file.update((book) => ({ ...book, farms: [...book.farms, ...farms] }));
      } finally {
        confirmButton.disabled = false;
      }
      onAdded(farms);
      input.value = left.join('\n');
      preview.hidden = true;
      setDirty(form, left.length > 0);
      return left.length > 0
        ? `Lagret ${farms.length}. Linjene som ikke ble lagret, står igjen.`
        : `Lagret ${farms.length}.`;
    });
  });
  return form;
}

// Pages

function booksPage({ books }: AllData) {
  const collator = new Intl.Collator('nb', { numeric: true });
  const sorted = books.map(({ data }) => data).sort((a, b) => collator.compare(a.title, b.title));
  app.append(
    el('h1', {}, 'Bøker'),
    el('ul', { className: 'card' }, ...sorted.map((book) =>
      el('li', {}, el('a', { href: `/?bok=${book.id}` }, book.title), ` - gårder: ${book.farms.length}`))),
  );
}

function newBookPage() {
  app.append(
    el('h1', {}, 'Ny bok'),
    bookForm({}, async (form) => {
      const book = readBook(form, {});
      await put(`/api/books/${book.id}`, book, null);
      setDirty(form, false);
      location.assign(`/?bok=${book.id}`);
      return 'Lagret.';
    }),
  );
}

function bookPage(stored: Stored<Book>) {
  const file = new BookFile(stored);
  const heading = el('h1', {}, file.book.title);
  const farmHeading = el('h2');
  const showCount = () => {
    farmHeading.textContent = `Gårder (${file.book.farms.length})`;
  };
  const rowFor = (farm: Farm) => farmRow(file, farm, showCount);
  const list = el('ul', { className: 'card' }, ...file.book.farms.map(rowFor));
  showCount();

  app.append(
    heading,
    bookForm(file.book, async (form) => {
      await file.update((book) => readBook(form, book));
      field(form, 'nbUrl').value = file.book.nbUrl;
      heading.textContent = file.book.title;
      setDirty(form, false);
      return 'Lagret.';
    }),
    el('h2', {}, 'Legg til gårder'),
    bulkForm(file, (farms) => {
      list.append(...farms.map(rowFor));
      showCount();
    }),
    farmHeading,
    list,
  );
}

function aliasesPage({ data, version: loaded }: Stored<Aliases>) {
  let version = loaded;
  const form = formFrom('alias-form');
  const list = find(form, '.groups');

  const addGroup = (spellings: string[]) => {
    const input = el('input', { value: spellings.join(', '), autocomplete: 'off' });
    input.setAttribute('aria-label', 'Navneformer i gruppen');
    const remove = el('button', { type: 'button', className: 'plain' }, 'Fjern');
    const row = el('li', {}, input, remove);
    remove.addEventListener('click', () => {
      row.remove();
      setDirty(form, true);
    });
    list.append(row);
    return input;
  };
  data.groups.forEach(addGroup);
  find(form, '.add').addEventListener('click', () => addGroup([]).focus());

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void report(form, async () => {
      const groups = [...list.querySelectorAll('input')]
        .map((input) => input.value.split(',').map(clean).filter(Boolean))
        .filter((group) => group.length > 0);
      version = await put('/api/aliases', { ...data, groups }, version);
      setDirty(form, false);
      return 'Lagret.';
    });
  });
  app.append(el('h1', {}, 'Navneformer'), form);
}

async function start() {
  const response = await fetch('/api/data');
  const data: AllData = await response.json();
  if (data.errors.length > 0) {
    app.append(el('p', { className: 'errors' }, `Må rettes i VS Code:\n${data.errors.join('\n')}`));
  }
  const params = new URLSearchParams(location.search);
  const id = params.get('bok');
  const book = data.books.find((stored) => stored.data.id === id);
  if (book) bookPage(book);
  else if (id !== null) app.append(el('h1', {}, 'Fant ikke boka'));
  else if (params.has('ny')) newBookPage();
  else if (params.has('navneformer') && data.aliases) aliasesPage(data.aliases);
  else booksPage(data);
}

start().catch((error: Error) => {
  app.replaceChildren(el('p', { className: 'errors' }, `Kunne ikke laste data: ${error.message}`));
});
