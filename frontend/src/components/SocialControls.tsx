import { Check, UserPlus, UserRoundMinus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { action, useCommunity } from '../lib/community'
import { useAuth } from '../lib/auth-context'

export function FriendButton({personId,label}:{personId:string;label:string}) {
  const state=useCommunity().data!
  const {user,openSignIn}=useAuth()
  if(user?.id===personId)return null
  if(!user)return <button className="button primary-button" onClick={openSignIn}><UserPlus size={15}/> Add friend · {label}</button>
  const friend=state.friends.some(item=>item.id===personId)
  const sent=state.sentFriendRequests.includes(personId)
  const incoming=state.friendRequests.some(item=>item.person.id===personId)
  if(friend)return <button className="button social-secondary" onClick={()=>action('friends/'+personId+'/remove')}><Check size={15}/> Friends · remove</button>
  if(incoming)return <Link className="button social-secondary" to="/friends">Respond to request</Link>
  if(sent)return <button className="button social-secondary" onClick={()=>action('friends/requests/'+personId+'/cancel')}>Request sent · cancel</button>
  return <button className="button primary-button" onClick={()=>user?action('friends/requests/'+personId):openSignIn()}><UserPlus size={15}/> Add friend · {label}</button>
}

export function RequestActions({requestId}:{requestId:string}) {
  return <div className="social-actions"><button className="button primary-button" onClick={()=>action('friends/requests/'+requestId+'/accept')}><Check size={15}/> Accept</button><button className="button button-outline" onClick={()=>action('friends/requests/'+requestId+'/decline')}><UserRoundMinus size={15}/> Decline</button></div>
}
