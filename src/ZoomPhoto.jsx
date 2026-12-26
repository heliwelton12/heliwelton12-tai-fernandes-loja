import {useRef, useState} from 'react'

export default function ZoomPhoto({src,alt}) {
  const [zoom,setZoom] = useState(false)
  const drag = useRef(null)
  function focus(e) {
    const box = e.currentTarget.getBoundingClientRect()
    const pct = n => Math.min(100,Math.max(0,n*100))
    e.currentTarget.style.setProperty('--focus', e.detail === 0 && e.type==='click' ? 'center' :
      pct((e.clientX-box.left)/box.width)+'% '+pct((e.clientY-box.top)/box.height)+'%')
  }
  return <button type="button" className="tf-zoom" aria-pressed={zoom}
    aria-label={(zoom?'Reduzir foto de ':'Ampliar foto de ')+alt}
    onPointerDown={e=>{
      drag.current={x:e.clientX,y:e.clientY}
      if(zoom)e.currentTarget.setPointerCapture(e.pointerId)
    }}
    onPointerMove={e=>{
      if(!zoom)return
      const start=drag.current
      if(start && e.buttons && Math.hypot(e.clientX-start.x,e.clientY-start.y)>6)start.moved=true
      focus(e)
    }}
    onKeyDown={e=>{if(e.key==='Escape' && zoom){e.stopPropagation();setZoom(false)}}}
    onClick={e=>{
      if(e.detail && drag.current?.moved)return
      focus(e)
      setZoom(!zoom)
    }}>
    <img src={src} alt={alt} draggable={false}/>
    <span aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" strokeWidth="1.7" fill="none"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22M6 10H14"/>{!zoom&&<path d="M10 6V14"/>}</svg></span>
  </button>
}
