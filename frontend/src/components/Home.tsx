import { useState } from 'react'
import { MapPin } from 'lucide-react'
import { save, useCommunity } from '../lib/community'
import { useAuth } from '../lib/auth-context'
import './home.css'

export function LocationFields({value,change}:{value:string;change:(slug:string)=>void}) {
  const {places}=useCommunity().data!
  const city=places.find(p=>p.slug===value)?.city
  const cities=[...new Set(places.map(p=>p.city))].sort()
  return <>
    <label>City<select value={city} onChange={event=>change(places.find(p=>p.city===event.target.value)!.slug)}>
      {cities.map(c=><option key={c}>{c}</option>)}
    </select></label>
    <label>Neighbourhood<select value={value} onChange={event=>change(event.target.value)}>
      {places.filter(p=>p.city===city).map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}
    </select></label>
  </>
}

export function HomePanel(){
  const {home,places,user}=useCommunity().data!
  const {openSignIn}=useAuth()
  const [choice,choose]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const place=places.find(p=>p.slug===home)!
  const next=places.find(p=>p.slug===choice)
  async function update(){
    setBusy(true)
    try {await save('auth/home',{home:choice});choose('')}
    catch(err){setError((err as Error).message)}
    finally{setBusy(false)}
  }
  return <section className="home-panel">
    <div className="home-line"><MapPin size={20}/><div><small>{user?'YOUR HOME FEED':'LOCAL FEED'}</small>
      <strong>{place.name}, {place.city}</strong></div>
      {!choice && <button type="button" className="text-button" onClick={()=>user?choose(home):openSignIn()}>{user?'Change':'Sign in to change'}</button>}
    </div>
    {choice && <div className="stack-form"><LocationFields value={choice} change={choose}/>
      <p>Show questions from {next?.name} first, then the rest of {next?.city}.</p>
      {error && <p role="alert">{error}</p>}
      <div className="home-line"><button className="button primary-button" disabled={busy||choice===home} onClick={update}>Confirm change</button>
      <button className="text-button" disabled={busy} onClick={()=>choose('')}>Cancel</button></div>
    </div>}
  </section>
}
