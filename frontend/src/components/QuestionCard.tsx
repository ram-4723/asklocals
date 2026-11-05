import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, BadgeCheck, Bookmark, CheckCircle2, MessageCircle, MapPin, TrendingUp } from 'lucide-react';
import { getBookmarks, toggleBookmark } from '../lib/store';
import { ago as relativeTime } from '../lib/time';
import type { Question } from '../types';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export function Avatar({ initials, color, size = 'normal' }: { initials: string; color: string; size?: 'small' | 'normal' | 'large' }) { return <span className={`avatar avatar-${color} avatar-${size}`} aria-hidden="true">{initials}</span>; }

export function QuestionCard({ question, index = 0 }: { question: Question; index?: number }) {
  const reduce = useReducedMotion(); const client = useQueryClient(); const { data: bookmarks = [] } = useQuery({ queryKey: ['bookmarks'], queryFn: getBookmarks }); const bookmarked = bookmarks.includes(question.id);
  return <motion.article className="question-card" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .24, delay: Math.min(index * .035, .2) }} whileHover={reduce ? undefined : { y: -2 }}>
    <div className="question-card-top"><Link to={`/places/${question.placeSlug}`} className="question-place"><MapPin size={14}/>{question.placeName}<span>·</span>{question.distanceKm.toFixed(1)} km</Link><span className="question-time">{relativeTime(question.createdAt)}</span></div>
    <h2 className="question-title"><Link to={`/q/${question.id}/${question.slug}`}>{question.title}</Link></h2><p className="question-excerpt">{question.body}</p>
    <div className="question-tags">{question.tags.map(tag => <Link key={tag} to={`/search?q=${encodeURIComponent(tag)}`} className="tag-chip">#{tag}</Link>)}</div>
    <div className="question-card-footer"><Link to={`/people/${question.author.username}`} className="question-author"><Avatar initials={question.author.initials} color={question.author.avatarColor} size="small"/><span>{question.author.displayName}</span>{question.author.verifiedLocal && <span className="mini-local" title="Verified local"><BadgeCheck size={13}/></span>}</Link>
      <div className="question-meta"><span className="score-pill"><TrendingUp size={14}/>{question.score}</span><span className={question.acceptedAnswerId ? 'answer-count accepted-count' : 'answer-count'}>{question.acceptedAnswerId ? <CheckCircle2 size={15}/> : <MessageCircle size={15}/>} {question.answerCount}</span><button className={`bookmark-button ${bookmarked ? 'saved' : ''}`} title={bookmarked ? 'Remove bookmark' : 'Save question'} aria-label={bookmarked ? 'Remove bookmark' : 'Save question'} aria-pressed={bookmarked} onClick={() => { const next = toggleBookmark(question.id); client.setQueryData(['bookmarks'], (old: string[] = []) => next ? [...new Set([...old, question.id])] : old.filter(item => item !== question.id)); }}><Bookmark size={15} fill={bookmarked ? 'currentColor' : 'none'}/></button><Link to={`/q/${question.id}/${question.slug}`} className="card-open-link" aria-label={`Open ${question.title}`}><ArrowRight size={16}/></Link></div>
    </div>
  </motion.article>;
}
