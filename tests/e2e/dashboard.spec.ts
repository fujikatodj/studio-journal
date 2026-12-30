import { expect, test } from "@playwright/test"
import { gotoHydrated } from "./helpers.ts"

test("the dashboard shows nine plates without chrome or console errors", async ({
  page,
}) => {
  const problems: Array<string> = []
  page.on("pageerror", (error) => problems.push(error.message))
  page.on("console", (message) => {
    // The production build reports hydration as minified React errors.
    if (
      message.type() === "error" ||
      /hydrat|React error #4(18|23|25)/i.test(message.text())
    ) {
      problems.push(message.text())
    }
  })

  // Reduced motion shows the end state at once.
  await page.emulateMedia({ reducedMotion: "reduce" })
  await gotoHydrated(page, "/dashboard")

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dashboard")
  await expect(page.locator("article")).toHaveCount(9)
  await expect(page.locator("header, footer, nav")).toHaveCount(0)
  await expect(page.getByRole("heading", { name: "Neural Core" })).toBeVisible()
  await expect(page.getByText("99.98 %")).toBeVisible()

  expect(problems).toEqual([])
})
