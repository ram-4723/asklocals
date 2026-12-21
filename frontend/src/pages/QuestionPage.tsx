import { LocationFields } from '../components/Home'
import { Picker, MediaGallery } from '../components/Media';
import { useMutation } from '@tanstack/react-query';
import type { Question } from '../types';
import { MAX_TITLE, notifyError, useCommunity, action, publishWithProgress, filterQuestions, remove, editQuestion } from '../lib/community';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ArrowLeft, ArrowRight, BadgeCheck, Bookmark, Check, CheckCircle2, Flag, MapPin, MessageCircle, MessageCircleQuestion, MoreHorizontal, Pencil, Share2, Sparkles, Trash2, X } from 'lucide-react';
import { Avatar } from '../components/QuestionCard';
import { VoteControl } from '../components/VoteControl';
import { useAuth } from '../lib/auth-context';
import { ago } from '../lib/time';
import type { Answer } from '../types';
import type { PostLocation } from '../types';
import { PostLocationField, PublicPlacePin } from '../components/LocationPicker';
import { cityCenter } from '../lib/locations';

const MAX_ANSWER_CHARACTERS = 10_000;
const answerSchema = z.object({ body: z.string().trim().min(20, 'Add a little more detail so the neighbour can use your answer.').max(MAX_ANSWER_CHARACTERS, 'Answers can be no more than 10,000 characters.') });
type AnswerValues = z.infer<typeof answerSchema>;

function AnswerComposer({ questionId, onDone, expanded, onToggle }: { questionId: string; onDone: () => void; expanded:boolean; onToggle:()=>void }) {
  const { user, openSignIn } = useAuth();  const form = useForm<AnswerValues>({ resolver: zodResolver(answerSchema), defaultValues: { body: '' } });
  const [optimizing,setOptimizing]=useState(false);
  const [files,setFiles]=useState<File[]>([]);
  const [uploadProgress,setUploadProgress]=useState<number|null>(null);
  const mutation = useMutation({ mutationFn: async (body: string) => publishWithProgress('questions/'+questionId+'/answers',{body},files,setUploadProgress), onSuccess: () => { setFiles([]);setUploadProgress(null);form.reset();onDone(); } });
  if(!expanded)return <div className="answer-composer-closed"><button className="button primary-button" type="button" aria-expanded="false" onClick={onToggle} onFocus={event=>{if(event.currentTarget.matches(':focus-visible'))onToggle()}}><MessageCircle size={18}/> Write your answer…</button></div>
  const bodyError=form.formState.errors.body?.message
  return <form className="answer-composer" onSubmit={form.handleSubmit(values => !optimizing && (user ? mutation.mutate(values.body) : openSignIn()))}>
    <div className="answer-composer-heading"><label htmlFor="answer-body" className="composer-label">Your local knowledge is welcome</label><button className="text-button" type="button" onClick={onToggle}>Hide answer box</button></div>
    {mutation.error && <p role="alert" className="form-error answer-composer-error">{mutation.error.message}</p>}
    <textarea id="answer-body" rows={5} maxLength={MAX_ANSWER_CHARACTERS} aria-invalid={Boolean(bodyError)} aria-describedby={bodyError?'answer-body-error':undefined} placeholder="Share the details you wish someone had told you..." {...form.register('body')}/>
    {bodyError&&<p id="answer-body-error" role="alert" className="form-error answer-composer-error">{bodyError}</p>}
    <Picker files={files} change={setFiles} onBusy={setOptimizing} disabled={mutation.isPending}/>
    {uploadProgress!==null&&<div className="media-upload-progress" role="status"><span>Uploading attachments · {uploadProgress}%</span><progress max="100" value={uploadProgress}/></div>}
    <div className="composer-foot"><span className="composer-guidance">Helpful answers are kind, specific, and from experience.</span>
      <button className="button primary-button" type="submit" disabled={optimizing||mutation.isPending}>{mutation.isPending ? 'Sharing…' : 'Share your answer'} <ArrowRight size={17}/></button>
    </div>
  </form>;
}

