import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
} from "@tanstack/react-router"
import { useEffect } from "react"
import type { QueryClient } from "@tanstack/react-query"

import { Section } from "@/components/section"
import { SiteLayout } from "@/components/site-layout"
import appCss from "../styles.css?url"

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
}>()({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "Studio Journal",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  notFoundComponent: () => (
    <SiteLayout>
      <Section>
        <h1 className="font-heading text-4xl font-medium tracking-tight">
          Diese Seite gibt es nicht
        </h1>
        <p className="mt-6 text-lg text-foreground/75">
          Prüfe die Adresse oder fang auf der Startseite neu an.
        </p>
      </Section>
    </SiteLayout>
  ),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  // Effects run only after hydration. Browser tests wait for this attribute.
  useEffect(() => {
    document.documentElement.dataset.hydrated = "true"
  }, [])

  return (
    <html lang="de">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
