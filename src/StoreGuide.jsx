import { useEffect, useRef, useState } from 'react'
import './store-guide.css'

import { articleImage } from './lib/articles'

function helpTopics(store, payments) {
  const shipping = []
  if (store.delivery_enabled) shipping.push(['Entrega', [store.delivery_note, store.delivery_fee_note].filter(Boolean).join(' ')])
  if (store.pickup_enabled) shipping.push(['Retirada', store.pickup_note])
  shipping.push(['Antes de fechar o pedido', 'Confirme pelo WhatsApp as opções para sua região, o prazo e o valor total antes de pagar.'])
  return [
    { title: 'Guia de medidas', steps: [
      ['Como medir', 'Use uma fita métrica em centímetros. Mantenha a fita paralela ao chão, encostada no corpo sem apertar.'],
      ['Busto e abaixo do busto', 'Meça ao redor da parte mais cheia dos seios. Depois, tire outra medida logo abaixo deles, onde fica a faixa do sutiã.'],
      ['Cintura e quadril', 'Meça a cintura na parte mais estreita do tronco. Para o quadril, passe a fita pela parte mais larga, incluindo o bumbum.'],
      ['Qual tamanho escolher?', 'A modelagem varia entre marcas. Diga à Tai o nome da peça e peça a tabela daquele modelo para comparar com suas medidas.'],
    ] },
    { title: 'Entrega e retirada', steps: shipping },
    { title: 'Formas de pagamento', steps: [
      ['Opções na sacola', payments.join(' • ')],
      ['Como pagar', 'Escolha a forma de pagamento ao finalizar a sacola. Envie o pedido pelo WhatsApp e aguarde a confirmação do total e das instruções de pagamento pela equipe.'],
    ] },
    { title: 'Promoções e descontos', steps: [
      ['Confira a oferta', 'Consulte os modelos, cores, tamanhos e datas indicados na divulgação. Para saber se dois descontos podem ser usados juntos, envie a oferta à equipe antes de concluir o pedido.'],
      ['O valor ficou diferente?', 'Envie pelo WhatsApp o nome da peça e a imagem da promoção para a equipe conferir o preço.'],
    ] },
    { title: 'Trocas, devoluções e cancelamentos', steps: [
      ['Cancelar um pedido', 'Fale com a equipe pelo WhatsApp. Informe a data da compra e a peça para localizar o pedido.'],
      ['Arrependimento em compras a distância', 'Em compras feitas pela internet ou pelo WhatsApp, você pode desistir em até 7 dias corridos a partir do recebimento do produto, sem justificar. Solicite a devolução pelo WhatsApp. A devolução é sem custo e o reembolso inclui o frete pago.'],
      ['Defeito ou peça diferente da pedida', 'Informe o que aconteceu para receber orientação. Se puder, envie uma foto da peça. O prazo de arrependimento não limita seus direitos em caso de defeito.'],
      ['Troca por cor ou tamanho', 'Consulte a equipe sobre as condições para o seu pedido. Isso não altera os direitos previstos em lei.'],
    ] },
    { title: 'Perguntas frequentes', steps: [
      ['Como faço meu pedido?', 'Escolha a peça, confira cor e tamanho, adicione à sacola e preencha os dados pedidos. Quando o WhatsApp abrir, envie a mensagem para a equipe.'],
      ['Favoritar reserva a peça?', 'Não. O coração serve para encontrar a peça depois. Consulte a disponibilidade ao fazer o pedido.'],
      ['Meu tamanho está esgotado. E agora?', 'Envie o nome do modelo, tamanho e cor à Tai para consultar alternativas ou previsão de reposição.'],
      ['Como lavar minha peça?', 'Comece pela etiqueta do fabricante. Na página inicial, abra “Confira nossos conteúdos” para ver os guias de lavagem, secagem e organização.'],
    ] },
  ]
}

export function Reader({ item, close, phone }) {
  const dialog = useRef(null)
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
  return <dialog ref={dialog} className="tf-reader" aria-labelledby="guide-title"
    onClose={e => { if (!e.currentTarget.open) close() }}
    onClick={e => { if (e.target === e.currentTarget) dialog.current.close() }}>
    <div>
      <div className="tf-reader-bar">
        <span>{item.tag || 'Ajuda'}</span>
        <button type="button" aria-label="Fechar leitura" onClick={() => dialog.current.close()}>×</button>
      </div>
      <article>
        <h2 id="guide-title">{item.title}</h2>
        {item.steps.map(([title, copy], index) => <section key={index}>{title && <h3>{title}</h3>}<p>{copy}</p></section>)}
        <a href={'https://wa.me/' + phone + '?text=' + encodeURIComponent('Olá, Tai! Vim pelo site e tenho uma dúvida sobre ' + item.title + '.')} target="_blank" rel="noreferrer">Falar com a Tai no WhatsApp ↗</a>
      </article>
    </div>
  </dialog>
}

export function StoreHelp({ store, payments, phone }) {
  const [selected, setSelected] = useState(null)
  return <>
    <h3>Ajuda</h3>
    {helpTopics(store, payments).map(item => <button type="button" key={item.title}
      onClick={() => setSelected(item)}>{item.title}</button>)}
    {selected && <Reader item={selected} phone={phone} close={() => setSelected(null)} />}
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
            <small>{item.tag}</small>
          </span>
          <strong>{item.title}</strong>
        </button>
      })}
    </div>
    {selected && <Reader item={selected} phone={phone} close={() => setSelected(null)} />}
  </section>
}
