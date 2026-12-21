import { useState } from 'react'
import { MapPin } from 'lucide-react'
import { useCommunity } from '../lib/community'
import './home.css'

function normalize(text:string) {
  return text.toLowerCase().replace(/[\s.,-]/g,'').replace('dombivali','dombivli')
    .replace('cbdbelapur','belapur').replace('bkc','bandrakurlacomplex')
}

export function LocationFields({value,change}:{value:string;change:(slug:string)=>void}) {
  const {places}=useCommunity().data!
  const [search,setSearch]=useState('')
  const city=places.find(p=>p.slug===value)?.city
  const cities=[...new Set(places.map(p=>p.city))].sort()
  const areas=places.filter(p=>p.city===city).sort((a,b)=>a.name.localeCompare(b.name))
  const term=normalize(search)
  const matches=term?places.filter(p=>normalize(p.name+' '+p.city).includes(term)||normalize(p.city+' '+p.name).includes(term))
    .sort((a,b)=>Number(normalize(b.name).startsWith(term))-Number(normalize(a.name).startsWith(term))):[]
  function select(slug:string) {
    change(slug)
    setSearch('')
  }
  return <>
    <div className="location-search">
      <label>Search all neighbourhoods<input type="search" autoComplete="off" placeholder="Try Bhandup or Mira Road" value={search}
        onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{
          if(e.key==='Enter'){
            e.preventDefault()
            if(matches.length)select(matches[0].slug)
          }
        }}/></label>
      {term&&<div className="location-results">
        {matches.map(p=><button key={p.slug} type="button" onClick={()=>select(p.slug)}><MapPin size={18}/><span>{p.name}<small>{p.city}</small></span></button>)}
        {!matches.length&&<p role="status">No matches. Try another spelling or choose a city below.</p>}
      </div>}
    </div>
    <label>City<select aria-label="City" value={city} onChange={event=>select(places.find(p=>p.city===event.target.value)!.slug)}>
      {cities.map(c=><option key={c}>{c}</option>)}
    </select></label>
    <label>Neighbourhood<select aria-label="Neighbourhood" value={value} onChange={event=>select(event.target.value)}>
      {areas.map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}
    </select></label>
  </>
}
