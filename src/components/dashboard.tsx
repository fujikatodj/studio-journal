import { useRef } from "react"
import { Container } from "@/components/section"
import { gsap, useGSAP } from "@/lib/gsap"

type Drawing = "wave" | "dots" | "bars" | "rings" | "pulse"

type Plate = {
  name: string
  badge: string
  accent: string
  drawing: Drawing
  description: string
  keyword: string
  value: string
}

// Sample data: nine plates, one accent each, row by row as in DESIGN.md.
const plates: Plate[] = [
  {
    name: "Neural Core",
    badge: "Live",
    accent: "#34d399",
    drawing: "wave",
    description: "Neurales Netz · Realtime",
    keyword: "Latency",
    value: "12 ms",
  },
  {
    name: "Blue Drift",
    badge: "Sync",
    accent: "#38bdf8",
    drawing: "dots",
    description: "Wolken · Stream",
    keyword: "Uptime",
    value: "99.98 %",
  },
  {
    name: "Violet Field",
    badge: "Flow",
    accent: "#a78bfa",
    drawing: "bars",
    description: "Felder · Generator",
    keyword: "Load",
    value: "42 %",
  },
  {
    name: "Rose Pulse",
    badge: "Live",
    accent: "#fb7185",
    drawing: "pulse",
    description: "Herz · Monitor",
    keyword: "Pulse",
    value: "72 bpm",
  },
  {
    name: "Amber Grid",
    badge: "Sync",
    accent: "#fbbf24",
    drawing: "rings",
    description: "Ringe · Feld",
    keyword: "Field",
    value: "60 Hz",
  },
  {
    name: "Ice Signal",
    badge: "Flow",
    accent: "#7dd3fc",
    drawing: "wave",
    description: "Signal · Klar",
    keyword: "Level",
    value: "−12 dB",
  },
  {
    name: "Turquoise Tide",
    badge: "Live",
    accent: "#2dd4bf",
    drawing: "bars",
    description: "Gezeiten · Flow",
    keyword: "Flow",
    value: "84 %",
  },
  {
    name: "Indigo Deep",
    badge: "Sync",
    accent: "#818cf8",
    drawing: "dots",
    description: "Tiefe · Raum",
    keyword: "Delay",
    value: "240 ms",
  },
  {
    name: "Coral Heat",
    badge: "Flow",
    accent: "#f87171",
    drawing: "pulse",
    description: "Glut · Warm",
    keyword: "Temp",
    value: "36,6 °C",
  },
]

const barHeights = [26, 48, 34, 62, 42, 56, 30, 46, 22]

/** The one fine line drawing of a plate. Decoration, so it stays hidden. */
function Drawing({ type, accent }: { type: Drawing; accent: string }) {
  const line = {
    fill: "none",
    stroke: accent,
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
  }
  return (
    <svg
      viewBox="0 0 200 80"
      className="h-20 w-full max-w-52"
      aria-hidden="true"
    >
      {type === "wave" && (
        <path d="M0 40 Q25 12 50 40 T100 40 T150 40 T200 40" {...line} />
      )}
      {type === "dots" &&
        Array.from({ length: 15 }, (_, index) => {
          const column = index % 5
          const row = Math.floor(index / 5)
          const lit = (column + row * 2) % 4 === 0
          return lit ? (
            <circle
              key={index}
              cx={20 + column * 40}
              cy={20 + row * 20}
              r={2.5}
              fill={accent}
              style={{ filter: `drop-shadow(0 0 4px ${accent})` }}
            />
          ) : (
            <circle
              key={index}
              cx={20 + column * 40}
              cy={20 + row * 20}
              r={1.5}
              fill="#ffffff"
              opacity={0.18}
            />
          )
        })}
      {type === "bars" &&
        barHeights.map((height, index) => (
          <line
            key={index}
            x1={20 + index * 20}
            x2={20 + index * 20}
            y1={70 - height}
            y2={70}
            {...line}
            strokeWidth={2}
          />
        ))}
      {type === "rings" && (
        <>
          <circle cx={82} cy={40} r={26} {...line} />
          <circle cx={118} cy={40} r={26} {...line} opacity={0.45} />
        </>
      )}
      {type === "pulse" && (
        <path
          d="M0 40 H35 L45 14 L58 66 L68 40 H95 L105 22 L115 58 L124 40 H200"
          {...line}
        />
      )}
    </svg>
  )
}

/**
 * The dashboard: nine smoked-glass plates in a 3 × 3 grid on a dark fog,
 * without header, footer or sidebar. The plates rise from below the window
 * with a springy stagger; reduced motion shows them at once.
 */
export function Dashboard() {
  const scope = useRef<HTMLUListElement>(null)

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-plate]", {
          y: () => window.innerHeight * 0.9,
          rotation: () => gsap.utils.random(-3, 3),
          duration: 1.8,
          ease: "elastic.out(1, 0.5)",
          stagger: 0.08,
        })
      })
    },
    { scope }
  )

  return (
    <main className="relative min-h-svh overflow-x-clip bg-[#030308] text-gray-200">
      {/* The cool fog behind the grid, fading out to black. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(65% 55% at 50% 40%, rgba(148, 163, 184, 0.13), rgba(3, 3, 8, 0) 72%)",
        }}
      />
      <Container className="relative flex min-h-svh items-center py-10 sm:py-14">
        <h1 className="sr-only">Dashboard</h1>
        <ul
          ref={scope}
          className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {plates.map((plate, index) => (
            <li key={plate.name} data-plate className="h-full">
              <article className="group relative flex h-full flex-col rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_24px_70px_-24px_rgba(0,0,0,0.85)] backdrop-blur-md transition-[transform,border-color] duration-300 hover:border-white/25 motion-safe:hover:-translate-y-1.5">
                {/* The accent glows behind the upper right corner. */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-3xl"
                  style={{
                    background: `radial-gradient(90% 70% at 85% 0%, ${plate.accent}14 0%, transparent 65%)`,
                  }}
                />
                {/* The light caught by the upper glass edge. */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent transition group-hover:via-white/90"
                />
                <div className="relative flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1">
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full"
                      style={{
                        background: plate.accent,
                        boxShadow: `0 0 6px 1px ${plate.accent}cc`,
                      }}
                    />
                    <span className="text-[10px] font-semibold tracking-[0.22em] text-gray-300 uppercase">
                      {plate.badge}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-sm font-extralight tracking-[0.2em] text-gray-400"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="relative my-5 flex flex-1 items-center justify-center">
                  <Drawing type={plate.drawing} accent={plate.accent} />
                </div>
                <div className="relative">
                  <h2 className="font-heading text-base font-medium text-white">
                    {plate.name}
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    {plate.description}
                  </p>
                  <hr className="my-4 border-white/5" />
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[11px] font-medium tracking-[0.18em] text-gray-400 uppercase">
                      {plate.keyword}
                    </span>
                    <span className="text-sm font-medium text-white">
                      {plate.value}
                    </span>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </Container>
    </main>
  )
}
