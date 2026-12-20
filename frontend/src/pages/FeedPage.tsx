import { HomePanel } from '../components/Home';
import { useCommunity, filterQuestions, cityFeed } from '../lib/community';
import { useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BadgeCheck, MapPin, MessageCircleQuestion, Search, SlidersHorizontal, Sparkles, Users } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { QuestionCard } from '../components/QuestionCard';
import type { FeedFilters } from '../types';

const filters: { key: NonNullable<FeedFilters['sort']>; label: string }[] = [{ key: 'recent', label: 'Recent' }, { key: 'top', label: 'Most helpful' }, { key: 'unanswered', label: 'Needs an answer' }];

function HeroSearch() {
  const [params, setParams] = useSearchParams(); const [value, setValue] = useState(params.get('q') ?? '');
  function submit(event: FormEvent) { event.preventDefault(); const next = new URLSearchParams(params); if (value.trim()) next.set('q', value.trim()); else next.delete('q'); setParams(next); }
  return <form className="hero-search" role="search" onSubmit={submit}><Search size={19}/><input value={value} onChange={event => setValue(event.target.value)} placeholder="What would you like to know about your neighbourhood?" aria-label="Search local questions"/><button className="button hero-search-submit" type="submit">Explore <ArrowRight size={15}/></button></form>;
}

function WelcomeHero() { const {people}=useCommunity().data!;
  const reduce = useReducedMotion();
  const bubbles = [{ text: 'The tiny bakery on 12th Main', className: 'bubble-one' }, { text: 'Safest way home after dark?', className: 'bubble-two' }, { text: 'Your neighbours know.', className: 'bubble-three' }];
  return <section className="welcome-hero"><img className="hero-map-art" src="/assets/illustrations/hero-map.svg" alt="" aria-hidden="true"/><div className="hero-glow"/><div className="hero-copy"><span className="eyebrow hero-eyebrow"><span className="eyebrow-dot"/> YOUR NEIGHBOURHOOD, ANSWERED</span><h1>A little more local.<br/><em>A lot more connected.</em></h1><p>Good advice comes from people who know the place. Start with a question, or share something your neighbours should know.</p><HeroSearch/><div className="hero-social-proof"><span className="avatar-stack">{people.slice(0, 4).map(person => <span className={`avatar avatar-${person.avatarColor}`} key={person.id}>{person.initials}</span>)}</span><span><b>{people.length} neighbours</b> sharing what they know</span><span className="proof-divider"/><span className="proof-verified"><BadgeCheck size={15}/> Local community</span></div></div><div className="hero-art-wrap"><img className="hero-map" src="/assets/illustrations/hero-map.svg" alt="A map illustration of neighbourhood streets and local places"/><div className="map-pin pin-a"><span><MapPin size={15}/></span></div><div className="map-pin pin-b"><span><MapPin size={15}/></span></div><div className="map-pin pin-c"><span><MapPin size={15}/></span></div>{bubbles.map((bubble, i) => <motion.div key={bubble.text} className={`map-bubble ${bubble.className}`} initial={reduce ? false : { opacity: 0, y: 8 }} animate={reduce ? { opacity: 1 } : { opacity: 1, y: [0, -5, 0] }} transition={reduce ? {} : { delay: .5 + i * .2, duration: 4 + i, repeat: Infinity, ease: 'easeInOut' }}><span className="bubble-dot"/>{bubble.text}</motion.div>)}</div><Link to="/ask" className="hero-note"><span><MessageCircleQuestion size={16}/></span><b>Ask your first question</b><ArrowUpRight size={15}/></Link></section>;
}

