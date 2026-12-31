# Product

**Status: draft, waiting for one approval by the owner.** Everything marked
**(assumption)** is a choice of the agent. The clickable prototype follows it with
sample data; the database and the login wait for the approval.

## Goal

The website of a small music studio. Visitors learn what the studio does and read
its journal. The owner writes, publishes and takes back articles without touching
code. To judge now: do the pages, the writing flow and the tone fit?

## Pages and main flow

| Path | For | Content |
| --- | --- | --- |
| `/` | Visitors | Hero, the three newest articles, what the studio does |
| `/journal` | Visitors | All published articles, newest first |
| `/journal/<address>` | Visitors | One article |
| `/cms` | Owner | All articles, filter by draft or published |
| `/cms/<id>`, `/cms/new` | Owner | Write, preview, publish, take back, delete |
| `/dashboard` | Owner | Nine glass plates with sample metrics, without header, footer or sidebar |

The path that has to work: new article → save as draft → publish → it is on the
website → take back → it is gone.

## Data and access

- **(assumption)** An article has a title, address, category, teaser and text. The
  stored form is drafted in [specs/articles.md](specs/articles.md).
- **(assumption)** The categories are fixed: Session, Technik, Studio.
- **(assumption)** The text is plain text with four marks: heading, list, quote,
  paragraph. No images, audio or links yet.
- **(assumption)** Saving a published article changes the website at once. There
  are no versions and no scheduled publication.
- **(assumption)** One person writes, with a login by email and password. Nobody
  can sign up. Visitors need no account and never see drafts.
- Sample data: the four articles in `src/data/articles.ts` and all texts on the
  start page are invented. Changes in the CMS stay in the `localStorage` of one
  browser. There is no login yet, so `/cms` is open to whoever reaches the server.

## Not included

- Contact, booking, prices, address and legal pages: they need facts from the owner.
- Photos and audio: they need files and a place to store them.
- Newsletter, comments, search, analytics, a second language.

## Findings

- The main flow works in the browser and is covered by `tests/e2e/journal.spec.ts`.
- An article written in the prototype has no server-rendered page: the server does
  not know it. An unknown address answers 200 instead of 404. Both end with the
  database.
- Next, after the approval: table and migration, login, then replace the storage
  in `src/lib/articles.ts`.

## Questions for the approval

1. Is "Studio Journal" the name of the studio, or what is it called?
2. Do the article fields and categories fit? Are images or audio needed from the
   start?
3. Does only one person write, or do several with different rights?
4. May saving change a published article at once, or is a draft of the change
   needed?
5. Does the direction in [DESIGN.md](DESIGN.md) fit, including the green?
6. How do visitors reach the studio, and which services are true?
