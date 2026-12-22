import { usePageTitle } from '../lib/usePageTitle'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Bell, Bookmark, ChevronDown, Compass, Home, LogOut, MapPin, Menu, Moon, Search, Send, ShieldCheck, SquarePlus, Sun, UserRound, Users, X } from 'lucide-react'
import { useAuth } from '../lib/auth-context'
import { AuthProvider } from './AuthProvider'
import { neighbours, notifications, useCommunity } from '../lib/community'
import { Avatar } from './QuestionCard'
import '@fontsource-variable/plus-jakarta-sans/index.css'
import './dashboard.css'

function SearchBox(){
  const nav=useNavigate()
  const loc=useLocation()
  const ref=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    const key=(event:KeyboardEvent)=>{
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){
        event.preventDefault()
        ref.current?.focus()
        ref.current?.select()
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[])
  function submit(e:FormEvent){
    e.preventDefault()
    const value=ref.current?.value.trim()
    nav(value?'/search?q='+encodeURIComponent(value):'/explore')
    ref.current?.blur()
  }
  return <form className="al-search" role="search" onSubmit={submit}>
    <button aria-label="Search"><Search/></button>
    <input key={loc.search} ref={ref} type="search" aria-label="Search questions, places, people" placeholder="Search questions, places, people..." defaultValue={new URLSearchParams(loc.search).get('q')??''}/>
    <kbd>Ctrl</kbd><kbd>K</kbd>
  </form>
}

function ErrorNotice(){
  const [message,setMessage]=useState('')
  useEffect(()=>{
    let timer:number
    function show(event:Event){
      setMessage((event as CustomEvent<string>).detail)
      clearTimeout(timer)
      timer=window.setTimeout(()=>setMessage(''),5000)
    }
    window.addEventListener('asklocals:error',show)
    return ()=>{clearTimeout(timer);window.removeEventListener('asklocals:error',show)}
  },[])
  return message?<div className="action-error" role="alert">{message}<button aria-label="Dismiss" onClick={()=>setMessage('')}><X size={18}/></button></div>:null
}

function Layout(){
  const state=useCommunity().data!
  usePageTitle(state)
  const {user,openSignIn,signOut}=useAuth()
  const area=state.places.find(p=>p.slug===state.home)!
  const count=notifications(state).filter(item=>!state.readNotifications.includes(item.id)).length
  const badge=count>0?<span className="al-count">{count}</span>:null
  const [menu,setMenu]=useState(false)
  const [account,setAccount]=useState(false)
  const [dark,setDark]=useState(()=>localStorage.getItem('asklocals-theme')==='dark')
  const location=useLocation()
  const nav=useNavigate()
  useEffect(()=>{
    document.documentElement.classList.toggle('dark',dark)
    localStorage.setItem('asklocals-theme',dark?'dark':'light')
  },[dark])
  useEffect(()=>{
    function close(e:KeyboardEvent){if(e.key==='Escape'){setMenu(false);setAccount(false)}}
    function outside(e:PointerEvent){if(!(e.target as Element).closest('.al-account'))setAccount(false)}
    document.addEventListener('keydown',close)
    document.addEventListener('pointerdown',outside)
    return ()=>{document.removeEventListener('keydown',close);document.removeEventListener('pointerdown',outside)}
  },[])
  useEffect(()=>{
    if(!location.hash) window.scrollTo({top:0,behavior:'instant'})
  },[location])
  function privatePage(to:string){
    if(user)nav(to);else openSignIn()
  }
  const links=[
    {path:'/',name:'For You',Icon:Home},
    {path:'/?tab=primary',name:'My Community',Icon:Users},
    {path:'/nearby',name:'Nearby',Icon:Send},
    {path:'/ask',name:'Ask a Question',Icon:SquarePlus},
    {path:'/notifications',name:'Notifications',Icon:Bell,private:true},
    {path:'/bookmarks',name:'Saved',Icon:Bookmark,private:true},
    {path:'/friends',name:'Friends & Groups',Icon:Users,private:true},
  ]
  const current=location.pathname+location.search
  return <div className="al" onClick={e=>{
    if((e.target as Element).closest('a, .al-side button, .al-popup button')){setAccount(false);setMenu(false)}
  }}>
    <ErrorNotice/>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="al-top"><div className="al-bar">
      <button className="al-mobile" aria-label="Navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
      <Link to="/" className="al-brand"><img className="al-brand-mark" src="/logo-mark.png" alt=""/>Ask<span>Locals</span></Link>
      <SearchBox/>
      <nav aria-label="Main">
        <NavLink end to="/"><Home/>Home</NavLink>
        <NavLink to="/explore"><Compass/>Explore</NavLink>
        <NavLink to="/places"><Users/>Communities</NavLink>
      </nav>
      <button className="al-bell" aria-label={'Notifications, '+count+' unread'} onClick={()=>privatePage('/notifications')}><Bell/>{badge}</button>
      <div className="al-account">
        <button aria-label="Account menu" aria-expanded={account} onClick={()=>setAccount(!account)}>
          {user?<Avatar initials={user.initials} color={user.avatarColor} imageUrl={user.avatarUrl} showInitials={false}/>:<span className="al-guest"><UserRound/></span>}<ChevronDown size={18}/>
        </button>
        {account && <div className="al-popup">
          {user?<Link to={'/people/'+user.username}><UserRound/>{user.displayName}</Link>:<><p className="guest-name">{state.guestName} · Guest</p><button onClick={openSignIn}>Sign in or register</button></>}
          <Link to="/?change=1"><MapPin/>Change hometown</Link>
          <Link to="/explore"><Compass/>Explore</Link><Link to="/people"><Users/>People</Link><Link to="/friends"><Users/>Friends & Groups</Link>
          <button onClick={()=>setDark(!dark)}>{dark?<Sun/>:<Moon/>}{dark?'Light':'Dark'} mode</button>
          {state.moderator&&<Link to="/moderation"><ShieldCheck/>Moderation</Link>}
          <button onClick={()=>{signOut();nav('/')}}><LogOut/>{user?'Sign out':'End guest session'}</button>
        </div>}
      </div>
    </div></header>
    <div className="al-layout">
      {menu&&<button className="al-shade" aria-label="Close navigation" onClick={()=>setMenu(false)}/>}
      <aside className={'al-side'+(menu?' shown':'')}>
        <nav aria-label="Dashboard">{links.map(({name,path,Icon,private:auth})=>
          <button className={current===path||(path==='/friends'&&location.pathname.startsWith('/groups/'))?'selected':''} key={path} onClick={()=>auth?privatePage(path):nav(path)}><Icon/>{name}{path==='/notifications'&&badge}</button>
        )}<button className="al-drawer-explore" onClick={()=>nav('/explore')}><Compass/>Explore</button></nav>
        <section className="al-communities"><h2>Explore Communities</h2>
          {[area,...neighbours(state.places,area).slice(0,3)].map((p,i)=>
            <Link key={p.slug} to={'/places/'+p.slug}><MapPin/>{p.name}{i===0&&<span>Hometown</span>}</Link>)}
          <Link to="/places"><ArrowRight/>View All</Link>
        </section>
        <footer><Link to="/about">About</Link><Link to="/guidelines">Guidelines</Link><Link to="/privacy">Privacy</Link></footer>
      </aside>
      <main id="main-content" className={['/','/nearby','/search','/explore'].includes(location.pathname)?'al-main':'al-main al-inner'}><Outlet/></main>
    </div>
  </div>
}

export function Shell(){return <AuthProvider><Layout/></AuthProvider>}