function AnswerCard({ answer, questionId, canAccept, accepted }: { answer: Answer; questionId: string; canAccept: boolean; accepted: boolean }) {
  const {user,openSignIn}=useAuth()
  const [commenting,setCommenting]=useState(false)
  const [comment,setComment]=useState('')
  const [sending,setSending]=useState(false)
  const commentButton=useRef<HTMLButtonElement>(null)
  const [deleting,setDeleting]=useState(false)
  const commentInputId='comment-'+answer.id
  const isAnswerAuthor=user?.id===answer.author.id
  function closeComment(){
    setCommenting(false)
    commentButton.current?.focus({preventScroll:true})
  }
  async function submitComment(event:FormEvent){
    event.preventDefault()
    if(!user){openSignIn();return}
    const body=comment.trim()
    if(sending||body.length<3)return
    setSending(true)
    try{
      if(await action('questions/'+questionId+'/comments/'+answer.id,{body})){
        setComment('')
        closeComment()
      }
    }finally{setSending(false)}
  }
  const accept = () => { if (canAccept) { action('questions/'+questionId+'/accept/'+answer.id);  } else openSignIn(); };
  const deleteOwnAnswer=async()=>{
    if(!isAnswerAuthor||deleting||!window.confirm('Delete this answer and its attachments?'))return
    setDeleting(true)
    try{await remove('questions/'+questionId+'/answers/'+answer.id)}catch(error){notifyError((error as Error).message)}finally{setDeleting(false)}
  }
  return <article className={`answer-card ${accepted ? 'accepted-answer' : ''}`}>
    <div className="answer-main">
      <div className="answer-author-row"><Avatar initials={answer.author.initials} color={answer.author.avatarColor} imageUrl={answer.author.avatarUrl}/><div><Link to={`/people/${answer.author.username}`} className="answer-author-name">{answer.author.displayName}</Link><span className="answer-author-detail">{answer.author.verifiedLocal && <><BadgeCheck size={13}/>Local to {answer.author.area}</>}<span>·</span>{ago(answer.createdAt)}</span></div>{accepted && <span className="accepted-badge"><CheckCircle2 size={15}/>Accepted locally</span>}</div>
      <p className="answer-body">{answer.body}</p>
      <MediaGallery questionId={questionId} items={answer.media}/>
      <div className="answer-actions">
        <VoteControl questionId={questionId} targetType="ANSWER" targetId={answer.id} score={answer.score}/>
        <button ref={commentButton} className="text-button" type="button" aria-expanded={commenting}
          aria-controls={commenting?commentInputId:undefined} disabled={sending}
          onClick={()=>user?setCommenting(!commenting):openSignIn()}>
          <MessageCircle size={18}/> {commenting?'Hide editor':'Add a comment'}
        </button>
        {canAccept && !accepted && <button className="text-button accept-action" type="button" onClick={accept}><Check size={17}/> Mark as helpful</button>}
        {isAnswerAuthor&&<button className="answer-delete-button" type="button" disabled={deleting} onClick={deleteOwnAnswer}><Trash2 size={17}/>{deleting?'Deleting answer…':'Delete answer'}</button>}
      </div>
      {commenting && user && <form className="comment-form" onSubmit={submitComment}>
        <label htmlFor={commentInputId}>Your comment</label>
        <textarea id={commentInputId} rows={3} autoFocus required minLength={3} maxLength={8000}
          readOnly={sending} placeholder="Write a comment…" value={comment} onChange={event=>setComment(event.target.value)}
          onKeyDown={event=>{if(event.key==='Escape'&&!sending)closeComment()}}/>
        <div className="comment-footer">
          {comment.length>0&&comment.trim().length<3&&<span>Enter at least 3 characters.</span>}
          <button className="text-button" type="button" disabled={sending} onClick={()=>{setComment('');closeComment()}}>Cancel</button>
          <button className="button primary-button" type="submit" disabled={sending||comment.trim().length<3}>{sending?'Posting…':'Post comment'}</button>
        </div>
      </form>}
      {answer.comments.length>0&&<section className="answer-comments" aria-labelledby={'comments-'+answer.id}>
        <h3 id={'comments-'+answer.id}>{answer.comments.length} {answer.comments.length===1?'comment':'comments'}</h3>
        <ol>{answer.comments.map(item=><li key={item.id}>
          <Avatar initials={item.author.initials} color={item.author.avatarColor} imageUrl={item.author.avatarUrl}/>
          <div className="comment-content">
            <div><Link to={'/people/'+item.author.username}>{item.author.displayName}</Link>
              <time dateTime={item.createdAt} title={new Date(item.createdAt).toLocaleString()}>{ago(item.createdAt)}</time>
            </div>
            <p>{item.body}</p>
          </div>
        </li>)}</ol>
      </section>}
    </div>
  </article>;
}

