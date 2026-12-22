import { compress } from '../lib/compress'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Expand, Images, X } from 'lucide-react'
import type { Attachment } from '../types'
import './media.css'

const formats = ['image/jpeg','image/png','video/mp4','video/webm']
const MB = 1024 * 1024

type GalleryProps = {questionId:string; items?:Attachment[]; groupId?:string}

export function MediaGallery({questionId,items=[],groupId}:GalleryProps) {
  if(!items.length) return null
  return <Gallery key={items.map(item=>item.id).join(':')} base={groupId?'/api/groups/'+groupId+'/media/'+questionId:'/api/media/'+questionId} items={items}/>
}

function Gallery({base,items}:{base:string;items:Attachment[]}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const inline=useRef<HTMLDivElement>(null)
  const viewer=useRef<HTMLDivElement>(null)
  const [index,setIndex]=useState(0)
  const [expanded,setExpanded]=useState(false)
  const multiple=items.length>1

  // Keep both views on the same attachment, including after rotation.
  const alignTrack=useEffectEvent((track:HTMLDivElement)=>{
    track.scrollTo({left:track.clientWidth*index,behavior:'instant'})
  })
  useLayoutEffect(()=>{
    const track=expanded?viewer.current:inline.current
    if(!track)return
    if(expanded)dialog.current?.querySelector<HTMLButtonElement>('.gallery-expand')?.focus()
    const align=()=>alignTrack(track)
    align()
    const resize=new ResizeObserver(align)
    resize.observe(track)
    return ()=>resize.disconnect()
  },[expanded,items.length])

  function move(to:number){
    const track=expanded?viewer.current:inline.current
    if(!track || to<0 || to>=items.length)return
    track.scrollTo({left:to*track.clientWidth,behavior:'auto'})
  }

  function enlarge(){
    dialog.current?.showModal()
    setExpanded(true)
  }

  function carousel(full:boolean){
    return <div className="gallery" role="group" aria-roledescription="carousel" aria-label="Photos and videos"
      onKeyDown={event=>{
        if(event.target instanceof HTMLVideoElement)return
        if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return
        event.preventDefault()
        move(index+(event.key==='ArrowLeft'?-1:1))
      }}>
      <div className="gallery-track" ref={full?viewer:inline}
        onScroll={event=>{
          const track=event.currentTarget
          if(full!==expanded || !track.clientWidth)return
          const next=Math.round(track.scrollLeft/track.clientWidth)
          setIndex(Math.min(items.length-1,Math.max(0,next)))
        }}>
        {items.map((item,i)=>{
          const src=base+'/'+item.id
          const photo=<img src={src} alt={'Photo '+(i+1)+' of '+items.length} loading={full?'eager':'lazy'} draggable={false}/>
          return <div key={item.id} className="gallery-slide" inert={i!==index}>
            {item.type.startsWith('video/')
              ? i===index && full===expanded && <video controls playsInline preload="metadata" src={src} aria-label={'Video '+(i+1)+' of '+items.length}/>
              : full ? photo : <button type="button" className="gallery-photo" onClick={enlarge} aria-label={'Enlarge photo '+(i+1)}>{photo}</button>}
          </div>
        })}
      </div>
      <button type="button" className="gallery-expand" aria-label={full?'Close viewer':'Expand media'}
        onClick={full?()=>dialog.current?.close():enlarge}>{full?<X size={21}/>:<Expand size={19}/>}</button>
      {multiple && <div className="gallery-controls">
        <button type="button" aria-label="Previous attachment" aria-disabled={index===0} onClick={()=>move(index-1)}><ChevronLeft/></button>
        <div className="gallery-dots" aria-hidden="true">{items.map((item,i)=><span key={item.id} className={i===index?'active':''}/>)}</div>
        <span className="gallery-count" aria-live="polite" aria-atomic="true">{index+1} / {items.length}</span>
        <button type="button" aria-label="Next attachment" aria-disabled={index===items.length-1} onClick={()=>move(index+1)}><ChevronRight/></button>
      </div>}
    </div>
  }

  return <div className="post-gallery">
    {carousel(false)}
    <dialog ref={dialog} className="media-viewer" aria-label="Media viewer"
      onClose={()=>setExpanded(false)} onClick={event=>{if(event.target===event.currentTarget)dialog.current?.close()}}>
      {expanded&&carousel(true)}
    </dialog>
  </div>
}

