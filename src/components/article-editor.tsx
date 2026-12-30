import { Link, useBlocker } from "@tanstack/react-router"
import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import { categories } from "@/data/articles"
import type { Article, Category } from "@/data/articles"
import {
  deleteArticle,
  saveArticle,
  toSlug,
  validateArticle,
} from "@/lib/articles"
import type { ArticleErrors, ArticleInput } from "@/lib/articles"
import { cn } from "@/lib/utils"
import { ArticleBody } from "./article-body"
import { ConfirmDialog } from "./confirm-dialog"
import { StatusBadge } from "./status-badge"
import { Button, buttonVariants } from "./ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "./ui/field"
import { Input } from "./ui/input"
import { NativeSelect, NativeSelectOption } from "./ui/native-select"
import { Textarea } from "./ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group"

const emptyInput: ArticleInput = {
  title: "",
  slug: "",
  category: "Session",
  teaser: "",
  body: "",
}

// In the order of the form: the first one with an error gets the focus.
const fields = ["title", "slug", "category", "teaser", "body"] as const

function toInput(article: Article | undefined): ArticleInput {
  if (!article) return emptyInput
  const { title, slug, category, teaser, body } = article
  return { title, slug, category, teaser, body }
}

export function ArticleEditor({
  article,
  onCreated,
  onDeleted,
}: {
  /** Undefined for an article that was never saved. */
  article: Article | undefined
  onCreated: (id: string) => void
  onDeleted: () => void
}) {
  const [input, setInput] = useState(() => toInput(article))
  // The address follows the title until someone changes it or it was public.
  const [ownSlug, setOwnSlug] = useState(
    () => article !== undefined && article.slug !== toSlug(article.title)
  )
  const [errors, setErrors] = useState<ArticleErrors>({})
  const [message, setMessage] = useState<string | null>(null)
  const [storageFailed, setStorageFailed] = useState(false)
  const [view, setView] = useState<"write" | "preview">("write")
  const [confirmDelete, setConfirmDelete] = useState(false)

  const publishButton = useRef<HTMLButtonElement>(null)

  const saved = toInput(article)
  const dirty = fields.some((field) => input[field] !== saved[field])
  const isPublic = article?.status === "published"

  const blocker = useBlocker({
    shouldBlockFn: () => dirty,
    enableBeforeUnload: dirty,
    withResolver: true,
  })

  function change(changes: Partial<ArticleInput>) {
    setInput((previous) => ({ ...previous, ...changes }))
    setErrors((previous) => {
      const next = { ...previous }
      for (const field of fields) if (field in changes) delete next[field]
      return next
    })
    setMessage(null)
  }

  function changeTitle(title: string) {
    const slugIsFixed = ownSlug || Boolean(article?.publishedAt)
    change(slugIsFixed ? { title } : { title, slug: toSlug(title) })
  }

  function save(status: Article["status"], success: string) {
    const id = article?.id ?? null
    const found = validateArticle(id, input, status)
    const firstInvalid = fields.find((field) => found[field])
    if (firstInvalid) {
      // Rendered at once, so that the field exists when it gets the focus.
      flushSync(() => {
        setErrors(found)
        setMessage(null)
        setView("write")
      })
      document.getElementById(firstInvalid)?.focus()
      return
    }
    const result = saveArticle(id, input, status)
    setErrors({})
    setStorageFailed(!result)
    setMessage(result ? success : null)
    if (!result) return
    setInput(toInput(result))
    if (!article) onCreated(result.id)
  }

  return (
    <form
      noValidate
      className="grid gap-10 lg:grid-cols-[1fr_18rem] lg:gap-16"
      onSubmit={(event) => {
        event.preventDefault()
        // Only drafts have a submit button; Enter in a field never publishes.
        if (!isPublic) save("draft", "Entwurf gespeichert.")
      }}
    >
      <div className="flex min-w-0 flex-col gap-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-heading text-3xl font-medium tracking-tight">
            {article ? "Artikel bearbeiten" : "Neuer Artikel"}
          </h1>
          <ToggleGroup
            aria-label="Ansicht"
            spacing={0}
            value={[view]}
            onValueChange={([next]) => {
              if (next === "write" || next === "preview") setView(next)
            }}
          >
            <ToggleGroupItem value="write">Schreiben</ToggleGroupItem>
            <ToggleGroupItem value="preview">Vorschau</ToggleGroupItem>
          </ToggleGroup>
        </div>

        {view === "preview" ? (
          <section aria-label="Vorschau" className="flex flex-col gap-8">
            <h2 className="font-heading text-4xl font-medium tracking-tight text-balance wrap-anywhere">
              {input.title || "Ohne Titel"}
            </h2>
            {input.teaser && (
              <p className="max-w-2xl text-xl text-pretty wrap-anywhere text-foreground/75">
                {input.teaser}
              </p>
            )}
            {input.body.trim() ? (
              <ArticleBody body={input.body} />
            ) : (
              <p className="text-foreground/75">Noch kein Text.</p>
            )}
          </section>
        ) : (
          <FieldGroup>
            <Field data-invalid={Boolean(errors.title)}>
              <FieldLabel htmlFor="title">Titel</FieldLabel>
              <Input
                id="title"
                value={input.title}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title && "title-error"}
                onChange={(event) => changeTitle(event.target.value)}
              />
              <FieldError id="title-error">{errors.title}</FieldError>
            </Field>
            <Field data-invalid={Boolean(errors.slug)}>
              <FieldLabel htmlFor="slug">Adresse</FieldLabel>
              <Input
                id="slug"
                value={input.slug}
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(errors.slug)}
                aria-describedby={
                  errors.slug ? "slug-hint slug-error" : "slug-hint"
                }
                onChange={(event) => {
                  setOwnSlug(event.target.value !== "")
                  change({ slug: event.target.value })
                }}
              />
              <FieldDescription id="slug-hint" className="wrap-anywhere">
                {article?.publishedAt
                  ? "War schon öffentlich. Wenn du sie änderst, funktionieren alte Links nicht mehr."
                  : `Der Artikel steht dann unter /journal/${input.slug || "…"}`}
              </FieldDescription>
              <FieldError id="slug-error">{errors.slug}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="category">Rubrik</FieldLabel>
              <NativeSelect
                id="category"
                value={input.category}
                onChange={(event) =>
                  change({ category: event.target.value as Category })
                }
              >
                {categories.map((category) => (
                  <NativeSelectOption key={category} value={category}>
                    {category}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field data-invalid={Boolean(errors.teaser)}>
              <FieldLabel htmlFor="teaser">Kurztext</FieldLabel>
              <Textarea
                id="teaser"
                value={input.teaser}
                aria-invalid={Boolean(errors.teaser)}
                aria-describedby={
                  errors.teaser ? "teaser-hint teaser-error" : "teaser-hint"
                }
                onChange={(event) => change({ teaser: event.target.value })}
              />
              <FieldDescription id="teaser-hint">
                Ein bis zwei Sätze für die Übersicht.
              </FieldDescription>
              <FieldError id="teaser-error">{errors.teaser}</FieldError>
            </Field>
            <Field data-invalid={Boolean(errors.body)}>
              <FieldLabel htmlFor="body">Text</FieldLabel>
              <Textarea
                id="body"
                className="min-h-80 leading-relaxed"
                value={input.body}
                aria-invalid={Boolean(errors.body)}
                aria-describedby={
                  errors.body ? "body-hint body-error" : "body-hint"
                }
                onChange={(event) => change({ body: event.target.value })}
              />
              <FieldDescription id="body-hint">
                Leerzeile für einen neuen Absatz, „## “ für eine
                Zwischenüberschrift, „- “ für eine Liste, „&gt; “ für ein Zitat.
              </FieldDescription>
              <FieldError id="body-error">{errors.body}</FieldError>
            </Field>
          </FieldGroup>
        )}
      </div>

      <aside
        aria-label="Status und Aktionen"
        className="flex flex-col gap-4 lg:sticky lg:top-8 lg:self-start lg:border-l lg:pl-8"
      >
        <StatusBadge status={article?.status ?? "draft"} />
        {/* Never a submit button: publishing changes its label, and React keeps
            the element, so the same click would also submit the form. */}
        <Button
          ref={publishButton}
          size="lg"
          onClick={() =>
            save(
              "published",
              isPublic
                ? "Änderungen sind veröffentlicht."
                : "Artikel ist veröffentlicht."
            )
          }
        >
          {isPublic ? "Aktualisieren" : "Veröffentlichen"}
        </Button>
        {isPublic ? (
          <>
            <Link
              to="/journal/$slug"
              params={{ slug: article.slug }}
              className={cn(buttonVariants({ size: "lg", variant: "outline" }))}
            >
              Ansehen
            </Link>
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                save("draft", "Zurückgezogen. Der Artikel ist wieder Entwurf.")
                // This button is about to go; keep the keyboard in place.
                publishButton.current?.focus()
              }}
            >
              Zurückziehen
            </Button>
          </>
        ) : (
          <Button type="submit" size="lg" variant="outline">
            Entwurf speichern
          </Button>
        )}
        {article && (
          <Button
            size="lg"
            variant="outline"
            onClick={() => setConfirmDelete(true)}
          >
            Löschen
          </Button>
        )}
        {/* One live region that stays mounted. */}
        <div role="status" className="text-sm">
          {storageFailed ? (
            <p className="text-destructive">
              Nicht gespeichert: Der Browser erlaubt dieser Seite keinen
              Speicher. Kopiere deinen Text, bevor du die Seite verlässt.
            </p>
          ) : (
            <p>
              {message ?? (dirty ? "Es gibt ungesicherte Änderungen." : "")}
            </p>
          )}
        </div>
      </aside>

      <ConfirmDialog
        open={confirmDelete}
        title="Artikel löschen?"
        description={
          isPublic
            ? "Er verschwindet auch von der Website. Das lässt sich nicht rückgängig machen."
            : "Das lässt sich nicht rückgängig machen."
        }
        confirmLabel="Löschen"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false)
          if (!article) return
          if (deleteArticle(article.id)) onDeleted()
          else setStorageFailed(true)
        }}
      />
      <ConfirmDialog
        open={blocker.status === "blocked"}
        title="Ohne Speichern verlassen?"
        description="Deine letzten Änderungen gehen verloren."
        confirmLabel="Verlassen"
        cancelLabel="Weiter bearbeiten"
        onCancel={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
      />
    </form>
  )
}
