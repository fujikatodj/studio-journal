import { Link } from "@tanstack/react-router"
import type { Article } from "@/data/articles"
import { formatDate } from "@/lib/articles"

/** Date and category of a public article. */
export function ArticleMeta({ article }: { article: Article }) {
  return (
    <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
      {article.publishedAt && (
        <time dateTime={article.publishedAt}>
          {formatDate(article.publishedAt)}
        </time>
      )}
      <span>{article.category}</span>
    </p>
  )
}

/** Public articles, one row each; the whole row leads to the article. */
export function ArticleList({
  articles,
  headingLevel: Heading = "h2",
}: {
  articles: Array<Article>
  headingLevel?: "h2" | "h3"
}) {
  return (
    <ul className="border-t">
      {articles.map((article) => (
        <li
          key={article.id}
          className="group relative grid gap-2 border-b py-8 has-focus-visible:ring-2 has-focus-visible:ring-ring md:grid-cols-[1fr_2fr] md:gap-8"
        >
          <ArticleMeta article={article} />
          <div className="flex max-w-2xl flex-col gap-2">
            <Heading className="font-heading text-2xl font-medium tracking-tight text-balance wrap-anywhere">
              <Link
                to="/journal/$slug"
                params={{ slug: article.slug }}
                className="underline-offset-4 outline-none group-hover:underline after:absolute after:inset-0"
              >
                {article.title}
              </Link>
            </Heading>
            <p className="text-base text-pretty wrap-anywhere text-foreground/75">
              {article.teaser}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
