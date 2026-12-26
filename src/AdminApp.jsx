import AdminOperations from './AdminOperations'
import VariantEditor from './VariantEditor'
import {reconcileVariants,variantKey} from './lib/inventory'
import {validatePrice} from './lib/adminOperations'
import {editorialDescription} from './lib/editorialDescriptions'
import AdminOverview from './AdminOverview'
import PhotoFields from './PhotoFields'
import {initialLink, linkError} from './lib/photoColors'
import { useEffect, useState } from 'react'
import { supabase, supabaseConfigured } from './lib/supabaseClient'
import { DEFAULT_STORE_SETTINGS, STORE_SETTINGS_FIELDS } from './lib/storeSettings'
import './admin.css'

const EMPTY_FORM = {
  id: '',
  name: '',
  categoryId: '',
  description: '',
  price: '',
  status: 'available',
  isNew: false,
  composition: '',
  care: '',
  sizeGuide: '',
  isDemo: false,
  audience: '',
  sizes: '',
  colors: '',
}

const MAX_MEDIA_FILE_SIZE = 25 * 1024 * 1024
const ALLOWED_MEDIA_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
])
const ALLOWED_CATEGORY_COVER_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const STORAGE_CACHE_CONTROL = '31536000'
const IMAGE_UPLOAD_MAX_DIMENSION = 1600
const IMAGE_UPLOAD_QUALITY = 0.84

async function optimizeImageFile(file, maxDimension = IMAGE_UPLOAD_MAX_DIMENSION) {
  if (!file?.type?.startsWith('image/')) return file
  if (typeof window === 'undefined' || typeof window.createImageBitmap !== 'function') return file

  let bitmap
  try {
    bitmap = await window.createImageBitmap(file)
    const scale = Math.min(1, maxDimension / bitmap.width, maxDimension / bitmap.height)
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) return file

    context.drawImage(bitmap, 0, 0, width, height)
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, 'image/webp', IMAGE_UPLOAD_QUALITY)
    )

    if (!blob) return file
    if (blob.size >= file.size && file.type === 'image/webp' && scale === 1) return file

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'imagem'
    return new File([blob], `${baseName}.webp`, {
      type: 'image/webp',
      lastModified: file.lastModified || Date.now(),
    })
  } catch {
    return file
  } finally {
    if (bitmap?.close) bitmap.close()
  }
}

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function money(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value || 0))
}

function getAdminDisplayName(user) {
  if (!user) return 'Administradora'

  const knownAdmins = {
    'tfmodaintima2k26@gmail.com': 'Taís Fernandes',
  }

  return (
    knownAdmins[user.email?.toLowerCase()] ||
    user.user_metadata?.display_name ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    'Administradora'
  )
}

function getLoginErrorMessage(error) {
  const code = error?.code || ''
  const message = String(error?.message || '').toLowerCase()

  if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.'
  }

  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return 'Confirme o e-mail antes de entrar no painel.'
  }

  if (code === 'over_request_rate_limit' || message.includes('rate limit')) {
    return 'Muitas tentativas em pouco tempo. Aguarde um instante e tente novamente.'
  }

  if (message.includes('network') || message.includes('fetch')) {
    return 'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.'
  }

  return 'Não foi possível entrar. Confira seus dados e tente novamente.'
}

function uniqueList(value) {
  return [...new Set(
    String(value || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  )]
}

function fileNameSafe(name) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
}

function categorySlug(name) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `categoria-${Date.now()}`
}

