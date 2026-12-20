import { compress } from '../lib/compress'
import { useEffect, useRef, useState } from 'react'
import { Images, X } from 'lucide-react'
import type { Attachment } from '../types'
import './media.css'

const formats = ['image/jpeg','image/png','video/mp4','video/webm']
const MB = 1024 * 1024

export function MediaGallery({questionId, items = []}: {questionId:string; items?:Attachment[]}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [selected,setSelected] = useState('')
  if (!items.length) return null
  return <div className="post-media">
    {items.map((item,index) => {
      const src = '/api/media/'+questionId+'/'+item.id
      return item.type.startsWith('video/') ?
        <video key={item.id} controls playsInline preload="metadata" src={src} aria-label={'Video '+(index+1)}/> :
        <button key={item.id} type="button" aria-label={'Enlarge photo '+(index+1)}
          onClick={()=>{setSelected(src); dialog.current?.showModal()}}>
          <img src={src} loading="lazy" alt={'Attached photo '+(index+1)}/>
        </button>
    })}
    <dialog ref={dialog} className="photo-viewer" aria-label="Enlarged photo" onClick={()=>dialog.current?.close()}>
      <button type="button" aria-label="Close photo"><X/></button>
      {selected && <img alt="Enlarged attachment" src={selected}/>}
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

export function Picker({files,change,disabled=false,onBusy}: {files:File[];onBusy?:(busy:boolean)=>void;change?:(list:File[])=>void;disabled?:boolean}) {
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
      <small>Attachments are public. Remove location metadata and private details before sharing.</small>
    </>}
  </div>
}
