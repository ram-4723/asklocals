import { QueryClient, useQuery } from '@tanstack/react-query'
import type { Person, Question, Report, FeedFilters, FriendRequest, LocalGroup } from '../types'
import { ago } from './time'

export const queryClient = new QueryClient()
export interface Place {slug:string;name:string;city:string}
export interface State {
  following: string[]
  residents: Record<string,number>
  places: Place[]
  guestName: string | null
  home: string
  user: Person | null
  moderator: boolean
  people: Person[]
  questions: Question[]
  votes: Record<string, number>
  bookmarks: string[]
  reports: Report[]
  readNotifications: string[]
  friends: Person[]
  friendRequests: FriendRequest[]
  sentFriendRequests: string[]
  groups: LocalGroup[]
}

async function request<T>(path: string, body?: unknown, method?: 'POST'|'PUT'|'DELETE'): Promise<T> {
  const response = await fetch('/api/' + path, method === undefined ? {cache:'no-store', credentials:'same-origin'} : {
    method,
    headers: body instanceof FormData ? {'X-AskLocals':'1'} : { 'Content-Type': 'application/json', 'X-AskLocals': '1' },
    ...(method==='DELETE'?{}:{body: body instanceof FormData ? body : JSON.stringify(body)}),
  })
  const text = await response.text()
  if (!response.ok) {
    let message = response.status === 429 ? 'Too many attempts. Please wait a minute.' : 'Could not save. Try again.'
    try { message = JSON.parse(text).detail || message } catch { /* proxy response */ }
    throw new Error(message)
  }
  return JSON.parse(text || "null") as T
}

export function loadApi<T>(path:string):Promise<T>{return request<T>(path)}

function sendForm<T>(path:string,data:FormData,method:'POST'|'PUT',onProgress?:(value:number)=>void):Promise<T>{
  return new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest()
    xhr.open(method,'/api/'+path)
    xhr.setRequestHeader('X-AskLocals','1')
    xhr.upload.onprogress=event=>{if(event.lengthComputable)onProgress?.(Math.round(event.loaded*100/event.total))}
    xhr.onerror=()=>reject(new Error('Upload failed. Check your connection and try again.'))
    xhr.onload=()=>{
      const text=xhr.responseText
      if(xhr.status<200||xhr.status>=300){
        let message=xhr.status===429?'Too many attempts. Please wait a minute.':'Could not save. Try again.'
        try{message=JSON.parse(text).detail||message}catch{/* proxy response */}
        reject(new Error(message));return
      }
      void Promise.all([
        queryClient.invalidateQueries({queryKey:['community']}),
        queryClient.invalidateQueries({queryKey:['profile']})
      ]).then(()=>resolve(JSON.parse(text||'null') as T)).catch(reject)
    }
    xhr.send(data)
  })
}

export function useCommunity() {
  return useQuery({ queryKey: ['community'], queryFn: () => request<State>('state'),
    refetchInterval: 15000, staleTime: 8000, retry: 1 })
}

export async function save<T = void>(path: string, body: unknown = {}): Promise<T> {
  const result = await request<T>(path, body, 'POST')
  if(path === 'auth/logout') {
    queryClient.removeQueries({queryKey:['profile']})
    await queryClient.resetQueries({ queryKey: ['community'] })
  } else {
    await queryClient.invalidateQueries({ queryKey: ['community'] })
  }
  if(path==='auth/home'||path==='auth/login'||path==='auth/register'){
    await queryClient.invalidateQueries({queryKey:['profile']})
  }
  return result
}

export async function update<T = void>(path:string,body:unknown):Promise<T>{
  const result=await request<T>(path,body,'PUT')
  await queryClient.invalidateQueries({queryKey:['community']})
  await queryClient.invalidateQueries({queryKey:['profile']})
  return result
}

export function uploadProfileImage(slot:'avatar'|'cover',file:File,onProgress:(value:number)=>void):Promise<void>{
  const data=new FormData()
  data.append('file',file)
  return sendForm<void>('profile/media/'+slot,data,'POST',onProgress).then(()=>undefined)
}

export async function removeProfileImage(slot:'avatar'|'cover'):Promise<void>{
  await request<void>('profile/media/'+slot,undefined,'DELETE')
  await queryClient.invalidateQueries({queryKey:['community']})
  await queryClient.invalidateQueries({queryKey:['profile']})
}

export function notifyError(message:string) {
  window.dispatchEvent(new CustomEvent('asklocals:error',{detail:message}))
}

export function action(path: string, body = {}) {
  return save(path, body).then(() => true).catch((error: Error) => {
    notifyError(error.message)
    return false
  })
}

export function groupNotices(group:LocalGroup,uid?:string) {
  return [group.lastChat,group.lastPost].flatMap(item=>{
    if(!uid||!item||item.authorId===uid)return []
    const chat=item.kind==='chat'
    return [{
      id:'group-'+item.id, kind:'group', color:'green', title:group.name, time:ago(item.createdAt),
      detail:chat?'New chat message':item.kind==='comment'?'New comment on a group post':'New group post',
      to:'/groups/'+group.id+(chat?'':'?tab=posts&post='+item.entryId),
      createdAt:item.createdAt
    }]
  }).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))
}

