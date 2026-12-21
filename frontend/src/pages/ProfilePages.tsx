import { useEffect, useState, type KeyboardEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { ArrowLeft, ArrowRight, BadgeCheck, Camera, Check, CircleHelp, Heart, Languages, Link2, MapPin, MessageCircle, Pencil, Plus, ShieldCheck, Sparkles, Trash2, Users, X } from 'lucide-react'
import { Avatar, Follow, QuestionCard } from '../components/QuestionCard'
import { FriendButton } from '../components/SocialControls'
import { useAuth } from '../lib/auth-context'
import { ago } from '../lib/time'
import { compress } from '../lib/compress'
import { loadApi, update, uploadProfileImage, removeProfileImage, useCommunity } from '../lib/community'
import type { ProfilePlace, ProfileUpdate, ProfileView, Question } from '../types'
import './profile.css'

const visibilityDefaults={
  coverImage:true,headline:true,bio:true,favouriteFoods:false,favouriteFoodPlaces:false,hobbies:false,
  interests:false,favouriteLocalPlaces:false,languages:false,localKnowledge:false,occupationOrStudy:false,
  websiteAndSocialLinks:false,statistics:true,residentialLocality:false,questions:true,answers:false,
}

const profileSchema=z.object({
  displayName:z.string().trim().min(1,'Enter a display name.').max(50),
  username:z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{2,29}$/,'Use 3–30 letters, numbers, dots, underscores or hyphens.'),
  homeLocationId:z.string().min(1,'Choose a neighbourhood.'),
  headline:z.string().max(100),bio:z.string().max(300),
  favouriteFoods:z.array(z.string().trim().min(1).max(40)).max(12),
  favouriteFoodPlaces:z.array(z.object({name:z.string().trim().min(1).max(80),area:z.string().max(80)})).max(12),
  hobbies:z.array(z.string().trim().min(1).max(40)).max(20),
  interests:z.array(z.string().trim().min(1).max(40)).max(20),
  favouriteLocalPlaces:z.array(z.string().trim().min(1).max(80)).max(20),
  languages:z.array(z.string().trim().min(1).max(40)).max(20),
  localKnowledge:z.array(z.string().trim().min(1).max(60)).max(20),
  occupationOrStudy:z.string().max(80),websiteUrl:z.string().max(300),
  socialLinks:z.record(z.string(),z.string().max(300)),
  visibility:z.record(z.string(),z.boolean()),profilePublic:z.boolean(),
})

const ideas={
  food:['Biryani','South Indian','Pizza','Chinese','Street food'],
  hobbies:['Gaming','Football','Cricket','Reading','Photography','Travelling','Cooking','Music','Cycling','Fitness','Gardening','Drawing'],
  interests:['Technology','Startups','Movies','Sports','Food','Travel','Education','Local events','Art','Nature','Business'],
  places:['Parks','Cafes','Markets','Libraries','Sports grounds'],
  languages:['English','Hindi','Marathi','Tamil','Telugu','Kannada','Gujarati','Bengali'],
  knowledge:['Public transport','Local food','Finding shops','College information','Sports facilities','Local events','Technology help','Moving to the area'],
}

function dateLabel(date:string|null){
  if(!date)return ''
  const time=Date.parse(date)
  return Number.isFinite(time)?new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric'}).format(time):''
}
function profileValues(profile:ProfileView):ProfileUpdate{
  return {
    displayName:profile.displayName,username:profile.username,homeLocationId:profile.homeLocationId,
    headline:profile.headline,bio:profile.bio,favouriteFoods:profile.favouriteFoods,
    favouriteFoodPlaces:profile.favouriteFoodPlaces,hobbies:profile.hobbies,interests:profile.interests,
    favouriteLocalPlaces:profile.favouriteLocalPlaces,languages:profile.languages,localKnowledge:profile.localKnowledge,
    occupationOrStudy:profile.occupationOrStudy,websiteUrl:profile.websiteUrl,socialLinks:profile.socialLinks,
    visibility:{...visibilityDefaults,...profile.visibility},profilePublic:profile.profilePublic,
  }
}

