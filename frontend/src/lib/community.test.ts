import { expect, it } from 'vitest'
import { cityFirst, filterQuestions, groupNotices, notifications, followed, neighbours, questionsForFeed } from './community'
import { seedState } from './demo-data'

it('filters without changing the cached question order', () => {
  const input = structuredClone(seedState.questions)
  const sample = input[0]
  const results = filterQuestions(input, { placeSlug: sample.placeSlug, query: sample.title, sort: 'top' })
  expect(results).toContain(sample)
  expect(results.every(q => q.placeSlug === sample.placeSlug)).toBe(true)
  expect(input).toEqual(seedState.questions)
})

it('sorts the oldest posts first when selected',()=>{
  const sample=seedState.questions[0]
  const posts=[
    {...sample,id:'new',createdAt:'2026-03-01T00:00:00Z'},
    {...sample,id:'old',createdAt:'2026-01-01T00:00:00Z'},
    {...sample,id:'middle',createdAt:'2026-02-01T00:00:00Z'},
  ]
  expect(filterQuestions(posts,{sort:'oldest'}).map(q=>q.id)).toEqual(['old','middle','new'])
})

it('shows replies only to the question owner and excludes self replies', () => {
  const q = structuredClone(seedState.questions.find(item => item.answers.length)!)
  const a = q.answers[0]
  a.author = { ...a.author, id: 'other' }
  q.answers = [a]
  const state = { ...seedState, questions: [q], user: q.author, people: [], moderator: false }
  expect(notifications(state).map(n => n.id)).toEqual([a.id])
  expect(notifications({...state, user:null})).toEqual([])
  a.author = q.author
  a.accepted = false
  expect(notifications(state)).toEqual([])
})

it('keeps feeds newest first across neighbourhoods, including Nearby and Following',()=>{
  const places=['home','one','two'].map(slug=>({slug,name:slug,city:'A'}))
  const posts=['two','one','home','two'].map((placeSlug,i)=>({
    ...seedState.questions[0],placeSlug,answers:[],id:String(i),createdAt:'2026-01-0'+(i+1)+'T00:00:00Z'
  }))
  const sorted=filterQuestions(posts)
  for(const tab of ['all','following','unanswered','nearby']){
    const results=questionsForFeed(sorted,places,'home',tab,places.map(p=>'place:'+p.slug),tab==='nearby')
    expect(results.map(q=>q.id)).toEqual(tab==='nearby'?['3','1','0']:['3','2','1','0'])
  }
})

it('shows posts from every city in For You and unanswered feeds',()=>{
  const places=[{slug:'home',name:'Home',city:'A'},{slug:'nearby',name:'Nearby',city:'A'},{slug:'far',name:'Far',city:'B'}]
  const posts=['far','nearby','home'].map((placeSlug,i)=>({...seedState.questions[0],id:String(i),placeSlug,answers:[]}))
  expect(questionsForFeed(posts,places,'home','all',[]).map(q=>q.id)).toEqual(['0','1','2'])
  expect(questionsForFeed(posts,places,'home','unanswered',[]).map(q=>q.id)).toEqual(['0','1','2'])
  expect(questionsForFeed(posts,places,'home','primary',[]).map(q=>q.id)).toEqual(['2'])
  expect(questionsForFeed(posts,places,'home','nearby',[],true).map(q=>q.id)).toEqual(['1'])
})

it('keeps community and author follows distinct, without duplicate posts',()=>{
  const q=seedState.questions[0]
  expect(followed([q],[])).toEqual([])
  expect(followed([q],['place:'+q.placeSlug,'person:'+q.author.id])).toEqual([q])
  expect(followed([q],['person:'+q.author.id])).toEqual([q])
})
it('orders the Vashi sidebar and excludes unrelated cities',()=>{
  const places=['vashi','kopar-khairane','nerul','sanpada','outside'].map(slug=>({slug,name:slug,city:slug==='outside'?'B':'A'}))
  expect(neighbours(places,places[0]).map(p=>p.slug)).toEqual(['sanpada','nerul','kopar-khairane'])
})

it('requires every search term, even when matching across fields',()=>{
  const post={...seedState.questions[0],title:'Local buses',placeName:'Vashi',body:'Where?',tags:[]}
  expect(filterQuestions([post],{query:'  vashi BUSES '})).toEqual([post])
  expect(filterQuestions([post],{query:'Vashi coffee'})).toEqual([])
})

it('puts the current city first without changing catalogue order within cities',()=>{
  const places=['B','A','B','A'].map((city,i)=>({city,slug:String(i),name:String(i)}))
  expect(cityFirst(places,'3').map(p=>p.slug)).toEqual(['1','3','0','2'])
  expect(places[0].slug).toBe('0')
})

it('routes private group chat, post and comment notices to their room',()=>{
  const group={
    id:'group-1',name:'Friends',description:'',ownerId:'me',members:[],createdAt:'2026-04-01T00:00:00Z',
    lastChat:{id:'chat-1',entryId:'chat-1',authorId:'friend',createdAt:'2026-04-01T10:00:00Z',kind:'chat' as const},
    lastPost:{id:'reply-1',entryId:'post-1',authorId:'friend',createdAt:'2026-04-01T11:00:00Z',kind:'comment' as const}
  }
  const items=groupNotices(group,'me')
  expect(items.map(item=>item.id)).toEqual(['group-reply-1','group-chat-1'])
  expect(items[0].to).toBe('/groups/group-1?tab=posts&post=post-1')
  expect(items[1].to).toBe('/groups/group-1')
  expect(groupNotices(group,'friend')).toEqual([])
})
