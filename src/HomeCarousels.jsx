import { useEffect, useRef, useState } from 'react'

const campaigns = [
  {
    id: 'camisolas',
    image: '/campanhas/veludo.webp',
    title: ['Noites de', 'leveza.'],
    description: 'Camisolas que unem conforto e delicadeza.',
    button: 'Ver camisolas',
    category: 'camisolas',
    theme: 'espresso',
    width: 2172, height: 724,
  },
  {
    id: 'conjuntos',
    image: '/campanhas/renda-dourada.webp',
    title: ['A delicadeza', 'da renda.'],
    description: 'Renda branca para celebrar a virada.',
    button: 'Ver conjuntos',
    category: 'conjuntos',
    theme: 'espresso',
    width: 2048, height: 682,
  },
  {
    id: 'baby-doll',
    image: '/campanhas/suite-vermelha.webp',
    title: ['Um toque de', 'vermelho.'],
    description: 'Baby dolls para noites de descanso.',
    button: 'Ver baby dolls',
    category: 'baby-doll',
    theme: 'espresso',
    width: 2048, height: 682,
  },
]

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = event => setReduced(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return reduced
}

function Arrow({ direction }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={direction === -1 ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} /></svg>
}

export function CampaignCarousel({ categories, onCategory, onAll }) {
  const [active, setActive] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const reduced = useReducedMotion()
  const start = useRef(null)
  const slide = campaigns[active]
  const move = offset => setActive(index => (index + offset + campaigns.length) % campaigns.length)

  useEffect(() => {
    if (hovered || focused || reduced) return
    const timer = window.setTimeout(() => setActive(index => (index + 1) % campaigns.length), 6000)
    return () => window.clearTimeout(timer)
  }, [active, hovered, focused, reduced])

  function openCampaign(item) {
    const category = categories.find(c => c.slug === item.category)
    if (category) onCategory(category.name)
    else onAll()
  }

  return (
    <section
      id="inicio"
      className={'tf-campaign-carousel tf-campaign-theme-' + slide.theme}
      aria-label="Campanhas da Tai Fernandes"
      aria-roledescription="carrossel"
      onPointerEnter={e=>setHovered(e.pointerType==='mouse')}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={event => setFocused(event.target.matches(":focus-visible"))}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}
      onTouchStart={event => { start.current = event.touches[0].clientX }}
      onTouchEnd={event => {
        if (start.current === null) return
        const distance = event.changedTouches[0].clientX - start.current
        if (Math.abs(distance) > 55) move(distance > 0 ? -1 : 1)
        start.current = null
      }}
    >
      <div className="tf-campaign-slides">
        {campaigns.map((item, i) => (
          <article
            className={'tf-campaign-slide ' + item.theme + ' ' + item.id + (i === active ? ' is-current' : '')}
            key={item.id}
            aria-hidden={i !== active}
            inert={i !== active}
            aria-roledescription="slide"
            aria-label={`${i + 1} de ${campaigns.length}`}
          >
            <div className="tf-campaign-content">
              <h1>{item.title[0]}<br/><em>{item.title[1]}</em></h1>
              <p>{item.description}</p>
              <button className="tf-campaign-cta" onClick={() => openCampaign(item)}>{item.button}<Arrow direction={1}/></button>
            </div>
            <div className="tf-campaign-photo">
              <img src={item.image} alt="" width={item.width} height={item.height} decoding="async" loading="eager" fetchPriority={i === 0 ? 'high' : 'auto'}/>
            </div>
          </article>
        ))}
      </div>
      <button className="tf-campaign-arrow prev" type="button" aria-label="Campanha anterior" onClick={() => move(-1)}><Arrow direction={-1}/></button>
      <button className="tf-campaign-arrow next" type="button" aria-label="Próxima campanha" onClick={() => move(1)}><Arrow direction={1}/></button>
      <div className="tf-campaign-controls" aria-label="Escolher campanha">
        {campaigns.map((item,i) => <button key={item.id} type="button" className={i === active ? 'selected' : ''} aria-label={`Campanha ${i + 1}: ${item.title.join(' ')}`} aria-current={i === active ? 'true' : undefined} onClick={() => setActive(i)}/>)}
      </div>
    </section>
  )
}

