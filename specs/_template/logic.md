---
feature: NNN-slug
owner: Planning Agent
status: draft
---

# Logic spec

## Data flow

> Follow the data from the trigger to the database and back, for every UI state in design.md.

## Validation

> Give the exact rule for every input (type, length, format, trimming, message) as a Zod schema, and for every server-computed value its type, range and where it is produced.

## Edge cases

> List unusual inputs, repeated and parallel calls and aborts, each with the expected result.

## Server functions/API

> Give name, method, input, output and status codes of each server function or route.

## Auth

> State who may do what, where it is enforced, and what everyone else gets.

## Error behaviour

> State for each failure what the caller gets, what is logged and whether a retry is safe.

## Test plan

> List the planned tests of the logic with the acceptance criterion each covers and its negative control; database tests belong in db.md under Test data.
