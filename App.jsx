import React from 'react'
import { useState,useEffect } from 'react';
import "./App.css"
function App() {

  let [Content,setContent] = useState("")
  let [Status , setStatus] = useState()
  useEffect(()=>{
    
    let Address = setInterval(()=>{
      setStatus("Saved")
      localStorage.setItem("Document",Content)
    },2000)
    return ()=>{
      setStatus("Saving")
      console.log("Cleared")
      clearInterval(Address)
    }
  },[Content])
  return(
    <div>
      <h1 className={Status == "Saving" ?'success': 'process'}>Status : {Status}</h1>
      <textarea 
        value={Content}
        onChange={(event)=>setContent(event.target.value)}
      >
      </textarea>
    </div>
  )


}

export default App