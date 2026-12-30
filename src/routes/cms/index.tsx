import { Add01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Link, createFileRoute, useHydrated } from "@tanstack/react-router"
import { useState } from "react"
import { z } from "zod"
import { CmsLayout } from "@/components/cms-layout"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { StatusBadge } from "@/components/status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatDate, resetArticles, useArticles } from "@/lib/articles"
import { cn } from "@/lib/utils"

const search = z.object({
  status: z.enum(["draft", "published"]).optional().catch(undefined),
})

export const Route = createFileRoute("/cms/")({
  validateSearch: search,
  head: () => ({ meta: [{ title: "Artikel verwalten – Studio Journal" }] }),
  component: ArticlesPage,
})

const filters = [
  { value: "all", label: "Alle" },
  { value: "draft", label: "Entwürfe" },
  { value: "published", label: "Veröffentlicht" },
] as const

function ArticlesPage() {
  const { status } = Route.useSearch()
  const navigate = Route.useNavigate()
  const hydrated = useHydrated()
  const all = useArticles()
  const articles = all.filter((entry) => !status || entry.status === status)
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetFailed, setResetFailed] = useState(false)

  return (
    <CmsLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-3xl font-medium tracking-tight">
          Artikel
        </h1>
        <Link
          to="/cms/$articleId"
          params={{ articleId: "new" }}
          className={cn(buttonVariants({ size: "lg" }))}
        >
          <HugeiconsIcon
            icon={Add01Icon}
            data-icon="inline-start"
            aria-hidden="true"
          />
          Neuer Artikel
        </Link>
      </div>

      <div className="flex flex-col gap-4">
        <ToggleGroup
          aria-label="Artikel filtern"
          spacing={0}
          className="flex-wrap"
          disabled={!hydrated}
          value={[status ?? "all"]}
          onValueChange={([next]) => {
            // Pressing the active filter again keeps it.
            if (!next) return
            void navigate({
              search: search.parse({ status: next }),
              replace: true,
            })
          }}
        >
          {filters.map((filter) => (
            <ToggleGroupItem key={filter.value} value={filter.value}>
              {filter.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {articles.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Titel</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Rubrik</TableHead>
                <TableHead className="hidden md:table-cell">
                  Zuletzt geändert
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {articles.map((article) => (
                <TableRow key={article.id}>
                  <TableCell className="whitespace-normal">
                    <Link
                      to="/cms/$articleId"
                      params={{ articleId: article.id }}
                      className="flex min-h-11 items-center text-base font-medium wrap-anywhere underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {article.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={article.status} />
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {article.category}
                  </TableCell>
                  <TableCell className="hidden tabular-nums md:table-cell">
                    {formatDate(article.updatedAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <Empty>
            <EmptyTitle>
              {status === "draft"
                ? "Keine Entwürfe"
                : status === "published"
                  ? "Nichts veröffentlicht"
                  : "Noch keine Artikel"}
            </EmptyTitle>
            <EmptyDescription>
              {all.length > 0
                ? "Unter „Alle“ stehen die übrigen Artikel."
                : "Leg den ersten mit „Neuer Artikel“ an."}
            </EmptyDescription>
          </Empty>
        )}
      </div>

      <div className="flex flex-col items-start gap-2 border-t pt-6">
        <Button
          variant="outline"
          disabled={!hydrated}
          onClick={() => setConfirmReset(true)}
        >
          Beispiele wiederherstellen
        </Button>
        <p role="status" className="text-sm text-destructive">
          {resetFailed &&
            "Das hat nicht geklappt: Der Browser erlaubt dieser Seite keinen Speicher."}
        </p>
      </div>
      <ConfirmDialog
        open={confirmReset}
        title="Beispiele wiederherstellen?"
        description="Alle Artikel in diesem Browser werden durch die vier Beispiele ersetzt. Eigene Texte gehen verloren."
        confirmLabel="Ersetzen"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setResetFailed(!resetArticles())
          setConfirmReset(false)
        }}
      />
    </CmsLayout>
  )
}
