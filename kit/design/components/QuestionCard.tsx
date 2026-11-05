import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { MapPin, MessageCircle, CheckCircle2, BadgeCheck } from "lucide-react";
import { Card } from "./Card";

export interface QuestionSummary {
  id: string; slug: string; title: string; excerpt: string; tags: string[]; placeName: string;
  distanceKm?: number; score: number; answerCount: number; hasAcceptedAnswer: boolean;
  author: { displayName: string; avatarUrl?: string; verifiedLocal: boolean }; createdAt: string;
}
const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const ago = (iso: string) => {
  const m = Math.round((Date.parse(iso) - Date.now()) / 60000);
  if (Math.abs(m) < 60) return rtf.format(m, "minute");
  if (Math.abs(m) < 1440) return rtf.format(Math.round(m / 60), "hour");
  return rtf.format(Math.round(m / 1440), "day");
};

export function QuestionCard({ q }: { q: QuestionSummary }) {
  return (
    <motion.article layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 220, damping: 26 }}>
      <Card interactive className="group relative">
        <div className="mb-2 flex items-center gap-2 text-xs text-muted">
          <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden />
          <span>{q.placeName}{q.distanceKm != null && ` · ${q.distanceKm.toFixed(1)} km`}</span>
          <span aria-hidden>·</span><time dateTime={q.createdAt}>{ago(q.createdAt)}</time>
        </div>
        <h3 className="font-display text-lg font-bold leading-snug text-fg">
          {/* stretched link: whole card is clickable, still one tab stop */}
          <Link to={`/q/${q.id}/${q.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            <motion.span layoutId={`q-title-${q.id}`}>{q.title}</motion.span>
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{q.excerpt}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {q.tags.map(t => <span key={t} className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">#{t}</span>)}
          <div className="ml-auto flex items-center gap-4 text-sm text-muted">
            <span className="tabular-nums">▲ {q.score}<span className="sr-only"> votes</span></span>
            <span className={q.hasAcceptedAnswer ? "flex items-center gap-1 text-success" : "flex items-center gap-1"}>
              {q.hasAcceptedAnswer ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <MessageCircle className="h-4 w-4" aria-hidden />}
              {q.answerCount}<span className="sr-only"> answers{q.hasAcceptedAnswer && ", one accepted"}</span>
            </span>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs">
          <img src={q.author.avatarUrl ?? "/assets/illustrations/avatar-fallback.svg"} alt="" className="h-6 w-6 rounded-full" loading="lazy" width={24} height={24} />
          <span className="font-medium text-fg">{q.author.displayName}</span>
          {q.author.verifiedLocal && <span className="inline-flex items-center gap-0.5 text-accent"><BadgeCheck className="h-3.5 w-3.5" aria-hidden />Local</span>}
        </div>
      </Card>
    </motion.article>
  );
}
