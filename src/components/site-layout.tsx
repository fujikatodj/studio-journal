import { Link } from "@tanstack/react-router"
import { Container } from "./section"

const navLink =
  "inline-flex min-h-11 items-center text-sm font-medium underline-offset-8 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring data-[status=active]:underline"

/** Header, main and footer of the public pages. */
export function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b">
        <Container className="flex flex-wrap items-center justify-between gap-x-6 py-2">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center font-heading text-lg font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Studio Journal
          </Link>
          <nav aria-label="Hauptnavigation" className="flex gap-6">
            <Link
              to="/"
              hash="studio"
              className={navLink}
              activeOptions={{ includeHash: true }}
            >
              Studio
            </Link>
            <Link to="/journal" className={navLink}>
              Journal
            </Link>
          </nav>
        </Container>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t">
        <Container className="flex flex-wrap items-center justify-between gap-x-6 py-4 text-sm text-muted-foreground">
          <p>Konzept mit Beispielinhalten</p>
          <Link to="/cms" className={navLink}>
            Artikel verwalten
          </Link>
        </Container>
      </footer>
    </div>
  )
}
