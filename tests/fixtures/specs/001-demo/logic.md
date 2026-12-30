---
feature: 001-demo
owner: Planning Agent
status: approved
---

# Logic spec

## Data flow

Click, server function, delete in one transaction, new total, query cache.

## Validation

```ts
// ## Not a heading, because it is code
z.strictObject({})
```

## Edge cases

Two parallel calls remove two rows, one each.

## Server functions/API

`removeLastCheck`, POST, no input, returns `{ total: number }`.

## Auth

Everyone may call it, as with the existing check.

## Error behaviour

The caller gets a generic 500; the event `stack_check.remove_failed` is logged.

## Test plan

Criterion 1: a server test removes one of two rows. Negative control: skip the
delete; the total stays 2.
