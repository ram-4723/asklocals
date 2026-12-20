import { useCommunity, notifications } from '../lib/community';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Bell, Compass, Home, MapPin, Menu, MessageCircleQuestion, Moon, Search, ShieldCheck, Sparkles, Sun, UserRound } from 'lucide-react';
import { useAuth } from '../lib/auth-context';
import { AuthProvider } from './AuthProvider';
import type { Person } from '../types';

const navItems = [
  { to: '/', label: 'For you', icon: Home, end: true },
  { to: '/nearby', label: 'Nearby', icon: Compass },
  { to: '/ask', label: 'Ask a question', icon: MessageCircleQuestion },
  { to: '/notifications', label: 'Notifications', icon: Bell },
];

function SearchBox({ className = '' }: { className?: string }) {
  const [value, setValue] = useState(''); const navigate = useNavigate();
  const submit = (event: FormEvent) => { event.preventDefault(); navigate(`/search?q=${encodeURIComponent(value.trim())}`); };
  return <form className={`header-search ${className}`} role="search" onSubmit={submit}><Search size={17}/><input value={value} onChange={event => setValue(event.target.value)} placeholder="Search questions, places..." aria-label="Search AskLocals"/><kbd>⌘ K</kbd></form>;
}

function UserBadge({ user }: { user: Person }) { return <span className={`avatar avatar-${user.avatarColor}`}>{user.initials}</span>; }