function ReportDialog({ onClose, onSubmit }: { onClose: () => void; onSubmit: (reason: string) => void }) {
  const [reason, setReason] = useState('Outdated or inaccurate information');
  return <div className="dialog-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><section className="dialog report-dialog" role="dialog" aria-modal="true" aria-labelledby="report-title"><button className="icon-button dialog-close" onClick={onClose} aria-label="Close"><X size={18}/></button><span className="dialog-mark report-mark"><Flag size={17}/></span><p className="eyebrow">LOOKING OUT FOR THE COMMUNITY</p><h2 id="report-title">Report this question</h2><p className="muted-copy">Our neighbours and moderators will review it. Reports are private.</p><label>What’s the concern?<select value={reason} onChange={event => setReason(event.target.value)}><option>Outdated or inaccurate information</option><option>Unkind or harassing content</option><option>Spam or promotion</option><option>Personal information or safety concern</option><option>Something else</option></select></label><div className="dialog-actions"><button className="button button-outline" onClick={onClose}>Cancel</button><button className="button danger-button" onClick={() => onSubmit(reason)}>Send report</button></div></section></div>;
}

export function QuestionPage() {
  const { id = '' } = useParams(); const navigate = useNavigate(); const { user, openSignIn } = useAuth();  const [options,setOptions]=useState(false); const [reportOpen, setReportOpen] = useState(window.location.hash==='#report'); const [shared, setShared] = useState(false);
  const [answerOverride,setAnswerOverride]=useState<{key:string;open:boolean}|null>(null)
  const [deleting,setDeleting]=useState(false)
  const {data,isLoading}=useCommunity()
  const question=data?.questions.find(item=>item.id===id)
  const {hash,key:locationKey}=useLocation()
  const answerOpen=answerOverride?.key===locationKey?answerOverride.open:hash==='#answer-body'
  const viewed=useRef('')
  useEffect(()=>{
    if(!question || viewed.current===id) return
    viewed.current=id
    void action('questions/'+id+'/view')
  },[id,question])
  useEffect(()=>{
    if(hash==='#answers'){
      const el=document.getElementById(hash.slice(1))
      el?.scrollIntoView({block:'center'})
    }
  },[hash,id,locationKey])
  useEffect(()=>{
    if(!answerOpen)return
    const frame=window.requestAnimationFrame(()=>{
      const field=document.getElementById('answer-body')
      field?.scrollIntoView({block:'center',behavior:'smooth'})
      field?.focus({preventScroll:true})
    })
    return()=>window.cancelAnimationFrame(frame)
  },[answerOpen])
  if (isLoading) return <div className="question-page"><div className="question-skeleton"><span/><span/><span/></div></div>;
  if (!question) return <div className="empty-state question-not-found"><img src="/assets/illustrations/empty-no-results.svg" alt=""/><h1>We couldn’t find that conversation.</h1><Link to="/" className="button primary-button"><ArrowLeft size={15}/> Back to the neighbourhood</Link></div>;
  const canAccept = user?.id === question.author.id;
  const canManage = canAccept;
  const deleteOwnQuestion=async()=>{
    if(!canManage||deleting||!window.confirm('Delete this question and its attachments? This removes it from the public feed.'))return
    setDeleting(true)
    try{await remove('questions/'+question.id);navigate('/')}catch(error){notifyError((error as Error).message)}finally{setDeleting(false)}
  }
  const submitReport = (reason: string) => { if (!user) { setReportOpen(false); openSignIn(); return; } action('questions/'+question.id+'/reports',{body:reason}); setReportOpen(false);  };
  const share = async () => { try { await navigator.clipboard.writeText(window.location.href); setShared(true); window.setTimeout(() => setShared(false), 1800); } catch { notifyError('Could not copy the link. Copy it from the address bar.'); } };
  const bookmarked = data?.bookmarks.includes(question.id) ?? false;
  return <article className="question-page page-enter"><button className="back-link" onClick={() => navigate(-1)}><ArrowLeft size={15}/> Back to your feed</button>
    <div className="question-detail-top"><div className="question-breadcrumb"><Link to="/places">Places</Link><span>/</span><Link to={`/places/${question.placeSlug}`}>{question.placeName}</Link><span>/</span><span>Conversation</span></div></div>
    <div className="question-detail-layout"><div className="question-detail-content">
      <div className="detail-place-chip"><MapPin size={14}/><Link to={`/places/${question.placeSlug}`}>{question.placeName}, {data?.places.find(p=>p.slug===question.placeSlug)?.city}</Link></div>
      <h1>{question.title}</h1>
      <div className="detail-author-line"><Avatar initials={question.author.initials} color={question.author.avatarColor} imageUrl={question.author.avatarUrl}/><span><Link to={`/people/${question.author.username}`}>{question.author.displayName}</Link>{question.author.verifiedLocal && <span className="detail-local"><BadgeCheck size={13}/>Local to {question.author.area}</span>}<small>Asked {ago(question.createdAt)}</small></span></div>
      {canManage&&<div className="question-owner-actions"><Link className="button button-outline" to={`/q/${question.id}/edit`}><Pencil size={17}/> Edit question</Link><button className="owner-delete-button" type="button" disabled={deleting} onClick={deleteOwnQuestion}><Trash2 size={17}/>{deleting?'Deleting question…':'Delete question'}</button></div>}
      {question.body&&<p className="question-full-body">{question.body}</p>}
      <MediaGallery questionId={question.id} items={question.media}/>
      {question.location&&<PublicPlacePin location={question.location} city={data?.places.find(p=>p.slug===question.placeSlug)?.city??'Navi Mumbai'}/>}
      <div className="question-tags detail-tags">{question.tags.map(tag => <Link key={tag} className="tag-chip" to={`/search?q=${encodeURIComponent(tag)}`}>#{tag}</Link>)}</div>
      <div className="detail-actions" onKeyDown={event=>{if(event.key==='Escape')setOptions(false)}}
        onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOptions(false)}}>
        <VoteControl questionId={question.id} targetType="QUESTION" targetId={question.id} score={question.score}/>
        <button className="text-button" aria-pressed={bookmarked} onClick={()=>user?action('questions/'+question.id+'/bookmark'):openSignIn()}>
          <Bookmark size={18} fill={bookmarked?'currentColor':'none'}/>{bookmarked?'Saved':'Save'}
        </button>
        <button className="text-button" onClick={share}><Share2 size={18}/>{shared?'Copied':'Share'}</button>
        <div className="al-more">
          <button aria-label="Question options" aria-expanded={options} onClick={()=>setOptions(!options)}><MoreHorizontal size={18}/></button>
          {options&&<div className="al-popup"><button onClick={()=>{setOptions(false);if(user)setReportOpen(true);else openSignIn()}}><Flag/>Report question</button></div>}
        </div>
      </div>
      <section id="answers" className="answers-section">
        <div className="answers-heading"><h2>{question.answers.length} {question.answers.length===1?'answer':'answers'}</h2></div>
        {question.answers.length ? [...question.answers].sort((a,b)=>Number(b.accepted)-Number(a.accepted)).map(answer => <AnswerCard key={answer.id} answer={answer} questionId={question.id} canAccept={canAccept} accepted={answer.accepted}/>) : <div className="answer-empty"><img src="/assets/illustrations/empty-no-questions.svg" alt=""/><div><b>This conversation is just getting started.</b><p>If you know the area, you could be the one who helps.</p></div></div>}
        {canAccept
          ? <div className="answer-owner-note"><p>You can’t answer your own question. Edit it to add more details.</p><Link className="button button-outline" to={`/q/${question.id}/edit`}><Pencil size={16}/> Edit question</Link></div>
          : <AnswerComposer questionId={question.id} expanded={answerOpen} onToggle={()=>setAnswerOverride({key:locationKey,open:!answerOpen})} onDone={()=>{setAnswerOverride({key:locationKey,open:false});window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'})}}/>}
      </section>
    </div></div>{reportOpen && <ReportDialog onClose={() => setReportOpen(false)} onSubmit={submitReport}/>}</article>;
}

export function AskPage() {
  const draft=useLocation().state as {title?:string;body?:string;tags?:string;files?:File[];location?:PostLocation|null}|null
  const {places,home}=useCommunity().data!
  const [params]=useSearchParams()
  const requested=places.find(p=>p.slug===params.get('place'))
  const [optimizing,setOptimizing]=useState(false);
  const [files,setFiles]=useState<File[]>(draft?.files??[]);
  const navigate = useNavigate(); const { user, openSignIn } = useAuth();  const [step, setStep] = useState(draft?2:1); const [chosen,setPlaceSlug]=useState(''); const placeSlug=chosen || requested?.slug || home; const [title, setTitle] = useState(draft?.title??''); const [body, setBody] = useState(draft?.body??''); const [tags, setTags] = useState(draft?.tags??''); const [location,setLocation]=useState<PostLocation|null>(draft?.location??null); const [error, setError] = useState('');

  const place = places.find(item => item.slug === placeSlug)!;
  const all = useCommunity().data!.questions; const duplicates = title.trim().length >= 5 ? getQuestionSuggestions(title,all) : [];
  const [posting,setPosting]=useState(false); const [uploadProgress,setUploadProgress]=useState<number|null>(null); const next = async () => { setError(''); if (step === 1) { setStep(2); return; } if (step === 2) { if (title.trim().length < 15) { setError('Question titles need at least 15 characters.'); return; } setStep(3); return; } if (!user) { openSignIn(); return; } if(posting)return; setPosting(true); try {const question = await publishWithProgress<Question>("questions",{ title: title.trim(), body: body.trim(), tags: tags.split(',').map(tag => tag.trim().toLowerCase().replace(/^#/, '')).filter(Boolean).slice(0, 5), placeSlug, location },files,setUploadProgress);  navigate(`/q/${question.id}/${question.slug}`); }catch(err){setError((err as Error).message)}finally{setPosting(false);setUploadProgress(null)} };
  return <div className="ask-page page-enter"><Link to="/" className="back-link"><ArrowLeft size={15}/> Back to the feed</Link><div className="ask-page-intro"><span className="eyebrow"><MessageCircleQuestion size={13}/> ASK YOUR NEIGHBOURHOOD</span><h1>Good questions make<br/><em>good neighbours.</em></h1><p>A little context helps someone nearby give you a genuinely useful answer.</p></div><section className="ask-card"><div className="ask-progress"><span className="progress-caption">STEP {step} OF 3</span><div className="progress-track"><span style={{ width: `${step * 33.333}%` }}/></div><div className="progress-labels"><span className={step >= 1 ? 'done' : ''}>The place</span><span className={step >= 2 ? 'done' : ''}>Your question</span><span className={step >= 3 ? 'done' : ''}>A few details</span></div></div>
      {step === 1 && <div className="ask-step"><span className="step-icon"><MapPin size={18}/></span><span className="eyebrow">FIRST, SET THE SCENE</span><h2>Where is this about?</h2><p>Choose a neighbourhood so nearby people can find your question. Add a public map pin later if a specific place helps.</p><div className="stack-form"><LocationFields value={placeSlug} change={slug=>{if(slug!==placeSlug){setPlaceSlug(slug);setLocation(null)}}}/></div><button className="button primary-button ask-next" onClick={next}>Continue <ArrowRight size={16}/></button></div>}
      {step === 2 && <div className="ask-step"><button className="text-button step-back" disabled={optimizing||posting} onClick={() => setStep(1)}><ArrowLeft size={14}/> Change place</button><span className="ask-place-chip"><MapPin size={13}/>{place.name}</span><span className="eyebrow">WHAT WOULD YOU LIKE TO KNOW?</span><h2>Ask the thing you’re wondering.</h2><label className="field-label" htmlFor="question-title">A clear, specific question</label><input id="question-title" className="large-field" maxLength={MAX_TITLE} value={title} onChange={event => setTitle(event.target.value)} placeholder="e.g. Best filter coffee before work near the station?"/><span className="field-hint">{title.length}/{MAX_TITLE} · {title.length>=180?'Keep the question short and put details below.':'At least 15 characters'}</span><label className="field-label body-label" htmlFor="question-body">A little context (optional)</label><textarea id="question-body" rows={5} maxLength={10000} value={body} onChange={event => setBody(event.target.value)} placeholder="Add the details that might help a neighbour give you a great answer..."/><span className="field-hint">{body.length}/10,000</span><Picker files={files} change={setFiles} onBusy={setOptimizing} disabled={posting}/><PostLocationField center={cityCenter(place.city)} value={location} onChange={setLocation}/>{duplicates.length > 0 && <div className="duplicate-suggestions"><div className="duplicate-title"><Sparkles size={15}/><b>A neighbour may have asked something similar</b></div>{duplicates.slice(0, 2).map(item => <Link to={`/q/${item.id}/${item.slug}`} key={item.id}>{item.title}<ArrowRight size={13}/></Link>)}</div>}{error && <p className="form-error" role="alert">{error}</p>}<button className="button primary-button ask-next" disabled={optimizing||posting} onClick={next}>Add a few details <ArrowRight size={16}/></button></div>}
      {step === 3 && <div className="ask-step"><button className="text-button step-back" disabled={posting} onClick={() => setStep(2)}><ArrowLeft size={14}/> Edit question</button><span className="eyebrow">MAKE IT EASY TO FIND</span><h2>Add a couple of helpful topics.</h2><p>Tags connect your question to other neighbours looking for the same thing.</p><label className="field-label" htmlFor="question-tags">Topics, separated by commas</label><input id="question-tags" value={tags} onChange={event => setTags(event.target.value)} placeholder="coffee, breakfast, early-morning"/><span className="field-hint">Up to 5 topics. You can skip this.</span><div className="ask-preview"><span className="eyebrow">YOUR QUESTION</span><h3>{title}</h3>{body.trim()&&<p>{body}</p>}<Picker files={files}/><span><MapPin size={13}/>{place.name}, {place.city}{location?' · map pin included':''}</span></div>{uploadProgress!==null&&<div className="media-upload-progress" role="status"><span>Uploading attachments · {uploadProgress}%</span><progress max="100" value={uploadProgress}/></div>}{error && <p className="form-error" role="alert">{error}</p>}<button className="button primary-button ask-next" disabled={posting} onClick={next}>{posting ? uploadProgress===null?"Sharing…":`Uploading ${uploadProgress}%` : user ? 'Share with neighbours' : 'Sign in to share'} <ArrowRight size={16}/></button></div>}
    </section><p className="ask-kindness">Ask with care. Answer with kindness. That’s how local knowledge grows.</p></div>;
}

function EditQuestionForm({question}:{question:Question}){
  const navigate=useNavigate()
  const placeOptions=useCommunity().data!.places
  const [title,setTitle]=useState(question.title)
  const [body,setBody]=useState(question.body)
  const [placeSlug,setPlaceSlug]=useState(question.placeSlug)
  const [tags,setTags]=useState(question.tags.join(', '))
  const [location,setLocation]=useState<PostLocation|null>(question.location??null)
  const [keepMedia,setKeepMedia]=useState((question.media??[]).map(item=>item.id))
  const [files,setFiles]=useState<File[]>([])
  const [optimizing,setOptimizing]=useState(false)
  const [saving,setSaving]=useState(false)
  const [uploadProgress,setUploadProgress]=useState<number|null>(null)
  const [error,setError]=useState('')
  const place=placeOptions.find(item=>item.slug===placeSlug)!
  const hasChanges=title!==question.title||body!==question.body||placeSlug!==question.placeSlug||tags!==question.tags.join(', ')||
    JSON.stringify(location)!==JSON.stringify(question.location??null)||keepMedia.length!==(question.media??[]).length||files.length>0

  useEffect(()=>{
    if(!hasChanges)return
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''}
    window.addEventListener('beforeunload',warn)
    return()=>window.removeEventListener('beforeunload',warn)
  },[hasChanges])

  async function submit(event:FormEvent){
    event.preventDefault()
    if(saving||optimizing)return
    if(title.trim().length<15){setError('Question titles need at least 15 characters.');return}
    setSaving(true);setError('')
    const payload={title:title.trim(),body:body.trim(),placeSlug,tags:tags.split(',').map(tag=>tag.trim().toLowerCase().replace(/^#/, '')).filter(Boolean).slice(0,5),location,keepMediaIds:keepMedia}
    try{const updated=await editQuestion<Question>(question.id,payload,files,setUploadProgress);navigate(`/q/${updated.id}/${updated.slug}`)}
    catch(reason){setError((reason as Error).message)}finally{setSaving(false);setUploadProgress(null)}
  }

  return <div className="ask-page edit-question-page page-enter">
    <Link className="back-link" to={`/q/${question.id}/${question.slug}`}><ArrowLeft size={15}/> Back to question</Link>
    <div className="ask-page-intro"><span className="eyebrow"><Pencil size={13}/> YOUR QUESTION</span><h1>Make an update<br/><em>for your neighbours.</em></h1><p>You can edit the wording, neighbourhood, map pin, and attached media.</p></div>
    <form className="ask-card edit-question-card" onSubmit={submit}>
      <div className="ask-step">
        <div className="stack-form"><LocationFields value={placeSlug} change={slug=>{if(slug!==placeSlug){setPlaceSlug(slug);setLocation(null)}}}/></div>
        <label className="field-label" htmlFor="edit-title">Question</label>
        <input id="edit-title" className="large-field" maxLength={MAX_TITLE} value={title} onChange={event=>setTitle(event.target.value)}/>
        <span className="field-hint">{title.length}/{MAX_TITLE} · {title.length>=180?'Keep the question short and put details below.':'At least 15 characters'}</span>
        <label className="field-label body-label" htmlFor="edit-body">A little context (optional)</label>
        <textarea id="edit-body" rows={6} maxLength={10000} value={body} onChange={event=>setBody(event.target.value)}/>
        <span className="field-hint">{body.length}/10,000</span>
        <label className="field-label" htmlFor="edit-tags">Topics, separated by commas</label>
        <input id="edit-tags" value={tags} onChange={event=>setTags(event.target.value)} placeholder="food, transport, community"/>
        <PostLocationField center={cityCenter(place.city)} value={location} onChange={setLocation}/>
        <section className="edit-attachments"><div><h2>Photos and videos</h2><p>Keep any existing files or remove them before saving.</p></div>
          {(question.media??[]).length>0&&<div className="edit-existing-media">{question.media!.map((item,index)=>keepMedia.includes(item.id)&&<div className="edit-existing-media-item" key={item.id}>
            {item.type.startsWith('video/')?<video controls playsInline preload="metadata" src={`/api/media/${question.id}/${item.id}`} aria-label={`Existing video ${index+1}`}/>:<img src={`/api/media/${question.id}/${item.id}`} alt={`Existing attachment ${index+1}`}/>}
            <button type="button" className="button button-outline" onClick={()=>setKeepMedia(current=>current.filter(id=>id!==item.id))}><X size={14}/> Remove</button>
          </div>)}</div>}
          <Picker files={files} change={setFiles} onBusy={setOptimizing} disabled={saving||keepMedia.length+files.length>=4}/>
        </section>
        {uploadProgress!==null&&<div className="media-upload-progress" role="status"><span>Uploading attachments · {uploadProgress}%</span><progress max="100" value={uploadProgress}/></div>}
        {error&&<p role="alert" className="form-error">{error}</p>}
        <div className="edit-question-actions"><Link className="button button-outline" to={`/q/${question.id}/${question.slug}`} onClick={event=>{if(hasChanges&&!window.confirm('Discard your unsaved changes?'))event.preventDefault()}}>Cancel</Link>
          <button className="button primary-button" disabled={saving||optimizing}>{saving?uploadProgress===null?'Saving…':`Uploading ${uploadProgress}%`:'Save changes'} <Check size={16}/></button></div>
      </div>
    </form>
  </div>
}

export function EditQuestionPage(){
  const {id=''}=useParams()
  const {data}=useCommunity()
  const {user,openSignIn}=useAuth()
  const question=data?.questions.find(item=>item.id===id)
  if(!question)return <div className="empty-state"><h1>Question unavailable</h1><Link className="button primary-button" to="/">Back to the feed</Link></div>
  if(!user)return <div className="empty-state"><h1>Sign in to edit your question</h1><button className="button primary-button" onClick={openSignIn}>Sign in</button></div>
  if(question.author.id!==user.id)return <div className="empty-state"><h1>You can only edit your own questions.</h1><Link className="button primary-button" to={`/q/${question.id}/${question.slug}`}>Back to question</Link></div>
  return <EditQuestionForm key={question.id} question={question}/>
}

function getQuestionSuggestions(value: string, all: Question[]) { const parts = value.toLowerCase().split(/\s+/).filter(word => word.length > 3); return filterQuestions(all).filter(question => parts.some(word => `${question.title} ${question.body}`.toLowerCase().includes(word))); }
