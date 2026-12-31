import { createFileRoute } from "@tanstack/react-router"
import { Dashboard } from "@/components/dashboard"

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard – Studio Journal" }] }),
  component: DashboardPage,
})

function DashboardPage() {
  return <Dashboard />
}
