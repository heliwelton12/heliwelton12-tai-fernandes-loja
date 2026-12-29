import { useEffect, useState } from 'react'
import { CategoryIntro, pageContent } from './CategoryIntro'
import { supabase } from './lib/supabaseClient'

const special = [
  { id: 'all', slug: 'all', name: 'Todos os produtos' },
  { id: 'new', slug: 'new', name: 'Novidades' },
]

function BannerField({ device, url, update }) {
  const label = device === 'desktop' ? 'Computador · 1600 × 160 px' : 'Celular · 1000 × 250 px'
  return <div>
    <label>{label}
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={event => {
        const file = event.target.files[0]
        event.target.value = ''
        if (file) update(file)
      }} />
    </label>
    {url && <button type="button" onClick={() => update(null)}>Remover imagem</button>}
  </div>
}

function useReleasePreview(url) {
  useEffect(() => () => {
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url)
  }, [url])
}

function PageForm({ category, optimize, busy, setBusy }) {
  const [page, setPage] = useState(null)
  const [files, setFiles] = useState({})
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState('desktop')
  const [attempt, setAttempt] = useState(0)
  const key = category.id
  const section = key === 'new'

  useEffect(() => {
    let current = true
    supabase.from('category_pages').select('*').eq('page_key', key).maybeSingle().then(({ data, error }) => {
      if (!current) return
      if (error) setMessage('Não foi possível carregar a apresentação.')
      else setPage(pageContent(category, data))
    })
    return () => { current = false }
  }, [key, attempt])

  useReleasePreview(page?.desktop)
  useReleasePreview(page?.mobile)

  function change(field, value) {
    setPage(old => ({ ...old, [field]: value }))
    setMessage('')
  }

  function select(device, file) {
    if (file && (!['image/jpeg','image/webp','image/png'].includes(file.type) || file.size > 8388608)) {
      setMessage('Escolha uma imagem JPG, PNG ou WebP de até 8 MB.')
      return
    }
    setFiles(old => ({ ...old, [device]: file }))
    change(device, file ? URL.createObjectURL(file) : '')
    setPreview(device)
  }

  async function save(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setMessage('')
    const bucket = supabase.storage.from('product-media')
    const uploaded = []
    const row = { ...page, page_key: key, category_id: ['all','new'].includes(key) ? null : key }
    try {
      for (const [device, file] of Object.entries(files)) {
        if (!file) continue
        const check = new Image()
        check.src = page[device]
        await check.decode()
        const image = await optimize(file, device === 'desktop' ? 1800 : 1100)
        const path = 'categories/pages/' + key + '/' + crypto.randomUUID() + '.' + image.type.split('/')[1]
        const { error } = await bucket.upload(path, image, { contentType: image.type })
        if (error) throw error
        uploaded.push(path)
        row[device] = bucket.getPublicUrl(path).data.publicUrl
      }
      const { error } = await supabase.from('category_pages').upsert(row, { onConflict: 'page_key' }).select().single()
      if (error) throw error
      setPage(row)
      setFiles({})
      setMessage('Apresentação salva.')
    } catch (error) {
      setMessage('Não foi possível salvar. ' + error.message)
      if (uploaded.length) await bucket.remove(uploaded)
    } finally {
      setBusy(false)
    }
  }

  if (!page) return <p role="status">{message || 'Carregando…'} {message &&
    <button onClick={() => { setMessage(''); setAttempt(attempt + 1) }}>Tentar novamente</button>}</p>
  return <form onSubmit={save}>
    <fieldset disabled={busy}>
      <label>Descrição · use Enter para separar os parágrafos
        <textarea rows={6} maxLength={1800} value={page.description} onChange={e => change('description', e.target.value)} />
      </label>
      <label className="tf-switch"><input type="checkbox" checked={page.show_banner}
        onChange={e => change('show_banner', e.target.checked)} />Exibir mini banner</label>
      {page.show_banner && <>
        <small>JPG, PNG ou WebP até 8 MB. Sem imagem própria, usamos a capa da categoria. No celular, usamos o banner do computador quando disponível. Mantenha o destaque no centro.</small>
        {['desktop','mobile'].map(device => <BannerField key={device} device={device}
          url={page[device]} update={file => select(device, file)} />)}
      </>}
      {!section && <>
        <label>Saudação ao abrir a Luna<input maxLength={240} value={page.greeting} onChange={e => change('greeting', e.target.value)} /></label>
        <label>Título da aba<input maxLength={90} value={page.seo_title} onChange={e => change('seo_title', e.target.value)} /></label>
        <label>Meta descrição<textarea maxLength={200} value={page.seo_description} onChange={e => change('seo_description', e.target.value)} /></label>
      </>}
      {section && <small>Esta seção aparece na página inicial quando há produtos marcados como novidade.</small>}
      <label>Prévia
        <select value={preview} onChange={e => setPreview(e.target.value)}>
          <option value="desktop">Computador</option><option value="mobile">Celular</option>
        </select>
      </label>
      <div><h3>{category.name}</h3>
        <CategoryIntro key={preview} page={page} cover={category.cover_url} preview={preview} />
      </div>
      <button className="tf-save" type="submit">{busy ? 'Salvando…' : 'Salvar apresentação'}</button>
      <span role="status">{message}</span>
    </fieldset>
  </form>
}

export default function CategoryPageEditor({ categories, optimize }) {
  const [id, setId] = useState('')
  const [busy, setBusy] = useState(false)
  const options = [...categories, ...special]
  const selected = options.find(item => item.id === id)
  return <details className="tf-page-editor">
    <summary>Descrições e mini banners</summary>
    <p>As alterações são independentes das capas da página inicial. Salve antes de trocar de página.</p>
    <label>Página
      <select disabled={busy} value={selected?.id || ''} onChange={e => setId(e.target.value)}>
        <option value="">Selecione uma página</option>
        {options.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>
    {selected && <PageForm key={id} category={selected} optimize={optimize} busy={busy} setBusy={setBusy} />}
  </details>
}
