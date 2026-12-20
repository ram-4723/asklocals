import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bookmark, BusFront, Check, Eye, Flag, Link2, MessageCircle, MoreHorizontal, Tag, UserPlus, Utensils } from 'lucide-react'
import { useCommunity, action } from '../lib/community'
import { useAuth } from '../lib/auth-context'
import { ago } from '../lib/time'
import { VoteControl } from './VoteControl'
import type { Question } from '../types'

export function Avatar({ initials, color, size = 'normal' }: { initials: string; color: string; size?: 'small' | 'normal' | 'large' }) {
  return <span className={'avatar avatar-'+color+' avatar-'+size} aria-hidden="true">{initials}</span>
}

export function Follow({kind,id,label}:{kind:'place'|'person';id:string;label:string}){
  const {user,openSignIn}=useAuth()
  const {following=[]}=useCommunity().data!
  const active=following.includes(kind+':'+id)
  if(kind==='person'&&user?.id===id)return null
  return <button type="button" className="al-follow" aria-pressed={active}
    onClick={()=>user?action('follow/'+kind+'/'+id):openSignIn()}>
    {active?<Check size={16}/>:<UserPlus size={16}/>}{active?'Unfollow ':'Follow '}{label}
  </button>
}

export function Topic({tag}:{tag:string}){
  const food=/food|dining|biryani|cafe|breakfast|restaurant/i.test(tag)
  const transport=/transport|bus|commute|train|metro/i.test(tag)
  const Icon=food?Utensils:transport?BusFront:Tag
  return <Link to={'/search?tag='+encodeURIComponent(tag)} className="al-topic"><Icon/>{food?'Food & Dining':transport?'Transport':tag}</Link>
}

export function QuestionCard({question:q}:{question:Question;index?:number}){
  const {user,openSignIn}=useAuth()
  const saved=useCommunity().data!.bookmarks.includes(q.id)
  const [menu,setMenu]=useState(false)
  const [copied,setCopied]=useState(false)
  const box=useRef<HTMLDivElement>(null)
  const href='/q/'+q.id+'/'+q.slug
  const file=q.media?.[0]
  const src=file?'/api/media/'+q.id+'/'+file.id:''
  useEffect(()=>{
    if(!menu)return
    function outside(e:PointerEvent){if(!box.current?.contains(e.target as Node))setMenu(false)}
    function escape(e:KeyboardEvent){if(e.key==='Escape')setMenu(false)}
    document.addEventListener('pointerdown',outside)
    document.addEventListener('keydown',escape)
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}
  },[menu])
  async function copy(){
    const url=location.origin+href
    try{await navigator.clipboard.writeText(url);setCopied(true)}
    catch{window.prompt('Copy this link',url)}
  }
  return <article className="al-card">
    <div className="al-card-head">
      <Link aria-label={'Profile of '+q.author.displayName} to={'/people/'+q.author.username}><Avatar initials={q.author.initials} color={q.author.avatarColor}/></Link>
      <div><Link className="al-name" to={'/people/'+q.author.username}>{q.author.displayName}</Link>
        <span className="al-resident">{q.author.area}</span>
        <small>{ago(q.createdAt)} · <Link to={'/places/'+q.placeSlug}>{q.placeName}</Link></small>
      </div>
      {q.tags[0]&&<Topic tag={q.tags[0]}/>}
      <div className="al-more" ref={box}>
        <button aria-label="Question options" aria-expanded={menu} onClick={()=>{setMenu(!menu);setCopied(false)}}><MoreHorizontal/></button>
        {menu&&<div className="al-popup">
          <button onClick={()=>{if(user)void action('questions/'+q.id+'/bookmark');else openSignIn();setMenu(false)}}><Bookmark/>{saved?'Remove from saved':'Save question'}</button>
          <Follow kind="person" id={q.author.id} label={q.author.displayName}/>
          <Follow kind="place" id={q.placeSlug} label={q.placeName}/>
          <button onClick={copy}><Link2/>{copied?'Link copied':'Copy link'}</button>
          <Link to={href+'#report'}><Flag/>Report question</Link>
        </div>}
      </div>
    </div>
    {file&&<Link className="al-thumb" to={href} aria-label="Open attachments">
      {file.type.startsWith('video/')?<video muted preload="metadata" playsInline src={src}/>:<img loading="lazy" src={src} alt="Question attachment"/>}
      {(q.media?.length??0)>1&&<span>+{q.media!.length-1}</span>}
    </Link>}
    <h2><Link to={href}>{q.title}</Link></h2>
    <p>{q.body}</p>
    <div className="al-card-foot">
      <VoteControl questionId={q.id} targetType="QUESTION" targetId={q.id} score={q.score}/>
      <Link to={href+'#answers'}><MessageCircle/>{q.answers.length} {q.answers.length===1?'Answer':'Answers'}</Link>
      <span><Eye/>{q.viewCount??0} {q.viewCount===1?'view':'views'}</span>
      <Link className="al-answer" to={href+'#answer-body'}>Answer <ArrowRight/></Link>
    </div>
  </article>
}
