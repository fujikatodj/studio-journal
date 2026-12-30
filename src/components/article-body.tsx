/**
 * Shows the text of an article. Blocks are separated by an empty line: `## ` is
 * a heading, `> ` a quote, lines with `- ` a list, everything else a paragraph.
 * React escapes the text, so HTML in it stays text.
 */
export function ArticleBody({ body }: { body: string }) {
  const blocks = body
    .replaceAll("\r\n", "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)

  return (
    <div className="flex max-w-2xl flex-col gap-6 text-lg leading-relaxed text-pretty wrap-anywhere">
      {blocks.map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </div>
  )
}

function Block({ block }: { block: string }) {
  const lines = block.split("\n")
  if (lines.length === 1 && block.startsWith("## ")) {
    return (
      <h2 className="mt-6 font-heading text-2xl font-medium tracking-tight">
        {block.slice(3)}
      </h2>
    )
  }
  if (lines.every((line) => line.startsWith("- "))) {
    return (
      <ul className="flex list-disc flex-col gap-2 pl-5">
        {lines.map((line, index) => (
          <li key={index}>{line.slice(2)}</li>
        ))}
      </ul>
    )
  }
  if (lines.every((line) => line.startsWith(">"))) {
    return (
      <blockquote className="border-l-2 border-foreground pl-6 font-heading text-xl">
        {lines.map((line) => line.replace(/^>\s?/, "")).join(" ")}
      </blockquote>
    )
  }
  return <p className="whitespace-pre-line">{block}</p>
}
