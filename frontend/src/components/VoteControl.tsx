import { useQueryClient } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowBigDown, ArrowBigUp } from 'lucide-react';
import { getVote, toggleVote } from '../lib/store';
import { useAuth } from '../lib/auth-context';

export function VoteControl({ questionId, targetType, targetId, score }: { questionId: string; targetType: 'QUESTION' | 'ANSWER'; targetId: string; score: number }) {
  const { user, openSignIn } = useAuth(); const client = useQueryClient(); const reduce = useReducedMotion(); const key = `${user?.id ?? 'guest'}:${targetType}:${targetId}`; const myVote = user ? getVote(key) : 0;
  const vote = (value: -1 | 1) => { if (!user) { openSignIn(); return; } toggleVote(questionId, targetType, targetId, value, user.id); client.invalidateQueries({ queryKey: ['question', questionId] }); client.invalidateQueries({ queryKey: ['questions'] }); };
  return <div className="vote-control" role="group" aria-label="Vote on this post"><motion.button whileTap={reduce ? undefined : { scale: 1.18 }} className={`vote-button ${myVote === 1 ? 'voted-up' : ''}`} aria-label="Upvote" aria-pressed={myVote === 1} onClick={() => vote(1)}><ArrowBigUp size={23} fill={myVote === 1 ? 'currentColor' : 'none'}/></motion.button><span className="vote-score" aria-live="polite">{score}</span><motion.button whileTap={reduce ? undefined : { scale: 1.18 }} className={`vote-button ${myVote === -1 ? 'voted-down' : ''}`} aria-label="Downvote" aria-pressed={myVote === -1} onClick={() => vote(-1)}><ArrowBigDown size={23} fill={myVote === -1 ? 'currentColor' : 'none'}/></motion.button></div>;
}
