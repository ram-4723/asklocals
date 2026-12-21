import { lazy, Suspense, useState } from 'react'
import { MapPin, X } from 'lucide-react'
import type { PostLocation } from '../types'
import { cityCenter } from '../lib/locations'
import './location-picker.css'

const PinMap=lazy(()=>import('./PinMap'))

export function PublicPlacePin({location,city}:{location:PostLocation;city:string}){
  return <section className="public-place-pin" aria-label="Post location">
    <div className="public-place-pin-heading"><b>{location.label||'Pinned place'}</b><a target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${location.latitude}&mlon=${location.longitude}#map=16/${location.latitude}/${location.longitude}`}>Open map</a></div>
    <Suspense fallback={<p role="status">Loading map…</p>}><PinMap center={cityCenter(city)} pin={location} readOnly height={220}/></Suspense>
    <small>Map data © OpenStreetMap contributors</small>
  </section>
}

export function PostLocationField({center,value,onChange}:{
  center:[number,number];value:PostLocation|null;onChange:(location:PostLocation|null)=>void
}){
  const [open,setOpen]=useState(Boolean(value))
  return <section className="post-location-control">
    <button className="post-location-toggle" type="button" aria-expanded={open} onClick={()=>setOpen(current=>!current)}>
      <span className="step-icon"><MapPin size={18}/></span><span><b>{value?'Map pin added':'Add a map pin'}</b><small>Optional · Pin a public place, not a home address</small></span><span className="post-location-toggle-mark">{open?'−':'+'}</span>
    </button>
    {open&&<><p className="post-location-copy">Choose where your question is about. This map pin is visible to everyone.</p>
      <Suspense fallback={<p role="status">Loading map…</p>}><PinMap center={center} pin={value} onChange={onChange}/></Suspense>
      <p className="post-location-hint">Click or tap to pin a spot. Keyboard: focus the map and press Enter to pin its centre.</p>
      {value?<div className="post-location-details">
        <label>Place label, if helpful<input maxLength={120} value={value.label} placeholder="Near the station, park entrance…"
          onChange={event=>onChange({...value,label:event.target.value})}/></label>
        <button type="button" className="button button-outline" onClick={()=>onChange(null)}><X size={16}/> Remove pin</button>
      </div>:null}
    </>}
  </section>
}
