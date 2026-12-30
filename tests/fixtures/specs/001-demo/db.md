---
feature: 001-demo
owner: Planning Agent
status: approved
---

# Database spec

## Schema changes

Not applicable: the table `stack_checks` already has every column that
the feature reads or deletes.

## Migrations and the way back

Not applicable: without a schema change there is nothing to migrate.

## Queries and indexes

Delete the row with the highest primary key, one row through its index.

## Test data

Each test inserts its own rows and removes them.
