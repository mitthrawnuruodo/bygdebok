import { ExternalLink } from '../components/ExternalLink.tsx';
import { useIndex } from '../store.ts';
import { ACCESS_URL, countBooks, countFarms, ISSUES_URL } from '../text.ts';
import { useHeadingInAddress } from '../useHeadingInAddress.ts';
import { useTitle } from '../useTitle.ts';

export function AboutPage() {
  const { site, books, farms } = useIndex();
  useTitle('Om');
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
          er {countFarms(farms.length)} fra {countBooks(books.length)} lagt inn.
        </p>
        <p>
          Det kan være feil i navn og sidetall. Meld gjerne fra hvis du finner noe. Det gjøres på
          GitHub og krever en konto der.
        </p>
        <p><ExternalLink href={ISSUES_URL}>Meld fra om feil</ExternalLink></p>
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
    </>
  );
}
