import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, Eye, EyeOff, UserRound, X } from 'lucide-react'
import { LocationFields } from './Home'
import { useCommunity, save, action } from '../lib/community'
import { AuthContext } from '../lib/auth-context'
import './auth.css'

type Mode = 'login' | 'guest' | 'register'
type Step = 'credentials' | 'home' | 'about'

function SignInDialog({upgrade,onStart,onClose}:{upgrade:boolean;onStart:()=>void;onClose:()=>void}) {
  const community=useCommunity().data!
  const [mode,setMode]=useState<Mode>('login')
  const [step,setStep]=useState<Step>('credentials')
  const [selection,setHome]=useState('')
  const home=selection||community.home
  const [age,setAge]=useState('')
  const [gender,setGender]=useState('')
  const [password,setPassword]=useState('')
  const [visible,setVisible]=useState(false)
  const [busy,setBusy]=useState(false)
  const [name,setName]=useState(community.guestName??'')
  const [email,setEmail]=useState('')
  const [error,setError]=useState('')
  const title=useRef<HTMLHeadingElement>(null)
  const guest=mode==='guest'
  const login=mode==='login'
  const credentials=step==='credentials'
  const canClose=upgrade&&!busy&&!community.user
  const heading=step==='home'?'Where do you live?':step==='about'?'A little about you':login?'Welcome back':guest?'Browse as a guest':'Create your account'
  const hint=step==='home'?'Choose the neighbourhood to show as your hometown.':
    step==='about'?'These details are private. You can skip both questions.':
    login?'Sign in to join the conversation.':guest?'Read questions and answers without an email. Sign in to post.':'Your name will appear alongside your posts.'
  const submitLabel=login?(credentials?'Sign in':'Confirm hometown'):step==='about'?(guest?'Explore AskLocals':'Create account'):'Continue'

  useEffect(()=>{
    title.current?.focus({preventScroll:true})
    title.current?.closest('.auth-screen')?.scrollTo(0,0)
  },[mode,step])
  function switchMode(next:Mode) {
    setError('')
    setPassword('')
    setVisible(false)
    setMode(next)
  }
  async function submit(event:FormEvent) {
    event.preventDefault()
    if(busy)return
    setError('')
    if(!login&&credentials){
      if(!name.trim()){setError('Enter a display name.');return}
      setStep('home')
      return
    }
    if(!login&&step==='home'){setStep('about');return}
    setBusy(true)
    onStart()
    try {
      if(login&&credentials){
        await save('auth/login',{email:email.trim(),password})
        setPassword('')
        setHome('')
        setStep('home')
        return
      }
      if(login){
        if(home!==community.home)await save('auth/home',{home})
      }else{
        const details={name:name.trim(),home,age:age?Number(age):null,gender:gender||null}
        if(guest)await save('auth/guest',details)
        else await save('auth/register',{...details,email:email.trim(),password})
      }
      onClose()
    }catch(err){setError((err as Error).message)}
    finally{setBusy(false)}
  }

  return <div className="auth-screen" role={upgrade?'dialog':'main'} aria-modal={upgrade||undefined} aria-labelledby="signin-title" onKeyDown={e=>{if(e.key==='Escape'&&canClose)onClose()}}>
    <section className="sign-in-dialog">
      <div className="auth-city">
        <div className="al-brand"><img className="al-brand-mark" src="/logo-mark.png" alt=""/>Ask<span>Locals</span></div>
        <p>Your<br/>neighbourhood,<br/><strong>answered.</strong></p>
      </div>
      <div className="auth-panel">
        {canClose&&<button className="icon-button dialog-close" aria-label="Close sign in" onClick={onClose}><X/></button>}
        {!login&&<div className="auth-progress">Step {credentials?1:step==='home'?2:3} of 3
          <div className="signup-progress"><div style={{width:credentials?'33.33%':step==='home'?'66.66%':'100%'}}/></div></div>}
        <h1 id="signin-title" tabIndex={-1} ref={title}>{heading}</h1>
        <p>{hint}</p>
        <form key={step} onSubmit={submit} className="stack-form">
          {credentials&&!login&&<label>Your name<input required maxLength={50} value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>}
          {credentials&&!guest&&<>
            <label>Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
            <div className="auth-password">
              <label>Password<input type={visible?'text':'password'} required minLength={10} maxLength={128} placeholder={login?'Enter your password':'At least 10 characters'} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={login?'current-password':'new-password'}/></label>
              <button className="icon-button" type="button" aria-label={visible?'Hide password':'Show password'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={21}/>:<Eye size={21}/>}</button>
            </div>
          </>}
          {step==='home'&&<LocationFields value={home} change={setHome}/>}
          {step==='about'&&<>
            <label>Age (optional)<input type="number" inputMode="numeric" min={1} max={120} value={age} onChange={e=>setAge(e.target.value)}/></label>
            <label>Gender (optional)<select value={gender} onChange={e=>setGender(e.target.value)}>
              <option value="">Prefer not to say</option><option value="woman">Woman</option><option value="man">Man</option>
              <option value="nonbinary">Non-binary</option><option value="other">Another gender</option>
            </select></label>
          </>}
          {error&&<p role="alert" className="form-error">{error}</p>}
          <button className="button primary-button" type="submit" disabled={busy}>{busy?'Please wait…':submitLabel}<ArrowRight size={20}/></button>
          {!login&&!credentials&&<button type="button" className="text-button" disabled={busy} onClick={()=>{setError('');setStep(step==='about'?'home':'credentials')}}>Back</button>}
        </form>
        {credentials&&<div className="auth-switch">
          {login?<>New here? <button disabled={busy} onClick={()=>switchMode('register')}>Create an account</button></>:<button disabled={busy} onClick={()=>switchMode('login')}>Back to sign in</button>}
        </div>}
        {login&&credentials&&!upgrade&&<>
          <div className="auth-or">or</div>
          <button className="button button-outline full-button" disabled={busy} onClick={()=>switchMode('guest')}><UserRound size={20}/>Continue as guest</button>
        </>}
      </div>
    </section>
  </div>
}

export function AuthProvider({children}:{children:ReactNode}) {
  const {data,isPending,refetch}=useCommunity()
  const [prompt,setPrompt]=useState<'gate'|'upgrade'|null>(null)
  if(!data)return <div className="empty-state">{isPending?'Loading AskLocals…':<><h2>Cannot reach AskLocals</h2><button className="button primary-button" onClick={()=>refetch()}>Try again</button></>}</div>
  const gate=(!data.user&&!data.guestName)||prompt==='gate'
  const value={user:data.user,signOut:()=>action('auth/logout'),openSignIn:()=>setPrompt('upgrade')}
  return <AuthContext.Provider value={value}>
    {!gate&&<div inert={prompt==='upgrade'}>{children}</div>}
    {(gate||prompt)&&<SignInDialog upgrade={!gate} onStart={()=>{if(gate)setPrompt('gate')}} onClose={()=>setPrompt(null)}/>}
  </AuthContext.Provider>
}
