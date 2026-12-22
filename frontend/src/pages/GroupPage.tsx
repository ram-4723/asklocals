import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowUp, Crown, LoaderCircle, MessageCircle, Plus, Settings, ShieldCheck, Trash2, Users } from 'lucide-react'
import { Avatar } from '../components/QuestionCard'
import { MediaGallery, Picker } from '../components/Media'
import { useAuth } from '../lib/auth-context'
import { ago } from '../lib/time'
import { action, loadApi, publish, queryClient, remove, save, useCommunity } from '../lib/community'
import type { GroupEntry } from '../types'
import '../components/group.css'

type Page={entries:GroupEntry[];more:boolean}

export default function GroupPage(){
  const {id=''}=useParams()
  const navigate=useNavigate()
  const [params,setParams]=useSearchParams()
  const {data:state}=useCommunity()
  const {user,openSignIn}=useAuth()
  const group=state?.groups.find(item=>item.id===id)
  const [body,setBody]=useState('')
  const [files,setFiles]=useState<File[]>([])
  const [uploading,setUploading]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const channel=params.get('tab')==='posts'?'posts':'chat'
  const roomKey=id+':'+channel
  const [older,setOlder]=useState<{key:string;entries:GroupEntry[];more:boolean|null}>({key:'',entries:[],more:null})
  const earlier=older.key===roomKey?older.entries:[]
  const [olderBusy,setOlderBusy]=useState(false)
  const [manage,setManage]=useState(false)
  const [addId,setAddId]=useState('')
  const stream=useRef<HTMLDivElement>(null)
  const observed=useRef('')
  const feed=useQuery({
    queryKey:['group-room',id,channel],
    queryFn:()=>loadApi<Page>('groups/'+id+'/'+channel),
    enabled:Boolean(id&&user&&group),
    refetchInterval:channel==='chat'?8000:15000,
    retry:false
  })
  const entries=[...earlier,...(feed.data?.entries??[])].sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt))
  const canLoadOlder=older.key===roomKey&&older.more!==null?older.more:Boolean(feed.data?.more)
  const canAdmin=Boolean(user&&group&&user.id===group.ownerId)
  const friends=(state?.friends??[]).filter(person=>!group?.members.some(member=>member.id===person.id))
  const noticeIds=group&&user?[group.lastChat,group.lastPost]
    .filter(item=>item&&item.authorId!==user.id)
    .map(item=>'group-'+item!.id).filter(item=>!state!.readNotifications.includes(item)):[]
  const noticeKey=noticeIds.join('|')
  const target=params.get('post')


  useEffect(()=>{
    if(noticeKey)action('read',{ids:noticeKey.split('|'),read:true})
  },[noticeKey])
  useEffect(()=>{
    const last=entries.at(-1)
    if(!last||last.id===observed.current)return
    const el=stream.current
    const nearBottom=!el||el.scrollHeight-el.scrollTop-el.clientHeight<180
    observed.current=last.id
    if(nearBottom)requestAnimationFrame(()=>stream.current?.scrollTo({top:stream.current.scrollHeight,behavior:'smooth'}))
  },[entries])
  useEffect(()=>{
    if(!target)return
    const element=Array.from(document.querySelectorAll<HTMLElement>('[data-entry]')).find(item=>item.dataset.entry===target)
    element?.scrollIntoView({block:'center',behavior:'smooth'})
  },[target,entries])

  async function refresh(){
    await Promise.all([
      queryClient.invalidateQueries({queryKey:['group-room',id]}),
      queryClient.invalidateQueries({queryKey:['community']})
    ])
  }
  async function send(event:FormEvent){
    event.preventDefault()
    if(busy||uploading||(!body.trim()&&!files.length))return
    setBusy(true);setError('')
    try{
      const path='groups/'+id+'/'+channel
      if(files.length)await publish<GroupEntry>(path,{body:body.trim()},files)
      else await save<GroupEntry>(path,{body:body.trim()})
      setBody('');setFiles([])
      await refresh()
      if(channel==='posts')setParams({tab:'posts'})
    }catch(err){setError((err as Error).message)}
    finally{setBusy(false)}
  }
  async function addMember(event:FormEvent){
    event.preventDefault()
    if(!addId)return
    setBusy(true);setError('')
    try{await save('groups/'+id+'/members/'+addId+'/add');setAddId('');setManage(false);await refresh()}
    catch(err){setError((err as Error).message)}
    finally{setBusy(false)}
  }
  async function memberAction(memberId:string,verb:'remove'|'transfer'){
    const member=group?.members.find(item=>item.id===memberId)
    if(verb==='remove'&&!window.confirm('Remove '+(member?.displayName??'this friend')+' from the group?'))return
    setBusy(true);setError('')
    try{await save('groups/'+id+'/members/'+memberId+'/'+verb);await refresh()}
    catch(err){setError((err as Error).message)}
    finally{setBusy(false)}
  }
  async function leave(){
    if(!group||!user)return
    if(group.ownerId===user.id){setError('Choose another admin before leaving this group.');return}
    if(!window.confirm('Leave '+group.name+'?'))return
    setBusy(true)
    try{await save('groups/'+id+'/members/'+user.id+'/remove');navigate('/friends')}
    catch(err){setError((err as Error).message)}
    finally{setBusy(false)}
  }
  async function deleteGroup(){
    if(!group||!window.confirm('Delete '+group.name+' and its private messages and posts for all members?'))return
    setBusy(true);setError('')
    try{await remove('groups/'+id);navigate('/friends')}
    catch(err){setError((err as Error).message)}
    finally{setBusy(false)}
  }
  async function loadOlder(){
    const cursor=entries[0]?.id
    if(!cursor||olderBusy)return
    setOlderBusy(true)
    try{
      const page=await loadApi<Page>('groups/'+id+'/'+channel+'?before='+encodeURIComponent(cursor))
      setOlder({key:roomKey,entries:[...page.entries,...earlier],more:page.more})
    }catch(err){setError((err as Error).message)}
    finally{setOlderBusy(false)}
  }

  if(!state||!user)return <div className="group-room page-enter"><Link className="button button-outline" to="/friends"><ArrowLeft size={18}/> Friends &amp; groups</Link><section className="group-error"><Users size={28}/><h1>Private group chat</h1><p>Sign in to open a group shared with you.</p><button className="button primary-button" onClick={openSignIn}>Sign in</button></section></div>
  if(!group)return <div className="group-room page-enter"><Link className="button button-outline" to="/friends"><ArrowLeft size={18}/> Friends &amp; groups</Link><section className="group-error"><ShieldCheck size={30}/><h1>Group unavailable</h1><p>This group may have been removed, or your membership may have ended.</p><Link className="button primary-button" to="/friends">Return to your groups</Link></section></div>

  const member=(personId:string)=>group.members.find(item=>item.id===personId)
  return <main className="group-room page-enter">
    <Link className="group-back" to="/friends"><ArrowLeft size={19}/> Friends &amp; groups</Link>
    <header className="room-header">
      <span className="room-mark"><Users size={24}/></span>
      <div className="room-name"><h1>{group.name}</h1>{group.description&&<p>{group.description}</p>}
        <span>{group.members.length} {group.members.length===1?'member':'members'} · Private group</span></div>
      <div className="room-avatars" aria-label={group.members.map(m=>m.displayName).join(', ')}>
        {group.members.slice(0,5).map(person=><Avatar key={person.id} initials={person.initials} color={person.avatarColor} imageUrl={person.avatarUrl}/>)}
      </div>
      <button className="button button-outline room-manage-button" onClick={()=>setManage(value=>!value)} aria-expanded={manage}><Settings size={18}/>{manage?'Close':'Members'}</button>
    </header>
    {manage&&<section className="room-members" aria-label="Manage group members">
      <div className="room-section-heading"><div><span className="eyebrow">{canAdmin?'GROUP ADMIN':'GROUP MEMBERS'}</span><h2>People in this group</h2></div></div>
      <div className="room-member-list">{group.members.map(person=><article className="room-member" key={person.id}>
        <Avatar initials={person.initials} color={person.avatarColor} imageUrl={person.avatarUrl}/>
        <div><Link to={'/people/'+person.username}>{person.displayName}</Link>{person.id===group.ownerId&&<small><Crown size={14}/> Admin</small>}</div>
        {canAdmin&&person.id!==user.id&&<><button disabled={busy} className="button button-outline" onClick={()=>void memberAction(person.id,'transfer')}>Make admin</button><button disabled={busy} className="button button-outline" onClick={()=>void memberAction(person.id,'remove')}>Remove</button></>}
      </article>)}</div>
      {canAdmin&&friends.length>0&&<form className="room-add-member" onSubmit={addMember}><label>Add a friend<select value={addId} onChange={e=>setAddId(e.target.value)}><option value="">Choose a friend</option>{friends.map(person=><option key={person.id} value={person.id}>{person.displayName}</option>)}</select></label><button className="button primary-button" disabled={busy||!addId}><Plus size={18}/>Add</button></form>}
      <div className="room-administration">
        {canAdmin?<><button className="button button-outline" disabled={busy||group.members.length<2} onClick={()=>void memberAction(group.members.find(m=>m.id!==user.id)!.id,'transfer')}>Transfer admin</button>
          <button className="button danger-button" disabled={busy} onClick={()=>void deleteGroup()}><Trash2 size={17}/>Delete group</button></>:
          <button className="button button-outline" disabled={busy} onClick={()=>void leave()}>Leave group</button>}
      </div>
    </section>}
    {error&&<p role="alert" className="form-error room-error">{error}</p>}
    <nav className="room-tabs" aria-label="Group activities">
      <button aria-pressed={channel==='chat'} onClick={()=>setParams({tab:'chat'})}><MessageCircle size={19}/>Group chat {channel==='chat'&&<span>{group.members.length}</span>}</button>
      <button aria-pressed={channel==='posts'} onClick={()=>setParams({tab:'posts'})}><Users size={19}/>Posts &amp; comments {channel==='posts'&&<span>{group.lastPost?'Active':'New'}</span>}</button>
    </nav>
    <section className={'room-conversation '+(channel==='chat'?'is-chat':'is-posts')} aria-label={channel==='chat'?group.name+' chat':'Group posts'}>
      {feed.isPending?<div className="room-loading"><LoaderCircle className="spin" size={25}/>Loading private group…</div>:
       feed.isError?<div className="room-loading"><ShieldCheck size={26}/><h2>Cannot open this group</h2><p>{(feed.error as Error).message}</p><button className="button button-outline" onClick={()=>void feed.refetch()}>Try again</button></div>:
       <>
        {canLoadOlder&&<button className="room-earlier" onClick={()=>void loadOlder()} disabled={olderBusy}>{olderBusy?<LoaderCircle className="spin"/>:'Load earlier '+(channel==='chat'?'messages':'posts')}</button>}
        {channel==='chat'?<div className="chat-stream" ref={stream} key={id}>
          {entries.length?entries.map(item=><article className={'chat-message '+(item.authorId===user.id?'own-message':'')} data-entry={item.id} key={item.id}>
            {item.authorId!==user.id&&<Avatar initials={member(item.authorId)?.initials??'?'} color={member(item.authorId)?.avatarColor??'teal'} imageUrl={member(item.authorId)?.avatarUrl}/>}
            <div className="message-bubble"><div className="message-heading">{member(item.authorId)?.displayName??'Group member'}<time>{ago(item.createdAt)}</time></div>
              {item.body&&<p>{item.body}</p>}{item.media.length>0&&<MediaGallery questionId={item.id} groupId={id} items={item.media}/>}
            </div>
          </article>):<div className="room-empty"><MessageCircle size={30}/><h2>Start the conversation</h2><p>Only members of {group.name} can read and send chat messages.</p></div>}
        </div>:<div className="group-post-list" ref={stream} key={id+'-posts'}>
          {entries.length?entries.map(item=><article className="group-post" data-entry={item.id} key={item.id}>
            <div className="group-post-author"><Avatar initials={member(item.authorId)?.initials??'?'} color={member(item.authorId)?.avatarColor??'teal'} imageUrl={member(item.authorId)?.avatarUrl}/><div><b>{member(item.authorId)?.displayName??'Group member'}</b><time>{ago(item.createdAt)}</time></div></div>
            {item.body&&<p className="group-post-body">{item.body}</p>}{item.media.length>0&&<MediaGallery questionId={item.id} groupId={id} items={item.media}/>}
            <section className="group-comments" aria-label="Post comments"><h3><MessageCircle size={18}/>{item.comments.length} {item.comments.length===1?'comment':'comments'}</h3>
              {item.comments.map(comment=><p className="group-comment" key={comment.id}><b>{member(comment.authorId)?.displayName??'Group member'}</b><span>{comment.body}</span><time>{ago(comment.createdAt)}</time></p>)}
              <CommentBox groupId={id} postId={item.id} onDone={()=>void refresh()}/>
            </section>
          </article>):<div className="room-empty"><Users size={30}/><h2>Keep your plans in one place</h2><p>Share updates, recommendations and photos with your group.</p></div>}
        </div>}
       </>}
    </section>
    <form className="room-composer" onSubmit={send}>
      <label className="room-compose-label" htmlFor="group-message">{channel==='chat'?'Write a group message':'Share a group post'}</label>
      <textarea id="group-message" value={body} rows={2} maxLength={10000} disabled={busy} onChange={e=>setBody(e.target.value)}
        onKeyDown={e=>{if(channel==='chat'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();e.currentTarget.form?.requestSubmit()}}}
        placeholder={channel==='chat'?'Message everyone in '+group.name+'…':'Share a plan, recommendation or update…'}/>
      <Picker privateGroup files={files} change={setFiles} disabled={busy} onBusy={setUploading}/>
      {error&&<p role="alert" className="form-error">{error}</p>}
      <div className="room-compose-footer"><small>Private to the {group.members.length} people in this group</small><button className="button primary-button" disabled={busy||uploading||(!body.trim()&&!files.length)}>{busy?<><LoaderCircle className="spin" size={17}/>Sending</>:<><ArrowUp size={18}/>{channel==='chat'?'Send message':'Publish post'}</>}</button></div>
    </form>
    {busy&&<span role="status" className="sr-only">Saving your group activity</span>}
  </main>
}

function CommentBox({groupId,postId,onDone}:{groupId:string;postId:string;onDone:()=>void}){
  const [body,setBody]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function submit(event:FormEvent){
    event.preventDefault()
    if(!body.trim()||busy)return
    setBusy(true);setError('')
    try{await save('groups/'+groupId+'/posts/'+postId+'/comments',{body:body.trim()});setBody('');onDone()}
    catch(err){setError((err as Error).message)}
    finally{setBusy(false)}
  }
  return <form className="room-comment-form" onSubmit={submit}><label className="sr-only" htmlFor={'comment-'+postId}>Add a group post comment</label><input id={'comment-'+postId} value={body} onChange={e=>setBody(e.target.value)} maxLength={2000} placeholder="Add a comment…"/><button className="button button-outline" disabled={busy||!body.trim()}><MessageCircle size={16}/>{busy?'Posting…':'Comment'}</button>{error&&<span role="alert">{error}</span>}</form>
}
