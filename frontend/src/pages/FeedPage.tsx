import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, BusFront, ChevronDown, CircleHelp, Image, MapPin, MessageCircleQuestion, Pencil, Send, Heart, Users, Utensils, X } from 'lucide-react'
import { motion } from 'motion/react'
import { Avatar, Follow, QuestionCard } from '../components/QuestionCard'
import { LocationFields } from '../components/Home'
import { Picker } from '../components/Media'
import { useAuth } from '../lib/auth-context'
import { cityFirst, MAX_TITLE, filterQuestions, neighbours, questionsForFeed, save, useCommunity, type Place } from '../lib/community'

function LocationDialog({close}:{close:()=>void}){
  const {home,places,user}=useCommunity().data!
  const [choice,choose]=useState(home)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const nav=useNavigate()
  const next=places.find(p=>p.slug===choice)!
  async function update(){
    if(!user){sessionStorage.setItem('asklocals-guest-home',choice);nav('/');return}
    setBusy(true)
    try{await save('auth/home',{home:choice});nav('/')}
    catch(err){setError((err as Error).message)}
    finally{setBusy(false)}
  }
  return <div className="dialog-backdrop" onClick={e=>{if(e.target===e.currentTarget)close()}} onKeyDown={e=>{if(e.key==='Escape')close()}}>
    <section className="dialog" role="dialog" aria-modal="true" aria-label="Choose community">
      <button className="icon-button dialog-close" aria-label="Close community picker" autoFocus onClick={close}><X/></button>
      <h2>Choose your community</h2>
      <div className="stack-form"><LocationFields value={choice} change={choose}/>
        <p>{user?'Make '+next.name+' your primary community or just browse its questions.':'Your choice will apply to this tab until you sign in.'}</p>
        {error&&<p role="alert">{error}</p>}
        <button className="button primary-button" disabled={busy||choice===home} onClick={update}>{user?'Confirm change':'Show '+next.name+' feed'}</button>
        <Link className="button" to={'/places/'+choice}>Browse {next.name}</Link>
      </div>
    </section>
  </div>
}

function Composer({place}:{place:Place}){
  const compact=window.matchMedia('(max-width:720px)').matches
  const [title,setTitle]=useState('')
  const [attach,setAttach]=useState(false)
  const [files,setFiles]=useState<File[]>([])
  const [busy,setBusy]=useState(false)
  const nav=useNavigate()
  function ask(e:FormEvent){
    e.preventDefault()
    if(!busy)nav('/ask?place='+place.slug,{state:{title,files}})
  }
  return <form className="al-compose" onSubmit={ask}>
    <div className="al-compose-line">
      <label><Pencil/><input value={title} onChange={e=>setTitle(e.target.value)} maxLength={MAX_TITLE} aria-label="Question title" placeholder={(compact?'Ask in ':'Ask something in ')+place.name+'...'}/></label>
      <button type="button" aria-label="Attach photos or videos" aria-expanded={attach} disabled={busy} onClick={()=>setAttach(!attach)}><Image/>{files.length||null}</button>
    </div>
    <button className="al-gradient" type="submit" disabled={busy}>Ask Question <Send/></button>
    {title.length>=180&&<small className="title-warning">Keep the question short and put details below. {title.length}/{MAX_TITLE}</small>}
    {attach&&<Picker files={files} change={setFiles} onBusy={setBusy}/>}
  </form>
}

function Starters({place}:{place:Place}){
  return <>{[
    {title:'Which is the best biryani place in '+place.name+'?',body:'Looking for a good biryani spot for weekend dinner. Preferably with dine-in and reasonable pricing.',tag:'Food & Dining',Icon:Utensils},
    {title:place.city==='Navi Mumbai'?'How is the bus connectivity from '+place.name+' to Powai?':'Which bus routes are most reliable from '+place.name+'?',body:'Planning to travel daily. Is it reliable and what are the best routes?',tag:'Transport',Icon:BusFront},
  ].map(({title,body,tag,Icon},i)=>
    <Link className="al-card al-starter" key={title} to={'/ask?place='+place.slug} state={{title,body,tags:tag}}>
      <div className="al-card-head"><span className="al-sample"><Icon/></span><div><strong>Question idea</strong><small>{place.name} · Edit before posting</small></div><span className="al-topic"><Icon/>{tag}</span></div>
      <span className={'al-thumb idea-'+i}/><h2>{title}</h2><p>{body}</p>
      <div className="al-card-foot"><span><Pencil/>Use this question</span><span className="al-answer">Ask <ArrowRight/></span></div>
    </Link>)}</>
}