export default function AdminApp() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [adminAllowed, setAdminAllowed] = useState(false)
  const [adminChecking, setAdminChecking] = useState(false)
  const [adminProfile, setAdminProfile] = useState(null)
  const [login, setLogin] = useState({ email: '', password: '' })
  const [loginError, setLoginError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [photoSchema, setPhotoSchema] = useState(null)
  const [detailSchema,setDetailSchema]=useState(false)
  const [opsReady,setOpsReady]=useState(false)
  const [orders,setOrders]=useState([])
  const [history,setHistory]=useState([])
  const [variantDrafts,setVariantDrafts]=useState({})
  const [media, setMedia] = useState([])
  const [files, setFiles] = useState([])
  const [filePreviews, setFilePreviews] = useState([])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [mobileSection, setMobileSection] = useState('catalog')
  const [storeSettings, setStoreSettings] = useState(DEFAULT_STORE_SETTINGS)
  const [settingsSaving, setSettingsSaving] = useState(false)
  const [settingsMessage, setSettingsMessage] = useState('')
  const [categoryCoverDrafts, setCategoryCoverDrafts] = useState({})
  const [categoryCoverSaving, setCategoryCoverSaving] = useState({})
  const [categoryCoverMessage, setCategoryCoverMessage] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategorySubtitle, setNewCategorySubtitle] = useState('')
  const [categoryCreating, setCategoryCreating] = useState(false)
  const [categoryEditingId, setCategoryEditingId] = useState('')
  const [categoryEditDraft, setCategoryEditDraft] = useState({ name: '', subtitle: '' })
  const [categoryEditSaving, setCategoryEditSaving] = useState(false)
  const [categoryDeleting, setCategoryDeleting] = useState(false)
  const [categoryReordering, setCategoryReordering] = useState(false)
  const [categoryVisibilitySaving, setCategoryVisibilitySaving] = useState({})
  const [duplicatingProductId, setDuplicatingProductId] = useState('')
  const [catalogMessage, setCatalogMessage] = useState('')

  const [links,setLinks] = useState(new Map())
  const colorsForPhotos = uniqueList(form.colors)
  const photoKeys = [...media.filter(item=>item.media_type==='image').map(item=>item.id), ...files.filter(file=>file.type.startsWith('image/'))]
  const assignments = photoKeys.map(key=>links.get(key))
  const photoError = linkError(colorsForPhotos, assignments)
  function linkFields(key) {
    return <PhotoFields colors={colorsForPhotos} value={links.get(key)}
      onChange={value=>setLinks(current=>new Map(current).set(key,value))}/>
  }
  function linkColumns(key) {
    const link = links.get(key)
    return {photo_color:link?.color || null, photo_view:link?.view || 'general'}
  }
  const editing = Boolean(form.id)
  const selectedFormCategory = categories.find((category) => category.id === form.categoryId)
  const isSexShopForm = selectedFormCategory?.slug === 'sex-shop'
  const isPajamaForm = selectedFormCategory?.slug === 'pijamas'

  useEffect(() => {
    if (!supabaseConfigured || !supabase) {
      setAuthLoading(false)
      return undefined
    }

    let active = true

    async function restoreSession() {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (!active) return

        if (error) {
          console.error('Falha ao restaurar sessão administrativa:', error)
        }

        setSession(data?.session || null)
      } catch (error) {
        if (!active) return
        console.error('Falha inesperada ao restaurar sessão administrativa:', error)
        setSession(null)
      } finally {
        if (active) setAuthLoading(false)
      }
    }

    restoreSession()

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      // A troca/renovação do token não deve forçar a tela de verificação.
      // A permissão é reavaliada somente quando o usuário autenticado muda.
      setSession(nextSession)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    const userId = session?.user?.id

    if (!userId) {
      setAdminAllowed(false)
      setAdminProfile(null)
      setAdminChecking(false)
      return undefined
    }

    let active = true

    async function verifyAdminPermission() {
      setAdminChecking(true)

      try {
        const { data, error } = await supabase.rpc('is_admin')
        if (!active) return

        if (error) {
          console.error('Falha ao verificar permissão administrativa:', error)
          setAdminAllowed(false)
          setAdminProfile(null)
          return
        }

        const allowed = data === true
        setAdminAllowed(allowed)
        setAdminProfile(allowed ? { user_id: userId } : null)
      } catch (error) {
        if (!active) return
        console.error('Falha inesperada ao verificar permissão administrativa:', error)
        setAdminAllowed(false)
        setAdminProfile(null)
      } finally {
        if (active) setAdminChecking(false)
      }
    }

    verifyAdminPermission()

    return () => {
      active = false
    }
  }, [session?.user?.id])

  useEffect(() => {
    if (adminAllowed) {
      loadCategories()
      loadProducts()
      loadStoreSettings()
      loadOperations()
    }
  }, [adminAllowed])

  useEffect(() => {
    const previews = files.map((file, index) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${index}`,
      file,
      url: URL.createObjectURL(file),
      mediaType: file.type.startsWith('video/') ? 'video' : 'image',
    }))

    setFilePreviews(previews)

    return () => {
      previews.forEach((item) => URL.revokeObjectURL(item.url))
    }
  }, [files])

  function openMobileSection(section) {
    setMobileSection(section)
    window.scrollTo(0,0)

    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1050px)').matches) {
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      })
    }
  }

  async function signIn(event) {
    event.preventDefault()
    setLoginError('')

    const { error } = await supabase.auth.signInWithPassword({
      email: login.email.trim(),
      password: login.password,
    })

    if (error) setLoginError(getLoginErrorMessage(error))
  }

  async function signOut() {
    await supabase.auth.signOut()
    setAdminAllowed(false)
    setAdminProfile(null)
    setAdminChecking(false)
  }

  async function loadCategories() {
    let { data, error } = await supabase
      .from('categories')
      .select('id, name, slug, subtitle, sort_order, cover_url, cover_storage_path, is_visible')
      .order('sort_order')

    // Compatibilidade enquanto a migração da V46 ainda não tiver sido executada.
    if (error) {
      const fallback = await supabase
        .from('categories')
        .select('id, name, slug, sort_order, cover_url, cover_storage_path, is_visible')
        .order('sort_order')

      data = (fallback.data || []).map((category) => ({
        ...category,
        subtitle: 'Confira nossos produtos',
        is_visible: category.is_visible !== false,
      }))
      error = fallback.error
    }

    if (!error) {
      const nextCategories = data || []
      setCategories(nextCategories)
      setForm((current) => ({
        ...current,
        categoryId: nextCategories.some((category) => category.id === current.categoryId)
          ? current.categoryId
          : nextCategories[0]?.id || '',
      }))
    }
  }

  async function createCategory(event) {
    event.preventDefault()

    const name = newCategoryName.trim()
    const subtitle = newCategorySubtitle.trim() || 'Confira nossos produtos'
    if (!name) {
      setCategoryCoverMessage('Digite o nome da nova categoria.')
      return
    }

    if (categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
      setCategoryCoverMessage('Essa categoria já existe.')
      return
    }

    setCategoryCreating(true)
    setCategoryCoverMessage('')

    try {
      const baseSlug = categorySlug(name)
      const usedSlugs = new Set(categories.map((category) => category.slug).filter(Boolean))
      let slug = baseSlug
      let suffix = 2

      while (usedSlugs.has(slug)) {
        slug = `${baseSlug}-${suffix}`
        suffix += 1
      }

      const nextSortOrder = categories.length
        ? Math.max(...categories.map((category) => Number(category.sort_order) || 0)) + 1
        : 0

      const { data, error } = await supabase
        .from('categories')
        .insert({ name, subtitle, slug, sort_order: nextSortOrder, is_visible: true })
        .select('id, name, slug, subtitle, sort_order, cover_url, cover_storage_path, is_visible')
        .single()

      if (error) throw error

      setNewCategoryName('')
      setNewCategorySubtitle('')
      await loadCategories()
      setCategoryCoverMessage(`Categoria ${data.name} adicionada. Agora você já pode escolher a capa dela.`)
    } catch (error) {
      setCategoryCoverMessage(`Não foi possível adicionar a categoria: ${error.message}`)
    } finally {
      setCategoryCreating(false)
    }
  }

  function startCategoryEdit(category) {
    setCategoryEditingId(category.id)
    setCategoryEditDraft({
      name: category.name || '',
      subtitle: category.subtitle || 'Confira nossos produtos',
    })
    setCategoryCoverMessage('')
  }

  function cancelCategoryEdit() {
    setCategoryEditingId('')
    setCategoryEditDraft({ name: '', subtitle: '' })
  }

  async function saveCategoryEdit(category) {
    if (categoryEditSaving) return

    const name = categoryEditDraft.name.trim()
    const subtitle = categoryEditDraft.subtitle.trim() || 'Confira nossos produtos'

    if (!name) {
      setCategoryCoverMessage('O nome da categoria não pode ficar vazio.')
      return
    }

    const duplicatedName = categories.some(
      (item) => item.id !== category.id && item.name.toLowerCase() === name.toLowerCase()
    )

    if (duplicatedName) {
      setCategoryCoverMessage('Já existe outra categoria com esse nome.')
      return
    }

    setCategoryEditSaving(true)
    setCategoryCoverMessage('')

    try {
      const { error } = await supabase
        .from('categories')
        .update({ name, subtitle })
        .eq('id', category.id)

      if (error) throw error

      await Promise.all([loadCategories(), loadProducts()])
      setCategoryEditingId('')
      setCategoryEditDraft({ name: '', subtitle: '' })
      setCategoryCoverMessage(`Categoria ${name} atualizada com sucesso.`)
    } catch (error) {
      setCategoryCoverMessage(`Não foi possível editar a categoria: ${error.message}`)
    } finally {
      setCategoryEditSaving(false)
    }
  }

  async function deleteCategory(category) {
    if (categoryDeleting) return

    if (categories.length <= 1) {
      setCategoryCoverMessage('A loja precisa manter pelo menos uma categoria.')
      return
    }

    setCategoryDeleting(true)
    setCategoryCoverMessage('')

    try {
      const { count, error: countError } = await supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('category_id', category.id)

      if (countError) throw countError

      if ((count || 0) > 0) {
        setCategoryCoverMessage(
          `${category.name} possui ${count} ${count === 1 ? 'produto' : 'produtos'}. Mova ou exclua os produtos antes de apagar a categoria.`
        )
        return
      }

      const confirmed = window.confirm(
        `Excluir a categoria “${category.name}”? Essa ação não poderá ser desfeita.`
      )
      if (!confirmed) return

      const { error: deleteError } = await supabase
        .from('categories')
        .delete()
        .eq('id', category.id)

      if (deleteError) throw deleteError

      if (category.cover_storage_path) {
        const { error: storageError } = await supabase.storage
          .from(PRODUCT_MEDIA_BUCKET)
          .remove([category.cover_storage_path])

        if (storageError) {
          console.warn('Categoria excluída, mas não foi possível remover a capa antiga do Storage.', storageError)
        }
      }

      if (categoryEditingId === category.id) cancelCategoryEdit()
      await loadCategories()
      setCategoryCoverMessage(`Categoria ${category.name} excluída.`)
    } catch (error) {
      setCategoryCoverMessage(`Não foi possível excluir a categoria: ${error.message}`)
    } finally {
      setCategoryDeleting(false)
    }
  }

  async function moveCategory(categoryId, direction) {
    if (categoryReordering) return

    const ordered = [...categories].sort(
      (a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0)
    )
    const currentIndex = ordered.findIndex((category) => category.id === categoryId)
    const targetIndex = currentIndex + direction

    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= ordered.length) return

    const currentCategory = ordered[currentIndex]
    const targetCategory = ordered[targetIndex]
    const currentOrder = Number(currentCategory.sort_order) || currentIndex
    const targetOrder = Number(targetCategory.sort_order) || targetIndex

    setCategoryReordering(true)
    setCategoryCoverMessage('')

    try {
      const { error: firstError } = await supabase
        .from('categories')
        .update({ sort_order: targetOrder })
        .eq('id', currentCategory.id)

      if (firstError) throw firstError

      const { error: secondError } = await supabase
        .from('categories')
        .update({ sort_order: currentOrder })
        .eq('id', targetCategory.id)

      if (secondError) throw secondError

      await loadCategories()
      setCategoryCoverMessage(`Ordem atualizada: ${currentCategory.name} foi movida ${direction < 0 ? 'para a esquerda' : 'para a direita'}.`)
    } catch (error) {
      setCategoryCoverMessage(`Não foi possível alterar a ordem: ${error.message}`)
      await loadCategories()
    } finally {
      setCategoryReordering(false)
    }
  }

  async function toggleCategoryVisibility(category) {
    const currentlyVisible = category.is_visible !== false

    if (currentlyVisible) {
      const confirmed = window.confirm(
        `Ocultar “${category.name}” da loja? Os produtos e a capa serão mantidos e você poderá exibir a categoria novamente quando quiser.`
      )
      if (!confirmed) return
    }

    setCategoryVisibilitySaving((current) => ({ ...current, [category.id]: true }))
    setCategoryCoverMessage('')

    try {
      const { error } = await supabase
        .from('categories')
        .update({ is_visible: !currentlyVisible })
        .eq('id', category.id)

      if (error) throw error

      await loadCategories()
      setCategoryCoverMessage(
        currentlyVisible
          ? `${category.name} foi ocultada da loja. Nenhum produto foi apagado.`
          : `${category.name} voltou a aparecer na loja.`
      )
    } catch (error) {
      setCategoryCoverMessage(`Não foi possível alterar a visibilidade: ${error.message}`)
    } finally {
      setCategoryVisibilitySaving((current) => ({ ...current, [category.id]: false }))
    }
  }

  function selectCategoryCover(category, file) {
    if (!file) return

    if (!ALLOWED_CATEGORY_COVER_TYPES.has(file.type)) {
      setCategoryCoverMessage('Use uma imagem JPG, PNG ou WebP para a capa.')
      return
    }

    if (file.size > 8 * 1024 * 1024) {
      setCategoryCoverMessage('A imagem deve ter no máximo 8 MB.')
      return
    }

    setCategoryCoverDrafts((current) => {
      const previous = current[category.id]
      if (previous?.previewUrl) URL.revokeObjectURL(previous.previewUrl)

      return {
        ...current,
        [category.id]: {
          file,
          previewUrl: URL.createObjectURL(file),
        },
      }
    })

    setCategoryCoverMessage('')
  }

  function clearCategoryCoverDraft(categoryId) {
    setCategoryCoverDrafts((current) => {
      const draft = current[categoryId]
      if (draft?.previewUrl) URL.revokeObjectURL(draft.previewUrl)
      const next = { ...current }
      delete next[categoryId]
      return next
    })
  }

  async function saveCategoryCover(category) {
    const draft = categoryCoverDrafts[category.id]
    if (!draft?.file) {
      setCategoryCoverMessage(`Escolha uma imagem para ${category.name}.`)
      return
    }

    setCategoryCoverSaving((current) => ({ ...current, [category.id]: true }))
    setCategoryCoverMessage('')

    const oldStoragePath = category.cover_storage_path || ''
    let newStoragePath = ''

    try {
      const file = await optimizeImageFile(draft.file, 1400)
      newStoragePath = `categories/${category.slug}/${Date.now()}-${fileNameSafe(file.name)}`

      const { error: uploadError } = await supabase.storage
        .from('product-media')
        .upload(newStoragePath, file, {
          cacheControl: STORAGE_CACHE_CONTROL,
          upsert: false,
          contentType: file.type,
        })

      if (uploadError) throw uploadError

      const { data: publicUrlData } = supabase.storage
        .from('product-media')
        .getPublicUrl(newStoragePath)

      const { error: updateError } = await supabase
        .from('categories')
        .update({
          cover_url: publicUrlData.publicUrl,
          cover_storage_path: newStoragePath,
        })
        .eq('id', category.id)

      if (updateError) throw updateError

      if (oldStoragePath && oldStoragePath !== newStoragePath) {
        const { error: removeOldError } = await supabase.storage
          .from('product-media')
          .remove([oldStoragePath])

        if (removeOldError) {
          console.warn('A capa foi salva, mas a imagem anterior não pôde ser removida.', removeOldError)
        }
      }

      clearCategoryCoverDraft(category.id)
      await loadCategories()
      setCategoryCoverMessage(`Capa de ${category.name} atualizada com sucesso.`)
    } catch (error) {
      console.error(error)

      if (newStoragePath) {
        await supabase.storage.from('product-media').remove([newStoragePath])
      }

      setCategoryCoverMessage(`Não foi possível atualizar a capa: ${error.message}`)
    } finally {
      setCategoryCoverSaving((current) => ({ ...current, [category.id]: false }))
    }
  }

  async function removeCategoryCover(category) {
    if (!category.cover_url) return
    if (!window.confirm(`Remover a capa personalizada de ${category.name}?`)) return

    setCategoryCoverSaving((current) => ({ ...current, [category.id]: true }))
    setCategoryCoverMessage('')

    try {
      const { error: updateError } = await supabase
        .from('categories')
        .update({ cover_url: null, cover_storage_path: null })
        .eq('id', category.id)

      if (updateError) throw updateError

      if (category.cover_storage_path) {
        const { error: storageError } = await supabase.storage
          .from('product-media')
          .remove([category.cover_storage_path])

        if (storageError) {
          console.warn('A capa foi removida do site, mas o arquivo antigo permaneceu no Storage.', storageError)
        }
      }

      clearCategoryCoverDraft(category.id)
      await loadCategories()
      setCategoryCoverMessage(`Capa personalizada de ${category.name} removida.`)
    } catch (error) {
      setCategoryCoverMessage(`Não foi possível remover a capa: ${error.message}`)
    } finally {
      setCategoryCoverSaving((current) => ({ ...current, [category.id]: false }))
    }
  }

  async function loadProducts() {
    const fields = `
        id,
        slug,
        name,
        description,
        composition,
        care_instructions,
        size_guide,
        price,
        status,
        is_new,
        is_demo,
        audience,
        created_at,
        category:categories!products_category_id_fkey (
          id,
          name
        ),
        media:product_media (
          id,
          media_type,
          url,
          storage_path,
          is_cover,
          sort_order, photo_color, photo_view
        ),
        variants:product_variants (
          id,
          size,
          color,
          stock_quantity,
          active
        )
      `
    const query = columns => supabase.from('products').select(columns).order('created_at', { ascending:false })
    let selected=fields, {data,error}=await query(selected)
    let photoMissing=false,detailMissing=false
    for(let n=0;n<2&&error;n++){
      let next=selected
      if(/composition|care_instructions|size_guide/.test(error.message)){detailMissing=true;next=next.replace(/\s+(composition|care_instructions|size_guide),/g,'')}
      if(/photo_color|photo_view/.test(error.message)){photoMissing=true;next=next.replace(', photo_color, photo_view','')}
      if(next===selected)break
      selected=next;({data,error}=await query(selected))
    }
    setPhotoSchema(!photoMissing&&!error)
    setDetailSchema(!detailMissing&&!error)
    if (error) {
      setMessage(`Erro ao carregar produtos: ${error.message}`)
      return
    }

    setProducts((data||[]).map(p=>({...p,description:editorialDescription(p.id,p.description)})))
  }

  async function loadOperations(){
    const [sales,changes]=await Promise.all([
      supabase.from('tf_orders').select('id,reference,created_at,total,items,status').order('created_at',{ascending:false}).limit(1000),
      supabase.from('tf_catalog_history').select('id,product_name,action,changes,created_at').order('created_at',{ascending:false}).limit(300)
    ])
    setOpsReady(!sales.error&&!changes.error)
    if(!sales.error)setOrders(sales.data||[])
    if(!changes.error)setHistory(changes.data||[])
  }
  async function refreshOperations(){await Promise.all([loadProducts(),loadOperations()])}
  async function saveQuickStock(product,v,quantity){
    let query=supabase.from('product_variants').update({stock_quantity:quantity}).eq('product_id',product.id).eq('id',v.id).eq('active',true)
    query=v.stock_quantity==null?query.is('stock_quantity',null):query.eq('stock_quantity',v.stock_quantity)
    const {error}=await query.select('id').single()
    if(error)throw new Error('Estoque alterado por outra operação ou indisponível. Atualize os dados antes de salvar.')
  }
  async function saveQuickPrice(product,price){
    const {error}=await supabase.from('products').update({price}).eq('id',product.id).eq('price',product.price).select('id').single()
    if(error)throw new Error('O preço mudou ou não pôde ser salvo. Atualize os dados.')
  }
  async function registerSale(lines,reference,confirmed){
    if(!opsReady)throw new Error('Aplique a atualização do banco antes de registrar vendas.')
    const {error}=await supabase.rpc('tf_register_sale',{p_items:lines,p_reference:reference.trim()||null,p_allow_unknown:confirmed})
    if(error)throw error
  }

  async function loadStoreSettings() {
    const { data, error } = await supabase
      .from('store_settings')
      .select(STORE_SETTINGS_FIELDS)
      .eq('id', 1)
      .maybeSingle()

    if (error) {
      console.error('Erro ao carregar configurações da loja:', error)
      setSettingsMessage('Não foi possível carregar as configurações da loja.')
      return
    }

    if (data) {
      setStoreSettings((current) => ({ ...current, ...data }))
    }
  }

  async function saveStoreSettings(event) {
    event.preventDefault()
    setSettingsSaving(true)
    setSettingsMessage('')

    try {
      const payload = {
        id: 1,
        store_name: storeSettings.store_name.trim() || 'Tai Fernandes Moda Íntima',
        whatsapp: storeSettings.whatsapp.trim(),
        instagram_url: storeSettings.instagram_url.trim(),
        instagram_handle: storeSettings.instagram_handle.trim(),
        address: storeSettings.address.trim() || null,
        service_hours: storeSettings.service_hours.trim() || null,
        pickup_enabled: Boolean(storeSettings.pickup_enabled),
        pickup_note: storeSettings.pickup_note.trim(),
        delivery_enabled: Boolean(storeSettings.delivery_enabled),
        delivery_note: storeSettings.delivery_note.trim(),
        delivery_fee_note: storeSettings.delivery_fee_note.trim(),
        accept_pix: Boolean(storeSettings.accept_pix),
        accept_card: Boolean(storeSettings.accept_card),
        accept_cash: Boolean(storeSettings.accept_cash),
        footer_about: storeSettings.footer_about.trim(),
        footer_tagline: storeSettings.footer_tagline.trim(),
      }

      if (!payload.whatsapp) {
        throw new Error('Informe o WhatsApp da loja.')
      }

      if (!payload.accept_pix && !payload.accept_card && !payload.accept_cash) {
        throw new Error('Selecione pelo menos uma forma de pagamento.')
      }

      if (!payload.pickup_enabled && !payload.delivery_enabled) {
        throw new Error('Ative Retirada ou Entrega.')
      }

      const { data, error } = await supabase
        .from('store_settings')
        .upsert(payload, { onConflict: 'id' })
        .select()
        .single()

      if (error) throw error

      setStoreSettings((current) => ({ ...current, ...data }))
      setSettingsMessage('Configurações salvas. A loja usará esses dados sem precisar republicar.')
    } catch (error) {
      setSettingsMessage(error.message || 'Não foi possível salvar.')
    } finally {
      setSettingsSaving(false)
    }
  }

  function updateStoreSetting(field, value) {
    setStoreSettings((current) => ({ ...current, [field]: value }))
  }

  function resetForm() {
    window.scrollTo(0,0)
    setMobileSection('editor')
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id || '',
    })
    setLinks(new Map())
    setVariantDrafts({})
    setMedia([])
    setFiles([])
    setMessage('')
  }

  function editProduct(product) {
    window.scrollTo(0,0)
    setMobileSection('editor')
    const sizes = [...new Set((product.variants || []).filter(item=>item.active!==false).map((item) => item.size).filter(Boolean))]
    const colors = [...new Set((product.variants || []).filter(item=>item.active!==false).map((item) => item.color).filter(Boolean))]

    setForm({
      id: product.id,
      name: product.name,
      categoryId: product.category?.id || '',
      description: product.description || '',
      composition:product.composition||'',
      care:product.care_instructions||'',
      sizeGuide:product.size_guide||'',
      price: String(product.price ?? ''),
      status: product.status,
      isNew: Boolean(product.is_new),
      isDemo: Boolean(product.is_demo),
      audience: product.audience || '',
      sizes: sizes.join(', '),
      colors: colors.join(', '),
    })

    setVariantDrafts({})
    setLinks(new Map((product.media || []).map(item=>[item.id,initialLink({id:product.id,colors},item)])))
    setMedia(
      [...(product.media || [])].sort(
        (a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order
      )
    )
    setFiles([])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function syncVariants(productId){
    const original=products.find(p=>p.id===productId)?.variants||[]
    const {rows,retired}=reconcileVariants(original,isSexShopForm?[]:uniqueList(form.sizes),colorsForPhotos,variantDrafts)
    const changes=[]
    for(const row of rows){
      const old=original.find(v=>v.id===row.id)
      if(!old&&!row.active)continue
      const patch={size:row.size,color:row.color,stock_quantity:row.stock_quantity,active:row.active}
      // Keep the latest recorded quantity when the editor did not change it explicitly.
      if(old&&variantDrafts[variantKey(row.size,row.color)]?.stock===undefined)delete patch.stock_quantity
      if(old&&Object.keys(patch).every(k=>patch[k]===old[k]))continue
      changes.push({id:row.id||null,...patch,expected_stock:old?.stock_quantity??null,stock_changed:'stock_quantity' in patch})
    }
    for(const v of retired)changes.push({id:v.id,size:v.size,color:v.color,active:false,expected_stock:v.stock_quantity??null,stock_changed:false})
    if(!changes.length)return
    if(opsReady){
      const {error}=await supabase.rpc('tf_save_variants',{p_product:productId,p_rows:changes})
      if(error)throw error
      return
    }
    // Before the optional migration, never delete/recreate existing rows.
    for(const row of changes){
      const {id,stock_changed,expected_stock,...patch}=row
      let query=id?supabase.from('product_variants').update(patch).eq('id',id).eq('product_id',productId):supabase.from('product_variants').insert({...patch,product_id:productId})
      if(id&&stock_changed)query=expected_stock==null?query.is('stock_quantity',null):query.eq('stock_quantity',expected_stock)
      const {error}=await query.select('id').single()
      if(error)throw error
    }
  }

  async function uploadFiles(productId) {
    if (!files.length) return

    const currentImageCount = media.filter((item) => item.media_type === 'image').length

    for (let index = 0; index < files.length; index += 1) {
      const selectedFile = files[index]
      const mediaType = selectedFile.type.startsWith('video/') ? 'video' : 'image'
      const file = mediaType === 'image' ? await optimizeImageFile(selectedFile) : selectedFile
      const path = `products/${productId}/${Date.now()}-${index}-${fileNameSafe(file.name)}`

      if (file.size > 6 * 1024 * 1024) {
        setMessage(
          'Enviando arquivo acima de 6 MB. Pode demorar mais; depois podemos ativar upload resumível para vídeos maiores.'
        )
      }

      const { error: uploadError } = await supabase.storage
        .from('product-media')
        .upload(path, file, {
          cacheControl: STORAGE_CACHE_CONTROL,
          upsert: false,
          contentType: file.type,
        })

      if (uploadError) throw uploadError

      const { data: publicUrlData } = supabase.storage
        .from('product-media')
        .getPublicUrl(path)

      const isCover =
        mediaType === 'image' &&
        currentImageCount === 0 &&
        !files.slice(0, index).some((item) => item.type.startsWith('image/'))

      const { error: mediaError } = await supabase.from('product_media').insert({
        product_id: productId,
        media_type: mediaType,
        url: publicUrlData.publicUrl,
        storage_path: path,
        is_cover: isCover,
        sort_order: media.length + index,
        ...(mediaType === "image" ? linkColumns(selectedFile) : {}),
      })

      if (mediaError) throw mediaError
    }
  }

  async function saveProduct(event) {
    event.preventDefault()
    if (!photoSchema) return setMessage('Aplique a migração das fotos no Supabase e recarregue o painel antes de salvar.')
    if (photoError) return setMessage(photoError)
    if (!form.name.trim() || !form.categoryId || !form.price) {
      setMessage('Preencha nome, categoria e preço.')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      reconcileVariants(products.find(p=>p.id===form.id)?.variants||[],isSexShopForm?[]:uniqueList(form.sizes),colorsForPhotos,variantDrafts)
      const payload = {
        name: form.name.trim(),
        slug: editing
          ? products.find((item) => item.id === form.id)?.slug || slugify(form.name)
          : `${slugify(form.name)}-${Date.now().toString().slice(-6)}`,
        category_id: form.categoryId,
        description: form.description.trim() || null,
        price: validatePrice(form.price),
        ...(detailSchema?{composition:form.composition.trim()||null,care_instructions:form.care.trim()||null,size_guide:form.sizeGuide.trim()||null}:{}),
        status: form.status,
        is_new: form.isNew,
        is_demo: form.isDemo,
        audience: form.audience || null,
      }

      let productId = form.id

      if (editing) {
        const { error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', form.id)

        if (error) throw error
      } else {
        const { data, error } = await supabase
          .from('products')
          .insert(payload)
          .select('id')
          .single()

        if (error) throw error
        productId = data.id
      }

      await syncVariants(productId)
      for (const item of media.filter(item=>item.media_type==='image')) {
        const fields = linkColumns(item.id)
        if (fields.photo_color === item.photo_color && fields.photo_view === item.photo_view) continue
        const {error} = await supabase.from('product_media').update(fields)
          .eq('product_id',productId).eq('id',item.id).select('id').single()
        if (error) throw error
      }
      await uploadFiles(productId)
      await loadProducts()

      resetForm()
      setMobileSection('catalog')
      setCatalogMessage('Produto salvo com sucesso.')
    } catch (error) {
      console.error(error)
      setMessage(`Não foi possível salvar: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  function removeSelectedFile(targetFile) {
    setFiles((current) => current.filter((file) => file !== targetFile))
  }

  async function removeMedia(item) {
    if (!window.confirm('Remover esta mídia do produto?')) return

    try {
      if (item.storage_path) {
        const { error: storageError } = await supabase.storage
          .from('product-media')
          .remove([item.storage_path])
        if (storageError) throw storageError
      }

      const { error } = await supabase
        .from('product_media')
        .delete()
        .eq('id', item.id)

      if (error) throw error

      setMedia((current) => current.filter((mediaItem) => mediaItem.id !== item.id))
      await loadProducts()
    } catch (error) {
      setMessage(`Não foi possível remover a mídia: ${error.message}`)
    }
  }

  async function setCover(item) {
    try {
      await supabase
        .from('product_media')
        .update({ is_cover: false })
        .eq('product_id', form.id)

      const { error } = await supabase
        .from('product_media')
        .update({ is_cover: true })
        .eq('id', item.id)

      if (error) throw error

      setMedia((current) =>
        current.map((mediaItem) => ({
          ...mediaItem,
          is_cover: mediaItem.id === item.id,
        }))
      )
      await loadProducts()
    } catch (error) {
      setMessage(`Não foi possível definir a capa: ${error.message}`)
    }
  }

  async function duplicateProduct(product) {
    if (duplicatingProductId) return

    const confirmed = window.confirm(
      `Duplicar “${product.name}”? A cópia será criada como Oculta para você revisar antes de publicar.`
    )
    if (!confirmed) return

    setDuplicatingProductId(product.id)
    setCatalogMessage('')

    let newProductId = ''
    const copiedStoragePaths = []

    try {
      const copyName = `${product.name} - Cópia`
      const { data: newProduct, error: productError } = await supabase
        .from('products')
        .insert({
          category_id: product.category?.id,
          name: copyName,
          slug: `${slugify(product.name)}-copia-${Date.now().toString().slice(-8)}`,
          description: product.description || null,
          price: Number(product.price || 0),
          status: 'hidden',
          is_new: Boolean(product.is_new),
          is_demo: Boolean(product.is_demo),
          audience: product.audience || null,
        })
        .select('id')
        .single()

      if (productError) throw productError
      newProductId = newProduct.id

      const variantRows = (product.variants || []).map((variant) => ({
        product_id: newProductId,
        size: variant.size || null,
        color: variant.color || null,
        stock_quantity: null,
        active: variant.active !== false,
      }))

      if (variantRows.length) {
        const { error: variantsError } = await supabase
          .from('product_variants')
          .insert(variantRows)
        if (variantsError) throw variantsError
      }

      const orderedMedia = [...(product.media || [])].sort(
        (a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order
      )

      for (let index = 0; index < orderedMedia.length; index += 1) {
        const item = orderedMedia[index]
        let duplicatedUrl = item.url
        let duplicatedStoragePath = null

        if (item.storage_path) {
          const sourceName = item.storage_path.split('/').pop() || `midia-${index}`
          duplicatedStoragePath = `products/${newProductId}/${Date.now()}-${index}-${fileNameSafe(sourceName)}`

          const { error: copyError } = await supabase.storage
            .from('product-media')
            .copy(item.storage_path, duplicatedStoragePath)

          if (copyError) throw copyError
          copiedStoragePaths.push(duplicatedStoragePath)

          const { data: publicUrlData } = supabase.storage
            .from('product-media')
            .getPublicUrl(duplicatedStoragePath)
          duplicatedUrl = publicUrlData.publicUrl
        }

        const { error: mediaError } = await supabase
          .from('product_media')
          .insert({
            product_id: newProductId,
            media_type: item.media_type,
            url: duplicatedUrl,
            photo_color: item.photo_color,
            photo_view: item.photo_view,
            storage_path: duplicatedStoragePath,
            is_cover: Boolean(item.is_cover),
            sort_order: item.sort_order ?? index,
          })

        if (mediaError) throw mediaError
      }

      await loadProducts()
      setCatalogMessage(`Cópia criada como Oculta. Revise “${copyName}” e altere o status para Disponível quando estiver pronta.`)
    } catch (error) {
      console.error(error)

      if (copiedStoragePaths.length) {
        await supabase.storage.from('product-media').remove(copiedStoragePaths)
      }

      if (newProductId) {
        await supabase.from('products').delete().eq('id', newProductId)
      }

      setCatalogMessage(`Não foi possível duplicar o produto: ${error.message}`)
    } finally {
      setDuplicatingProductId('')
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Excluir “${product.name}” definitivamente?`)) return

    try {
      const storagePaths = (product.media || [])
        .map((item) => item.storage_path)
        .filter(Boolean)

      if (storagePaths.length) {
        const { error: storageError } = await supabase.storage
          .from('product-media')
          .remove(storagePaths)
        if (storageError) throw storageError
      }

      const { error } = await supabase.from('products').delete().eq('id', product.id)
      if (error) throw error

      if (form.id === product.id) resetForm()
      await loadProducts()
      setCatalogMessage('Produto excluído.')
    } catch (error) {
      setCatalogMessage(`Não foi possível excluir: ${error.message}`)
    }
  }

  if (!supabaseConfigured) {
    return (
      <main className="admin-setup-screen">
        <div className="admin-setup-card">
          <p className="admin-kicker">BACKEND AINDA NÃO CONECTADO</p>
          <h1>Painel Tai Fernandes</h1>
          <p>
            O painel já está pronto no código. Agora crie o projeto no Supabase e preencha o arquivo
            <code>.env.local</code>.
          </p>
          <div className="admin-code">
            VITE_SUPABASE_URL=...<br />
            VITE_SUPABASE_PUBLISHABLE_KEY=...
          </div>
          <p>Depois reinicie <code>npm run dev</code> e acesse <strong>/admin</strong>.</p>
          <a href="/">Voltar para a loja</a>
        </div>
      </main>
    )
  }

  if (authLoading) {
    return <main className="admin-loading">Carregando painel…</main>
  }

  if (!session) {
    return (
      <main className="admin-login-page">
        <form className="admin-login-card" onSubmit={signIn}>
          <p className="admin-kicker">TAI FERNANDES · ADMIN</p>
          <h1>Entrar no painel</h1>
          <p>Use o e-mail e a senha cadastrados para a administradora da loja.</p>

          <label>
            <span>E-mail</span>
            <input
              type="email"
              required
              value={login.email}
              onChange={(event) => setLogin((current) => ({ ...current, email: event.target.value }))}
            />
          </label>

          <label>
            <span>Senha</span>
            <div className="admin-password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={login.password}
                onChange={(event) => setLogin((current) => ({ ...current, password: event.target.value }))}
              />
              <button
                className="admin-password-toggle"
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 4.2A10.8 10.8 0 0112 4c5.4 0 9 5.2 9 5.2a16.7 16.7 0 01-3 3.6M6.3 6.3C4.2 7.8 3 9.2 3 9.2S6.6 16 12 16c1.2 0 2.3-.3 3.3-.7" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 12s3.6-6 9-6 9 6 9 6-3.6 6-9 6-9-6-9-6z" />
                    <circle cx="12" cy="12" r="2.5" />
                  </svg>
                )}
              </button>
            </div>
          </label>

          {loginError && <div className="admin-error">{loginError}</div>}

          <button type="submit">Entrar</button>
          <a href="/">Voltar para a loja</a>
        </form>
      </main>
    )
  }

  if (adminChecking) {
    return <main className="admin-loading">Verificando acesso administrativo…</main>
  }

  if (!adminAllowed) {
    return (
      <main className="admin-login-page">
        <div className="admin-login-card">
          <p className="admin-kicker">ACESSO RESTRITO</p>
          <h1>Usuário sem permissão</h1>
          <p>
            O login foi reconhecido, mas este usuário ainda não possui permissão administrativa.
          </p>
          <button type="button" onClick={signOut}>Sair</button>
        </div>
      </main>
    )
  }

  return (
    <div className="admin-shell dashboard">
      <header className="admin-topbar">
        <a className="admin-brand" href="/">
          Tai Fernandes <span>Moda Íntima</span>
        </a>

        <div className="admin-topbar-actions">
          <span title={session.user.email}>
            {getAdminDisplayName(session.user)}
          </span>
          <button
            type="button"
            onClick={() => window.open('/', '_blank', 'noopener,noreferrer')}
          >
            Ver loja
          </button>
          <button onClick={signOut}>Sair</button>
        </div>
      </header>

      <nav className="admin-mobile-tabs" aria-label="Seções do painel">
        <button
          type="button"
          className={mobileSection === 'editor' ? 'active' : ''}
          onClick={() => editing ? openMobileSection('editor') : resetForm()}
        >
          {editing ? 'Editar produto' : 'Cadastrar'}
        </button>
        <button
          type="button"
          className={mobileSection === 'catalog' ? 'active' : ''}
          onClick={() => openMobileSection('catalog')}
        >
          Catálogo
          <span>{products.length}</span>
        </button>
        <button
          type="button"
          className={mobileSection === 'settings' ? 'active' : ''}
          onClick={() => openMobileSection('settings')}
        >
          Loja
        </button>
        <button type="button" className={mobileSection==='operations'?'active':''} onClick={()=>openMobileSection('operations')}>Estoque e vendas</button>
      </nav>

      <main className="admin-layout">
        {photoSchema === false && <p className="admin-message" role="status">Cadastro e edição pausados. Confira a conexão e os campos photo_color e photo_view no Supabase antes de salvar.</p>}
        {mobileSection==='operations'&&<AdminOperations products={products.filter(p=>!p.is_demo)} orders={orders} history={history} saveStock={saveQuickStock} savePrice={saveQuickPrice} registerSale={registerSale} onEdit={editProduct} refresh={refreshOperations} ready={opsReady}/>}
        <section className={`admin-editor ${mobileSection !== 'editor' ? 'admin-mobile-section-hidden' : ''}`}>
          <div className="admin-section-heading">
            <div>
              <p className="admin-kicker">{editing ? 'EDITANDO PRODUTO' : 'NOVO PRODUTO'}</p>
              <h1>{editing ? form.name : 'Cadastrar produto'}</h1>
            </div>

            {editing && (
              <button className="admin-secondary" type="button" onClick={resetForm}>
                Novo produto
              </button>
            )}
          </div>

          {message && <div className="admin-message">{message}</div>}

          <form id="product-admin-form" className="product-admin-form" onSubmit={saveProduct}>
            <div className="admin-form-grid">
              <label className="admin-field admin-field-wide">
                <span>Nome do produto</span>
                <input
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Ex.: Serena, Encanto de Renda"
                  required
                />
                <small>Use o nome do modelo. Categoria e cores têm campos próprios.</small>
              </label>

              <label className="admin-field">
                <span>Categoria</span>
                <select
                  value={form.categoryId}
                  onChange={(event) => {
                    const categoryId = event.target.value
                    const category = categories.find((item) => item.id === categoryId)
                    setForm((current) => ({
                      ...current,
                      categoryId,
                      sizes: category?.slug === 'sex-shop' ? '' : current.sizes,
                      audience: category?.slug === 'pijamas' ? current.audience : '',
                    }))
                  }}
                  required
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Preço</span>
                <input
                  inputMode="decimal"
                  value={form.price}
                  onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))}
                  placeholder="59,90"
                  required
                />
              </label>

              <label className="admin-field">
                <span>Status</span>
                <select
                  value={form.status}
                  onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
                >
                  <option value="available">Disponível</option>
                  <option value="sold_out">Esgotado</option>
                  <option value="hidden">Oculto</option>
                </select>
              </label>

              {isPajamaForm && (
                <label className="admin-field">
                  <span>Público do pijama</span>
                  <select
                    value={form.audience}
                    onChange={(event) => setForm((current) => ({ ...current, audience: event.target.value }))}
                  >
                    <option value="">Selecione</option>
                    <option value="Feminino">Feminino</option>
                    <option value="Masculino">Masculino</option>
                    <option value="Infantil">Infantil</option>
                  </select>
                </label>
              )}

              {!isSexShopForm && (
                <label className="admin-field admin-field-wide">
                  <span>Tamanhos</span>
                  <input
                    value={form.sizes}
                    onChange={(event) => setForm((current) => ({ ...current, sizes: event.target.value }))}
                    placeholder="P, M, G, GG"
                  />
                  <small>Separe por vírgulas. Se o produto não tiver tamanho, deixe em branco.</small>
                </label>
              )}

              <label className="admin-field admin-field-wide">
                <span>Cores</span>
                <input
                  value={form.colors}
                  onChange={(event) => setForm((current) => ({ ...current, colors: event.target.value }))}
                  placeholder="Preto, Rosé, Branco"
                />
                <small>Separe por vírgulas.</small>
              </label>

              <label className="admin-field admin-field-full">
                <span>Descrição</span>
                <textarea
                  rows="4"
                  value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder="Descreva a modelagem, peças que acompanham e acabamentos reais."
                />
              </label>
              {detailSchema&&<>
              <label className="admin-field admin-field-full"><span>Composição (etiqueta)</span><input value={form.composition} placeholder="Ex.: composição informada na etiqueta" onChange={e=>setForm(p=>({...p,composition:e.target.value}))}/><small>Informe apenas a composição confirmada pelo fornecedor.</small></label>
              <label className="admin-field admin-field-full"><span>Cuidados de lavagem</span><textarea rows="2" value={form.care} onChange={e=>setForm(p=>({...p,care:e.target.value}))} placeholder="Conforme indicação da etiqueta."/></label>
              {!isSexShopForm&&<label className="admin-field admin-field-full"><span>Guia de medidas da peça (cm)</span><textarea rows="3" value={form.sizeGuide} onChange={e=>setForm(p=>({...p,sizeGuide:e.target.value}))} placeholder="M — busto ..., cintura ..., quadril ..."/><small>Somente medidas conferidas. Deixe em branco se não souber.</small></label>}
              </>}
            </div>
            <VariantEditor existing={products.find(p=>p.id===form.id)?.variants||[]} sizes={isSexShopForm?[]:uniqueList(form.sizes)} colors={colorsForPhotos} drafts={variantDrafts} setDrafts={setVariantDrafts}/>

            <div className="admin-checks">
              <label>
                <input
                  type="checkbox"
                  checked={form.isNew}
                  onChange={(event) => setForm((current) => ({ ...current, isNew: event.target.checked }))}
                />
                <span>Mostrar em Novidades</span>
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={form.isDemo}
                  onChange={(event) => setForm((current) => ({ ...current, isDemo: event.target.checked }))}
                />
                <span>Produto demonstrativo</span>
              </label>
            </div>

            <section className="admin-media-section">
              <div>
                <h2>Fotos e vídeo</h2>
                <p>Cadastre as cores acima. Em cada foto, escolha a cor e a posição. A frente aparece primeiro na loja.</p>
              </div>

              <div className="tf-matrix" aria-live="polite">
                {colorsForPhotos.map(color=><span key={color}><b>{color}</b> · {['front','back'].map((view,i)=>
                  (assignments.some(link=>link?.color===color && link.view===view)?'✓ ':'○ ')+(i?'Costas':'Frente')).join(' · ')}</span>)}
              </div>
              {photoError && <p role="alert">{photoError}</p>}
              {(media.length > 0 || filePreviews.length > 0) && (
                <div className="admin-media-grid">
                  {media.map((item) => (
                    <article className="admin-media-item" key={item.id}>
                      <div className="admin-media-preview">
                        {item.media_type === 'video' ? (
                          <video src={item.url} controls preload="metadata" />
                        ) : (
                          <img src={item.url} alt="" />
                        )}
                        {item.is_cover && <span className="admin-cover-badge">Capa</span>}
                      </div>

                      {item.media_type === 'image' && linkFields(item.id)}
                      <div className="admin-media-actions">
                        {item.media_type === 'image' && (
                          <button
                            type="button"
                            className={item.is_cover ? 'active' : ''}
                            onClick={() => setCover(item)}
                          >
                            {item.is_cover ? 'Capa atual' : 'Definir capa'}
                          </button>
                        )}
                        <button type="button" onClick={() => removeMedia(item)}>Remover</button>
                      </div>
                    </article>
                  ))}

                  {filePreviews.map((item) => (
                    <article className="admin-media-item admin-media-item-pending" key={item.id}>
                      <div className="admin-media-preview">
                        {item.mediaType === 'video' ? (
                          <video src={item.url} controls preload="metadata" />
                        ) : (
                          <img src={item.url} alt="" />
                        )}
                        <span className="admin-pending-badge">
                          {item.mediaType === 'video' ? 'Novo vídeo' : 'Nova foto'}
                        </span>
                      </div>

                      {item.mediaType === 'image' && linkFields(item.file)}
                      <div className="admin-media-actions">
                        <button
                          type="button"
                          className="pending-info"
                          disabled
                        >
                          Será enviada ao salvar
                        </button>
                        <button type="button" onClick={() => removeSelectedFile(item.file)}>
                          Remover da seleção
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              <label className="admin-upload">
                <strong>Selecionar fotos e vídeos</strong>
                <span>JPG, PNG e WebP são otimizadas automaticamente · MP4 ou WebM</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                  onChange={(event) => {
                    const incoming = [...event.target.files]
                    const supported = incoming.filter(
                      (file) => ALLOWED_MEDIA_TYPES.has(file.type) && file.size <= MAX_MEDIA_FILE_SIZE
                    )
                    const rejected = incoming.length - supported.length

                    if (rejected > 0) {
                      setMessage(
                        'Alguns arquivos não foram adicionados. Use JPG, PNG, WebP, MP4 ou WebM com até 25 MB por arquivo.'
                      )
                    }

                    setFiles((current) => {
                      const signatures = new Set(
                        current.map((file) => `${file.name}-${file.size}-${file.lastModified}`)
                      )
                      const additions = supported.filter(
                        (file) => !signatures.has(`${file.name}-${file.size}-${file.lastModified}`)
                      )
                      return [...current, ...additions]
                    })
                    event.target.value = ''
                  }}
                />
              </label>

              {files.length > 0 && (
                <div className="admin-selected-files">
                  <strong>{files.length} {files.length === 1 ? 'arquivo selecionado' : 'arquivos selecionados'}</strong>
                  <span>
                    As prévias acima ainda não foram enviadas. Clique em “{editing ? 'Salvar alterações' : 'Cadastrar produto'}” para concluir.
                  </span>
                </div>
              )}
            </section>

            <button className="admin-save admin-save-desktop" type="submit" disabled={saving || !photoSchema}>
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Cadastrar produto'}
            </button>
          </form>
        </section>

        <div hidden={mobileSection!=='catalog'}>
          <AdminOverview products={products} edit={editProduct} create={resetForm} duplicate={duplicateProduct} remove={deleteProduct} busy={duplicatingProductId} message={catalogMessage||message}/>
        </div>
        <section className={`admin-settings ${mobileSection !== 'settings' ? 'admin-mobile-section-hidden' : ''}`}>
          <div className="admin-section-heading">
            <div>
              <p className="admin-kicker">CONFIGURAÇÕES DA LOJA</p>
              <h2>Dados públicos</h2>
              <p className="admin-settings-intro">
                O que for salvo aqui aparece na loja sem precisar alterar código nem fazer um novo deploy.
              </p>
            </div>
          </div>

          {settingsMessage && <div className="admin-message">{settingsMessage}</div>}

          <form className="admin-settings-form" onSubmit={saveStoreSettings}>
            <div className="admin-settings-grid">
              <label className="admin-field">
                <span>Nome da loja</span>
                <input
                  value={storeSettings.store_name}
                  onChange={(event) => updateStoreSetting('store_name', event.target.value)}
                />
              </label>

              <label className="admin-field">
                <span>WhatsApp</span>
                <input
                  type="tel"
                  value={storeSettings.whatsapp}
                  onChange={(event) => updateStoreSetting('whatsapp', event.target.value)}
                  placeholder="5575981537356"
                />
                <small>Pode usar com ou sem espaços; o site remove a formatação no link.</small>
              </label>

              <label className="admin-field">
                <span>Instagram — usuário</span>
                <input
                  value={storeSettings.instagram_handle}
                  onChange={(event) => updateStoreSetting('instagram_handle', event.target.value)}
                  placeholder="@tf.modaintima2"
                />
              </label>

              <label className="admin-field">
                <span>Instagram — link</span>
                <input
                  type="url"
                  value={storeSettings.instagram_url}
                  onChange={(event) => updateStoreSetting('instagram_url', event.target.value)}
                  placeholder="https://instagram.com/..."
                />
              </label>

              <label className="admin-field admin-field-full">
                <span>Endereço</span>
                <input
                  value={storeSettings.address || ''}
                  onChange={(event) => updateStoreSetting('address', event.target.value)}
                  placeholder="Quando souber, escreva o endereço completo"
                />
                <small>Se deixar vazio, nenhum endereço será exibido.</small>
              </label>

              <label className="admin-field admin-field-full">
                <span>Horário de atendimento</span>
                <input
                  value={storeSettings.service_hours || ''}
                  onChange={(event) => updateStoreSetting('service_hours', event.target.value)}
                  placeholder="Ex.: Segunda a sábado, das 9h às 18h"
                />
                <small>Se deixar vazio, o horário não aparece na loja.</small>
              </label>
            </div>

            <div className="admin-settings-block">
              <div className="admin-settings-block-title">
                <div>
                  <h3>Recebimento do pedido</h3>
                  <p>Ative apenas as opções realmente disponíveis.</p>
                </div>
              </div>

              <div className="admin-switch-grid">
                <label className="admin-switch-card">
                  <input
                    type="checkbox"
                    checked={storeSettings.pickup_enabled}
                    onChange={(event) => updateStoreSetting('pickup_enabled', event.target.checked)}
                  />
                  <span>
                    <strong>Retirada</strong>
                    <small>Permitir que a cliente escolha retirada.</small>
                  </span>
                </label>

                <label className="admin-switch-card">
                  <input
                    type="checkbox"
                    checked={storeSettings.delivery_enabled}
                    onChange={(event) => updateStoreSetting('delivery_enabled', event.target.checked)}
                  />
                  <span>
                    <strong>Entrega</strong>
                    <small>Permitir preenchimento do endereço de entrega.</small>
                  </span>
                </label>
              </div>

              <label className="admin-field">
                <span>Texto da retirada</span>
                <textarea
                  rows="2"
                  value={storeSettings.pickup_note}
                  onChange={(event) => updateStoreSetting('pickup_note', event.target.value)}
                />
              </label>

              <label className="admin-field">
                <span>Texto da entrega</span>
                <textarea
                  rows="2"
                  value={storeSettings.delivery_note}
                  onChange={(event) => updateStoreSetting('delivery_note', event.target.value)}
                />
              </label>

              <label className="admin-field">
                <span>Taxa de entrega</span>
                <input
                  value={storeSettings.delivery_fee_note}
                  onChange={(event) => updateStoreSetting('delivery_fee_note', event.target.value)}
                  placeholder="Ex.: R$ 5,00 no centro / consultar outros bairros"
                />
              </label>
            </div>

            <div className="admin-settings-block">
              <div className="admin-settings-block-title">
                <div>
                  <h3>Formas de pagamento</h3>
                  <p>As opções desmarcadas deixam de aparecer no checkout.</p>
                </div>
              </div>

              <div className="admin-switch-grid admin-payment-switches">
                {[
                  ['accept_pix', 'Pix'],
                  ['accept_card', 'Cartão'],
                  ['accept_cash', 'Dinheiro'],
                ].map(([field, label]) => (
                  <label className="admin-switch-card" key={field}>
                    <input
                      type="checkbox"
                      checked={storeSettings[field]}
                      onChange={(event) => updateStoreSetting(field, event.target.checked)}
                    />
                    <span><strong>{label}</strong></span>
                  </label>
                ))}
              </div>
            </div>

            <div className="admin-settings-block">
              <div className="admin-settings-block-title">
                <div>
                  <h3>Rodapé</h3>
                  <p>Textos institucionais exibidos no final da loja.</p>
                </div>
              </div>

              <label className="admin-field">
                <span>Sobre a loja</span>
                <textarea
                  rows="3"
                  value={storeSettings.footer_about}
                  onChange={(event) => updateStoreSetting('footer_about', event.target.value)}
                />
              </label>

              <label className="admin-field">
                <span>Frase final</span>
                <input
                  value={storeSettings.footer_tagline}
                  onChange={(event) => updateStoreSetting('footer_tagline', event.target.value)}
                />
              </label>
            </div>

            <button className="admin-save" type="submit" disabled={settingsSaving}>
              {settingsSaving ? 'Salvando configurações…' : 'Salvar configurações da loja'}
            </button>
          </form>

          <div className="admin-category-covers">
            <div className="admin-settings-block-title">
              <div>
                <p className="admin-kicker">CAPAS DAS CATEGORIAS</p>
                <h3>Imagens da página inicial</h3>
                <p>
                  Adicione categorias, troque as capas e organize a ordem em que elas aparecem na loja.
                </p>
              </div>
            </div>

            {categoryCoverMessage && (
              <div className="admin-message">{categoryCoverMessage}</div>
            )}

            <form className="admin-add-category" onSubmit={createCategory}>
              <div className="admin-add-category-fields">
                <label className="admin-field">
                  <span>Nova categoria</span>
                  <input
                    value={newCategoryName}
                    onChange={(event) => setNewCategoryName(event.target.value)}
                    placeholder="Ex.: Robes, Meias, Plus Size..."
                    maxLength="60"
                  />
                </label>

                <label className="admin-field">
                  <span>Descrição curta</span>
                  <input
                    value={newCategorySubtitle}
                    onChange={(event) => setNewCategorySubtitle(event.target.value)}
                    placeholder="Ex.: Conforto e elegância para todos os momentos"
                    maxLength="120"
                  />
                </label>
              </div>

              <button type="submit" disabled={categoryCreating || !newCategoryName.trim()}>
                {categoryCreating ? 'Adicionando…' : 'Adicionar categoria'}
              </button>
            </form>

            <div className="admin-category-cover-grid">
              {categories.map((category, categoryIndex) => {
                const draft = categoryCoverDrafts[category.id]
                const preview = draft?.previewUrl || category.cover_url || ''
                const savingCover = Boolean(categoryCoverSaving[category.id])
                const savingVisibility = Boolean(categoryVisibilitySaving[category.id])
                const categoryVisible = category.is_visible !== false

                return (
                  <article className={`admin-category-cover-card ${categoryVisible ? '' : 'is-hidden'}`} key={category.id}>
                    <div className="admin-category-cover-preview">
                      {preview ? (
                        <img src={preview} alt={`Capa de ${category.name}`} />
                      ) : (
                        <span>{category.name.slice(0, 2).toUpperCase()}</span>
                      )}
                    </div>

                    <div className="admin-category-cover-content">
                      <div className="admin-category-summary">
                        <strong>{category.name}</strong>
                        <span>{category.subtitle || 'Confira nossos produtos'}</span>
                        <small>
                          {draft
                            ? 'Nova imagem selecionada — salve para publicar.'
                            : category.cover_url
                              ? 'Capa personalizada ativa.'
                              : 'Usando a capa padrão do site.'}
                        </small>
                      </div>

                      <div className="admin-category-management">
                        <button
                          type="button"
                          onClick={() =>
                            categoryEditingId === category.id
                              ? cancelCategoryEdit()
                              : startCategoryEdit(category)
                          }
                        >
                          {categoryEditingId === category.id ? 'Fechar edição' : 'Editar categoria'}
                        </button>
                      </div>

                      {categoryEditingId === category.id && (
                        <div className="admin-category-editor">
                          <label>
                            <span>Nome</span>
                            <input
                              value={categoryEditDraft.name}
                              maxLength="60"
                              onChange={(event) =>
                                setCategoryEditDraft((current) => ({
                                  ...current,
                                  name: event.target.value,
                                }))
                              }
                            />
                          </label>

                          <label>
                            <span>Descrição curta</span>
                            <textarea
                              value={categoryEditDraft.subtitle}
                              maxLength="120"
                              rows="3"
                              onChange={(event) =>
                                setCategoryEditDraft((current) => ({
                                  ...current,
                                  subtitle: event.target.value,
                                }))
                              }
                            />
                            <small>{categoryEditDraft.subtitle.length}/120</small>
                          </label>

                          <div className="admin-category-editor-actions">
                            <button
                              type="button"
                              className="primary"
                              disabled={categoryEditSaving || !categoryEditDraft.name.trim()}
                              onClick={() => saveCategoryEdit(category)}
                            >
                              {categoryEditSaving ? 'Salvando…' : 'Salvar categoria'}
                            </button>
                            <button
                              type="button"
                              disabled={categoryEditSaving}
                              onClick={cancelCategoryEdit}
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              className="danger"
                              disabled={categoryEditSaving || categoryDeleting}
                              onClick={() => deleteCategory(category)}
                            >
                              {categoryDeleting ? 'Verificando…' : 'Excluir categoria'}
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="admin-category-visibility">
                        <span className={categoryVisible ? 'is-visible' : 'is-hidden'}>
                          {categoryVisible ? 'Visível na loja' : 'Oculta da loja'}
                        </span>
                        <button
                          type="button"
                          disabled={savingVisibility}
                          onClick={() => toggleCategoryVisibility(category)}
                        >
                          {savingVisibility
                            ? 'Salvando…'
                            : categoryVisible
                              ? 'Ocultar categoria'
                              : 'Exibir categoria'}
                        </button>
                      </div>

                      <div className="admin-category-order" aria-label={`Ordenar ${category.name}`}>
                        <button
                          type="button"
                          disabled={categoryIndex === 0 || categoryReordering}
                          onClick={() => moveCategory(category.id, -1)}
                          title="Mover para a esquerda"
                        >
                          ← <span>Antes</span>
                        </button>
                        <small>Posição {categoryIndex + 1}</small>
                        <button
                          type="button"
                          disabled={categoryIndex === categories.length - 1 || categoryReordering}
                          onClick={() => moveCategory(category.id, 1)}
                          title="Mover para a direita"
                        >
                          <span>Depois</span> →
                        </button>
                      </div>

                      <label className="admin-category-cover-picker">
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(event) => {
                            const file = event.target.files?.[0]
                            selectCategoryCover(category, file)
                            event.target.value = ''
                          }}
                        />
                        <span>{draft ? 'Escolher outra imagem' : 'Escolher imagem'}</span>
                      </label>

                      <div className="admin-category-cover-actions">
                        <button
                          type="button"
                          className="primary"
                          disabled={!draft || savingCover}
                          onClick={() => saveCategoryCover(category)}
                        >
                          {savingCover ? 'Salvando…' : 'Salvar capa'}
                        </button>

                        {draft && (
                          <button
                            type="button"
                            disabled={savingCover}
                            onClick={() => clearCategoryCoverDraft(category.id)}
                          >
                            Cancelar
                          </button>
                        )}

                        {category.cover_url && !draft && (
                          <button
                            type="button"
                            className="danger"
                            disabled={savingCover}
                            onClick={() => removeCategoryCover(category)}
                          >
                            Remover personalizada
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      {mobileSection === 'editor' && (
        <div className="admin-mobile-savebar">
          <button
            type="submit"
            form="product-admin-form"
            disabled={saving || !photoSchema}
          >
            {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Cadastrar produto'}
          </button>
        </div>
      )}
    </div>
  )
}