function ChipEditor({label,value,onChange,suggestions,max=20}:{label:string;value:string[];onChange:(items:string[])=>void;suggestions:string[];max?:number}){
  const [draft,setDraft]=useState('')
  function add(text=draft){
    const item=text.trim()
    if(!item||value.some(existing=>existing.toLowerCase()===item.toLowerCase())||value.length>=max)return
    onChange([...value,item]);setDraft('')
  }
  function toggle(item:string){onChange(value.includes(item)?value.filter(valueItem=>valueItem!==item):value.length<max?[...value,item]:value)}
  function keyDown(event:KeyboardEvent<HTMLInputElement>){if(event.key==='Enter'){event.preventDefault();add()}}
  return <fieldset className="profile-chip-editor"><legend>{label}</legend>
    {value.length>0&&<div className="profile-chip-list">{value.map(item=><button type="button" className="profile-chip selected" key={item} onClick={()=>toggle(item)} aria-label={`Remove ${item}`}><span>{item}</span><X size={14}/></button>)}</div>}
    <div className="profile-chip-options">{suggestions.filter(item=>!value.includes(item)).map(item=><button type="button" className="profile-chip" key={item} onClick={()=>toggle(item)}>{item}<Plus size={13}/></button>)}</div>
    <div className="profile-chip-add"><input aria-label={`Add custom ${label.toLowerCase()}`} value={draft} maxLength={80} placeholder={`Add another ${label.toLowerCase()}…`} onChange={event=>setDraft(event.target.value)} onKeyDown={keyDown}/><button type="button" className="button button-outline" disabled={!draft.trim()||value.length>=max} onClick={()=>add()}>Add</button></div>
    <small>{value.length}/{max}</small>
  </fieldset>
}

function PlaceEditor({label,value,onChange}:{label:string;value:ProfilePlace[];onChange:(places:ProfilePlace[])=>void}){
  const [name,setName]=useState('')
  const [area,setArea]=useState('')
  function add(){const clean=name.trim();if(!clean||value.length>=12)return;onChange([...value,{name:clean,area:area.trim()}]);setName('');setArea('')}
  return <fieldset className="profile-place-editor"><legend>{label}</legend>
    {value.length>0&&<div className="profile-place-list">{value.map((place,index)=><div key={`${place.name}-${index}`}><span><b>{place.name}</b>{place.area&&<small>{place.area}</small>}</span><button type="button" aria-label={`Remove ${place.name}`} onClick={()=>onChange(value.filter((_,i)=>i!==index))}><X size={15}/></button></div>)}</div>}
    <div className="profile-place-add"><label>Place<input value={name} maxLength={80} onChange={event=>setName(event.target.value)} placeholder="Cafe, market or restaurant"/></label><label>Locality (optional)<input value={area} maxLength={80} onChange={event=>setArea(event.target.value)} placeholder="Neighbourhood"/></label><button type="button" className="button button-outline" disabled={!name.trim()||value.length>=12} onClick={add}>Add place</button></div>
  </fieldset>
}

function Tags({items}:{items:string[]}){return items.length?<div className="profile-tags">{items.map(item=><span key={item}>{item}</span>)}</div>:<p className="profile-empty-copy">Nothing added yet.</p>}

function AnswersPanel({questions,username}:{questions:Question[];username:string}){
  const answers=questions.flatMap(question=>question.answers.filter(answer=>answer.author.username===username).map(answer=>({answer,question})))
    .sort((a,b)=>Date.parse(b.answer.createdAt)-Date.parse(a.answer.createdAt))
  if(!answers.length)return <div className="profile-empty-panel"><MessageCircle size={24}/><h3>No public answers yet</h3><p>Helpful replies will appear here.</p></div>
  return <div className="profile-answer-list">{answers.map(({answer,question})=><article key={answer.id}><div><span className="eyebrow"><MapPin size={12}/>{question.placeName}</span><Link to={`/q/${question.id}/${question.slug}`}><b>{question.title}</b></Link></div><p>{answer.body}</p><small>{ago(answer.createdAt)} · {answer.score} {answer.score===1?'like':'likes'}{answer.accepted?' · Accepted locally':''}</small><Link className="profile-answer-open" to={`/q/${question.id}/${question.slug}`}>Open conversation <ArrowRight size={14}/></Link></article>)}</div>
}