export function FeedPage({nearby=false}:{nearby?:boolean}){
  const {data}=useCommunity()
  const {places,home,questions,user,people,following=[],residents={}}=data!
  const {openSignIn}=useAuth()
  const [params,setParams]=useSearchParams()
  const loc=useLocation()
  const nav=useNavigate()
  const place=places.find(p=>p.slug===home)!
  const query=params.get('q')?.trim()||''
  const tag=params.get('tag')||''
  const tab=nearby?'nearby':params.get('tab')||'all'
  const explore=loc.pathname==='/explore'||loc.pathname==='/search'
  const area=params.get('area')||''
  const around=neighbours(places,place)
  const sort=params.get('sort')??(explore?'recent':'oldest')
  const sorted=filterQuestions(questions,{query,tag,sort:sort==='top'?'top':sort==='recent'?'recent':'oldest'})
  const results=explore?sorted:questionsForFeed(sorted,places,home,tab,following,nearby,area)
  const tabs=[
    {id:'all',name:'For You',Icon:Heart,to:'/'},
    {id:'primary',name:place.name,Icon:MapPin,to:'/?tab=primary'},
    {id:'nearby',name:'Nearby',Icon:Send,to:'/nearby'},
    {id:'unanswered',name:'Unanswered',Icon:CircleHelp,to:'/?tab=unanswered'},
    {id:'following',name:'Following',Icon:Users,to:'/?tab=following'},
  ]
  const contains=(s:string)=>s.toLowerCase().includes(query.toLowerCase())
  const count=residents[home]??0
  const active=places.find(p=>p.slug===area)??place
  const faces=Array.from(new Map(sorted.filter(q=>q.placeSlug===home).map(q=>[q.author.id,q.author])).values()).slice(0,4)
  return <div className="al-feed">
    {params.has('change')&&<LocationDialog close={()=>nav('/')}/>}
    <section className="al-hero">
      <span><MapPin/>Your Community</span>
      <h1><button type="button" onClick={()=>setParams({change:'1'})}>{place.name}, {place.city} <ChevronDown/></button></h1>
      <p>Real people. Local answers. Your neighbourhood community.</p>
      <Link className="al-residents" to="/people">
        <span>{faces.length?faces.map(p=><Avatar key={p.id} initials={p.initials} color={p.avatarColor}/>):<Users/>}</span>
        {count?<span><b>{count.toLocaleString()}</b> {count===1?'resident':'residents'} in {place.name}</span>:'Meet your neighbours in '+place.name}
      </Link>
    </section>
    <Composer key={active.slug} place={active}/>
    <nav className="al-tabs" aria-label="Question feeds">
      {tabs.map(({id,name,Icon,to})=><Link key={id} to={to} aria-current={!explore&&id===tab?'page':undefined} className={!explore&&id===tab?'al-gradient':''}><Icon/><span>{name}{id==='primary'&&<small> (Primary)</small>}</span></Link>)}
    </nav>
    <section className="al-posts" aria-label="Questions">
      {nearby&&<div className="al-tools"><label>Nearby communities <select value={area} onChange={e=>setParams({area:e.target.value})}><option value="">All around {place.name}</option>{around.map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}</select></label>
        {area&&<Follow kind="place" id={area} label={active.name}/>}</div>}
      {explore&&<>
        <div className="al-tools"><h2>{query?'Results for “'+query+'”':tag?'#'+tag:'Explore all communities'}</h2>
          <select aria-label="Sort" value={sort} onChange={e=>{params.set('sort',e.target.value);setParams(params)}}><option value="recent">Newest first</option><option value="oldest">Oldest first</option><option value="top">Most helpful</option></select>
        </div>
        {!tag&&<div className="al-suggestions">
          {cityFirst(places,home).filter(p=>contains(p.name+' '+p.city)).slice(0,6).map(p=><Link key={p.slug} to={'/places/'+p.slug}><MapPin/>{p.name}, {p.city}</Link>)}
          {people.filter(p=>contains(p.displayName+' '+p.username)).slice(0,5).map(p=><Link key={p.id} to={'/people/'+p.username}><Users/>{p.displayName}</Link>)}
          <Link to="/places">All communities</Link><Link to="/people">All people</Link>
        </div>}
      </>}
      {tab==='following'&&<div className="al-tools"><b>Following</b>{!user?<button className="button primary-button" onClick={openSignIn}>Sign in to follow</button>:<Link to="/places">Find communities →</Link>}</div>}
      {tab==='following'&&user&&following.length>0&&<div className="al-suggestions">
        {places.filter(p=>following.includes('place:'+p.slug)).map(p=><Follow key={p.slug} kind="place" id={p.slug} label={p.name}/>)}
        {people.filter(p=>following.includes('person:'+p.id)).map(p=><Follow key={p.id} kind="person" id={p.id} label={p.displayName}/>)}
      </div>}
      {results.map((q,i)=><QuestionCard key={q.id} question={q} index={i}/>)}
      {!results.length&&(!explore&&['all','primary'].includes(tab)?<Starters place={place}/>:
        <div className="al-empty"><img width="120" alt="" src={explore?'/assets/illustrations/empty-no-results.svg':'/assets/illustrations/empty-no-questions.svg'}/><h2>{tab==='following'?'No posts from people or communities you follow yet.':tab==='unanswered'?'No unanswered questions right now.':'No questions found.'}</h2>
        <Link className="button primary-button" to={tab==='following'?'/people':'/ask?place='+active.slug}>{tab==='following'?'Find people':'Ask a question'}</Link></div>)}
    </section>
  </div>
}