function SideRail() { const {people,questions,places,home}=useCommunity().data!; const area=places.find(p=>p.slug===home)!;
  return <aside className="side-rail" aria-label="Explore AskLocals">
    <section className="rail-card location-card"><span className="rail-icon location-icon"><MapPin size={17}/></span><div><span className="rail-label">YOUR NEIGHBOURHOOD</span><Link to={"/places/"+home} className="location-link">{area.name}, {area.city} <ArrowRight size={14}/></Link><small>Explore neighbourhood questions</small></div></section>
    <section className="rail-section"><div className="rail-heading"><h2>Local conversations</h2><span>THIS WEEK</span></div><div className="trend-list">{[
      { tag: 'coffee', mark: '01' }, { tag: 'getting-around', mark: '02' }, { tag: 'hidden-gems', mark: '03' }, { tag: 'monsoon', mark: '04' },
    ].map(item => <Link to={`/search?q=${item.tag}`} className="trend-item" key={item.tag}><span className="trend-mark">{item.mark}</span><span><b>#{item.tag}</b><small>{questions.filter(q=>q.tags.includes(item.tag)).length} questions</small></span><ArrowRight size={14}/></Link>)}</div></section>
    <section className="rail-section experts-section"><div className="rail-heading"><h2>People who know</h2><Link to="/people">Meet locals</Link></div>{people.slice(0, 3).map(person => <Link to={`/people/${person.username}`} className="expert-row" key={person.id}><UserBadge user={person}/><span className="expert-info"><b>{person.displayName}</b><small>{person.area} local</small></span>{person.verifiedLocal && <span className="verified-dot"><ShieldCheck size={14}/></span>}</Link>)}</section>
    <section className="rail-note"><span className="note-sparkle"><Sparkles size={15}/></span><b>Good neighbours make good answers.</b><p>Kind, specific, and rooted in experience. That’s the AskLocals way.</p><Link to="/about">Our community promise <ArrowRight size={13}/></Link></section>
    <footer className="rail-footer"><Link to="/about">About</Link><Link to="/guidelines">Guidelines</Link><Link to="/privacy">Privacy</Link><span>© 2026 AskLocals</span></footer>
  </aside>;
}

function CommandPalette({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState(''); const navigate = useNavigate();
  const actions = [ { title: 'Find nearby questions', detail: 'See what your neighbours are asking', to: '/nearby', icon: Compass }, { title: 'Ask the neighbourhood', detail: 'Share a question about a place', to: '/ask', icon: MessageCircleQuestion }, { title: 'Browse local experts', detail: 'Meet people who know your area', to: '/people', icon: UserRound } ].filter(action => action.title.toLowerCase().includes(query.toLowerCase()));
  return <motion.div className="dialog-backdrop palette-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={event => event.target === event.currentTarget && onClose()}><motion.div className="command-palette" role="dialog" aria-modal="true" aria-label="Quick search" initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }}><div className="palette-input"><Search size={18}/><input autoFocus placeholder="Search or jump to..." value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') onClose(); if (event.key === 'Enter' && query) { navigate(`/search?q=${encodeURIComponent(query)}`); onClose(); } }}/><kbd>ESC</kbd></div><p className="palette-caption">QUICK ACTIONS</p>{actions.map(action => <button className="palette-action" key={action.to} onClick={() => { navigate(action.to); onClose(); }}><span><action.icon size={17}/></span><span><b>{action.title}</b><small>{action.detail}</small></span><ArrowRight size={14}/></button>)}{query && <button className="palette-action palette-search" onClick={() => { navigate(`/search?q=${encodeURIComponent(query)}`); onClose(); }}><span><Search size={17}/></span><span><b>Search for “{query}”</b><small>Questions, answers, tags, and places</small></span><ArrowRight size={14}/></button>}<p className="palette-hint">Use ↑ ↓ to explore · Enter to open · Esc to close</p></motion.div></motion.div>;
}

function AppHeader({ onPalette }: { onPalette: () => void }) {
  const state=useCommunity().data!; const count=notifications(state).filter(n=>!state.readNotifications.includes(n.id)).length; const { user, openSignIn, signOut } = useAuth(); const [mobileMenu, setMobileMenu] = useState(false); const [dark, setDark] = useState(() => localStorage.getItem('asklocals-theme') === 'dark');  const navigate = useNavigate();
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('asklocals-theme', dark ? 'dark' : 'light'); }, [dark]);
  return <>
    <header className="topbar"><button className="icon-button mobile-menu-button" aria-label="Open menu" aria-expanded={mobileMenu} onClick={() => setMobileMenu(value => !value)}><Menu size={20}/></button>
      <Link to="/" className="brand" aria-label="AskLocals home"><img src="/assets/logo/asklocals-logo.svg" alt="AskLocals"/></Link><SearchBox/>
      <div className="header-actions"><button className="icon-button palette-shortcut" onClick={onPalette} aria-label="Open quick search"><Search size={18}/></button><button className="icon-button theme-button" onClick={() => setDark(value => !value)} aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}>{dark ? <Sun size={18}/> : <Moon size={18}/>}</button><Link to="/notifications" className="icon-button notification-button" aria-label="Notifications"><Bell size={18}/>{count>0 && <span className="notification-dot"/>}</Link>
        {user ? <div className="user-menu"><Link to={`/people/${user.username}`} className="user-menu-trigger"><UserBadge user={user}/><span className="user-display">{user.displayName}</span></Link><button className="signout-button" onClick={() => { signOut();  }}>Sign out</button></div> : <button className="button sign-in-button" onClick={openSignIn}>Sign in</button>}
      </div>
    </header>
    <div className="app-frame"><aside className={`primary-nav ${mobileMenu ? 'nav-open' : ''}`} aria-label="Main navigation"><div className="nav-group"><span className="nav-label">YOUR SPACE</span>{navItems.map(item => <NavLink to={item.to} end={item.end} key={item.to} onClick={() => setMobileMenu(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><item.icon size={18}/><span>{item.label}</span>{item.to === '/notifications' && count>0 && <span className="nav-count">{count}</span>}</NavLink>)}</div>
      <div className="nav-group discover-group"><span className="nav-label">DISCOVER</span><NavLink to="/places" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenu(false)}><MapPin size={18}/><span>Places</span></NavLink><NavLink to="/people" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenu(false)}><UserRound size={18}/><span>Local people</span></NavLink></div>
      <button className="button nav-ask-button" onClick={() => { setMobileMenu(false); navigate('/ask'); }}><MessageCircleQuestion size={17}/> Ask a question <span>+</span></button>
      <div className="nav-spacer"/><div className="nav-demo-card"><span className="demo-badge"><Sparkles size={13}/> ASKLOCALS</span><p>Curiosity brings us closer.</p><small>Ask a question or share a tip with a neighbour.</small></div>
      {state.moderator && <button className="nav-admin-link" onClick={() => navigate('/moderation')}><ShieldCheck size={15}/> Community care</button>}
    </aside>
    <main id="main-content" className="main-content"><Outlet/></main><SideRail/></div>
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">{[{ to: '/', label: 'Home', icon: Home }, { to: '/nearby', label: 'Nearby', icon: Compass }, { to: '/ask', label: 'Ask', icon: MessageCircleQuestion }, { to: '/notifications', label: 'Alerts', icon: Bell }].map(item => <NavLink to={item.to} key={item.to} className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}><item.icon size={19}/><span>{item.label}</span></NavLink>)}</nav>
    {mobileMenu && <button className="mobile-nav-scrim" aria-label="Close navigation" onClick={() => setMobileMenu(false)}/>}
  </>;
}

export function AppLayout({ onPalette }: { onPalette: () => void }) { return <><a href="#main-content" className="skip-link">Skip to content</a><AppHeader onPalette={onPalette}/></>; }

export function Shell() {
  const [palette, setPalette] = useState(false);
  useEffect(() => { const handle = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setPalette(value => !value); } if (event.key === 'Escape') setPalette(false); }; window.addEventListener('keydown', handle); return () => window.removeEventListener('keydown', handle); }, []);
  return <AuthProvider><AppLayout onPalette={() => setPalette(true)}/>{palette && <CommandPalette onClose={() => setPalette(false)}/>}</AuthProvider>;
}
