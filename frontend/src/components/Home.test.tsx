import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LocationFields } from './Home'

vi.mock('../lib/community',()=>({
  useCommunity:()=>({data:{places:[
    {slug:'vashi',name:'Vashi',city:'Navi Mumbai'},
    {slug:'bhandup',name:'Bhandup',city:'Mumbai'},
    {slug:'andheri-east',name:'Andheri East',city:'Mumbai'},
  ]}})
}))

afterEach(cleanup)

function Picker({confirm}:{confirm:(value:string)=>void}){
  const [value,change]=useState('vashi')
  return <form onSubmit={event=>{event.preventDefault();confirm(value)}}>
    <LocationFields value={value} change={change}/>
    <button type="submit">Confirm hometown</button>
  </form>
}

it.each(['click','Enter','dropdown'])('collapses after choosing a neighbourhood via %s',async method=>{
  const user=userEvent.setup()
  const confirm=vi.fn()
  render(<Picker confirm={confirm}/>)
  if(method==='dropdown'){
    await user.selectOptions(screen.getByLabelText('City'),'Mumbai')
    await user.selectOptions(screen.getByLabelText('Neighbourhood'),'andheri-east')
  }else{
    await user.type(screen.getByRole('searchbox'),'Andheri East')
    if(method==='click')await user.click(screen.getByRole('button',{name:/Andheri East/}))
    else await user.keyboard('{Enter}')
  }
  expect(screen.queryByRole('searchbox')).toBeNull()
  expect(screen.queryAllByRole('combobox')).toHaveLength(0)
  expect(screen.getByText('Andheri East')).toBeTruthy()
  expect(screen.getByText('Mumbai')).toBeTruthy()
  await user.click(screen.getByRole('button',{name:/Change neighbourhood/}))
  expect(document.activeElement).toBe(screen.getByRole('searchbox'))
  expect(screen.getByDisplayValue('Andheri East')).toBeTruthy()
  await user.type(screen.getByRole('searchbox'),'Bhandup{Enter}')
  expect(confirm).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button',{name:'Confirm hometown'}))
  expect(confirm).toHaveBeenCalledWith('bhandup')
})