export function ProfilePage(){
  const {username=''}=useParams()
  const community=useCommunity().data!
  const profileQuery=useQuery({queryKey:['profile',username],queryFn:()=>loadApi<ProfileView>('profile/'+encodeURIComponent(username)),enabled:Boolean(username)})
  const [tab,setTab]=useState<'overview'|'questions'|'answers'|'about'|'badges'>('overview')
  const profile=profileQuery.data
  if(profileQuery.isPending)return <div className="route-loading"><p>Loading profile…</p></div>
  if(profileQuery.isError||!profile)return <div className="empty-state"><img src="/assets/illustrations/empty-location-off.svg" alt=""/><h1>This profile isn’t available.</h1><p>It may be private, or the username may have changed.</p><Link to="/people" className="button primary-button">Meet local people</Link></div>
  const allQuestions=community.questions.filter(question=>question.author.id===profile.id)
  const questions=profile.visibility.questions?allQuestions:[]
  const answersVisible=profile.visibility.answers
  const detailPlace=profile.primaryCommunity||profile.city
  const memberSince=dateLabel(profile.createdAt)
  const tabs:[typeof tab,string][]=[['overview','Overview'],['questions','Questions'],['answers','Answers'],['about','About'],['badges','Badges']]
  const setForYou=profile.statistics
  return <div className="profile-page profile-page-complete page-enter">
    <Link to="/people" className="back-link"><ArrowLeft size={15}/> Local people</Link>
    <section className="profile-hero profile-hero-complete">
      <div className="profile-cover profile-cover-complete">{profile.coverUrl&&<img src={profile.coverUrl} alt=""/>}</div>
      <div className="profile-main profile-main-complete"><Avatar initials={profile.initials} color={profile.avatarColor} size="large" imageUrl={profile.avatarUrl} showInitials={false}/>
        <div className="profile-identity"><span className="eyebrow"><MapPin size={13}/> ASKLOCALS NEIGHBOUR</span><h1>{profile.displayName}{profile.username&&<small>@{profile.username}</small>}</h1>
          <p><MapPin size={15}/>{detailPlace}{profile.city&&profile.primaryCommunity&&profile.city!==profile.primaryCommunity&&<span>, {profile.city}</span>}</p>
          {memberSince&&<small className="profile-member-since">Member since {memberSince}</small>}
          {profile.headline&&<p className="profile-headline">{profile.headline}</p>}
        </div>
        <div className="profile-actions">{profile.owner?<Link className="button primary-button" to="/profile/edit"><Pencil size={16}/> Edit profile</Link>:<><Follow kind="person" id={profile.id} label={profile.displayName}/><FriendButton personId={profile.id} label={profile.displayName}/></>}</div>
      </div>
      {profile.bio&&<p className="profile-bio profile-bio-complete">{profile.bio}</p>}
      {setForYou&&<div className="profile-stats profile-stats-complete"><span><b>{setForYou.questionsAsked}</b><small>Questions</small></span><span><b>{setForYou.answersGiven}</b><small>Answers</small></span><span><b>{setForYou.helpfulVotesReceived}</b><small>Likes</small></span><span><b>{setForYou.acceptedAnswers}</b><small>Accepted</small></span></div>}
    </section>
    <div className="profile-tabs" role="tablist" aria-label="Profile sections">
      {tabs.map(([id,label])=><button role="tab" key={id} id={`profile-tab-${id}`} aria-selected={tab===id} aria-controls="profile-panel" tabIndex={tab===id?0:-1} onClick={()=>setTab(id)}>{label}</button>)}
      {profile.owner&&<Link className="profile-saved-tab" to="/bookmarks"><Heart size={16}/> Saved</Link>}
    </div>
    <section id="profile-panel" className="profile-tab-panel" role="tabpanel" aria-labelledby={`profile-tab-${tab}`}>
      {tab==='overview'&&<div className="profile-overview-grid">
        <article className="profile-info-card profile-local-card"><span className="profile-card-icon"><MapPin size={18}/></span><h2>Neighbourhood</h2><p>{detailPlace}{profile.city&&profile.primaryCommunity&&profile.city!==profile.primaryCommunity?', '+profile.city:''}</p>{profile.owner&&<Link to="/profile/edit">Change your community <ArrowRight size={14}/></Link>}</article>
        {profile.visibility.hobbies&&profile.hobbies.length>0&&<article className="profile-info-card"><span className="profile-card-icon"><Sparkles size={18}/></span><h2>Hobbies</h2><Tags items={profile.hobbies}/></article>}
        {profile.visibility.interests&&profile.interests.length>0&&<article className="profile-info-card"><span className="profile-card-icon"><Heart size={18}/></span><h2>Interests</h2><Tags items={profile.interests}/></article>}
        {profile.visibility.favouriteFoods&&profile.favouriteFoods.length>0&&<article className="profile-info-card"><span className="profile-card-icon"><Heart size={18}/></span><h2>Favourite food</h2><Tags items={profile.favouriteFoods}/></article>}
        {profile.visibility.localKnowledge&&profile.localKnowledge.length>0&&<article className="profile-info-card"><span className="profile-card-icon"><CircleHelp size={18}/></span><h2>Happy to help with</h2><Tags items={profile.localKnowledge}/></article>}
        {profile.visibility.languages&&profile.languages.length>0&&<article className="profile-info-card"><span className="profile-card-icon"><Languages size={18}/></span><h2>Languages</h2><Tags items={profile.languages}/></article>}
        <article className="profile-info-card profile-contributions-card"><span className="profile-card-icon"><MessageCircle size={18}/></span><h2>Recent questions</h2>
          {questions.length?<div className="question-list">{questions.slice(0,2).map(question=><QuestionCard key={question.id} question={question}/>)}</div>:<p className="profile-empty-copy">{profile.visibility.questions?'No public questions yet.':'Questions are hidden on this profile.'}</p>}
          {answersVisible&&<div className="profile-recent-answers"><h3>Recent answers</h3><AnswersPanel questions={community.questions} username={profile.username}/></div>}
        </article>
      </div>}
      {tab==='questions'&&(profile.visibility.questions?<div className="question-list">{questions.length?questions.map(question=><QuestionCard key={question.id} question={question}/>):<div className="profile-empty-panel"><MessageCircle size={24}/><h3>No public questions yet</h3></div>}</div>:<div className="profile-empty-panel"><ShieldCheck size={24}/><h3>Questions are hidden</h3><p>This neighbour has hidden their question list from their profile.</p></div>)}
      {tab==='answers'&&(answersVisible?<AnswersPanel questions={community.questions} username={profile.username}/>:<div className="profile-empty-panel"><ShieldCheck size={24}/><h3>Answers are hidden</h3><p>This neighbour has hidden their answer list from their profile.</p></div>)}
      {tab==='about'&&<div className="profile-about-grid">
        <article className="profile-info-card"><h2>About</h2><p>{profile.bio||'No introduction added yet.'}</p>{profile.headline&&<p className="profile-headline">{profile.headline}</p>}</article>
        {profile.visibility.favouriteFoodPlaces&&<article className="profile-info-card"><h2>Favourite food places</h2>{profile.favouriteFoodPlaces.length?<div className="profile-place-read-list">{profile.favouriteFoodPlaces.map((place,index)=><p key={`${place.name}-${index}`}><b>{place.name}</b>{place.area&&<small>{place.area}</small>}</p>)}</div>:<p className="profile-empty-copy">Nothing added yet.</p>}</article>}
        {profile.visibility.favouriteLocalPlaces&&<article className="profile-info-card"><h2>Favourite local places</h2><Tags items={profile.favouriteLocalPlaces}/></article>}
        {profile.visibility.occupationOrStudy&&profile.occupationOrStudy&&<article className="profile-info-card"><h2>Work or study</h2><p>{profile.occupationOrStudy}</p></article>}
        {profile.visibility.websiteAndSocialLinks&&<article className="profile-info-card"><h2>Links</h2><div className="profile-link-list">{profile.websiteUrl&&<a href={profile.websiteUrl} target="_blank" rel="noreferrer"><Link2 size={15}/>Website</a>}{Object.entries(profile.socialLinks).map(([label,url])=><a key={label} href={url} target="_blank" rel="noreferrer"><Link2 size={15}/>{label[0].toUpperCase()+label.slice(1)}</a>)}</div>{!profile.websiteUrl&&!Object.keys(profile.socialLinks).length&&<p className="profile-empty-copy">No links added yet.</p>}</article>}
      </div>}
      {tab==='badges'&&<div className="profile-empty-panel"><BadgeCheck size={26}/><h3>No badges available yet</h3><p>AskLocals will show badges here once its achievement rules are in place.</p></div>}
    </section>
  </div>
}