function Preview({file}:{file:File}) {
  const video=useRef<HTMLVideoElement>(null)
  const image=useRef<HTMLImageElement>(null)
  useEffect(()=>{
    const src=URL.createObjectURL(file)
    const element=video.current ?? image.current
    if(element) element.src=src
    return ()=>URL.revokeObjectURL(src)
  },[file])

  return file.type.startsWith('video/') ? <video controls playsInline preload="metadata" ref={video}/> : <img ref={image} alt={file.name}/>
}

export function Picker({files,change,disabled=false,onBusy,privateGroup=false}: {privateGroup?:boolean;files:File[];onBusy?:(busy:boolean)=>void;change?:(list:File[])=>void;disabled?:boolean}) {
  const input=useRef<HTMLInputElement>(null)
  const [error,setError]=useState('')
  const [status,setStatus]=useState('')
  const job=useRef<AbortController | null>(null)
  const [sizes]=useState(()=>new WeakMap<File,number>())
  useEffect(()=>()=>job.current?.abort(),[])
  async function add(batch:File[]) {
    if(!batch.length || job.current || disabled) return
    if(files.length+batch.length>4) return setError('Choose up to four attachments.')
    if(batch.some(f=>!formats.includes(f.type)||!f.size)) return setError('Choose a non-empty JPEG, PNG, MP4 or WebM file.')
    if(batch.some(f=>f.size>(f.type.startsWith('video/')?150:25)*MB)) return setError('Choose source photos up to 25 MB and videos up to 150 MB.')
    const controller=new AbortController()
    job.current=controller
    onBusy?.(true)
    setError('')
    const next=[...files]
    try {
      for(const [i,original] of batch.entries()){
        const label='Optimizing file '+(i+1)+' of '+batch.length
        setStatus(label+'…')
        const file=await compress(original,n=>setStatus(label+' · '+n+'%'),controller.signal)
        if(controller.signal.aborted) return
        if(file.size>(file.type.startsWith('video/')?50:10)*MB) return setError('Still too large after optimization. Use a smaller photo or trim the video.')
        sizes.set(file,original.size)
        next.push(file)
      }
      if(next.reduce((sum,f)=>sum+f.size,0)>60*MB) return setError('Choose up to 60 MB in total after compression.')
      change?.(next)
    } finally {
      job.current=null
      setStatus('')
      onBusy?.(false)
    }
  }
  function summary(file:File){
    const before=sizes.get(file) ?? file.size
    const size=(file.size/MB).toFixed(2)+' MB'
    return before>file.size ? size+' · '+Math.round(100*(1-file.size/before))+'% smaller' : size+' · Original'
  }
  return <div className="media-picker">
    {change && <>
      <input ref={input} hidden type="file" aria-label="Photos and videos" multiple accept={formats.join(',')}
        onChange={e=>{add(Array.from(e.target.files??[]));e.target.value=''}}/>
      <button type="button" className="button button-outline" disabled={disabled||!!status||files.length>=4} onClick={()=>input.current?.click()}>
        <Images size={17}/> Add photos or videos {files.length>0 && '('+files.length+'/4)'}
      </button>
      {status && <div role="status">{status} <button type="button" className="text-button" onClick={()=>job.current?.abort()}>Cancel</button></div>}
      <small>Auto-compression is on. Up to 4 files · JPEG or PNG up to 10 MB each · MP4 or WebM up to 50 MB each · 60 MB total after compression</small>
      {error && <p role="alert" className="form-error">{error}</p>}
    </>}
    {files.length>0 && <>
      <div className="post-media">{files.map((file,i)=><div className="preview-tile" key={file.name+i}>
        <Preview file={file}/>{change && <small style={{paddingBottom:8}}>{summary(file)}</small>}
        {change && <button type="button" disabled={disabled||!!status} aria-label={'Remove '+file.name}
          onClick={()=>{setError('');change(files.filter((_,j)=>j!==i))}}><X size={16}/></button>}
      </div>)}</div>
      <small>{privateGroup?'Group members can see these files.':'Attachments are public.'} Remove location metadata and private details before sharing.</small>
    </>}
  </div>
}
