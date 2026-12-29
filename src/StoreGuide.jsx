import { useEffect, useRef, useState } from 'react'
import caimento from './conteudos/caimento.webp'
import secagem from './conteudos/secagem.webp'
import etiquetas from './conteudos/etiquetas.webp'
import organizacao from './conteudos/organizacao.webp'
import lavagem from './conteudos/lavagem.webp'
import './store-guide.css'

const articles = [
  {
    tag: 'Lavagem', cover: lavagem, title: 'Como lavar lingerie de renda sem puxar os fios',
    steps: [
      ['Antes de molhar', 'Veja se a etiqueta permite lavagem em água. Separe as cores claras das escuras e feche os ganchos para que não prendam na renda.'],
      ['Na mão', 'Dissolva um pouco de sabão para roupas delicadas em água fria, se a etiqueta permitir. Mova a peça devagar na água, sem esfregar a renda. Enxágue até sair a espuma.'],
      ['Na máquina', 'Só use a máquina se a etiqueta permitir. Coloque a peça em um saquinho protetor, selecione o ciclo delicado e deixe jeans, zíperes e toalhas para outra lavagem.'],
      ['Para tirar a água', 'Apoie a peça numa toalha limpa e pressione suavemente, sem torcer. Deixe secar à sombra em local ventilado.'],
    ],
  },
  {
    tag: 'Organização', cover: organizacao, title: 'Como guardar o sutiã sem amassar o bojo',
    steps: [
      ['Deixe secar por completo', 'Depois de lavar, devolva o formato ao bojo com as mãos. Deixe o sutiã secar apoiado em uma superfície plana e ventilada, sem pendurá-lo pelas alças.'],
      ['Na gaveta', 'Feche os colchetes e alinhe os sutiãs um atrás do outro, todos virados para o mesmo lado. Evite virar um bojo do avesso para encaixá-lo no outro.'],
      ['Na mala', 'Preencha o espaço interno dos bojos com meias limpas e macias. Coloque os sutiãs por cima das roupas e deixe objetos pesados em outro compartimento.'],
    ],
  },
  {
    tag: 'Guia de etiquetas', cover: etiquetas, title: 'Pode ir na máquina? Aprenda a ler a etiqueta do pijama',
    steps: [
      ['Bacia de lavagem', 'O número dentro da bacia é a temperatura máxima da água em graus Celsius. Uma mão dentro dela indica lavagem manual. A bacia riscada indica que a peça não deve ser lavada em água.'],
      ['Traços embaixo da bacia', 'Um traço pede um processo suave e dois pedem um processo muito suave. Ajuste o programa da máquina e reduza a carga para evitar atrito.'],
      ['Triângulo e quadrado', 'Triângulo riscado significa que não se deve usar alvejante. Um quadrado com um círculo dentro e um X por cima indica que a secadora de tambor é proibida.'],
      ['Ferro de passar', 'Ferro riscado significa que a peça não pode ser passada. Quando há pontos dentro do ferro, quanto menos pontos, menor o calor permitido.'],
    ],
  },
  {
    tag: 'Secagem', cover: secagem, title: 'Do tanque ao varal sem esticar as alças da camisola',
    steps: [
      ['Retire o excesso de água', 'Confira a etiqueta. Se a lavagem em água for permitida, apoie o tecido molhado com as duas mãos ao tirá-lo do tanque. Evite levantar a camisola só pelas alças.'],
      ['Escolha o apoio', 'Se a etiqueta pedir secagem na horizontal, estenda a peça sobre uma toalha seca em uma superfície plana e ventilada. Troque a toalha se ficar úmida.'],
      ['Se puder usar o varal', 'Distribua o peso da camisola sobre a barra, longe de superfícies ásperas. Evite prender a renda ou o elástico com pregadores. Guarde só depois que as costuras também estiverem secas.'],
    ],
  },
  {
    tag: 'Caimento', cover: caimento, title: 'Baby doll ou camisola? Como escolher para dormir',
    steps: [
      ['Observe como você dorme', 'Se você se mexe bastante e prefere um short, experimente um baby doll. Se o elástico na cintura incomoda, uma camisola soltinha pode ser mais agradável.'],
      ['Compare com uma peça sua', 'Abra seu pijama favorito sobre a cama. Meça o comprimento e a largura de uma lateral à outra na altura do quadril, sem esticar. Compare com as medidas da peça aberta, não com a circunferência do corpo.'],
      ['Olhe os detalhes', 'Confira a presença de alças reguláveis, o tipo de elástico e onde ficam as costuras. Se estiver em dúvida, peça as medidas do modelo pelo WhatsApp.'],
    ],
  },
]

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

function Reader({ item, close, phone }) {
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
        {item.steps.map(([title, copy]) => <section key={title}><h3>{title}</h3><p>{copy}</p></section>)}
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

export function CareGuides({ phone }) {
  const [selected, setSelected] = useState(null)
  const track = useRef(null)
  function move(direction) {
    const el = track.current
    const end = el.scrollWidth - el.clientWidth
    let left = el.scrollLeft + direction * (el.children[1].offsetLeft - el.children[0].offsetLeft)
    if (direction > 0 && el.scrollLeft >= end - 2) left = 0
    if (direction < 0 && el.scrollLeft < 2) left = end
    el.scrollTo({ left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  return <section className="tf-guides" aria-labelledby="tf-guides-title">
    <div className="tf-guides-head">
      <h2 id="tf-guides-title">Confira nossos conteúdos</h2>
      <button type="button" aria-label="Conteúdo anterior" onClick={() => move(-1)}>←</button>
      <button type="button" aria-label="Próximo conteúdo" onClick={() => move(1)}>→</button>
    </div>
    <div className="tf-guides-track" ref={track}>
      {articles.map(item => {
        const src = item.cover
        return <button type="button" key={item.tag} onClick={() => setSelected(item)}>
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
