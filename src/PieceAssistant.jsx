import {lunaStatus,enhance} from './lib/lunaCloud.js'
import {useRef,useState,useEffect} from 'react'
import {questions,answer} from './lib/pieceAssistant.js'
import {ideas,shopQuestions,recommend,money} from './lib/luna.js'

function Mark(){
 return <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
   <circle cx="20" cy="20" r="20" fill="#f9e6eb"/>
   <path fill="#a33759" d="M22 8A12 12 0 1 0 32 25A11 11 0 0 1 22 8"/>
   <path fill="#c25976" d="M28 8Q28 15 35 15Q28 15 28 22Q28 15 21 15Q28 15 28 8"/>
 </svg>
}

export default function PieceAssistant({product,store,payments,phone,products,onOpen,onCategory,launcher,hidden}){
 const box=useRef(null), log=useRef(null), last=useRef(null)
 const [messages,setMessages]=useState([])
 const [draft,setDraft]=useState('')
 const [online,setOnline]=useState(false)
 const [pending,setPending]=useState('')
 useEffect(()=>{lunaStatus().then(setOnline)},[])
 const prompts=product?questions(product):[...ideas,...shopQuestions]
 const latest=messages.at(-1)
 useEffect(()=>{
   if(last.current)log.current.scrollTop=last.current.offsetTop-10
 },[messages])
 async function ask(text){
   const q=text.trim()
   if(!q||pending)return
   if(/^(nova busca|recomeçar|limpar filtros)$/i.test(q)){setMessages([]);setDraft('');return}
   const filters=[...messages].reverse().find(m=>m.filters)?.filters
   let response=recommend(q,products,filters,!!product)
   if(!response){
     if(!product&&/^(oi+|olá|ola|bom dia|boa tarde|boa noite)[!. ]*$/i.test(q)) response={text:'Oi! Você procura algo para uma ocasião especial ou para o dia a dia?'}
     else if(product||/pix|pagar|pagamento|cartão|dinheiro|frete|entrega|retirada|parcel|envio/i.test(q)) response=answer(q,product||{},store,payments)
     else response={text:'Me conte o que procura. Posso sugerir uma peça para um encontro, um presente ou uma noite de descanso.',contact:true}
   }
   if(!box.current.open)box.current.showModal()
   if(online){
     setPending(q)
     try { 
       response=await enhance({q,product,products,messages,response,filters})
       if(response.ai!==true)response={...response,ai:false}
     }
     finally { setPending('') }
   }
   setMessages(prev=>[...prev,{q,...response}])
 }
 const options=items=><div className="lia-prompts">{items.map(q=><button type="button" key={q} disabled={!!pending} onClick={()=>ask(q)}>{q}</button>)}</div>
 return <section className={'lia'+(product?'':' luna-global')} aria-label={product?'Perguntas sobre a peça':'Ajuda para escolher'}>
   {product?<><button className="lia-launch" type="button" onClick={()=>box.current.showModal()}>
     <Mark/><span>Fale com a Luna<small>Assistente virtual da Tai Fernandes</small></span><span aria-hidden="true">›</span>
   </button>{options(prompts)}</>:<button ref={launcher} type="button" className="luna-float" hidden={hidden} aria-label="Fale com a Luna" onClick={()=>box.current.showModal()}><Mark/>Luna</button>}
   <dialog ref={box} aria-label="Luna, assistente virtual" onClick={event=>{if(event.target===box.current)box.current.close()}}>
     <div className="lia-chat">
       <header><Mark/><strong>Luna<small>Assistente virtual da Tai Fernandes</small></strong>
       <button type="button" aria-label="Fechar conversa" onClick={()=>box.current.close()}>×</button></header>
       {product&&<div className="lia-product"><img alt="" src={product.image}/><b>{product.name}</b></div>}
       <div className="lia-log" role="log" ref={log} aria-live="polite">
         <p>Oi! Sou a Luna. {product?'O que você quer saber sobre esta peça?':'Posso te ajudar a escolher. Para qual ocasião você procura uma peça?'}</p>
         {messages.map(({q,text,contact,cards,filters,category},i)=><div key={i} ref={i===messages.length-1?last:null}>
           <p className="lia-mine">{q}</p>
           <p>{text}
           {contact&&phone&&<a target="_blank" rel="noopener noreferrer" href={'https://wa.me/'+phone+'?text='+encodeURIComponent('Olá! '+(product?'Tenho uma dúvida sobre '+product.name+'. ':'')+q)}>Falar com a equipe no WhatsApp ↗</a>}</p>
           {cards?.map(({p,photo,chosen,chosenSize,availability,detail})=><button key={p.id} type="button" className="luna-card" onClick={()=>{box.current.close();onOpen(p,chosenSize||filters?.size,chosen)}}>
             {photo&&<img alt="" src={photo} loading="lazy"/>}<span><small className="luna-card-category">{p.category}</small><b>{p.name}</b>{detail&&<small>{detail}</small>}{!p.sizes?.length&&<small>Tamanho a confirmar</small>}{availability&&<small className="luna-availability">{availability}</small>}<strong>{money(p.price)} · Ver peça →</strong></span>
           </button>)}
           {category&&onCategory&&<button type="button" className="luna-category-link" onClick={()=>{box.current.close();onCategory(category)}}>Ver toda a categoria {category} →</button>}
         </div>)}
         {pending&&<div role="status" ref={node=>{if(node)node.scrollIntoView({block:'nearest'})}}><p className="lia-mine">{pending}</p><p>Luna está respondendo…</p></div>}
         {options(latest?.next||prompts.filter(q=>!messages.some(m=>m.q===q)))}
       </div>
       {online&&<small style={{padding:'5px 16px'}}>{latest?.ai===false?'Modo catálogo nesta resposta.':'Conversa com IA da Cloudflare.'} Evite dados pessoais.</small>}
       <form onSubmit={e=>{e.preventDefault();if(pending)return;ask(draft);setDraft('')}}>
         <input aria-label="Sua pergunta" value={draft} maxLength={320} autoComplete="off" onChange={e=>setDraft(e.target.value)} placeholder="Escreva sua pergunta…"/>
         <button type="submit" aria-label="Enviar pergunta" disabled={!!pending||!draft.trim()}>↑</button>
       </form>
     </div>
   </dialog>
 </section>
}
