import { Link, createFileRoute, useHydrated } from "@tanstack/react-router"
import { ArticleEditor } from "@/components/article-editor"
import { CmsLayout } from "@/components/cms-layout"
import { buttonVariants } from "@/components/ui/button"
import { useArticles } from "@/lib/articles"
import { cn } from "@/lib/utils"

/** `/cms/new` is an empty editor; the first save gives the article its id. */
export const Route = createFileRoute("/cms/$articleId")({
  head: () => ({ meta: [{ title: "Artikel bearbeiten – Studio Journal" }] }),
  component: EditorPage,
})

function EditorPage() {
  const { articleId } = Route.useParams()
  const navigate = Route.useNavigate()
  const hydrated = useHydrated()
  const article = useArticles().find((entry) => entry.id === articleId)

  // The server does not know what this browser has stored.
  if (!hydrated) {
    return (
      <CmsLayout>
        <p className="text-foreground/75">
          Der Editor wird geladen. Er braucht JavaScript.
        </p>
      </CmsLayout>
    )
  }

  if (!article && articleId !== "new") {
    return (
      <CmsLayout>
        <div className="flex flex-col items-start gap-6">
          <h1 className="font-heading text-3xl font-medium tracking-tight">
            Diesen Artikel gibt es nicht
          </h1>
          <Link to="/cms" className={cn(buttonVariants())}>
            Alle Artikel
          </Link>
        </div>
      </CmsLayout>
    )
  }

  return (
    <CmsLayout>
      {/* No key: the first save changes the id, and the editor stays open. */}
      <ArticleEditor
        article={article}
        onCreated={(id) =>
          void navigate({
            to: "/cms/$articleId",
            params: { articleId: id },
            replace: true,
            ignoreBlocker: true,
          })
        }
        onDeleted={() => void navigate({ to: "/cms", ignoreBlocker: true })}
      />
    </CmsLayout>
  )
}