export function FeedPage({ nearby = false }: { nearby?: boolean }) {
  const [params, setParams] = useSearchParams(); const query = params.get('q') ?? ''; const tag = params.get('tag') ?? ''; const sort = (params.get('sort') as FeedFilters['sort']) || 'recent';
  const {data,isLoading,error}=useCommunity()
  const {places,home}=data!
  const place=places.find(p=>p.slug===home)!
  const area=params.get('area') || home
  const sorted=filterQuestions(data!.questions,{query,tag,sort,placeSlug:nearby?area:undefined})
  const personal=!nearby && !query && !tag
  const questions=personal ? cityFeed(sorted,places,home) : sorted
  const setSort = (next: NonNullable<FeedFilters['sort']>) => { const nextParams = new URLSearchParams(params); nextParams.set('sort', next); setParams(nextParams); };
  return <div className="feed-page page-enter">
    {personal && <><HomePanel/>{!data?.user && <WelcomeHero/>}</>}
    {(nearby || query || tag) && <section className="page-heading"><div><span className="eyebrow"><MapPin size={13}/> {nearby ? 'AROUND YOUR NEIGHBOURHOOD' : query ? 'SEARCHING ASKLOCALS' : 'TOPIC COLLECTION'}</span><h1>{nearby ? 'Close to home.' : tag ? `#${tag}` : `Results for “${query}”`}</h1><p>{nearby ? 'Questions and answers rooted in the places around you.' : 'Local knowledge, gathered from people who know the place.'}</p></div><Link className="button button-outline" to="/ask"><MessageCircleQuestion size={16}/> Ask locals</Link></section>}
    {nearby && <section className="nearby-banner"><div className="nearby-banner-pin"><MapPin size={19}/></div><div><span>YOUR SEARCH AREA</span><select aria-label="Neighbourhood" value={area} onChange={e=>{params.set('area',e.target.value);setParams(params)}}>{places.map(p=><option key={p.slug} value={p.slug}>{p.name}, {p.city}</option>)}</select></div></section>}
    <section className="feed-section"><div className="feed-section-title"><div><span className="eyebrow"><span className="eyebrow-dot"/> THE NEIGHBOURHOOD FEED</span><h2>{nearby ? 'Happening near you' : query || tag ? 'What neighbours are saying' : place.name+' first, then '+place.city}</h2></div><span className="feed-count">{questions.length} conversations</span></div>
      <div className="feed-toolbar"><div className="feed-tabs" role="group" aria-label="Sort questions">{filters.map(filter => <button key={filter.key} className={`feed-tab ${sort === filter.key ? 'selected' : ''}`} aria-pressed={sort === filter.key} onClick={() => setSort(filter.key)}>{filter.label}{filter.key === 'unanswered' && <span className="tab-number">{questions.filter(q=>!q.answers.length).length}</span>}</button>)}</div><button className="filter-icon-button" aria-label="Feed filters"><SlidersHorizontal size={17}/></button></div>
      {isLoading ? <div className="question-list" aria-label="Loading questions">{[0, 1, 2].map(item => <div className="question-skeleton" key={item}><span/><span/><span/><span/></div>)}</div> : error ? <div className="inline-error" role="alert"><img src="/assets/illustrations/empty-error.svg" alt=""/><h3>We couldn’t load the neighbourhood.</h3><p>Refresh the page and try again.</p></div> : questions.length ? <div className="question-list">{questions.map((question, index) => <QuestionCard key={question.id} question={question} index={index}/>)}</div> : <div className="empty-state"><img src="/assets/illustrations/empty-no-results.svg" alt=""/><span className="eyebrow">NOTHING HERE JUST YET</span><h2>No conversations found.</h2><p>Try another search or be the neighbour who gets it started.</p><Link to="/ask" className="button primary-button">Ask the first question <ArrowRight size={15}/></Link></div>}
    </section>
    <div className="feed-footer-note"><span><Sparkles size={14}/></span><p>Every good answer starts with a neighbour who cares. <b>Thanks for being here.</b></p><Users size={16}/></div>
  </div>;
}

export function PlaceDirectory() {
  const {questions:all,places}=useCommunity().data!
  return <div className="directory-page"><span className="eyebrow"><MapPin size={13}/> PLACES PEOPLE CALL HOME</span><h1>Find your corner<br/><em>of the city.</em></h1><p className="directory-intro">Every neighbourhood has its own rhythm. Find the people, questions, and little details that make each one feel like itself.</p><div className="place-grid">{places.map((place, index) => <motion.article key={place.slug} className={`place-card ${['place-peach','place-lilac','place-mint'][index%3]}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index,6) * .04 }}><img src="/assets/illustrations/hero-map.svg" alt=""/><span className="place-card-count">{String(index + 1).padStart(2, '0')}</span><span className="place-card-zone">{place.city}</span><h2>{place.name}</h2><div className="place-card-stats"><span><MessageCircleQuestion size={14}/>{all.filter(q=>q.placeSlug===place.slug).length} conversations</span><span><Users size={14}/>{new Set(all.filter(q=>q.placeSlug===place.slug).map(q=>q.author.id)).size} locals</span></div><Link to={`/places/${place.slug}`} className="place-card-arrow" aria-label={`Explore ${place.name}`}><ArrowRight size={18}/></Link></motion.article>)}</div>
  </div>;
}

export function PlacePage() {
  const params = useParams(); const slug = params.slug ?? ''; const place=useCommunity().data!.places.find(p=>p.slug===slug); const name=place?.name ?? '';
  const questions=filterQuestions(useCommunity().data!.questions,{placeSlug:slug})
  return <div className="feed-page page-enter"><div className="place-hero"><div className="place-hero-map"><img src="/assets/illustrations/hero-map.svg" alt="Map of local streets"/><span className="place-map-label"><MapPin size={14}/>{name}, {place?.city}</span></div><div className="place-hero-copy"><span className="eyebrow">A PLACE TO CALL YOURS</span><h1>{name}<br/><em>has a story.</em></h1><p>Local know-how, kind recommendations, and everyday answers from people who call {name} home.</p><div className="place-hero-stats"><span><b>{questions.length}</b> conversations</span></div></div></div><div className="feed-section-title"><div><span className="eyebrow">FROM AROUND {name.toUpperCase()}</span><h2>Neighbourhood questions</h2></div><Link to={"/ask?place="+slug} className="button primary-button"><MessageCircleQuestion size={15}/> Ask about this place</Link></div><div className="question-list">{questions.length ? questions.map((q, i) => <QuestionCard key={q.id} question={q} index={i}/>) : <div className="empty-state"><img src="/assets/illustrations/empty-no-questions.svg" alt=""/><h2>Be the first to ask.</h2><p>Give neighbours a chance to share what they know about {name}.</p><Link to={"/ask?place="+slug} className="button primary-button">Ask your question</Link></div>}</div></div>;
}
