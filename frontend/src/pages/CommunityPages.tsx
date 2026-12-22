import { groupNotices, notifications, action, save, useCommunity } from '../lib/community';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Bell, Check, CheckCircle2, ChevronRight, CircleHelp, Clock3, Heart, MapPin, MessageCircle, ShieldCheck, Sparkles, ThumbsDown, ThumbsUp, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { Avatar, QuestionCard } from '../components/QuestionCard';
import { FriendButton, RequestActions } from '../components/SocialControls';
import { ago } from '../lib/time';
import { useAuth } from '../lib/auth-context';
import { useState, type FormEvent } from 'react';
import type { LocalGroup, Report } from '../types';

export function PeopleDirectory() { const {people,questions}=useCommunity().data!;
  return <div className="directory-page"><span className="eyebrow"><Users size={14}/> GOOD PEOPLE, CLOSE BY</span><h1>Meet the ones<br/><em>who know.</em></h1><p className="directory-intro">The best local tips come from people who have been here a while — and still remember what it felt like to be new.</p><p><Link to="/friends" className="button primary-button"><Users size={16}/> Friends and groups</Link></p><div className="people-grid">{people.map((person, index) => <motion.article className="person-card" key={person.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .035 }}><div className="person-card-top"><div className="person-avatar-wrap"><Avatar initials={person.initials} color={person.avatarColor} size="large"/>{person.verifiedLocal && <span className="person-verified"><BadgeCheck size={14}/></span>}</div><span className="person-reputation"><Sparkles size={13}/>{person.reputation.toLocaleString()}</span></div><h2>{person.displayName}</h2><Link className="person-area" to={`/places/${person.area.toLowerCase().replace(/\s+/g, '-')}`}><MapPin size={13}/>{person.area}{person.verifiedLocal && <span>· Local</span>}</Link><p>{person.bio}</p><div className="person-card-footer"><span><MessageCircle size={14}/>{questions.filter(q=>q.answers.some(a=>a.accepted && a.author.id===person.id)).length} helpful answers</span><Link to={`/people/${person.username}`} className="button small-button">Meet {person.displayName.split(' ')[0]} <ArrowRight size={13}/></Link></div><FriendButton personId={person.id} label={person.displayName}/></motion.article>)}</div></div>;
}

