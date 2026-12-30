import { useRef } from "react"
import { gsap, useGSAP } from "@/lib/gsap"
import { cn } from "@/lib/utils"

type Shape = "hits" | "steady" | "phrases"
type Region = { start: number; length: number }

// Bars 0 to 32 of a song that builds up: who plays when.
const BARS = 32
const tracks: Array<{ name: string; shape: Shape; regions: Array<Region> }> = [
  {
    name: "Schlagzeug",
    shape: "hits",
    regions: [
      { start: 4, length: 12 },
      { start: 18, length: 14 },
    ],
  },
  {
    name: "Bass",
    shape: "steady",
    regions: [
      { start: 4, length: 8 },
      { start: 12, length: 4 },
      { start: 18, length: 12 },
    ],
  },
  {
    name: "Gitarre",
    shape: "steady",
    regions: [
      { start: 0, length: 16 },
      { start: 16, length: 6 },
      { start: 24, length: 8 },
    ],
  },
  {
    name: "Stimme",
    shape: "phrases",
    regions: [
      { start: 6, length: 5 },
      { start: 12, length: 6 },
      { start: 22, length: 8 },
    ],
  },
]

const STEPS_PER_BAR = 16

/**
 * A waveform as an SVG path, 100 units high. Integers only: the server and
 * every browser must draw the same one, or hydration fails.
 */
function waveform(shape: Shape, { start, length }: Region): string {
  let seed = (start + 1) * 7919 + length * 104729 + shape.length
  const random = (max: number) => {
    seed = (seed * 16807) % 2147483647
    return seed % max
  }
  const heights = Array.from({ length: length * STEPS_PER_BAR }, (_, step) => {
    if (shape === "hits") {
      const sinceHit = step % 4
      const accent = step % 8 === 4 ? 44 : 32
      return Math.max(3, accent - sinceHit * 11 + random(6))
    }
    if (shape === "steady") return 14 + random(12) - (step % 8)
    // A phrase lasts about two bars and ends with a breath.
    const inPhrase = step % 34
    return inPhrase > 27 ? 1 : 8 + random(30)
  })
  const top = heights.map((height, step) => `${step},${50 - height}`)
  const bottom = heights.map((height, step) => `${step},${50 + height}`)
  return `M${top.join("L")}L${bottom.reverse().join("L")}Z`
}

const percent = (bars: number) => `${(bars / BARS) * 100}%`

/**
 * The hero picture: a song as the studio sees it. It is decoration, so screen
 * readers skip it. The playhead runs to its place once and stays there.
 */
export function Arrangement({ className }: { className?: string }) {
  const scope = useRef<HTMLDivElement>(null)
  const playhead = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(playhead.current, {
          xPercent: -100,
          duration: 4,
          ease: "none",
        })
      })
    },
    { scope }
  )

  return (
    <div
      ref={scope}
      aria-hidden="true"
      className={cn("@container border-y", className)}
    >
      <div className="grid grid-cols-[auto_1fr]">
        <div className="border-r text-xs font-medium">
          {tracks.map((track) => (
            <div
              key={track.name}
              // From 72rem on, the names start at the left edge of Container.
              className="flex h-16 items-center border-b px-4 last:border-b-0 sm:px-6 lg:h-20 lg:pl-[max(2rem,calc(50cqw-34rem))]"
            >
              {track.name}
            </div>
          ))}
        </div>
        <div className="relative overflow-hidden">
          {tracks.map((track) => (
            <div
              key={track.name}
              className="relative h-16 border-b last:border-b-0 lg:h-20"
            >
              {track.regions.map((region) => (
                <div
                  key={region.start}
                  className="absolute inset-y-1 border-x border-background bg-muted"
                  style={{
                    left: percent(region.start),
                    width: percent(region.length),
                  }}
                >
                  <svg
                    viewBox={`0 0 ${region.length * STEPS_PER_BAR - 1} 100`}
                    preserveAspectRatio="none"
                    className="size-full fill-foreground/80"
                  >
                    <path d={waveform(track.shape, region)} />
                  </svg>
                </div>
              ))}
            </div>
          ))}
          {/* As wide as the played part, so it moves by its own width. */}
          <div
            ref={playhead}
            className="absolute inset-y-0 left-0 w-5/8 border-r-2 border-signal bg-signal/15"
          />
        </div>
      </div>
    </div>
  )
}
