import { Link } from "@tanstack/react-router"
import { InformationCircleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Container } from "./section"
import { Alert, AlertDescription, AlertTitle } from "./ui/alert"

const headerLink =
  "inline-flex min-h-11 items-center text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"

/** Header, prototype notice and main of the CMS pages. */
export function CmsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh">
      <header className="border-b">
        <Container className="flex flex-wrap items-center justify-between gap-x-6 py-2">
          <Link to="/cms" className={headerLink}>
            Artikel verwalten
          </Link>
          <Link to="/" className={headerLink}>
            Zur Website
          </Link>
        </Container>
      </header>
      <main>
        <Container className="flex flex-col gap-10 py-8">
          <Alert role="note">
            <HugeiconsIcon icon={InformationCircleIcon} aria-hidden="true" />
            <AlertTitle>Prototyp ohne Anmeldung</AlertTitle>
            <AlertDescription>
              Artikel liegen nur in diesem Browser. Was du veröffentlichst,
              siehst du hier auf der Website, andere sehen es nicht.
            </AlertDescription>
          </Alert>
          {children}
        </Container>
      </main>
    </div>
  )
}
