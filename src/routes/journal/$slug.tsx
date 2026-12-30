import { Link, createFileRoute, useHydrated } from "@tanstack/react-router"
import { ArticleBody } from "@/components/article-body"
import { ArticleMeta } from "@/components/article-list"
import { Section } from "@/components/section"
import { SiteLayout } from "@/components/site-layout"
import { buttonVariants } from "@/components/ui/button"
import { sampleArticles } from "@/data/articles"
import { usePublishedArticles } from "@/lib/articles"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/journal/$slug")({
  // The server knows only the sample articles, not those of this browser.
  head: ({ params }) => {
    const article = sampleArticles.find(({ slug }) => slug === params.slug)
    const title = article?.status === "published" ? article.title : "Artikel"
    return { meta: [{ title: `${title} – Studio Journal` }] }
  },
  component: ArticlePage,
})

function ArticlePage() {
  const { slug } = Route.useParams()
  const hydrated = useHydrated()
  const article = usePublishedArticles().find((entry) => entry.slug === slug)

  if (!article) {
    return (
      <SiteLayout>
        <Section>
          {hydrated ? (
            <div className="flex flex-col items-start gap-6">
              <h1 className="font-heading text-4xl font-medium tracking-tight">
                Diesen Artikel gibt es hier nicht
              </h1>
              <p className="max-w-xl text-lg text-foreground/75">
                Vielleicht wurde er zurückgezogen oder hat eine neue Adresse.
              </p>
              <Link to="/journal" className={cn(buttonVariants())}>
                Alle Artikel
              </Link>
            </div>
          ) : (
            <p className="text-foreground/75">Der Artikel wird geladen…</p>
          )}
        </Section>
      </SiteLayout>
    )
  }

  return (
    <SiteLayout>
      <Section>
        <article className="flex flex-col gap-10">
          <header className="flex max-w-4xl flex-col gap-6">
            <ArticleMeta article={article} />
            <h1 className="font-heading text-4xl font-medium tracking-tight text-balance wrap-anywhere sm:text-6xl">
              {article.title}
            </h1>
            <p className="max-w-2xl text-xl text-pretty wrap-anywhere text-foreground/75">
              {article.teaser}
            </p>
          </header>
          <ArticleBody body={article.body} />
        </article>
        <Link
          to="/journal"
          className="mt-16 inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Alle Artikel
        </Link>
      </Section>
    </SiteLayout>
  )
}
