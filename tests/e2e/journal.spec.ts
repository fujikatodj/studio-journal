import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"
import { gotoHydrated } from "./helpers.ts"

test("an article goes from a draft to the website and back", async ({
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
  const title = "Übungsraum für zwei"
  const onWebsite = page.getByRole("link", { name: title })

  await gotoHydrated(page, "/")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await page.getByRole("link", { name: "Artikel verwalten" }).click()
  await page.getByRole("link", { name: "Neuer Artikel" }).click()

  // Publishing needs a teaser and a text; a draft only a title.
  await page.getByLabel("Titel").fill(title)
  await expect(page.getByLabel("Adresse")).toHaveValue("uebungsraum-fuer-zwei")
  await page.getByRole("button", { name: "Veröffentlichen" }).click()
  await expect(page.getByLabel("Kurztext")).toBeFocused()
  await page.getByRole("button", { name: "Entwurf speichern" }).click()
  await expect(page.getByRole("status")).toHaveText("Entwurf gespeichert.")

  // A draft stays off the website, also after a reload.
  await gotoHydrated(page, "/journal")
  await expect(
    page.getByRole("link", { name: "Schlagzeug mit drei Mikrofonen" })
  ).toBeVisible()
  await expect(onWebsite).toHaveCount(0)

  await gotoHydrated(page, "/cms?status=draft")
  await page.getByRole("link", { name: title }).click()
  await page.getByLabel("Kurztext").fill("Ein Test.")
  await page
    .getByLabel("Text", { exact: true })
    .fill("Eins.\n\n## Zwei\n\nDrei.")

  // Unsaved text is not lost by a click on a link.
  await page.getByRole("link", { name: "Zur Website" }).click()
  await page.getByRole("button", { name: "Weiter bearbeiten" }).click()
  await expect(page.getByLabel("Kurztext")).toHaveValue("Ein Test.")

  await page.getByRole("button", { name: "Veröffentlichen" }).click()
  await expect(page.getByRole("status")).toHaveText(
    "Artikel ist veröffentlicht."
  )
  await page.getByRole("link", { name: "Ansehen" }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title)
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Zwei")
  await gotoHydrated(page, "/")
  await expect(onWebsite).toBeVisible()

  await gotoHydrated(page, "/cms")
  await page.getByRole("link", { name: title }).click()
  await page.getByRole("button", { name: "Zurückziehen" }).click()
  await expect(page.getByRole("status")).toContainText("Zurückgezogen.")
  await gotoHydrated(page, "/")
  await expect(onWebsite).toHaveCount(0)

  expect(problems).toEqual([])
})

for (const colorScheme of ["light", "dark"] as const) {
  test(`the pages fit and axe finds nothing in ${colorScheme}`, async ({
    page,
  }) => {
    // Set before loading: a switch would be measured in the middle of the
    // colour transitions of the buttons.
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" })
    for (const path of [
      "/",
      "/journal",
      "/journal/schlagzeug-mit-drei-mikrofonen",
      "/cms",
      "/cms/sample-1",
      "/cms/new",
      "/dashboard",
    ]) {
      await gotoHydrated(page, path)
      for (const width of [375, 768, 1280]) {
        await page.setViewportSize({ width, height: 800 })
        const pageWidth = await page.evaluate(
          () => document.documentElement.scrollWidth
        )
        expect.soft(pageWidth, `${path} at ${width}px`).toBe(width)
      }
      // Buttons fade in when hydration enables them; measure the end state.
      await page.evaluate(() =>
        Promise.all(document.getAnimations().map(({ finished }) => finished))
      )
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect
        .soft(
          violations.map(({ id, nodes }) => [id, nodes.map((n) => n.html)]),
          path
        )
        .toEqual([])
    }
  })
}
