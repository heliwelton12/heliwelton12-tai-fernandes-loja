import { useConfirmation } from './StoreDialogs'
import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import { articleImage } from './lib/articles'
import { Reader } from './StoreGuide'
import './admin-articles.css'

const blank = () => ({ title: '', tag: '', cover: '', steps: [['', '']] })
const table = () => supabase.from('store_articles')
const media = () => supabase.storage.from('product-media')
const conflict = 'Este conteúdo foi alterado ou excluído em outra sessão. Volte à lista e atualize antes de editar.'
const match = (query, item) => query.eq('id', item.id).eq('revision', item.revision)

async function removeCover(path) {
  if (!path?.startsWith('articles/')) return ''
  try {
    const { error } = await media().remove([path])
    if (!error) return ''
  } catch {}
  return ' A imagem anterior ficou no armazenamento.'
}

export default function AdminArticles({ active, optimize, phone }) {
  const ask = useConfirmation()
  const [items, setItems] = useState(null)
  const [draft, setDraft] = useState(null)
  const [file, setFile] = useState(null)
  const [image, setImage] = useState('')
  const [reading, setReading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!active || draft || busy) return
    let current = true
    table().select('*').order('created_at', { ascending: false }).order('id', { ascending: false })
      .then(({ data, error }) => {
        if (!current) return
        if (error) setMessage('Não foi possível carregar os conteúdos. Tente atualizar a lista.')
        else setItems(data)
      })
    return () => { current = false }
  }, [active, reload, !!draft, busy])

  useEffect(() => {
    if (!file) { setImage(''); return }
    const url = URL.createObjectURL(file)
    setImage(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function edit(item) {
    setDraft(item)
    setMessage('')
    setFile(null)
    setImage('')
    window.scrollTo(0, 0)
  }

  function choose(event) {
    const next = event.target.files[0]
    event.target.value = ''
    if (!next) return
    if (!['image/jpeg','image/png','image/webp'].includes(next.type) || next.size > 8388608) {
      setMessage('Escolha uma imagem JPG, PNG ou WebP de até 8 MB.')
      return
    }
    setMessage('')
    setFile(next)
  }

  function updateStep(index, field, value) {
    const steps = draft.steps.map((step, i) => i === index
      ? step.map((text, j) => j === field ? value : text) : step)
    setDraft({ ...draft, steps })
  }

  async function save(event) {
    event.preventDefault()
    if (busy) return
    const title = draft.title.trim()
    const tag = draft.tag.trim()
    const steps = draft.steps.map(step => step.map(text => text.trim()))
    if (!title || !tag || steps.some(step => !step[1])) {
      setMessage('Preencha o título, o tema e o texto de cada parte.')
      return
    }
    if (!draft.cover && !file) { setMessage('Escolha uma capa para publicar.'); return }
    setBusy(true)
    setMessage('')
    let uploaded = ''
    try {
      if (file) {
        const check = new Image()
        check.src = image
        try { await check.decode() } catch { throw new Error('A imagem não abriu. Escolha outra capa.') }
        const optimized = await optimize(file, 1600)
        const path = 'articles/' + crypto.randomUUID() + '.' + optimized.type.split('/')[1]
        const { error } = await media().upload(path, optimized, { contentType: optimized.type })
        if (error) throw new Error('Falha ao enviar a capa. Verifique a conexão e tente novamente.')
        uploaded = path
      }
      const values = { title, tag, steps, cover: uploaded || draft.cover, revision: crypto.randomUUID() }
      const query = draft.id ? match(table().update(values), draft) : table().insert(values)
      const { data, error, status } = await query.select().maybeSingle()
      if (error || !data) {
        if (uploaded && status > 0 && status < 500) await removeCover(uploaded)
        throw new Error(error ? 'Não foi possível confirmar a publicação. Confira a lista antes de tentar novamente.' : conflict)
      }
      setItems(old => draft.id ? old.map(row => row.id === draft.id ? data : row) : [data, ...(old || [])])
      const note = uploaded ? await removeCover(draft.cover) : ''
      edit(null)
      setMessage((draft.id ? 'Alterações salvas.' : 'Conteúdo publicado.') + note)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove(item) {
    if (busy || !(await ask('Excluir conteúdo?', `“${item.title}” será excluído definitivamente do carrossel.`, 'Excluir conteúdo'))) return
    setBusy(true)
    setMessage('')
    try {
      const { data, error } = await match(table().delete(), item).select('id').maybeSingle()
      if (error) throw new Error('Não foi possível confirmar a exclusão. Atualize a lista.')
      if (!data) throw new Error(conflict)
      setItems(old => old.filter(row => row.id !== item.id))
      setMessage('Conteúdo excluído.' + await removeCover(item.cover))
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  const src = file ? image : articleImage(draft?.cover)
  return <section className="tai-articles">
    <header>
      <div><small>PÁGINA INICIAL</small><h2>{draft ? draft.id ? 'Editar conteúdo' : 'Novo conteúdo' : 'Conteúdos'}</h2></div>
      {!draft && <button className="ta-primary" disabled={busy} onClick={() => edit(blank())}>+ Novo conteúdo</button>}
    </header>
    {!draft ? <>
      <p>Os mais recentes aparecem primeiro em “Confira nossos conteúdos”.</p>
      {message && <p role="status">{message}</p>}
      {items === null && !message && <p>Carregando…</p>}
      {items?.length === 0 && <p>O carrossel fica oculto até você publicar um conteúdo.</p>}
      {items?.map(item => <article key={item.id}>
        <img src={articleImage(item.cover)} alt="" />
        <div><small>{item.tag}</small><h3>{item.title}</h3></div>
        <div className="ta-actions">
          <button disabled={busy} onClick={() => edit(item)}>Editar</button>
          <button disabled={busy} onClick={() => remove(item)}>Excluir</button>
        </div>
      </article>)}
      <button disabled={busy} onClick={() => { setMessage(''); setReload(n => n + 1) }}>Atualizar lista</button>
    </> : <form onSubmit={save}>
      <fieldset disabled={busy}>
        <label>Título<input required maxLength={150} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></label>
        <label>Tema da capa<input required maxLength={32} placeholder="Ex. Lavagem" value={draft.tag} onChange={e => setDraft({ ...draft, tag: e.target.value })} /></label>
        <div className="ta-media">
          {src && <div><img src={src} alt="Prévia da capa" /><span>{draft.tag}</span></div>}
          <label>{draft.cover || file ? 'Trocar capa' : 'Escolher capa'}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} />
            <small>JPG, PNG ou WebP até 8 MB. Recomendamos 1200 × 700 px.</small>
          </label>
          {file && <button type="button" onClick={() => setFile(null)}>Desfazer seleção</button>}
        </div>
        {draft.steps.map(([heading, text], i) => <div className="ta-step" key={i}>
          <label>Subtítulo {i + 1} (opcional)<input maxLength={120} value={heading} onChange={e => updateStep(i, 0, e.target.value)} /></label>
          <label>Texto {i + 1}<textarea rows={4} required maxLength={1500} value={text} onChange={e => updateStep(i, 1, e.target.value)} /></label>
          {draft.steps.length > 1 && <button type="button" onClick={async () => {
            if (!text && !heading || (await ask('Remover parte do texto?', `O trecho ${i + 1} será retirado deste conteúdo.`, 'Remover trecho'))) {
              setDraft({ ...draft, steps: draft.steps.filter((_, n) => i !== n) })
            }
          }}>Remover parte</button>}
        </div>)}
        {draft.steps.length < 30 && <button type="button" onClick={() => setDraft({ ...draft, steps: [...draft.steps, ['', '']] })}>+ Adicionar parte</button>}
        <p>Ao salvar, o conteúdo fica disponível na loja que usa este painel.</p>
        {message && <p role="status">{message}</p>}
        <div className="ta-actions">
          <button type="submit" className="ta-primary">{busy ? 'Salvando…' : draft.id ? 'Salvar alterações' : 'Publicar conteúdo'}</button>
          <button type="button" onClick={() => setReading(true)}>Prévia do conteúdo</button>
          <button type="button" onClick={() => edit(null)}>Cancelar</button>
        </div>
      </fieldset>
    </form>}
    {reading && draft && <Reader story item={{ ...draft, cover: src }} phone={phone} close={() => setReading(false)} />}
  </section>
}
