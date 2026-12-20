import { LocationFields } from './Home';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCommunity, save, action } from '../lib/community';
import { useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, MapPin, Sparkles, X } from 'lucide-react';
import { AuthContext } from '../lib/auth-context';


function SignInDialog({ onClose }: { onClose: () => void }) {
  const navigate=useNavigate()
  const {pathname}=useLocation()
  const composing=pathname==='/ask'||pathname.startsWith('/q/')
  const [step,setStep]=useState(0)
  const register=step>0
  const [home,setHome]=useState(useCommunity().data!.home)
  const [age,setAge]=useState('')
  const [gender,setGender]=useState('')
  const headings=['Welcome back.','What’s your name?','Where do you live?','A little about you.','You’re all set!']
  const hints=['Sign in to ask questions and save helpful answers.','Your display name appears on your posts.','Your neighbourhood comes first in your feed. Only your city appears on your profile.','Both answers are optional and private. They won’t affect your feed.','Your local feed is ready.']
  const [password,setPassword] = useState('')
  const [busy,setBusy] = useState(false)
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [error, setError] = useState(''); const reduce = useReducedMotion();
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setError('')
    if(step===1 && !name.trim()){setError('Enter a display name.');return}
    if(step===1 || step===2){setStep(step+1);return}
    if(step===4){onClose();if(!composing)navigate('/');return}
    setBusy(true)
    try {
      await save(register ? 'auth/register' : 'auth/login', {email:email.trim(),password,...(register?{name:name.trim(),home,age:age?Number(age):null,gender:gender||null}:{})})
      if(register){setPassword('');setStep(4)} else onClose()
    } catch (err) { setError((err as Error).message) }
    finally { setBusy(false) }
  }
  return <motion.div className="dialog-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <motion.section className="dialog sign-in-dialog" role="dialog" aria-modal="true" aria-labelledby="signin-title" onKeyDown={e=>{if(e.key==='Escape')onClose()}} initial={reduce ? false : { opacity: 0, y: 12, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}>
      <button className="icon-button dialog-close" autoFocus aria-label="Close sign in" onClick={onClose}><X size={18}/></button>
      <span className="dialog-mark"><MapPin size={18}/></span>
      <p className="eyebrow">{register && step<4 ? 'STEP '+step+' OF 3' : 'ASKLOCALS'}</p>
      <h2 id="signin-title">{headings[step]}</h2><p className="muted-copy">{hints[step]}</p>
      {register && <div className="signup-progress"><div style={{width:Math.min(100,step*100/3)+'%'}}/></div>}
      <form key={step} onSubmit={submit} className="stack-form">
        {step===1 && <label>Your name<input required maxLength={50} value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>}
        {step<2 && <>
          <label>Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
          <label>Password<input type="password" required minLength={10} maxLength={128} placeholder="At least 10 characters" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={register?'new-password':'current-password'}/></label>
        </>}
        {step===2 && <LocationFields value={home} change={setHome}/>}
        {step===3 && <>
          <label>Age (optional)<input type="number" inputMode="numeric" min={1} max={120} value={age} onChange={e=>setAge(e.target.value)}/></label>
          <label>Gender (optional)<select value={gender} onChange={e=>setGender(e.target.value)}>
            <option value="">Prefer not to say</option><option value="woman">Woman</option><option value="man">Man</option>
            <option value="nonbinary">Non-binary</option><option value="other">Another gender</option>
          </select></label>
        </>}
        {error && <p role="alert" className="form-error">{error}</p>}
        <button className="button primary-button full-button" type="submit" disabled={busy}>{busy?'Please wait…':['Sign in','Continue','Continue','Create account',composing?'Continue writing':'See my feed'][step]} <ArrowRight size={16}/></button>
        {step>1 && step<4 && <button type="button" className="text-button" disabled={busy} onClick={()=>{setError('');setStep(step-1)}}>Back</button>}
      </form>
      {step<2 && <p className="demo-notice"><Sparkles size={13}/> <button className="text-button" disabled={busy} onClick={()=>{setStep(register?0:1);setError('');setPassword('')}}>{register?'Already registered? Sign in':'New here? Create an account'}</button></p>}
    </motion.section>
  </motion.div>;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const {data,isPending,refetch} = useCommunity()
  const [dialog, setDialog] = useState(false);
  if (!data) return <div className="empty-state">{isPending ? 'Loading AskLocals…' : <><h2>Cannot reach AskLocals</h2><button className="button primary-button" onClick={()=>refetch()}>Try again</button></>}</div>
  const value = { user:data.user, signOut:()=>action('auth/logout'), openSignIn:()=>setDialog(true) }
  return <AuthContext.Provider value={value}>{children}<AnimatePresence>{dialog && <SignInDialog onClose={() => setDialog(false)}/>}</AnimatePresence></AuthContext.Provider>;
}
