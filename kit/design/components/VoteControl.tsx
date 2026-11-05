import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { ArrowBigUp, ArrowBigDown } from "lucide-react";
import { cn } from "./cn";

type Vote = -1 | 0 | 1;
export function VoteControl({ score, myVote, onVote }: { score: number; myVote: Vote; onVote: (v: Vote) => void }) {
  const reduce = useReducedMotion();
  const btn = "rounded-full p-1 transition-colors hover:bg-surface-2";
  const tap = reduce ? undefined : { scale: 1.25 };
  return (
    <div className="flex flex-col items-center gap-0.5" role="group" aria-label="Vote">
      <motion.button whileTap={tap} transition={{ type: "spring", stiffness: 500, damping: 30 }}
        aria-pressed={myVote === 1} aria-label="Upvote" className={cn(btn, myVote === 1 && "text-primary")} onClick={() => onVote(myVote === 1 ? 0 : 1)}>
        <ArrowBigUp className="h-6 w-6" fill={myVote === 1 ? "currentColor" : "none"} aria-hidden />
      </motion.button>
      <div className="relative h-6 overflow-hidden text-sm font-semibold tabular-nums" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={score} className="block"
            initial={reduce ? false : { y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduce ? undefined : { y: 12, opacity: 0 }}>
            {score}
          </motion.span>
        </AnimatePresence>
      </div>
      <motion.button whileTap={tap} aria-pressed={myVote === -1} aria-label="Downvote"
        className={cn(btn, myVote === -1 && "text-danger")} onClick={() => onVote(myVote === -1 ? 0 : -1)}>
        <ArrowBigDown className="h-6 w-6" fill={myVote === -1 ? "currentColor" : "none"} aria-hidden />
      </motion.button>
    </div>
  );
}
