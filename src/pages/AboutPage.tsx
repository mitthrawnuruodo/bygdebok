import { Link } from 'react-router';
import { ExternalLink } from '../components/ExternalLink.tsx';
import { useIndex } from '../store.ts';
import {
  ACCESS_URL, BOOK_SUBJECT, countBooks, ERROR_SUBJECT, ISSUES_URL, REPO_URL, mailLink,
} from '../text.ts';
import { useHeadingInAddress } from '../useHeadingInAddress.ts';
import { usePageMeta } from '../usePageMeta.ts';

/** The address is the link text, so that it can also be read and copied. */
function MailLink({ email, subject }: { email: string; subject: string }) {
  return <a className="in-text" href={mailLink(email, subject)}>{email}</a>;
}

export function AboutPage() {
  const { site, books, farms } = useIndex();
  const nameCount = farms.reduce((sum, { places }) => sum + 1 + (places?.length ?? 0), 0);
  usePageMeta('Om', 'Om registeret over gårder i bygdebøker fra Vestlandet: feil og forslag til bøker, tilgang hos Nasjonalbiblioteket og hvem som står bak.');
  useHeadingInAddress();
  return (
    <>
      <h1>Om registeret</h1>
      <section className="prose">
        <p>
          {site.siteName} er et register over gårder i bygdebøker. Hovedvekten ligger på Vestland
          fylke, det vil si gamle Hordaland og Sogn og Fjordane. Søk etter et gårdsnavn for å se
          hvilke bøker det står i, og gå rett til siden i den skannede boka hos Nasjonalbiblioteket.
        </p>
        <p>Bøkene ligger ikke her. Registeret inneholder bare navn, sidetall og lenker.</p>
      </section>
      <section className="prose" aria-labelledby="arbeid">
        <h2 id="arbeid">Under arbeid</h2>
        <p>
          Dette er et hobbyprosjekt under arbeid, og nye bygdebøker legges til etter hvert. Så langt
          er {nameCount.toLocaleString('nb')} gårds- og stedsnavn fra {countBooks(books.length)} lagt inn.
        </p>
        <p>
          Det kan være feil i navn og sidetall. Finner du noe, send meg gjerne en e-post
          på <MailLink email={site.email} subject={ERROR_SUBJECT} />. Skriv hvilken bok og gård det
          gjelder.
        </p>
        <p>
          Er det en teknisk feil, for eksempel en side som ikke virker som den skal, kan du også{' '}
          <ExternalLink href={ISSUES_URL} inText>melde fra på GitHub</ExternalLink>. Det krever en
          konto der.
        </p>
      </section>
      <section className="prose" aria-labelledby="mangler">
        <h2 id="mangler">Mangler det en bok?</h2>
        <p>
          Se først om boka står under <Link className="in-text" to="/boker">Alle bøker</Link>. Gjør
          den ikke det, send meg gjerne et tips
          på <MailLink email={site.email} subject={BOOK_SUBJECT} />, med tittel og område.
        </p>
        <p>Fint om du tar med den varige lenken til boka hos Nasjonalbiblioteket:</p>
        <ol>
          <li>Åpne boka på nb.no.</li>
          <li>Trykk på "Opplysninger" øverst til høyre.</li>
          <li>Kopier adressen under "Varig lenke", nesten nederst.</li>
        </ol>
        <p>Finner du den ikke, er det nok med tittelen eller en vanlig lenke.</p>
      </section>
      <section className="prose" aria-labelledby="tilgang">
        <h2 id="tilgang" tabIndex={-1}>Tilgang til bøkene</h2>
        <p>
          Noen bøker er bare åpne for forskning og dokumentasjon. For å lese dem må du logge inn hos
          Nasjonalbiblioteket og ha fått innvilget tilgang. Slike bøker er merket
          "Krever tilgang hos nb.no" i registeret.
        </p>
        <p>Andre bøker kan være begrenset til lesing i Norge.</p>
        <p><ExternalLink href={ACCESS_URL}>Les om tilgang hos nb.no</ExternalLink></p>
      </section>
      <section className="prose" aria-labelledby="hvem">
        <h2 id="hvem">Hvem står bak?</h2>
        <p>
          Jeg heter Lasse Hægland, bor i Bergen og driver med slektsforskning på fritiden. Registeret
          begynte med bygdeboka for Os, der gården Heggland står, som jeg har etternavnet mitt fra.
          Siden har det vokst litt.
        </p>
        <p>
          Jeg har ingen tilknytning til Nasjonalbiblioteket eller til dem som har gitt ut bøkene.
        </p>
      </section>
      <p className="meta version">
        Versjon {__VERSION__} - sist oppdatert {__UPDATED__} -{' '}
        <ExternalLink href={REPO_URL} inText>kildekode på GitHub</ExternalLink>
      </p>
    </>
  );
}
