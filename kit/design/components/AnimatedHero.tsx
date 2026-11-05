import { motion, useReducedMotion } from "motion/react";
import { Search, MapPin } from "lucide-react";
import { Button } from "./Button";

const bubbles = [
  { q: "Best filter coffee near Jayanagar?", x: "6%", y: "16%" },
  { q: "Is the Sunday market open in monsoon?", x: "60%", y: "9%" },
  { q: "Safe late-night auto stand?", x: "66%", y: "64%" },
  { q: "Quiet co-working in Koramangala?", x: "3%", y: "68%" },
];
export function AnimatedHero({ onSearch }: { onSearch?: (q: string) => void }) {
  const reduce = useReducedMotion();
  return (
    <section className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary-soft via-bg to-bg px-6 py-20 md:py-28">
      <img src="/assets/illustrations/hero-map.svg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-60" />
      {bubbles.map((b, i) => (
        <motion.div key={b.q} aria-hidden style={{ left: b.x, top: b.y }}
          className="absolute hidden rounded-2xl bg-surface/90 px-3 py-2 text-sm shadow-md backdrop-blur md:block"
          initial={{ opacity: 0, y: 12 }}
          animate={reduce ? { opacity: 1, y: 0 } : { opacity: 1, y: [0, -6, 0] }}
          transition={reduce ? { delay: 0.1 } : { delay: 0.3 + i * 0.15, y: { duration: 5 + i, repeat: Infinity, ease: "easeInOut" } }}>
          <MapPin className="mr-1 inline h-3.5 w-3.5 text-accent" />{b.q}
        </motion.div>
      ))}
      <motion.div className="relative mx-auto max-w-2xl text-center"
        initial={{ opacity: 0, y: reduce ? 0 : 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}>
        <h1 className="font-display text-[clamp(2.25rem,5vw,3.5rem)] font-extrabold leading-[1.1] text-fg">
          Ask the people who <span className="text-primary">actually live there.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted">Real answers about neighbourhoods, food, transport and hidden gems — from verified locals.</p>
        <form role="search" className="mx-auto mt-8 flex max-w-xl items-center gap-2 rounded-full border border-border bg-surface p-2 shadow-lg"
          onSubmit={e => { e.preventDefault(); onSearch?.(String(new FormData(e.currentTarget).get("q") ?? "")); }}>
          <Search className="ml-3 h-5 w-5 text-muted" aria-hidden />
          <label htmlFor="hero-q" className="sr-only">Search questions</label>
          <input id="hero-q" name="q" placeholder="What do you want to know about a place?" className="h-10 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted" />
          <Button type="submit" className="rounded-full">Ask locals</Button>
        </form>
      </motion.div>
    </section>
  );
}