export function FriendsPage() {
  const navigate=useNavigate()
  const state=useCommunity().data!
  const {openSignIn}=useAuth()
  const [name,setName]=useState('')
  const [description,setDescription]=useState('')
  const [selected,setSelected]=useState<string[]>([])
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function create(event:FormEvent){
    event.preventDefault()
    if(busy)return
    setBusy(true);setError('')
    try{
      const created=await save<LocalGroup>('groups',{name,description,members:selected})
      navigate('/groups/'+created.id)
    }catch(err){setError((err as Error).message)}finally{setBusy(false)}
  }
  function toggle(id:string){setSelected(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id])}
  if(!state.user)return <div className="empty-state"><Users size={30}/><h1>Friends and groups</h1><p>Sign in to send friend requests and create private groups.</p><button className="button primary-button" onClick={openSignIn}>Sign in</button> <Link to="/people" className="button button-outline">Meet local people</Link></div>
  return <div className="friends-page page-enter">
    <span className="eyebrow"><Users size={14}/> YOUR PEOPLE</span><h1>Friends and groups</h1><p className="directory-intro">Connect with neighbours and make small private groups with friends.</p>
    <section className="social-section"><div className="social-heading"><div><span className="eyebrow">WAITING FOR YOU</span><h2>Friend requests</h2></div><span className="social-count">{state.friendRequests.length}</span></div>
      {state.friendRequests.length?state.friendRequests.map(item=><article className="social-row" key={item.id}><Avatar initials={item.person.initials} color={item.person.avatarColor} imageUrl={item.person.avatarUrl}/><div><b>{item.person.displayName}</b><small>{item.person.area}</small></div><RequestActions requestId={item.id}/></article>):<p className="social-empty">No requests right now.</p>}
    </section>
    <section className="social-section"><div className="social-heading"><div><span className="eyebrow">YOUR CONNECTIONS</span><h2>Friends</h2></div><span className="social-count">{state.friends.length}</span></div>
      {state.friends.length?state.friends.map(person=><article className="social-row" key={person.id}><Avatar initials={person.initials} color={person.avatarColor} imageUrl={person.avatarUrl}/><div><Link to={'/people/'+person.username}><b>{person.displayName}</b></Link><small>{person.area}</small></div><button className="button button-outline" onClick={()=>action('friends/'+person.id+'/remove')}>Remove friend</button></article>):<p className="social-empty">Visit <Link to="/people">People</Link> to find neighbours and send a request.</p>}
      {state.sentFriendRequests.length>0&&<div className="social-outgoing"><h3>Requests sent</h3>{state.people.filter(person=>state.sentFriendRequests.includes(person.id)).map(person=><article className="social-row" key={person.id}><Avatar initials={person.initials} color={person.avatarColor} imageUrl={person.avatarUrl}/><div><b>{person.displayName}</b><small>Waiting for a reply</small></div><button className="button button-outline" onClick={()=>action('friends/requests/'+person.id+'/cancel')}>Cancel request</button></article>)}</div>}
    </section>
    <section className="social-section"><div className="social-heading"><div><span className="eyebrow">MAKE YOUR CIRCLE</span><h2>Private groups</h2></div><span className="social-count">{state.groups.length}</span></div>
      {state.groups.length>0&&<div className="group-grid">{state.groups.map(group=>{
        const unread=groupNotices(group,state.user?.id).some(n=>!state.readNotifications.includes(n.id))
        return <article className="group-card" key={group.id}>
          <span className="group-icon"><Users size={20}/></span>
          <div>
            <h3><Link to={'/groups/'+group.id}>{group.name}</Link></h3>
            {group.description&&<p>{group.description}</p>}
            <small>{group.members.length} {group.members.length===1?'member':'members'} · Private</small>
            <span className="open-room"><MessageCircle size={18}/> Open chat {unread&&<b>New</b>} <ChevronRight size={18}/></span>
          </div>
          <div className="group-members">{group.members.slice(0,5).map(person=><Link key={person.id} to={'/people/'+person.username} aria-label={person.displayName}><Avatar initials={person.initials} color={person.avatarColor} imageUrl={person.avatarUrl}/></Link>)}</div>
        </article>
      })}</div>}
      <form className="group-create" onSubmit={create}><h3>Create a group</h3><p>Only you and the friends you select will see this group.</p><label>Group name<input value={name} onChange={event=>setName(event.target.value)} required minLength={2} maxLength={60} placeholder="Weekend food spots"/></label><label>Description (optional)<textarea value={description} onChange={event=>setDescription(event.target.value)} maxLength={300} rows={2} placeholder="What this group is for"/></label><fieldset><legend>Add friends</legend>{state.friends.length?state.friends.map(person=><label className="group-choice" key={person.id}><input type="checkbox" checked={selected.includes(person.id)} onChange={()=>toggle(person.id)}/><Avatar initials={person.initials} color={person.avatarColor} imageUrl={person.avatarUrl}/><span>{person.displayName}</span></label>):<p className="social-empty">Add friends before creating a group.</p>}</fieldset>{error&&<p role="alert" className="form-error">{error}</p>}<button className="button primary-button" disabled={busy||selected.length===0}>{busy?'Creating…':'Create group'}</button></form>
    </section>
  </div>
}

