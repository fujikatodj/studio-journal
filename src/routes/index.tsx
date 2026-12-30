import { Link, createFileRoute } from "@tanstack/react-router"
import { Arrangement } from "@/components/arrangement"
import { ArticleList } from "@/components/article-list"
import { Container, Section } from "@/components/section"
import { SiteLayout } from "@/components/site-layout"
import { buttonVariants } from "@/components/ui/button"
import { usePublishedArticles } from "@/lib/articles"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/")({ component: StartPage })

const services = [
  {
    name: "Aufnahme",
    text: "Gemeinsam in einem Raum oder Spur für Spur. Vor dem ersten Take klären wir, was das Stück braucht.",
  },
  {
    name: "Mischung",
    text: "Aus den Spuren wird ein Stück. Du hörst Zwischenstände und sagst, was dir fehlt.",
  },
  {
    name: "Mastering",
    text: "Der letzte Durchgang, damit es auf Kopfhörern so gut funktioniert wie im Auto.",
  },
]

function StartPage() {
  const articles = usePublishedArticles().slice(0, 3)

  return (
    <SiteLayout>
      <section>
        <Container className="flex flex-col items-start gap-6 py-12 lg:py-16">
          <h1 className="max-w-4xl font-heading text-4xl font-medium tracking-tight text-balance sm:text-6xl lg:text-7xl">
            Ein kleines Studio, das mitschneidet und mitschreibt.
          </h1>
          <p className="max-w-xl text-lg text-pretty text-foreground/75">
            Wir nehmen auf, mischen und mastern. Im Journal steht, wie es dazu
            kam: Aufbauten, Umwege und Entscheidungen.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/journal" className={cn(buttonVariants({ size: "lg" }))}>
              Journal lesen
            </Link>
            <Link
              to="/"
              hash="studio"
              className={cn(buttonVariants({ size: "lg", variant: "outline" }))}
            >
              Was wir machen
            </Link>
          </div>
        </Container>
        <Arrangement />
      </section>

      <Section aria-labelledby="journal-heading">
        <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2
            id="journal-heading"
            className="font-heading text-3xl font-medium tracking-tight"
          >
            Neu im Journal
          </h2>
          <Link
            to="/journal"
            className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Alle Artikel
          </Link>
        </div>
        {articles.length > 0 ? (
          <ArticleList articles={articles} headingLevel="h3" />
        ) : (
          <p className="text-foreground/75">Noch ist nichts veröffentlicht.</p>
        )}
      </Section>

      <Section
        id="studio"
        aria-labelledby="studio-heading"
        className="border-t"
      >
        <div className="grid gap-10 md:grid-cols-[1fr_2fr] md:gap-8">
          <h2
            id="studio-heading"
            className="font-heading text-3xl font-medium tracking-tight text-balance"
          >
            Von der ersten Spur bis zum fertigen Stück
          </h2>
          <dl className="flex max-w-2xl flex-col gap-8">
            {services.map((service) => (
              <div key={service.name} className="flex flex-col gap-2">
                <dt className="font-heading text-xl font-medium">
                  {service.name}
                </dt>
                <dd className="text-base text-pretty text-foreground/75">
                  {service.text}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>
    </SiteLayout>
  )
}
