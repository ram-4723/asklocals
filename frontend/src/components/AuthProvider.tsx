import { useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, MapPin, Sparkles, X } from 'lucide-react';
import { AuthContext } from '../lib/auth-context';
import { signInDemo, signOutDemo, readSession } from '../lib/store';
import type { Person } from '../types';

function SignInDialog({ onClose, onSignIn }: { onClose: () => void; onSignIn: (email: string, name?: string) => void }) {
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [error, setError] = useState(''); const reduce = useReducedMotion();
  const submit = (event: FormEvent) => { event.preventDefault(); if (!/^\S+@\S+\.\S+$/.test(email)) { setError('Enter a valid email address.'); return; } onSignIn(email, name || undefined); };
  return <motion.div className="dialog-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <motion.section className="dialog sign-in-dialog" role="dialog" aria-modal="true" aria-labelledby="signin-title" initial={reduce ? false : { opacity: 0, y: 12, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}>
      <button className="icon-button dialog-close" aria-label="Close sign in" onClick={onClose}><X size={18}/></button>
      <span className="dialog-mark"><MapPin size={18}/></span><p className="eyebrow">A BETTER KIND OF LOCAL KNOWLEDGE</p><h2 id="signin-title">Join the neighbourhood.</h2><p className="muted-copy">Save useful answers, share what you know, and meet the people who make a place feel like home.</p>
      <form onSubmit={submit} className="stack-form"><label>Your name <input value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Ananya Rao" autoComplete="name"/></label><label>Email address <input value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" type="email" required/></label>{error && <p role="alert" className="form-error">{error}</p>}<button className="button primary-button full-button" type="submit">Continue in demo <ArrowRight size={16}/></button></form>
      <p className="demo-notice"><Sparkles size={13}/> Demo sign-in is local to this browser. No account is created or sent to a server.</p>
    </motion.section>
  </motion.div>;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Person | null>(() => readSession());
  const [dialog, setDialog] = useState(false);
  const value = { user, signIn: (email: string, name?: string) => { setUser(signInDemo(email, name)); setDialog(false); }, signOut: () => { signOutDemo(); setUser(null); }, openSignIn: () => setDialog(true) };
  return <AuthContext.Provider value={value}>{children}<AnimatePresence>{dialog && <SignInDialog onClose={() => setDialog(false)} onSignIn={value.signIn}/>}</AnimatePresence></AuthContext.Provider>;
}