export function BookmarksPage() {
  const state=useCommunity().data!; const questions=state.questions.filter(q=>state.bookmarks.includes(q.id))
  return <div className="bookmarks-page page-enter"><span className="eyebrow"><Heart size={13}/> YOUR POCKET OF LOCAL KNOW-HOW</span><h1>Worth keeping<br/><em>close by.</em></h1><p className="directory-intro">Useful answers have a way of coming in handy again. The ones you save live here.</p>{questions.length ? <div className="question-list">{questions.map((question, index) => <QuestionCard key={question.id} question={question} index={index}/>)}</div> : <div className="empty-state"><img src="/assets/illustrations/empty-no-results.svg" alt=""/><h2>A good answer to keep?</h2><p>Tap the bookmark on a question and we’ll tuck it away for you.</p><Link to="/" className="button primary-button">Find something useful</Link></div>}</div>;
}


export function NotificationsPage() {
  const state=useCommunity().data!; const notificationItems=notifications(state); const read=state.readNotifications;
  const unread = notificationItems.filter(n=>!read.includes(n.id)).length;
  return <div className="notifications-page page-enter"><div className="page-heading"><div><span className="eyebrow"><Bell size={13}/> A LITTLE NEIGHBOURHOOD NEWS</span><h1>Your people are here.</h1><p>Thoughtful things happening around the places you care about.</p></div><span className="notification-unread-count">{unread} unread</span></div><div className="notifications-toolbar"><span>RECENT</span><button className="text-button" onClick={() => { action('read',{ids:notificationItems.map(n=>n.id),read:true});  }}><Check size={14}/> Mark all as read</button></div><div className="notification-list">{notificationItems.map((item, index) => { const isRead = read.includes(item.id); return <motion.article className={`notification-card ${isRead ? 'is-read' : ''}`} key={item.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .05 }}><span className={`notification-icon notification-${item.color}`}>{item.kind === 'answer' ? <MessageCircle size={17}/> : item.kind === 'helpful' ? <ThumbsUp size={17}/> : <Users size={17}/>}</span><div className="notification-copy"><b>{item.title}</b><p>{item.detail}</p><small><Clock3 size={12}/>{item.time}</small></div>{!isRead && <span className="notification-unread-dot" aria-label="Unread"/>}<Link to={item.to} className="notification-open" aria-label={item.kind==='group'?'Open '+item.title:'Open related question'}><ChevronRight size={17}/></Link><button className="notification-read-button" aria-label={isRead ? 'Mark as unread' : 'Mark as read'} onClick={() => { action('read',{ids:[item.id],read:!isRead});  }}>{isRead ? <CheckCircle2 size={15}/> : <span/>}</button></motion.article>; })}</div><p className="demo-notice notification-demo-note"><Sparkles size={13}/> Group activity, replies and accepted answers appear here.</p></div>;
}

export function ModerationPage() {
  const {reports,moderator}=useCommunity().data!; if(!moderator)return <div className="empty-state">Moderator access required.</div>; const open = reports.filter(item => item.status === 'OPEN');
  const review = (report: Report, status: 'RESOLVED' | 'REJECTED') => { action('reports/'+report.id+'/'+status);   };
  return <div className="moderation-page page-enter"><div className="moderation-hero"><span className="moderation-icon"><ShieldCheck size={22}/></span><span className="eyebrow">COMMUNITY CARE</span><h1>Kindness takes<br/><em>a little looking after.</em></h1><p>Review community reports with care. In the live product, this page is restricted to moderators and every action is logged.</p><div className="moderation-summary"><span><b>{open.length}</b><small>Open reports</small></span><span><b>{reports.filter(item => item.status === 'RESOLVED').length}</b><small>Resolved</small></span><span><b>24h</b><small>Review target</small></span></div></div><div className="moderation-section-head"><div><span className="eyebrow">NEIGHBOURS HAVE FLAGGED</span><h2>Review queue</h2></div><span className="queue-count">{open.length} to review</span></div>{open.length ? <div className="report-list">{open.map((report, index) => <motion.article className="report-card" key={report.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .06 }}><div className="report-card-top"><span className="report-reason"><CircleHelp size={14}/>{report.reason}</span><span className="report-time"><Clock3 size={13}/>{ago(report.createdAt)}</span></div><Link to={`/q/${report.targetId}`} className="report-title">{report.targetTitle}<ArrowRight size={14}/></Link><span className="report-byline">Reported by {report.reportedBy}</span><div className="report-actions"><button className="button button-outline" onClick={() => review(report, 'REJECTED')}><ThumbsDown size={14}/> No action needed</button><button className="button danger-button" onClick={() => review(report, 'RESOLVED')}><ThumbsUp size={14}/> Hide & resolve</button></div></motion.article>)}</div> : <div className="empty-state"><img src="/assets/illustrations/empty-no-notifications.svg" alt=""/><h2>All caught up.</h2><p>No open reports at the moment. Thanks for helping keep this a good place to be.</p></div>}<p className="demo-notice"><ShieldCheck size={13}/> Only moderators can review these reports.</p></div>;
}

