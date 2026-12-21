import { DailyReport, CuratedNewsItem } from "./types.js";
import { estimateVideoSeconds, formatDateISO } from "./utils/text.js";

function makeDemoItem(
  partial: Omit<
    CuratedNewsItem,
    "videoWordCount" | "videoEstimatedSeconds" | "image"
  >
): CuratedNewsItem {
  const { words, seconds } = estimateVideoSeconds(partial.videoScriptPl);
  return {
    ...partial,
    videoWordCount: words,
    videoEstimatedSeconds: seconds,
    image: null,
  };
}

export function buildDemoReport(): DailyReport {
  const date = formatDateISO();

  const poland: CuratedNewsItem[] = [
    makeDemoItem({
      id: "demo-pl-1",
      market: "poland",
      category: "sprzet-i-kamery",
      titlePl: "Nowa generacja wideotrychoskopów AI z analizą gęstości mieszków w gabinetach w Polsce",
      keyTakeawayPl:
        "Cyfrowe kamery trychologiczne z automatycznym liczeniem jednostek mieszkowych skracają czas diagnostyki z 20 do 3 minut.",
      videoScriptPl:
        "Czy wiesz, że ocena gęstości włosów pod kamerą trychologiczną trwa dziś zaledwie trzy minuty? Nowe wideotrychoskopy wspierane przez AI automatycznie mierzą grubość łodygi, liczbę włosów w jednostce mieszkowej i poziom sebum. Dla trychologa to obiektywne porównanie efektów terapii przed i po — bez zgadywania. Sprawdzamy, jak ten sprzęt sprawdza się w polskich gabinetach.",
      socialPostPl:
        "Diagnostyka skóry głowy wchodzi na zupełnie nowy poziom.\n\nNowa generacja kamer trychologicznych wspieranych przez AI pozwala w kilka minut wygenerować precyzyjny raport gęstości włosów, miniaturyzacji mieszków oraz stanu warstwy hydrolipidowej.\n\nNajwiększa zmiana? Klient widzi twarde dane po 3 miesiącach terapii, a nie tylko subiektywne odczucie.\n\nKorzystacie już w gabinetach z automatycznej trichoskopii, czy wolicie klasyczną analizę manualną?",
      hashtags: [
        "#trychologia",
        "#trichoskopia",
        "#sprzettrychologiczny",
        "#skoraglowy",
        "#kamisensei",
      ],
      sourceName: "Przykładowe źródło · Trychologia Polska (DEMO)",
      sourceUrl: "https://example.com/pl-wideotrychoskop-ai",
      originalTitle: "Nowa generacja wideotrychoskopów AI w gabinetach",
      originalLanguage: "pl",
      publishedAt: date,
      collector: "gemini-search",
      relevanceScore: 9,
    }),
    makeDemoItem({
      id: "demo-pl-2",
      market: "poland",
      category: "produkty-naturalne",
      titlePl: "Botaniczna wcierka z fermentowaną wodą ryżową i ekstraktem z palmy sabałowej trafia do testów w PL",
      keyTakeawayPl:
        "Polska marka naturalna wypuściła bezzapachową wcierkę bez alkoholu denaturowanego, celującą w wrażliwą skórę głowy.",
      videoScriptPl:
        "Większość wcierek do skóry głowy ma jeden problem — drażniący alkohol. Na polskim rynku pojawiła się właśnie nowa, w stu procentach naturalna wcierka łącząca fermentowaną wodę ryżową z palmą sabałową i niacynamidem. Zero obciążenia u nasady i realne wsparcie bariery skóry głowy. Jeśli szukasz produktu do przetestowania przy wrażliwym skalpie, ten skład zdecydowanie warto wziąć pod lupę.",
      socialPostPl:
        "Nowość do przetestowania z polskiego rynku naturalnej pielęgnacji skóry głowy.\n\nFormuła łączy fermentowaną wodę ryżową (inspirowaną japońskim rytuałem yu-su-ru), ekstrakt z palmy sabałowej oraz łagodzący niacynamid — bez alkoholu denaturowanego i syntetycznych kompozycji zapachowych.\n\nTo ciekawy kierunek dla osób z reaktywną, skłonną do podrażnień skórą głowy.\n\nJakich naturalnych składników najbardziej brakuje Wam w polskich wcierkach?",
      hashtags: [
        "#naturalnapielegnacja",
        "#wcierka",
        "#skoraglowy",
        "#trycholog",
        "#wlosy",
      ],
      sourceName: "Przykładowe źródło · Rynek Kosmetyczny PL (DEMO)",
      sourceUrl: "https://example.com/pl-botaniczna-wcierka",
      originalTitle: "Premiera naturalnej wcierki z fermentowaną wodą ryżową",
      originalLanguage: "pl",
      publishedAt: date,
      collector: "rss",
      relevanceScore: 8,
    }),
  ];

  const japan: CuratedNewsItem[] = [
    makeDemoItem({
      id: "demo-jp-1",
      market: "japan",
      category: "head-spa",
      titlePl: "Japonia: technologia Toushinyoku (kąpiel głowy z CO2) nowym standardem w salonach Head Spa",
      keyTakeawayPl:
        "Japońskie salony łączą strumień wody nasyconej dwutlenkiem węgla z mikrobąbelkami, aby usuwać utlenione sebum bez tarcia.",
      videoScriptPl:
        "W Tokio hitem salonów Head Spa jest dziś Toushinyoku — ciepła, pięciominutowa kąpiel głowy w wodzie nasyconej dwutlenkiem węgla i mikrobąbelkami. Zamiast mocnego peelingu mechanicznego, woda delikatnie otula całą linię włosów, rozszerza naczynia krwionośne i wypłukuje utlenione sebum z ujść mieszków. Efekt? Głęboki relaks układu nerwowego i idealnie czysta skóra głowy. To trend, który właśnie dociera do Europy.",
      socialPostPl:
        "Prosto z Japonii: Toushinyoku (頭浸浴) podbija tamtejsze salony Head Spa.\n\nNa czym polega ta metoda?\n• Stały, delikatny przepływ ciepłej wody nasyconej CO2 przez linię włosów i skronie.\n• Brak mechanicznego podrażniania skóry głowy.\n• Lepsze mikrokrążenie i dokładniejsze domycie utlenionego sebum przy ujściach mieszków.\n\nPołączenie neurorelaksu z fizjologią skóry głowy to kierunek, w którym rozwija się nowoczesne japońskie Head Spa.\n\nChcielibyście zobaczyć taki zabieg w Polsce?",
      hashtags: [
        "#headspa",
        "#japonskieheadspa",
        "#toushinyoku",
        "#skoraglowy",
        "#trychologia",
      ],
      sourceName: "Przykładowe źródło · WWD Japan / PR TIMES (DEMO)",
      sourceUrl: "https://example.com/jp-toushinyoku-headspa",
      originalTitle: "頭浸浴×マイクロバブルで進化する最新ヘッドスパ",
      originalLanguage: "ja",
      publishedAt: date,
      collector: "gemini-search",
      relevanceScore: 10,
    }),
  ];

  const world: CuratedNewsItem[] = [
    makeDemoItem({
      id: "demo-wd-1",
      market: "world",
      category: "dermatologia-skory-glowy",
      titlePl: "Nowe badanie dermatologiczne: równowaga mikrobiomu skóry głowy kluczowa w redukcji nawrotów ŁZS",
      keyTakeawayPl:
        "Badanie kliniczne wykazuje, że wspieranie bakterii Cutibacterium przy jednoczesnej kontroli Malassezia wydłuża remisję ŁZS skóry głowy.",
      videoScriptPl:
        "Łojotokowe zapalenie skóry głowy wraca jak bumerang? Najnowsze badanie dermatologiczne pokazuje dlaczego. Samo wybijanie grzybów Malassezia mocnymi szamponami przeciwgrzybiczymi nie wystarcza, jeśli jednocześnie niszczymy ochronny mikrobiom skóry głowy. Pacjenci stosujący terapie celowane z prebiotykami mieli znacznie dłuższe okresy remisji i mniej świądu. Przyszłość dermatologii skóry głowy to równowaga mikrobiomu, nie sterylizacja.",
      socialPostPl:
        "Świeże wnioski z badań dermatologii skóry głowy (PubMed).\n\nW terapii łojotokowego zapalenia skóry głowy (ŁZS) coraz wyraźniej widać, że samo agresywne zwalczanie Malassezia nie wystarcza do utrzymania długiej remisji.\n\nKluczowe okazuje się równoległe wspieranie bariery lipidowej i równowagi mikrobiomu skóry głowy.\n\nTo świetny przykład, jak ściśle dziś łączą się dermatologia kliniczna i codzienna pielęgnacja trychologiczna.",
      hashtags: [
        "#dermatologiaskoryglowy",
        "#mikrobiom",
        "#trychologia",
        "#badanianaukowe",
        "#lzs",
      ],
      sourceName: "Przykładowe źródło · PubMed / Journal of Dermatology (DEMO)",
      sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/",
      originalTitle: "Scalp microbiome modulation in recurrent seborrheic dermatitis",
      originalLanguage: "en",
      publishedAt: date,
      collector: "pubmed",
      relevanceScore: 9,
    }),
  ];

  return {
    date,
    generatedAt: new Date().toISOString(),
    durationMs: 1200,
    model: "demo-preview",
    mode: "demo",
    stats: [
      { market: "poland", collected: 18, afterDedup: 14, selected: poland.length, withImages: 0 },
      { market: "japan", collected: 21, afterDedup: 16, selected: japan.length, withImages: 0 },
      { market: "world", collected: 29, afterDedup: 22, selected: world.length, withImages: 0 },
    ],
    markets: { poland, japan, world },
    warnings: [
      "To jest raport demonstracyjny wygenerowany bez klucza GEMINI_API_KEY. Ustaw GEMINI_API_KEY w pliku tools/news-radar/.env i uruchom `npm run radar:run`, aby pobrać prawdziwe codzienne newsy i grafiki ze świata.",
    ],
  };
}
