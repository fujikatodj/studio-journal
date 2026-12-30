/** The shape the pages use. The stored form is a draft: specs/articles.md. */
export type Article = {
  id: string
  slug: string
  title: string
  category: Category
  /** One or two sentences for lists. */
  teaser: string
  /** Paragraphs, `## ` headings, `- ` lists and `> ` quotes; see ArticleBody. */
  body: string
  status: "draft" | "published"
  /** ISO date-time of the first publication; null while it never was public. */
  publishedAt: string | null
  updatedAt: string
}

export const categories = ["Session", "Technik", "Studio"] as const
export type Category = (typeof categories)[number]

/** Invented sample data. Nothing here describes a real session or person. */
export const sampleArticles: Array<Article> = [
  {
    id: "sample-1",
    slug: "schlagzeug-mit-drei-mikrofonen",
    title: "Schlagzeug mit drei Mikrofonen",
    category: "Technik",
    teaser:
      "Zwei Overheads und eine Bassdrum. Warum wir an diesem Tag alle anderen Mikrofone wieder abgebaut haben.",
    body: `Aufgebaut waren elf Mikrofone. Nach dem ersten Durchlauf haben wir acht davon stummgeschaltet und nicht mehr vermisst.

## Der Aufbau

Beide Overheads stehen gleich weit von der Snare entfernt. Das ist die einzige Stelle, an der wir wirklich mit dem Maßband arbeiten: Stimmt der Abstand nicht, wandert die Snare im Stereobild zur Seite.

- Overhead links über dem Crash, Blick auf die Snare
- Overhead rechts neben dem Standtom, gleicher Abstand
- Ein Mikrofon vor der Bassdrum, eine Handbreit vom Fell

## Was dafür nötig ist

Mit drei Mikrofonen lässt sich hinterher kaum etwas retten. Die Becken müssen leiser gespielt werden als die Trommeln, und das Set muss vorher gestimmt sein.

> Wenn das Becken zu laut ist, hilft kein Regler. Dann hilft nur leiser spielen.

Beim nächsten Mal fangen wir gleich mit drei an und stellen nur dazu, was fehlt.`,
    status: "published",
    publishedAt: "2026-12-14T09:00:00.000Z",
    updatedAt: "2026-12-14T09:00:00.000Z",
  },
  {
    id: "sample-2",
    slug: "der-erste-take-war-der-richtige",
    title: "Der erste Take war der richtige",
    category: "Session",
    teaser:
      "Vierzehn Versuche an einem Nachmittag, und am Ende landet der auf der Platte, der nur zum Einpegeln gedacht war.",
    body: `Eigentlich lief die Aufnahme nur mit, um die Pegel zu prüfen. Niemand hat an diesem Take etwas beweisen wollen, und genau das hört man.

## Vierzehn Versuche

Danach wurde jeder Durchlauf sauberer und jeder ein bisschen vorsichtiger. Gegen Abend haben wir alle Takes hintereinander gehört, ohne die Nummern anzusagen. Die Wahl fiel ohne Diskussion.

## Was wir daraus mitnehmen

- Die Aufnahme läuft, sobald jemand spielt
- Takes ohne Nummer anhören
- Nach dem fünften Versuch eine Pause machen`,
    status: "published",
    publishedAt: "2026-11-27T09:00:00.000Z",
    updatedAt: "2026-11-27T09:00:00.000Z",
  },
  {
    id: "sample-3",
    slug: "warum-die-regie-jetzt-leiser-ist",
    title: "Warum die Regie jetzt leiser ist",
    category: "Studio",
    teaser:
      "Ein Rechner ist umgezogen, eine Tür hat Dichtungen bekommen. Was das beim Mischen ändert.",
    body: `Ein leiser Lüfter fällt nicht auf, bis er weg ist. Seit der Rechner im Nebenraum steht, hören wir das Ende von Hallfahnen, die vorher im Rauschen verschwunden sind.

## Zwei Eingriffe

- Der Rechner steht hinter der Wand, nur Bildschirm und Tastatur sind geblieben
- Die Tür schließt mit umlaufender Dichtung

Wir mischen seitdem leiser. Das schont die Ohren, und Entscheidungen halten länger als bis zum nächsten Morgen.`,
    status: "published",
    publishedAt: "2026-11-05T09:00:00.000Z",
    updatedAt: "2026-11-05T09:00:00.000Z",
  },
  {
    id: "sample-4",
    slug: "gitarren-doppeln-oder-nicht",
    title: "Gitarren doppeln oder nicht",
    category: "Technik",
    teaser:
      "Zwei Spuren klingen breiter, eine klingt näher. Ein Vergleich am selben Refrain.",
    body: `Entwurf: Hörbeispiele fehlen noch.

## Eine Spur

Näher, direkter, mehr Fingergeräusch.

## Zwei Spuren

Breiter, aber der Anschlag verschwimmt.`,
    status: "draft",
    publishedAt: null,
    updatedAt: "2026-12-20T16:30:00.000Z",
  },
]