export function AboutPage() {
  return <div className="about-page page-enter"><span className="eyebrow"><Sparkles size={13}/> THE ASKLOCALS PROMISE</span><h1>A city feels smaller<br/><em>when we share.</em></h1><p className="about-lede">AskLocals is a place for the questions you’d ask a neighbour over the gate: where the good breakfast is, what the street is like after dark, how to find your way around.</p><div className="about-values">{[{ icon: Users, title: 'People, not ratings', body: 'A local answer comes with lived experience. We make room for the person behind it.' }, { icon: ShieldCheck, title: 'Care in every detail', body: 'Location privacy, kind conversation, and thoughtful moderation are part of the product.' }, { icon: Heart, title: 'Small things matter', body: 'The best local knowledge is specific, generous, and shared in good faith.' }].map(item => <article key={item.title}><span><item.icon size={20}/></span><h2>{item.title}</h2><p>{item.body}</p></article>)}</div><Link to="/ask" className="button primary-button">Start with a question <ArrowRight size={15}/></Link></div>;
}

export function GuidelinesPage() {
  return <div className="about-page guidelines-page page-enter"><span className="eyebrow"><ShieldCheck size={13}/> COMMUNITY GUIDELINES</span><h1>Make room for<br/><em>good neighbours.</em></h1><p className="about-lede">We can disagree about the best dosa in town. We can’t make a neighbour feel unsafe for asking.</p><div className="guideline-list">{[['Be specific and kind', 'Share what you know, say what you do not, and leave room for someone else’s experience.'], ['Protect privacy', 'Talk about places and public details. Never share someone’s home address, private messages, or personal information.'], ['Keep it useful', 'No spam, harassment, discrimination, threats, or misleading safety claims.'], ['Look after each other', 'Flag content that feels unsafe or misleading. Our moderators will review it.']].map(([title, body], index) => <article key={title}><span>0{index + 1}</span><div><h2>{title}</h2><p>{body}</p></div></article>)}</div><Link to="/" className="button button-outline">Back to the neighbourhood <ArrowRight size={15}/></Link></div>;
}

export function PrivacyPage() {
  return <div className="about-page privacy-page page-enter"><span className="eyebrow"><ShieldCheck size={13}/> YOUR PLACE, YOUR PRIVACY</span><h1>Nearby is a feeling,<br/><em>not a pin.</em></h1><p className="about-lede">Questions, answers, comments, display names and profile cities are public. Your selected neighbourhood personalizes your feed. Age and gender are optional and private. Guest details are stored only for the guest session. Choose a neighbourhood rather than sharing your exact address.</p><div className="privacy-panels"><article><h2>Private information</h2><p>Email addresses, password hashes, bookmarks and likes are stored on the server. Other members see like totals. Moderators can see reports and who submitted them.</p></article><article><h2>On this device</h2><p>A secure cookie keeps you signed in for up to eight hours. Your theme is stored in this browser. Signing out ends your session and leaves your posts in place.</p></article></div></div>;
}
