import L from 'leaflet'
import { useEffect, useRef, useState } from 'react'
import { MapPin, X } from 'lucide-react'
import type { PostLocation } from '../types'
import { cityCenter } from '../lib/locations'
import 'leaflet/dist/leaflet.css'
import './location-picker.css'

export function LocationPicker({center,pin,onChange,readOnly=false,height=260}:{
  center:[number,number];pin:PostLocation|null;onChange?:(value:PostLocation)=>void;readOnly?:boolean;height?:number
}){
  const node=useRef<HTMLDivElement>(null)
  const map=useRef<L.Map|null>(null)
  const marker=useRef<L.CircleMarker|null>(null)
  const pinRef=useRef(pin)
  const changeRef=useRef(onChange)
  const centerRef=useRef(center)

  useEffect(()=>{pinRef.current=pin;changeRef.current=onChange;centerRef.current=center},[pin,onChange,center])

  useEffect(()=>{
    if(!node.current)return
    const element=node.current
    const initial=pinRef.current?[pinRef.current.latitude,pinRef.current.longitude] as [number,number]:centerRef.current
    const instance=L.map(element,{zoomControl:!readOnly,scrollWheelZoom:!readOnly}).setView(initial,pinRef.current?16:12)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      crossOrigin:true,
    }).addTo(instance)
    map.current=instance
    if(pinRef.current)marker.current=L.circleMarker(initial,{radius:9,color:'#fff',weight:3,fillColor:'#ed8c11',fillOpacity:1}).addTo(instance)
    if(!readOnly)instance.on('click',event=>{
      const point=event as L.LeafletMouseEvent
      changeRef.current?.({latitude:point.latlng.lat,longitude:point.latlng.lng,label:pinRef.current?.label??''})
    })
    const onKeyDown=(event:KeyboardEvent)=>{
      if(readOnly||(event.key!=='Enter'&&event.key!==' '))return
      event.preventDefault()
      const point=instance.getCenter()
      changeRef.current?.({latitude:point.lat,longitude:point.lng,label:pinRef.current?.label??''})
    }
    element.addEventListener('keydown',onKeyDown)
    return ()=>{element.removeEventListener('keydown',onKeyDown);instance.off();instance.remove();map.current=null;marker.current=null}
  },[readOnly])

  useEffect(()=>{
    if(pin){
      const point:L.LatLngExpression=[pin.latitude,pin.longitude]
      if(marker.current)marker.current.setLatLng(point)
      else if(map.current)marker.current=L.circleMarker(point,{radius:9,color:'#fff',weight:3,fillColor:'#ed8c11',fillOpacity:1}).addTo(map.current)
      if(map.current&&readOnly)map.current.setView(point,16)
    }else if(marker.current){marker.current.remove();marker.current=null}
  },[pin,readOnly])

  const centerLatitude=center[0]
  const centerLongitude=center[1]
  const pinActive=Boolean(pin)
  useEffect(()=>{if(map.current&&!pinActive)map.current.setView([centerLatitude,centerLongitude],12)},[centerLatitude,centerLongitude,pinActive])

  return <div className={'location-map'+(readOnly?' location-map-readonly':'')} style={{height}} ref={node} tabIndex={readOnly?-1:0}
    aria-label={readOnly?'Map showing the place attached to this question':'Map. Click or tap to place a pin, or focus the map and press Enter to pin its centre.'} role="application"/>
}

export function PublicPlacePin({location,city}:{location:PostLocation;city:string}){
  return <section className="public-place-pin" aria-label="Post location">
    <div className="public-place-pin-heading"><b>{location.label||'Pinned place'}</b><a target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${location.latitude}&mlon=${location.longitude}#map=16/${location.latitude}/${location.longitude}`}>Open map</a></div>
    <LocationPicker center={cityCenter(city)} pin={location} readOnly height={220}/>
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
      <LocationPicker center={center} pin={value} onChange={onChange}/>
      <p className="post-location-hint">Click or tap to pin a spot. Keyboard: focus the map and press Enter to pin its centre.</p>
      {value?<div className="post-location-details">
        <label>Place label, if helpful<input maxLength={120} value={value.label} placeholder="Near the station, park entrance…"
          onChange={event=>onChange({...value,label:event.target.value})}/></label>
        <button type="button" className="button button-outline" onClick={()=>onChange(null)}><X size={16}/> Remove pin</button>
      </div>:null}
    </>}
  </section>
}
