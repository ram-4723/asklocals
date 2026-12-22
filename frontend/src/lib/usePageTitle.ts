import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import type { State } from './community'

const pages:Record<string,string>={
  nearby:'Nearby', explore:'Explore', search:'Search', ask:'Ask a question', places:'Communities',
  people:'People', 'profile/edit':'Edit profile', friends:'Friends & Groups', bookmarks:'Saved',
  notifications:'Notifications', moderation:'Moderation', about:'About', guidelines:'Guidelines', privacy:'Privacy',
}

export function usePageTitle({questions,places,people,groups}:State) {
  const {pathname,search}=useLocation()
  const path=pathname.replace(/^\/|\/$/g,'')
  const [section,id,slug]=path.split('/')
  let label=pages[path]??'Page not found'
  if (section==='groups') label=groups.find(g=>g.id===id)?.name??'Private group'
  if (section==='q') label=slug==='edit'?'Edit question':questions.find(q=>q.id===id)?.title??'Question unavailable'
  if (section==='people'&&id) label=people.find(p=>p.username===id)?.displayName??'Profile'
  if (section==='places'&&id) label=places.find(p=>p.slug===id)?.name??'Community'
  if (section==='search') label=new URLSearchParams(search).get('q')||'Search'
  useEffect(()=>{
    document.title=path?label+' — AskLocals':'AskLocals — Your neighbourhood, answered'
  },[label,path])
}
