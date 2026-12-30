import type { Article } from "@/data/articles"
import { Badge } from "./ui/badge"

export function StatusBadge({ status }: { status: Article["status"] }) {
  if (status === "draft") return <Badge variant="secondary">Entwurf</Badge>
  return (
    <Badge>
      <span aria-hidden="true" className="size-2 rounded-full bg-signal" />
      Veröffentlicht
    </Badge>
  )
}
