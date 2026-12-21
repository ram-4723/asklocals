import { useMutation, useIsMutating } from '@tanstack/react-query'
import { Heart } from 'lucide-react'
import { queryClient, useCommunity, save, notifyError, type State } from '../lib/community'
import { useAuth } from '../lib/auth-context'

type Target = { questionId:string; targetType:'QUESTION'|'ANSWER'; targetId:string; score:number }

export function VoteControl({questionId,targetType,targetId,score}:Target) {
  const {user,openSignIn}=useAuth()
  const key=user?.id+':'+targetType+':'+targetId
  const liked=useCommunity().data?.votes[key]===1
  const mutationKey=['like',key]
  const busy=useIsMutating({mutationKey})>0
  const mutation=useMutation({
    mutationKey,
    mutationFn:()=>save('questions/'+questionId+'/vote/'+targetId+'/1'),
    onMutate:async()=>{
      await queryClient.cancelQueries({queryKey:['community']})
      const previous=queryClient.getQueryData<State>(['community'])
      if(!previous || previous.user?.id!==user?.id) throw new Error('Sign in again to like this post.')
      const votes={...previous.votes}
      if(liked) delete votes[key]
      else votes[key]=1
      const change=(count:number)=>Math.max(0,count+(liked?-1:1))
      const questions=previous.questions.map(q=>{
        if(q.id!==questionId) return q
        if(targetType==='QUESTION') return {...q,score:change(q.score)}
        return {...q,answers:q.answers.map(a=>a.id===targetId?{...a,score:change(a.score)}:a)}
      })
      return {previous,optimistic:queryClient.setQueryData(['community'],{...previous,votes,questions})}
    },
    onError:(error,_input,snapshot)=>{
      // A refetch or another action may have updated the cache in the meantime.
      if(snapshot && queryClient.getQueryData(['community'])===snapshot.optimistic)
        queryClient.setQueryData(['community'],snapshot.previous)
      notifyError(error.message || 'Could not update your like. Please try again.')
      void queryClient.invalidateQueries({queryKey:['community']})
    },
    onSuccess:()=>queryClient.invalidateQueries({queryKey:['profile']}),
  })
  return <button type="button" className="like-button" aria-label={liked?'Unlike':'Like'}
    aria-pressed={liked} aria-disabled={busy}
    onClick={()=>{if(!user)openSignIn();else if(!busy)mutation.mutate()}}>
    <Heart size={18} fill={liked?'currentColor':'none'} aria-hidden="true"/>
    <span className="like-count" aria-live="polite">{Math.max(0,score)}</span>
  </button>
}
