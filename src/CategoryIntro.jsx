import { useEffect, useState } from 'react'
import { supabaseConfigured, supabaseRest } from './lib/supabaseRest'
import './category-intro.css'

const descriptions = {
  lingeries: 'A beleza começa quando você se sente bem consigo mesma. Na Tai Fernandes Moda Íntima, cada lingerie é escolhida com carinho para valorizar sua essência e acompanhar você em todos os momentos.\n\nDas peças delicadas para o dia a dia às opções mais sofisticadas para ocasiões especiais, descubra modelos que combinam conforto, beleza e personalidade.',
  conjuntos: 'Duas peças, uma combinação perfeita para você. Explore nossa seleção de conjuntos de lingerie e descubra detalhes que fazem toda a diferença.\n\nEntre rendas delicadas, cores apaixonantes e diferentes modelagens, encontre o conjunto que traduz seu estilo e faz você se sentir ainda mais confiante.',
  camisolas: 'Suas noites merecem um toque especial de delicadeza. Nossas camisolas foram selecionadas para proporcionar momentos de conforto, leveza e feminilidade.\n\nSeja para uma noite tranquila de descanso ou para uma ocasião especial, descubra peças que tornam o seu momento de cuidado ainda mais encantador.',
  pijamas: 'O melhor momento do dia começa quando você pode relaxar. Conheça nossa seleção de pijamas femininos, masculinos e infantis, pensada para o conforto de toda a família.\n\nEncontre modelos para aproveitar desde as noites de descanso até aquelas manhãs preguiçosas de domingo.',
  'baby-doll': 'Leveza, charme e conforto para suas noites. Os baby dolls são a escolha perfeita para quem adora combinar liberdade de movimento com um toque de delicadeza.\n\nExplore diferentes cores, estampas e detalhes e encontre aquele modelo que vai se tornar o seu favorito na hora de dormir.',
  'sex-shop': 'Bem-vinda a um espaço dedicado à sua intimidade, ao autocuidado e à liberdade de fazer suas próprias escolhas. Na Tai Fernandes Moda Íntima, acreditamos que conhecer a si mesma também é uma forma de amor-próprio.\n\nDescubra nossa seleção de produtos íntimos e explore novas possibilidades no seu ritmo, com tranquilidade e respeito às suas preferências.\n\nTem alguma dúvida? Conte com nosso atendimento para ajudar você a escolher com confiança e discrição.',
  all: 'Tudo o que você ama, em um só lugar. Explore o catálogo completo da Tai Fernandes Moda Íntima e descubra peças que acompanham você em diferentes momentos da vida.\n\nUtilize os filtros de tamanho, cor e preço para encontrar suas favoritas.',
  new: 'Acabaram de chegar e já estão conquistando nossos corações! Conheça as novidades da Tai Fernandes Moda Íntima e descubra as peças que selecionamos especialmente para você.\n\nNovas cores, novos detalhes e novas maneiras de se sentir linda todos os dias.',
}

export function pageContent(category, saved) {
  const slug = category.slug
  return {
    description: descriptions[slug] || category.subtitle || '',
    show_banner: true, desktop: '', mobile: '', greeting: '', seo_title: '', seo_description: '',
    ...saved,
  }
}

export function useCategoryPages() {
  const [pages, setPages] = useState({})
  useEffect(() => {
    if (!supabaseConfigured) return
    let current = true
    supabaseRest('category_pages?select=*').then(rows => {
      if (current) setPages(Object.fromEntries(rows.map(row => [row.page_key, row])))
    }).catch(() => console.warn('Usando apresentações padrão do catálogo.'))
    return () => { current = false }
  }, [])
  return pages
}

export function usePageMeta(name, page) {
  const title = page.seo_title || name + ' | Tai Fernandes Moda Íntima'
  const description = page.seo_description || page.description.split('\n')[0].slice(0, 180)
  useEffect(() => {
    if (!name) return
    const meta = document.querySelector('meta[name="description"]')
    const oldTitle = document.title
    const oldDescription = meta?.content
    document.title = title
    if (meta && description) meta.content = description
    return () => {
      document.title = oldTitle
      if (meta) meta.content = oldDescription
    }
  }, [name, title, description])
}

export function CategoryIntro({ page, banners, preview }) {
  const [expanded, setExpanded] = useState(false)
  const [failed, setFailed] = useState('')
  const desktop = page.desktop || page.mobile
  const mobile = page.mobile || desktop
  const source = preview === 'mobile' ? mobile : desktop
  const pair = desktop + '|' + mobile
  const [first, ...more] = page.description.trim().split(/\n+/)
  return (
    <div className="tf-intro" data-preview={preview}>
      {banners && page.show_banner && source && failed !== pair && (
        <picture>
          {!preview && <source media="(max-width: 700px)" srcSet={mobile} />}
          <img alt="" src={source} onError={() => setFailed(pair)} />
        </picture>
      )}
      {first && <p>{first}</p>}
      {more.length > 0 && <>
        <div className="tf-intro-extra" data-expanded={expanded}>
          {more.map((part, index) => <p key={index}>{part}</p>)}
        </div>
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Ler menos' : 'Ler mais'}
        </button>
      </>}
    </div>
  )
}
