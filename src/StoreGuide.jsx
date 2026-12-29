import { CloseButton } from './StoreDialogs'
import { createPortal } from 'react-dom'
import SizeGuide from './SizeGuide'
import { useEffect, useRef, useState } from 'react'
import './store-guide.css'

import { DEFAULT_STORE_SETTINGS as defaults } from './lib/storeSettings'
import { articleImage } from './lib/articles'

function helpTopics(store, payments) {
  const shipping = []
  if (store.delivery_enabled) {
    const standard = store.delivery_note === defaults.delivery_note && store.delivery_fee_note === defaults.delivery_fee_note
    shipping.push(['Entrega', standard
      ? 'Informe seu bairro pelo WhatsApp para consultar a disponibilidade, o prazo e a taxa de entrega.'
      : [...new Set([store.delivery_note, store.delivery_fee_note].filter(Boolean))].join(' ')])
  }
  if (store.pickup_enabled) shipping.push(['Retirada', store.pickup_note === defaults.pickup_note
    ? 'Combine o local e o horário com a Tai pelo WhatsApp.'
    : store.pickup_note])
  if (!shipping.length) shipping.push(['Como receber seu pedido', 'Consulte as opções disponíveis pelo WhatsApp.'])
  return [
    { title: 'Guia de medidas', sizing: true },
    { title: 'Entrega e retirada', steps: shipping },
    { title: 'Formas de pagamento', steps: [
      ['Opções na sacola', payments.join(' • ')],
      ['Como pagar', 'Escolha a forma de pagamento ao finalizar a sacola. Envie o pedido pelo WhatsApp e aguarde a confirmação do total e das instruções de pagamento pela equipe.'],
    ] },
    { title: 'Promoções e descontos', steps: [
      ['Confira a oferta', 'Consulte os modelos, cores, tamanhos e datas indicados na divulgação. Para saber se dois descontos podem ser usados juntos, envie a oferta à equipe antes de concluir o pedido.'],
      ['O valor ficou diferente?', 'Envie pelo WhatsApp o nome da peça e a imagem da promoção para a equipe conferir o preço.'],
    ] },
    { title: 'Perguntas frequentes', steps: [
      ['Como faço meu pedido?', 'Escolha a peça, confira cor e tamanho, adicione à sacola e preencha os dados pedidos. Quando o WhatsApp abrir, envie a mensagem para a equipe.'],
      ['Favoritar reserva a peça?', 'Não. O coração serve para encontrar a peça depois. Consulte a disponibilidade ao fazer o pedido.'],
      ['Meu tamanho está esgotado. E agora?', 'Envie o nome do modelo, tamanho e cor à Tai para consultar alternativas ou previsão de reposição.'],
      ['Como lavar minha peça?', 'Comece pela etiqueta do fabricante. Na página inicial, abra “Confira nossos conteúdos” para ver os guias de lavagem, secagem e organização.'],
    ] },
  ]
}

export function Reader({ item, close, phone, products, story = false }) {
  const dialog = useRef(null)
  const [failed, setFailed] = useState(false)
  const photo = story && !failed && articleImage(item.cover)
  const title = <h2 id="guide-title">{item.title || 'Sem título'}</h2>
  useEffect(() => {
    const el = dialog.current
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    el.showModal()
    return () => {
      document.body.style.overflow = previous
      if (el.open) el.close()
    }
  }, [])
  return <dialog ref={dialog} className={story ? 'tf-reader tf-story' : item.sizing ? 'tf-reader tg-dialog' : 'tf-reader'} aria-labelledby="guide-title"
    onClose={e => { if (!e.currentTarget.open) close() }}
    onClick={e => { if (e.target === e.currentTarget) dialog.current.close() }}>
    <div>
      <div className="tf-reader-bar">
        <span>{item.tag || (story ? 'Conteúdo' : 'Ajuda')}</span>
        <CloseButton aria-label="Fechar leitura" onClick={() => dialog.current.close()} />
      </div>
      <article>
        {photo ? <div className="tf-story-intro">
          <img alt="" width="1200" height="700" src={photo} onError={() => setFailed(true)} />
          {title}
        </div> : title}
        {item.sizing ? <SizeGuide products={products} phone={phone} /> : <>
        {item.steps.map(([title, copy], index) => <section key={index}>{title && <h3>{title}</h3>}<p>{copy}</p></section>)}
        <a href={'https://wa.me/' + phone + '?text=' + encodeURIComponent('Olá, Tai! Vim pelo site e tenho uma dúvida sobre ' + item.title + '.')} target="_blank" rel="noreferrer">Falar com a Tai no WhatsApp ↗</a>
        </>}
      </article>
    </div>
  </dialog>
}

export function StoreHelp({ store, payments, phone, products = [] }) {
  const [selected, setSelected] = useState(null)
  return <>
    <h3>Ajuda</h3>
    {helpTopics(store, payments).map(item => <button type="button" key={item.title}
      onClick={() => setSelected(item)}>{item.title}</button>)}
    {selected && createPortal(<Reader products={products} item={selected} phone={phone} close={() => setSelected(null)} />, document.body)}
  </>
}

export function CareGuides({ phone, articles }) {
  const [selected, setSelected] = useState(null)
  const track = useRef(null)
  if (!articles?.length) return null
  function move(direction) {
    const el = track.current
    if (el.children.length < 2) return
    const end = el.scrollWidth - el.clientWidth
    let left = el.scrollLeft + direction * (el.children[1].offsetLeft - el.children[0].offsetLeft)
    if (direction > 0 && el.scrollLeft >= end - 2) left = 0
    if (direction < 0 && el.scrollLeft < 2) left = end
    el.scrollTo({ left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  return <section id="conteudos" className="tf-guides" aria-labelledby="tf-guides-title">
    <div className="tf-guides-head">
      <h2 id="tf-guides-title">Confira nossos conteúdos</h2>
      {articles.length > 1 && <>
      <button type="button" aria-label="Conteúdo anterior" onClick={() => move(-1)}>←</button>
      <button type="button" aria-label="Próximo conteúdo" onClick={() => move(1)}>→</button>
      </>}
    </div>
    <div className="tf-guides-track" ref={track}>
      {articles.map(item => {
        const src = articleImage(item.cover)
        return <button type="button" key={item.id || item.tag} onClick={() => setSelected(item)}>
          <span className="tf-guides-photo">
            {src && <img width="1200" height="700" loading="lazy" alt="" src={src} onError={e => { e.target.hidden = true }} />}
          </span>
          <small>{item.tag}</small>
          <strong>{item.title}</strong>
        </button>
      })}
    </div>
    {selected && createPortal(<Reader story item={selected} phone={phone} close={() => setSelected(null)} />, document.body)}
  </section>
}