export function PlaceDirectory() {
  const {questions:all,places,home,residents={}}=useCommunity().data!
  return <div className="directory-page"><span className="eyebrow"><MapPin size={13}/> PLACES PEOPLE CALL HOME</span><h1>Find your corner<br/><em>of the city.</em></h1><p className="directory-intro">Every neighbourhood has its own rhythm. Find the people, questions, and little details that make each one feel like itself.</p><div className="place-grid">{cityFirst(places,home).map((place, index) => <motion.article key={place.slug} className={`place-card ${['place-peach','place-lilac','place-mint'][index%3]}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index,6) * .04 }}><img src="/assets/illustrations/hero-map.svg" alt=""/><span className="place-card-count">{String(index + 1).padStart(2, '0')}</span><span className="place-card-zone">{place.city}</span><h2>{place.name}</h2><div className="place-card-stats"><span><MessageCircleQuestion size={14}/>{all.filter(q=>q.placeSlug===place.slug).length} conversations</span><span><Users size={14}/>{residents[place.slug]??0} locals</span></div><Link to={`/places/${place.slug}`} className="place-card-arrow" aria-label={`Explore ${place.name}`}><ArrowRight size={18}/></Link></motion.article>)}</div>
  </div>;
}

export function PlacePage() {
  const params = useParams(); const slug = params.slug ?? ''; const place=useCommunity().data!.places.find(p=>p.slug===slug); const name=place?.name ?? '';
  const questions=filterQuestions(useCommunity().data!.questions,{placeSlug:slug})
  return <div className="feed-page page-enter"><div className="place-hero"><div className="place-hero-map"><img src="/assets/illustrations/hero-map.svg" alt="Map of local streets"/><span className="place-map-label"><MapPin size={14}/>{name}, {place?.city}</span></div><div className="place-hero-copy"><span className="eyebrow">A PLACE TO CALL YOURS</span><h1>{name}<br/><em>has a story.</em></h1><p>Local know-how, kind recommendations, and everyday answers from people who call {name} home.</p><Follow kind="place" id={slug} label={name}/><div className="place-hero-stats"><span><b>{questions.length}</b> conversations</span></div></div></div><div className="feed-section-title"><div><span className="eyebrow">FROM AROUND {name.toUpperCase()}</span><h2>Neighbourhood questions</h2></div><Link to={"/ask?place="+slug} className="button primary-button"><MessageCircleQuestion size={15}/> Ask about this place</Link></div><div className="question-list">{questions.length ? questions.map((q, i) => <QuestionCard key={q.id} question={q} index={i}/>) : <div className="empty-state"><img src="/assets/illustrations/empty-no-questions.svg" alt=""/><h2>Be the first to ask.</h2><p>Give neighbours a chance to share what they know about {name}.</p><Link to={"/ask?place="+slug} className="button primary-button">Ask your question</Link></div>}</div></div>;
}