function ProfileEditor({profile}:{profile:ProfileView}){
  const navigate=useNavigate()
  const places=useCommunity().data!.places
  const [formError,setFormError]=useState('')
  const [upload,setUpload]=useState<{slot:'avatar'|'cover';progress:number}|null>(null)
  const [imageError,setImageError]=useState('')
  const [preview,setPreview]=useState<{slot:'avatar'|'cover';url:string}|null>(null)
  const {register,handleSubmit,control,setValue,formState:{errors,isDirty,isSubmitting}}=useForm<ProfileUpdate>({resolver:zodResolver(profileSchema),defaultValues:profileValues(profile)})
  const watched=useWatch({control}) as ProfileUpdate
  useEffect(()=>{if(preview?.url.startsWith('blob:'))return()=>URL.revokeObjectURL(preview.url)},[preview])
  useEffect(()=>{
    if(!isDirty)return
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''}
    window.addEventListener('beforeunload',warn)
    return()=>window.removeEventListener('beforeunload',warn)
  },[isDirty])

  async function pickImage(slot:'avatar'|'cover',file?:File){
    if(!file)return
    setImageError('')
    if(!['image/jpeg','image/png'].includes(file.type)){setImageError('Choose a JPEG or PNG photo.');return}
    if(file.size>25*1024*1024){setImageError('Choose a photo under 25 MB before compression.');return}
    try{
      const optimized=await compress(file,()=>{},new AbortController().signal)
      if(optimized.size>5*1024*1024){setImageError('This photo is still over 5 MB after compression. Choose a smaller photo.');return}
      const local=URL.createObjectURL(optimized)
      setPreview(current=>{if(current?.url.startsWith('blob:'))URL.revokeObjectURL(current.url);return{slot,url:local}})
      setUpload({slot,progress:0})
      await uploadProfileImage(slot,optimized,value=>setUpload({slot,progress:value}))
      setUpload(null)
    }catch(error){setImageError((error as Error).message);setUpload(null)}
  }
  async function clearImage(slot:'avatar'|'cover'){
    if(!window.confirm(`Remove your ${slot==='avatar'?'profile photo':'cover photo'}?`))return
    setImageError('')
    try{await removeProfileImage(slot);setPreview(current=>{if(current?.slot===slot){if(current.url.startsWith('blob:'))URL.revokeObjectURL(current.url);return null}return current})}
    catch(error){setImageError((error as Error).message)}
  }
  function cancel(){if(isDirty&&!window.confirm('Discard your unsaved profile changes?'))return;navigate(`/people/${profile.username}`)}
  async function submit(values:ProfileUpdate){
    setFormError('')
    try{const saved=await update<ProfileView>('profile/me',values);navigate(`/people/${saved.username}`)}catch(error){setFormError((error as Error).message)}
  }
  const privacyFields:[keyof ProfileUpdate['visibility'],string][]=[
    ['coverImage','Cover photo'],['headline','Headline'],['bio','About me'],['favouriteFoods','Favourite food'],
    ['favouriteFoodPlaces','Favourite food places'],['hobbies','Hobbies'],['interests','Interests'],
    ['favouriteLocalPlaces','Favourite local places'],['languages','Languages'],['localKnowledge','Local knowledge topics'],
    ['occupationOrStudy','Work or study'],['websiteAndSocialLinks','Website and social links'],
    ['statistics','Contribution counts'],['residentialLocality','Residential neighbourhood'],['questions','Public questions tab'],['answers','Public answers tab'],
  ]
  return <div className="profile-edit-page page-enter">
    <Link to={`/people/${profile.username}`} className="back-link"><ArrowLeft size={15}/> Back to profile</Link>
    <div className="profile-edit-heading"><span className="eyebrow"><Pencil size={13}/> YOUR ACCOUNT</span><h1>Edit your profile</h1><p>Share what you want neighbours to know. Every optional detail can stay private or be cleared.</p></div>
    <form className="profile-edit-form" onSubmit={handleSubmit(submit)}>
      <section className="profile-edit-section"><div className="profile-edit-section-heading"><span>01</span><div><h2>Photos</h2><p>Use a profile photo and an optional cover image.</p></div></div>
        <div className="profile-photo-controls"><div className="profile-photo-control"><Avatar initials={profile.initials} color={profile.avatarColor} size="large" imageUrl={preview?.slot==='avatar'?preview.url:profile.avatarUrl} showInitials={false}/><div><b>Profile photo</b><button type="button" className="button button-outline" disabled={Boolean(upload)} onClick={()=>document.getElementById('profile-avatar-file')?.click()}><Camera size={15}/> Change photo</button>{profile.avatarUrl&&<button type="button" className="text-button" disabled={Boolean(upload)} onClick={()=>clearImage('avatar')}><Trash2 size={14}/> Remove</button>}</div><input id="profile-avatar-file" className="profile-file-input" type="file" accept="image/jpeg,image/png" onChange={event=>{void pickImage('avatar',event.target.files?.[0]);event.target.value=''}}/></div>
          <div className="profile-cover-control"><div className="profile-cover-sample">{(preview?.slot==='cover'?preview.url:profile.coverUrl)&&<img src={preview?.slot==='cover'?preview.url:profile.coverUrl??''} alt=""/>}<span>Cover photo</span></div><button type="button" className="button button-outline" disabled={Boolean(upload)} onClick={()=>document.getElementById('profile-cover-file')?.click()}><Camera size={15}/> Change cover</button>{profile.coverUrl&&<button type="button" className="text-button" disabled={Boolean(upload)} onClick={()=>clearImage('cover')}><Trash2 size={14}/> Remove</button>}<input id="profile-cover-file" className="profile-file-input" type="file" accept="image/jpeg,image/png" onChange={event=>{void pickImage('cover',event.target.files?.[0]);event.target.value=''}}/></div>
        </div>
        {upload&&<div className="media-upload-progress" role="status"><span>Uploading {upload.slot==='avatar'?'profile photo':'cover photo'} · {upload.progress}%</span><progress max="100" value={upload.progress}/></div>}{imageError&&<p className="form-error" role="alert">{imageError}</p>}
      </section>
      <section className="profile-edit-section"><div className="profile-edit-section-heading"><span>02</span><div><h2>Basic information</h2><p>Your display name is shown beside questions and answers.</p></div></div>
        <div className="profile-form-grid"><label>Display name<input maxLength={50} {...register('displayName')}/>{errors.displayName&&<small role="alert">{errors.displayName.message}</small>}</label><label>Username<input maxLength={30} autoComplete="username" {...register('username')}/>{errors.username&&<small role="alert">{errors.username.message}</small>}</label><label className="span-2">Headline<input maxLength={100} placeholder="Exploring my city and sharing local tips." {...register('headline')}/><small>{watched.headline?.length??0}/100</small></label><label className="span-2">About me<textarea rows={4} maxLength={300} placeholder="Tell your neighbours a little about yourself…" {...register('bio')}/><small>{watched.bio?.length??0}/300</small>{errors.bio&&<small role="alert">{errors.bio.message}</small>}</label></div>
      </section>
      <section className="profile-edit-section"><div className="profile-edit-section-heading"><span>03</span><div><h2>Neighbourhood</h2><p>Choose a community, not a street address. Your city is shown separately.</p></div></div>
        <label className="profile-location-select">Primary residential community<select {...register('homeLocationId')}>{places.map(place=><option key={place.slug} value={place.slug}>{place.name}, {place.city}</option>)}</select></label>
      </section>
      <section className="profile-edit-section"><div className="profile-edit-section-heading"><span>04</span><div><h2>About me</h2><p>Optional details help neighbours find common ground.</p></div></div>
        <div className="profile-edit-stack"><ChipEditor label="Favourite food" value={watched.favouriteFoods??[]} suggestions={ideas.food} max={12} onChange={items=>setValue('favouriteFoods',items,{shouldDirty:true,shouldValidate:true})}/>
          <PlaceEditor label="Favourite restaurants and food spots" value={watched.favouriteFoodPlaces??[]} onChange={items=>setValue('favouriteFoodPlaces',items,{shouldDirty:true,shouldValidate:true})}/>
          <ChipEditor label="Hobbies" value={watched.hobbies??[]} suggestions={ideas.hobbies} onChange={items=>setValue('hobbies',items,{shouldDirty:true,shouldValidate:true})}/>
          <ChipEditor label="Interests" value={watched.interests??[]} suggestions={ideas.interests} onChange={items=>setValue('interests',items,{shouldDirty:true,shouldValidate:true})}/>
          <ChipEditor label="Languages spoken" value={watched.languages??[]} suggestions={ideas.languages} onChange={items=>setValue('languages',items,{shouldDirty:true,shouldValidate:true})}/>
        </div>
      </section>
      <section className="profile-edit-section"><div className="profile-edit-section-heading"><span>05</span><div><h2>Local life</h2><p>Share the places you like and topics where you’re happy to help.</p></div></div>
        <div className="profile-edit-stack"><ChipEditor label="Favourite local places" value={watched.favouriteLocalPlaces??[]} suggestions={ideas.places} onChange={items=>setValue('favouriteLocalPlaces',items,{shouldDirty:true,shouldValidate:true})}/>
          <ChipEditor label="Local knowledge I can help with" value={watched.localKnowledge??[]} suggestions={ideas.knowledge} onChange={items=>setValue('localKnowledge',items,{shouldDirty:true,shouldValidate:true})}/>
        </div>
      </section>
      <section className="profile-edit-section"><div className="profile-edit-section-heading"><span>06</span><div><h2>Work and links</h2><p>These fields are optional. Add only what you’re comfortable sharing.</p></div></div>
        <div className="profile-form-grid"><label className="span-2">Work or study<input maxLength={80} placeholder="Student, teacher, business owner…" {...register('occupationOrStudy')}/></label><label className="span-2">Website<input type="url" maxLength={300} placeholder="https://example.com" {...register('websiteUrl')}/></label>
          {(['instagram','linkedin','github'] as const).map(key=><label key={key}>{key[0].toUpperCase()+key.slice(1)}<input type="url" maxLength={300} placeholder="https://…" {...register(`socialLinks.${key}`)}/></label>)}
        </div>
      </section>
      <section className="profile-edit-section"><div className="profile-edit-section-heading"><span>07</span><div><h2>Privacy</h2><p>Control which profile details other people can see. Your exact address is never requested.</p></div></div>
        <label className="profile-public-toggle"><input type="checkbox" {...register('profilePublic')}/><span><b>Public profile details</b><small>Turn this off to hide the profile details page from other members. Your public questions and answers remain visible.</small></span></label>
        <div className="profile-privacy-grid">{privacyFields.map(([key,label])=><label key={key} className="profile-privacy-option"><input type="checkbox" checked={Boolean(watched.visibility?.[key])} onChange={event=>setValue('visibility',{...watched.visibility,[key]:event.target.checked},{shouldDirty:true,shouldValidate:true})}/><span>{label}</span></label>)}</div>
        <p className="profile-privacy-note"><ShieldCheck size={15}/> Saved questions, messages, email, age and gender stay private.</p>
      </section>
      {formError&&<p className="form-error" role="alert">{formError}</p>}
      <div className="profile-edit-actions"><button type="button" className="button button-outline" onClick={cancel}>Cancel</button><button className="button primary-button" disabled={isSubmitting||Boolean(upload)}>{isSubmitting?'Saving…':'Save profile'} <Check size={16}/></button></div>
    </form>
  </div>
}

export function ProfileEditPage(){
  const {user,openSignIn}=useAuth()
  const profileQuery=useQuery({queryKey:['profile','me'],queryFn:()=>loadApi<ProfileView>('profile/me'),enabled:Boolean(user)})
  if(!user)return <div className="empty-state"><Users size={28}/><h1>Sign in to edit your profile</h1><button className="button primary-button" onClick={openSignIn}>Sign in</button></div>
  if(profileQuery.isPending)return <div className="route-loading"><p>Loading your profile…</p></div>
  if(profileQuery.isError||!profileQuery.data)return <div className="empty-state"><h1>Could not load your profile</h1><button className="button button-outline" onClick={()=>void profileQuery.refetch()}>Try again</button></div>
  return <ProfileEditor key={profileQuery.data.id} profile={profileQuery.data}/>
}