export function notifications(state: Pick<State,'user'|'questions'> & Partial<Pick<State,'groups'>>) {
  const uid = state.user?.id
  const replies=state.questions.flatMap(q => q.answers.flatMap(a => {
    const items = []
    if (q.author.id === uid && a.author.id !== uid)
      items.push({ id: a.id, kind: 'answer', title: a.author.displayName + ' answered your question', detail: q.title, time: ago(a.createdAt), to:'/q/'+q.id, createdAt:a.createdAt, color: 'coral' })
    if (a.accepted && a.author.id === uid)
      items.push({ id: 'accepted-' + a.id, kind: 'helpful', title: 'Your answer was accepted', detail: q.title, time: 'Accepted', to:'/q/'+q.id, createdAt:a.createdAt, color: 'green' })
    return items
  }))
  const groups=state.groups?.flatMap(group=>groupNotices(group,uid))??[]
  return [...replies,...groups].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))
}

export function filterQuestions(questions: Question[], filters: FeedFilters = {}): Question[] {
  let items = questions.filter(item => item.status !== 'HIDDEN')
  if (filters.placeSlug) items = items.filter(item => item.placeSlug === filters.placeSlug)
  if (filters.tag) items = items.filter(item => item.tags.includes(filters.tag!))
  if (filters.query?.trim()) {
    const tokens = filters.query.toLowerCase().trim().split(/\s+/)
    items = items.filter(item => {
      const text = [item.title,item.body,...item.tags,item.placeName].join(' ').toLowerCase()
      return tokens.every(token => text.includes(token))
    })
  }
  if (filters.sort === 'top') return items.sort((a,b) => b.score - a.score)
  if (filters.sort === 'unanswered') items = items.filter(item => !item.answers.length)
  return items.sort((a,b) => filters.sort === 'oldest'
    ? Date.parse(a.createdAt) - Date.parse(b.createdAt)
    : Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

export function publish<T = void>(path:string, post:object, files:File[]) {
  if (!files.length) return save<T>(path,post)
  const data = new FormData()
  data.append('post',new Blob([JSON.stringify(post)],{type:'application/json'}))
  files.forEach(file=>data.append('files',file))
  return sendForm<T>(path,data,'POST')
}

export function publishWithProgress<T = void>(path:string,post:object,files:File[],onProgress:(value:number)=>void){
  if(!files.length)return save<T>(path,post)
  const data=new FormData()
  data.append('post',new Blob([JSON.stringify(post)],{type:'application/json'}))
  files.forEach(file=>data.append('files',file))
  return sendForm<T>(path,data,'POST',onProgress)
}

export function editQuestion<T = void>(id:string,post:object,files:File[],onProgress:(value:number)=>void){
  if(!files.length)return update<T>('questions/'+id,post)
  const data=new FormData()
  data.append('post',new Blob([JSON.stringify(post)],{type:'application/json'}))
  files.forEach(file=>data.append('files',file))
  return sendForm<T>('questions/'+id,data,'PUT',onProgress)
}

export async function remove(path:string):Promise<void>{
  await request<void>(path,undefined,'DELETE')
  await queryClient.invalidateQueries({queryKey:['community']})
  await queryClient.invalidateQueries({queryKey:['profile']})
}

export function questionsForFeed(sorted:Question[], places:Place[], home:string, tab:string, following:string[], nearby=false, area='') {
  if(nearby) {
    const city=places.find(p=>p.slug===home)?.city
    const nearbySlugs=new Set(places.filter(p=>p.city===city&&p.slug!==home).map(p=>p.slug))
    return sorted.filter(q=>nearbySlugs.has(q.placeSlug)&&(!area||q.placeSlug===area))
  }
  if(tab==='primary') return sorted.filter(q=>q.placeSlug===home)
  if(tab==='unanswered') return sorted.filter(q=>!q.answers.length)
  if(tab==='following') return followed(sorted,following)
  return sorted
}

export const MAX_TITLE = 200

export function cityFirst(places: Place[], home:string) {
  const city = places.find(p=>p.slug===home)?.city
  return [...places.filter(p=>p.city===city), ...places.filter(p=>p.city!==city)]
}

export function neighbours(places: Place[], home:Place) {
  const close:Record<string,string[]>={
    'kopar-khairane':['vashi','sanpada','airoli'],
    vashi:['sanpada','nerul','kopar-khairane'],
    nerul:['sanpada','belapur','vashi'],
    sanpada:['vashi','nerul','kopar-khairane'],
    airoli:['kopar-khairane','vashi','sanpada'],
    belapur:['nerul','kharghar','sanpada'],
    kharghar:['belapur','nerul','sanpada'],
  }
  const order=close[home.slug]??[]
  const rank=(p:Place)=>order.includes(p.slug)?order.indexOf(p.slug):order.length
  return places.filter(p=>p.city===home.city&&p.slug!==home.slug).sort((a,b)=>rank(a)-rank(b))
}

export function followed(questions:Question[], following:string[]){
  const keys=new Set(following)
  return questions.filter(q=>keys.has('place:'+q.placeSlug)||keys.has('person:'+q.author.id))
}
