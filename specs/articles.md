# Articles: draft of the stored data and access

**Status: draft, not built.** Part of the approval in [PRODUCT.md](../PRODUCT.md).
No table, migration or login exists for it yet.

## Table `articles` (assumption)

| Column | Type | Rule |
| --- | --- | --- |
| `id` | uuid | Primary key, created by the database |
| `slug` | text | Unique; lower-case letters, digits, single hyphens |
| `title` | text | Required |
| `category` | enum `session`, `technik`, `studio` | Required |
| `teaser` | text | Required to publish |
| `body` | text | Required to publish; the four marks of `ArticleBody` |
| `status` | enum `draft`, `published` | Default `draft` |
| `published_at` | timestamptz, null | Set by the first publication and kept |
| `author_id` | text, references `user` | Who created it; restricts deleting the user |
| `created_at`, `updated_at` | timestamptz | Set by the server |

A check constraint keeps `published` rows complete: teaser, body and
`published_at`.

## Access (assumption)

| Who | May |
| --- | --- |
| Visitor | Read published articles, without `author_id` |
| Signed-in owner | Read, create, change, publish, take back and delete all articles |

- Every CMS server function uses `authMiddleware`; a route guard alone does not
  protect it.
- `emailAndPassword.disableSignUp` is on. A script creates the one account.

## What a different answer changes

| Answer | Consequence |
| --- | --- |
| Images or audio | Table `media`, a storage service, upload and alt text in the editor |
| Several people with rights | A role per user and a check in every CMS function |
| Changes reviewed before they go live | Table `article_versions`; the website reads the published version |
| Categories managed in the CMS | Table `categories` instead of the enum |
| Publication at a set time | Visitors see a row only after `published_at` |
