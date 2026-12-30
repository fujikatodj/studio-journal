import { useSyncExternalStore } from "react"
import { z } from "zod"
import { categories, sampleArticles } from "@/data/articles"
import type { Article } from "@/data/articles"

// The prototype's only storage: this browser. The pages use nothing but the
// exports of this file, so a database can replace it here.
const STORAGE_KEY = "studio-journal.articles.v1"

const storedArticles = z.array(
  z.object({
    id: z.string(),
    slug: z.string(),
    title: z.string(),
    category: z.enum(categories),
    teaser: z.string(),
    body: z.string(),
    status: z.enum(["draft", "published"]),
    publishedAt: z.string().nullable(),
    updatedAt: z.string(),
  })
)

let cache: Array<Article> | undefined
const listeners = new Set<() => void>()

function read(): Array<Article> {
  if (cache) return cache
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    cache = stored ? storedArticles.parse(JSON.parse(stored)) : sampleArticles
  } catch {
    // Storage is blocked or holds another format: show the sample articles.
    cache = sampleArticles
  }
  return cache
}

/** Returns false when the browser refuses to store; nothing changes then. */
function write(articles: Array<Article>): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(articles))
  } catch {
    return false
  }
  cache = articles
  listeners.forEach((listener) => listener())
  return true
}

function subscribe(listener: () => void) {
  // Another tab has saved.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return
    cache = undefined
    listener()
  }
  listeners.add(listener)
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

/** All articles, last changed first. The server renders the sample articles. */
export function useArticles(): Array<Article> {
  const articles = useSyncExternalStore(subscribe, read, () => sampleArticles)
  return [...articles].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/** What visitors may see, newest first. */
export function usePublishedArticles(): Array<Article> {
  return useArticles()
    .filter((article) => article.status === "published")
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
}

export type ArticleInput = Pick<
  Article,
  "title" | "slug" | "category" | "teaser" | "body"
>

export type ArticleErrors = Partial<Record<keyof ArticleInput, string>>

export function toSlug(title: string): string {
  return title
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

/** A draft needs a title and a usable address, a public article everything. */
export function validateArticle(
  id: string | null,
  input: ArticleInput,
  status: Article["status"]
): ArticleErrors {
  const errors: ArticleErrors = {}
  if (!input.title.trim()) errors.title = "Gib dem Artikel einen Titel."
  if (errors.title && !input.slug) {
    // The address follows the title: one message is enough.
  } else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(input.slug)) {
    errors.slug =
      "Nur Kleinbuchstaben, Ziffern und einzelne Bindestriche, zum Beispiel „drei-mikrofone“."
  } else if (read().some((a) => a.slug === input.slug && a.id !== id)) {
    errors.slug = "Diese Adresse gehört schon zu einem anderen Artikel."
  }
  if (status === "published") {
    if (!input.teaser.trim()) {
      errors.teaser =
        "Zum Veröffentlichen fehlt der Kurztext. Er steht in der Übersicht."
    }
    if (!input.body.trim()) {
      errors.body = "Zum Veröffentlichen fehlt der Text."
    }
  }
  return errors
}

/** Creates or changes an article. Returns null when it could not be stored. */
export function saveArticle(
  id: string | null,
  input: ArticleInput,
  status: Article["status"]
): Article | null {
  const now = new Date().toISOString()
  const articles = read()
  const previous = articles.find((article) => article.id === id)
  const article: Article = {
    ...input,
    title: input.title.trim(),
    teaser: input.teaser.trim(),
    id: previous?.id ?? crypto.randomUUID(),
    status,
    // The first date stays, also after taking the article back.
    publishedAt: previous?.publishedAt ?? (status === "published" ? now : null),
    updatedAt: now,
  }
  const others = articles.filter((other) => other.id !== article.id)
  return write([article, ...others]) ? article : null
}

export function deleteArticle(id: string): boolean {
  return write(read().filter((article) => article.id !== id))
}

export function resetArticles(): boolean {
  return write(sampleArticles)
}

// A fixed time zone: server and browser must render the same text.
const dateFormat = new Intl.DateTimeFormat("de-DE", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Berlin",
})

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso))
}
