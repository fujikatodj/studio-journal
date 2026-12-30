---
feature: 001-demo
owner: Design Agent
status: approved
---

# Design spec

## UI states

### Default

The button "Remove last check" stands below the result.

### Loading on first load

The page is static, so the default state is there at once.

### Loading on navigation

The button keeps its width and shows "Removing" while the call runs.

### Empty

The text "No checks yet" replaces the total.

### Error

The live region says "Could not remove the check. Try again."

### Success

The total changes and the live region reads it out.

### Disabled

The button is disabled in the empty state, with `aria-disabled`.

## Responsiveness

### 375 px

One column, the button takes the full width.

### 768 px

One column of at most 32rem.

### 1280 px

As at 768 px.

## Tokens

Used: `muted-foreground`, `destructive`. New: there are none.

## shadcn/ui building blocks

`Button` in the variant `destructive`, already installed.

## Accessibility

The button has a visible name and keeps focus while the call runs.
