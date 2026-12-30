import { createFileRoute } from "@tanstack/react-router"
import { ArticleList } from "@/components/article-list"
import { Section } from "@/components/section"
import { SiteLayout } from "@/components/site-layout"
import { usePublishedArticles } from "@/lib/articles"

export const Route = createFileRoute("/journal/")({
  head: () => ({ meta: [{ title: "Journal – Studio Journal" }] }),
  component: JournalPage,
})

function JournalPage() {
  const articles = usePublishedArticles()

  return (
    <SiteLayout>
      <Section>
        <h1 className="mb-12 font-heading text-4xl font-medium tracking-tight sm:text-6xl">
          Journal
        </h1>
        {articles.length > 0 ? (
          <ArticleList articles={articles} />
        ) : (
          <p className="text-foreground/75">Noch ist nichts veröffentlicht.</p>
        )}
      </Section>
    </SiteLayout>
  )
}
