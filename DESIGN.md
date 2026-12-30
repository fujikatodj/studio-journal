# Design

How the pages look and move, and why. In a copy, change the lines below when the
design changes, and note the reason under "Deviations". No script reads this file.

Values are not repeated here:

- Colours, fonts and radius: `src/styles.css`
- Preset and its settings: [DECISIONS.md](DECISIONS.md#shadcn-preset)
- Components: `src/components/ui/`; add one with `pnpm exec shadcn add <name>`

## Direction

**Draft, waiting for the owner's approval together with [PRODUCT.md](PRODUCT.md).**

A calm control room: much space, large Outfit headlines, the preset's cool greys.
The one picture is the studio's own view of a song, an arrangement with tracks and
a playhead. Green means "live" and nothing else: the playhead and the mark of a
published article.

## Layout

- shadcn/ui and Tailwind with their defaults: map a design wish onto their
  components, tokens and spacing scale before adding anything of your own.
- Repeat structure through components. `Section` and `Container` in
  `src/components/section.tsx` set the width and the vertical rhythm of every page;
  `SiteLayout` and `CmsLayout` hold header and footer.
- Articles are rows with a rule, not cards: they have no images yet, and the title
  carries the row.
- Check the pages at 375, 768 and 1280 px. Text wraps instead of being cut off.
- Light and dark follow the system setting.

## Motion

- Motion explains a change or leads the eye. Animate opacity and transforms only.
- With reduced motion, the end state is there at once.
- One movement only: the playhead in the hero runs to its place once, in 4 s.
- How to build it: [DECISIONS.md](DECISIONS.md#page-and-animation)

## Deviations

- `--signal` in `src/styles.css`, a green like the signal light of a mixing desk:
  the preset is grey throughout and has no colour for "live".
- Links that look like buttons use `buttonVariants` on the link instead of
  `Button render`: Base UI would announce them as buttons.
- Deleting uses the `outline` button and a question instead of the `destructive`
  variant, whose red text on light red stays below a contrast of 4.5:1.
- `Alert` gets `role="note"` for the lasting prototype notice, so that it does not
  interrupt a screen reader on every page.
- The track names in the hero use a computed padding, so that they start at the
  edge of `Container` although the picture spans the window.
