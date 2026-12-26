import PieceAssistant from "./PieceAssistant"
import { buildOrderUrl, formatBRL } from './lib/orderMessage.js'
import { photoColor, photoIndex, photoLabel } from './lib/photoColors.js'
import ZoomPhoto from "./ZoomPhoto"
import { displaySizes } from './lib/catalogFilters'
import { useEffect, useMemo, useRef, useState } from 'react'
import { availableVariants, selectionStock, resolveSelection, stockLabel, validateLine, validateCart, variantKey } from './lib/inventory.js'
import { isPreviewHost, readPreview, savePreview } from './lib/previewMode.js'
import SizeGuide from './SizeGuide'
import { useCatalogProducts, fetchCatalogProducts } from './lib/catalogBackend'
import CatalogControls from './CatalogControls'
import { CampaignCarousel } from './HomeCarousels'
import ShopMenu from './ShopMenu'
import ProductPhoto from './ProductPhoto'
import { DEFAULT_CATALOG_FILTERS, filterCatalog, hasCatalogFilters, normalizeSearch, getInitialSelection, isSoldOut } from './lib/catalogFilters'
import {
  supabaseConfigured,
  supabaseRest,
} from './lib/supabaseRest'
import {
  DEFAULT_STORE_SETTINGS,
  normalizeWhatsapp,
  useStoreSettings,
} from './lib/storeSettings'

const previewEnvironment = isPreviewHost()
const isRecent = p => p.isNew && Date.now()-Date.parse(p.createdAt) < 30*86400000
const ALL_PRODUCTS_CATEGORY = 'Todos os produtos'

const SHOW_DEMO_PRODUCTS =
  import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO_PRODUCTS === 'true'

const demoProducts = [
  {
    id: 'demo-conjunto-01',
    name: 'Conjunto Rosé',
    category: 'Conjuntos',
    price: 59.9,
    badge: 'Demonstração',
    sizes: ['P', 'M', 'G'],
    colors: ['Rosé', 'Preto'],
    tone: 'rose',
    demo: true,
  },
  {
    id: 'demo-conjunto-02',
    name: 'Conjunto Delicata',
    category: 'Conjuntos',
    price: 64.9,
    badge: 'Demonstração',
    sizes: ['M', 'G', 'GG'],
    colors: ['Vinho', 'Preto'],
    tone: 'wine',
    demo: true,
  },
  {
    id: 'demo-conjunto-03',
    name: 'Conjunto Belle',
    category: 'Conjuntos',
    price: 54.9,
    badge: 'Demonstração',
    sizes: ['P', 'M', 'G'],
    colors: ['Rosa', 'Branco'],
    tone: 'blush',
    demo: true,
  },
  {
    id: 'demo-conjunto-04',
    name: 'Conjunto Essenza',
    category: 'Conjuntos',
    price: 69.9,
    badge: 'Demonstração',
    sizes: ['M', 'G'],
    colors: ['Marsala', 'Preto'],
    tone: 'dust',
    demo: true,
  },

  {
    id: 'demo-camisola-01',
    name: 'Camisola Luna',
    category: 'Camisolas',
    price: 74.9,
    badge: 'Demonstração',
    sizes: ['P', 'M', 'G'],
    colors: ['Rosé', 'Preto'],
    tone: 'blush',
    demo: true,
  },
  {
    id: 'demo-camisola-02',
    name: 'Camisola Serena',
    category: 'Camisolas',
    price: 79.9,
    badge: 'Demonstração',
    sizes: ['M', 'G', 'GG'],
    colors: ['Vinho', 'Preto'],
    tone: 'wine',
    demo: true,
  },
  {
    id: 'demo-camisola-03',
    name: 'Camisola Aurora',
    category: 'Camisolas',
    price: 69.9,
    badge: 'Demonstração',
    sizes: ['P', 'M', 'G'],
    colors: ['Rosa', 'Branco'],
    tone: 'soft',
    demo: true,
  },
  {
    id: 'demo-camisola-04',
    name: 'Camisola Encanto',
    category: 'Camisolas',
    price: 84.9,
    badge: 'Demonstração',
    sizes: ['M', 'G'],
    colors: ['Nude', 'Preto'],
    tone: 'pearl',
    demo: true,
  },

  {
    id: 'demo-pijama-fem-01',
    name: 'Pijama Feminino Confort',
    category: 'Pijamas',
    audience: 'Feminino',
    price: 89.9,
    badge: 'Demonstração',
    sizes: ['P', 'M', 'G', 'GG'],
    colors: ['Rosé', 'Azul'],
    tone: 'rose',
    demo: true,
  },
  {
    id: 'demo-pijama-fem-02',
    name: 'Pijama Feminino Soft',
    category: 'Pijamas',
    audience: 'Feminino',
    price: 94.9,
    badge: 'Demonstração',
    sizes: ['M', 'G', 'GG'],
    colors: ['Rosa', 'Lilás'],
    tone: 'soft',
    demo: true,
  },
  {
    id: 'demo-pijama-masc-01',
    name: 'Pijama Masculino Classic',
    category: 'Pijamas',
    audience: 'Masculino',
    price: 99.9,
    badge: 'Demonstração',
    sizes: ['M', 'G', 'GG'],
    colors: ['Azul-marinho', 'Cinza'],
    tone: 'dust',
    demo: true,
  },
  {
    id: 'demo-pijama-inf-01',
    name: 'Pijama Infantil Soninho',
    category: 'Pijamas',
    audience: 'Infantil',
    price: 69.9,
    badge: 'Demonstração',
    sizes: ['2', '4', '6', '8'],
    colors: ['Rosa', 'Azul'],
    tone: 'blush',
    demo: true,
  },
]

// Quando sua irmã enviar os produtos reais, vamos substituir este array
// ou conectá-lo diretamente ao Supabase.
const realProducts = [
  {
    id: 'lingerie-01',
    name: 'Lingerie 01',
    category: 'Lingeries',
    price: 40,
    image: '/products/lingerie-01.webp',
    sizes: [],
  },
  {
    id: 'lingerie-02',
    name: 'Lingerie 02',
    category: 'Lingeries',
    price: 40,
    image: '/products/lingerie-02.webp',
    sizes: [],
  },
  {
    id: 'lingerie-03',
    name: 'Lingerie 03',
    category: 'Lingeries',
    price: 26,
    image: '/products/lingerie-03.webp',
    sizes: [],
  },
  {
    id: 'lingerie-04',
    name: 'Lingerie 04',
    category: 'Lingeries',
    price: 40,
    image: '/products/lingerie-04.webp',
    sizes: [],
  },
  {
    id: 'sexshop-01',
    name: 'Produto Sex Shop 01',
    category: 'Sex Shop',
    price: 55,
    image: '/products/sexshop-01.webp',
    sizes: [],
  },
  {
    id: 'sexshop-02',
    name: 'Produto Sex Shop 02',
    category: 'Sex Shop',
    price: 90,
    image: '/products/sexshop-02.webp',
    sizes: [],
  },
  {
    id: 'sexshop-03',
    name: 'Produto Sex Shop 03',
    category: 'Sex Shop',
    price: 35,
    image: '/products/sexshop-03.webp',
    sizes: [],
  },
  {
    id: 'sexshop-04',
    name: 'Produto Sex Shop 04',
    category: 'Sex Shop',
    price: 60,
    image: '/products/sexshop-04.webp',
    sizes: [],
  },
]

const staticCatalogProducts = [...realProducts, ...demoProducts]


const DEFAULT_CATEGORIES = [
  { name: 'Lingeries', slug: 'lingeries', subtitle: 'Delicadeza para todos os dias', tone: 'rose', image: '/products/lingerie-01.webp' },
  { name: 'Conjuntos', slug: 'conjuntos', subtitle: 'Combinações que encantam', tone: 'wine' },
  { name: 'Camisolas', slug: 'camisolas', subtitle: 'Leveza e feminilidade', tone: 'blush' },
  { name: 'Pijamas', slug: 'pijamas', subtitle: 'Feminino, masculino e infantil', tone: 'dust' },
  { name: 'Sex Shop', slug: 'sex-shop', subtitle: 'Autocuidado com discrição', tone: 'soft', adult: true, image: '/products/sexshop-01.webp' },
]

function Icon({ name, size = 22 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }

  const icons = {
    search: (
      <svg {...common}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.8-3.8" />
      </svg>
    ),
    user: (
      <svg {...common}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 21c.7-4 3.3-6 7.5-6s6.8 2 7.5 6" />
      </svg>
    ),
    heart: (
      <svg {...common}>
        <path d="M20.8 4.8c-1.9-1.9-5.1-1.8-6.9.1L12 6.8l-1.9-1.9a4.9 4.9 0 0 0-6.9-.1c-2 2-2 5.2 0 7.2L12 21l8.8-9c2-2 2-5.2 0-7.2Z" />
      </svg>
    ),
    bag: (
      <svg {...common}>
        <path d="M5 8h14l-1 12H6L5 8Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
    ),
    truck: (
      <svg {...common}>
        <path d="M3 6h11v10H3z" />
        <path d="M14 10h4l3 3v3h-7z" />
        <circle cx="7" cy="18" r="2" />
        <circle cx="18" cy="18" r="2" />
      </svg>
    ),
    card: (
      <svg {...common}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 9h18" />
      </svg>
    ),
    shield: (
      <svg {...common}>
        <path d="M12 3 4.5 6v5.2c0 4.6 2.8 7.9 7.5 9.8 4.7-1.9 7.5-5.2 7.5-9.8V6L12 3Z" />
        <path d="m9.3 12.2 1.8 1.8 3.8-4" />
      </svg>
    ),
    chat: (
      <svg {...common}>
        <path d="M4 5h16v11H9l-5 4V5Z" />
      </svg>
    ),
    whatsapp: (
      <svg {...common} viewBox="0 0 16 16" fill="currentColor" stroke="none">
        <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.06 3.965L0 16l4.204-1.102a7.93 7.93 0 0 0 3.79.967h.004c4.368 0 7.926-3.558 7.93-7.93a7.898 7.898 0 0 0-2.327-5.61zM7.994 14.527a6.57 6.57 0 0 1-3.356-.919l-.24-.144-2.494.654.666-2.432-.156-.25a6.56 6.56 0 0 1-1.007-3.51c0-3.627 2.956-6.587 6.591-6.587a6.53 6.53 0 0 1 4.66 1.933 6.56 6.56 0 0 1 1.931 4.659c-.004 3.64-2.96 6.596-6.595 6.596z"/>
        <path d="M11.611 9.584c-.197-.099-1.173-.58-1.355-.646-.182-.066-.314-.099-.445.099-.132.198-.513.646-.629.778-.115.132-.23.148-.428.049-.197-.099-.835-.308-1.591-.984-.588-.525-.984-1.173-1.099-1.371-.115-.198-.012-.305.087-.404.089-.089.197-.23.296-.346.099-.115.132-.197.198-.329.066-.132.033-.247-.016-.346-.05-.099-.445-1.074-.61-1.471-.161-.387-.324-.334-.445-.34-.115-.006-.247-.008-.379-.008-.132 0-.346.049-.527.247-.182.198-.692.676-.692 1.649 0 .973.708 1.913.807 2.045.099.132 1.393 2.129 3.374 2.985.471.203.839.324 1.126.415.473.15.904.129 1.245.078.38-.057 1.173-.48 1.338-.943.165-.462.165-.858.115-.941-.049-.082-.181-.131-.379-.23z"/>
      </svg>
    ),
    instagram: (
      <svg {...common}>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none" />
      </svg>
    ),
    menu: (
      <svg {...common}>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    ),
    arrow: (
      <svg {...common}>
        <path d="M5 12h14" />
        <path d="m14 7 5 5-5 5" />
      </svg>
    ),
    play: (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="m10 8 6 4-6 4V8Z" />
      </svg>
    ),
    up: (
      <svg {...common}>
        <path d="m6 15 6-6 6 6" />
      </svg>
    ),
  }

  return icons[name] || null
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [catalogFilters, setCatalogFilters] = useState(DEFAULT_CATALOG_FILTERS)
  const [headerSearch, setHeaderSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [quickBuyId, setQuickBuyId] = useState(null)
  const [previewProduct, setPreviewProduct] = useState(null)
  const [previewMediaIndex, setPreviewMediaIndex] = useState(0)
  const [previewQuantity, setPreviewQuantity] = useState(1)
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedColor, setSelectedColor] = useState('')
  const [favoritesOpen, setFavoritesOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [storeAdmin, setStoreAdmin] = useState(null)
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('tf-favorites') || '[]')
    } catch {
      return []
    }
  })
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('tf-profile') || '{"name":"","phone":""}')
    } catch {
      return { name: '', phone: '' }
    }
  })
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('tf-cart') || '[]')
    } catch {
      return []
    }
  })
  const [checkoutStep, setCheckoutStep] = useState(false)
  const launcher = useRef(null)
  const lunaAccess = <button type="button" className="luna-access" onClick={()=>launcher.current?.click()}>Fale com a Luna</button>
  const drawerRef = useRef(null)
  useEffect(()=>{
    if(drawerRef.current) drawerRef.current.scrollTop = 0
  },[checkoutStep])
  const [cartOpen, setCartOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Pix')
  const [fulfillment, setFulfillment] = useState('Retirada')
  const [address, setAddress] = useState({
    street: '',
    number: '',
    neighborhood: '',
    complement: '',
    reference: '',
  })
  const [needsChange, setNeedsChange] = useState(false)
  const [changeFor, setChangeFor] = useState('')
  const [orderNotes, setOrderNotes] = useState('')
  const [checkoutError, setCheckoutError] = useState('')
  const [checkoutBusy,setCheckoutBusy]=useState(false)
  const [previewOrderDone,setPreviewOrderDone]=useState(false)
  const [activeCategory, setActiveCategory] = useState(null)
  const [headerCompact, setHeaderCompact] = useState(false)
  const [adultGateOpen, setAdultGateOpen] = useState(false)
  const [pendingAdultCategory, setPendingAdultCategory] = useState(null)
  const [pendingAdultProduct, setPendingAdultProduct] = useState(null)
  const [toast, setToast] = useState('')
  const [addedFeedback, setAddedFeedback] = useState(null)
  const [cartPulse, setCartPulse] = useState(false)
  const [showBackToTop, setShowBackToTop] = useState(false)
  const [pajamaAudience, setPajamaAudience] = useState('Todos')
  const [categories, setCategories] = useState(() =>
    supabaseConfigured ? [] : DEFAULT_CATEGORIES
  )



  const {
    products: catalogProducts,
    loading: catalogLoading,
    connected: backendConnected,
  } = useCatalogProducts(staticCatalogProducts)

  const { settings: storeSettings } = useStoreSettings()
useEffect(() => {
  let alive = true

  async function loadCategoryCovers() {
    if (!supabaseConfigured) {
      return
    }

    let data = []

    try {
      const params = new URLSearchParams({
        select:
          'id,name,slug,subtitle,sort_order,cover_url,cover_storage_path,is_visible',
        order: 'sort_order.asc',
      })

      data =
        (await supabaseRest(
          `categories?${params.toString()}`
        )) || []
    } catch {
      try {
        const fallbackParams =
          new URLSearchParams({
            select:
              'id,name,slug,sort_order,cover_url,cover_storage_path',
            order: 'sort_order.asc',
          })

        const fallback =
          (await supabaseRest(
            `categories?${fallbackParams.toString()}`
          )) || []

        data = fallback.map((category) => ({
          ...category,
          is_visible: true,
        }))
      } catch (loadError) {
        console.warn(
          'Falha ao carregar categorias; usando categorias padrão.',
          loadError
        )

        if (alive) {
          setCategories(DEFAULT_CATEGORIES)
        }

        return
      }
    }

    if (!alive) return

    const defaultsByName = new Map(
      DEFAULT_CATEGORIES.map((category) => [
        category.name,
        category,
      ])
    )

    const defaultsBySlug = new Map(
      DEFAULT_CATEGORIES.map((category) => [
        category.slug,
        category,
      ])
    )

    const merged = data
      .filter((row) => row.is_visible !== false)
      .map((row) => {
        const fallback =
          defaultsByName.get(row.name) ||
          defaultsBySlug.get(row.slug) ||
          {}

        return {
          ...fallback,
          id: row.id,
          name: row.name,
          slug: row.slug,
          subtitle:
            row.subtitle ||
            fallback.subtitle ||
            'Veja nossos produtos',
          sortOrder: row.sort_order,
          image:
            row.cover_url ||
            fallback.image ||
            '',
          coverStoragePath:
            row.cover_storage_path || '',
        }
      })

    setCategories(merged)
  }

  loadCategoryCovers()

  return () => {
    alive = false
  }
}, [])

  const whatsappNumber = normalizeWhatsapp(storeSettings.whatsapp || DEFAULT_STORE_SETTINGS.whatsapp)
  const instagramUrl = storeSettings.instagram_url || DEFAULT_STORE_SETTINGS.instagram_url

  const paymentOptions = useMemo(() => {
    const methods = []
    if (storeSettings.accept_pix) methods.push('Pix')
    if (storeSettings.accept_card) methods.push('Cartão')
    if (storeSettings.accept_cash) methods.push('Dinheiro')
    return methods.length ? methods : ['Pix']
  }, [storeSettings.accept_pix, storeSettings.accept_card, storeSettings.accept_cash])

  const fulfillmentOptions = useMemo(() => {
    const options = []
    if (storeSettings.pickup_enabled) options.push('Retirada')
    if (storeSettings.delivery_enabled) options.push('Entrega')
    return options.length ? options : ['Retirada']
  }, [storeSettings.pickup_enabled, storeSettings.delivery_enabled])

  const visibleCategoryNames = useMemo(
    () => new Set(categories.map((category) => category.name)),
    [categories]
  )

  const activeCategoryRecord = useMemo(
    () => categories.find((category) => category.name === activeCategory) || null,
    [categories, activeCategory]
  )

  const activeCategorySlug = activeCategoryRecord?.slug || ''

  const customerCatalogProducts = useMemo(() => {
    const source = SHOW_DEMO_PRODUCTS
      ? catalogProducts
      : catalogProducts.filter((product) => !product.demo)

    return source.filter((product) => product.status!=='hidden' && visibleCategoryNames.has(product.category))
  }, [catalogProducts, visibleCategoryNames])

  useEffect(() => {
    localStorage.setItem('tf-cart', JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    localStorage.setItem('tf-favorites', JSON.stringify(favorites))
  }, [favorites, catalogProducts])

  useEffect(() => {
    if (!profile.name.trim() && !profile.phone.trim()) {
      localStorage.removeItem('tf-profile')
      return
    }

    localStorage.setItem('tf-profile', JSON.stringify(profile))
  }, [profile])

  useEffect(() => {
    if (!customerName && profile.name) {
      setCustomerName(profile.name)
    }

    if (!customerPhone && profile.phone) {
      setCustomerPhone(profile.phone)
    }
  }, [profile.name, profile.phone, customerName, customerPhone])

  useEffect(() => {
    if (!paymentOptions.includes(paymentMethod)) {
      setPaymentMethod(paymentOptions[0])
      setNeedsChange(false)
    }
  }, [paymentOptions, paymentMethod])

  useEffect(() => {
    if (!fulfillmentOptions.includes(fulfillment)) {
      setFulfillment(fulfillmentOptions[0])
    }
  }, [fulfillmentOptions, fulfillment])

  useEffect(() => {
    if (!cartOpen && !previewProduct) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [cartOpen, previewProduct])

  useEffect(() => {
    if (!cartOpen || !cart.length) {setCheckoutError('');setCheckoutStep(false);setPreviewOrderDone(false)}
  }, [cartOpen,cart.length])


  useEffect(() => {
  if (!supabaseConfigured) {
    setStoreAdmin(null)
    return
  }

  const hasStoredSupabaseSession = Object.keys(localStorage).some(
    (key) =>
      key.startsWith('sb-') &&
      key.endsWith('-auth-token')
  )

  if (!hasStoredSupabaseSession) {
    setStoreAdmin(null)
    return
  }

  let alive = true
  let unsubscribe = null

  async function checkAdminSession() {
    try {
      const { supabase } =
        await import('./lib/supabaseClient')

      if (!alive || !supabase) {
        return
      }

      async function syncStoreAdmin(session) {
        if (!session?.user?.id) {
          if (alive) {
            setStoreAdmin(null)
          }

          return
        }

        const { data, error } =
          await supabase.rpc('is_admin')

        if (!alive) return

        if (!error && data === true) {
          setStoreAdmin({
            id: session.user.id,
            email: session.user.email || '',
            displayName:
              session.user.email?.toLowerCase() ===
              'tfmodaintima2k26@gmail.com'
                ? 'Taís Fernandes'
                : '',
          })
        } else {
          if (error) {
            console.error(
              'Falha ao verificar sessão administrativa na loja:',
              error
            )
          }

          setStoreAdmin(null)
        }
      }

      const { data } =
        await supabase.auth.getSession()

      await syncStoreAdmin(
        data.session || null
      )

      const { data: authListener } =
        supabase.auth.onAuthStateChange(
          (_event, session) => {
            window.setTimeout(
              () => syncStoreAdmin(session),
              0
            )
          }
        )

      unsubscribe = () =>
        authListener.subscription.unsubscribe()
    } catch (error) {
      console.error(
        'Falha ao carregar sessão administrativa:',
        error
      )
    }
  }

  checkAdminSession()

  return () => {
    alive = false

    if (unsubscribe) {
      unsubscribe()
    }
  }
}, [])

  useEffect(() => {
    const handleScroll = () => {
      setHeaderCompact(window.scrollY > 90)
      setShowBackToTop(window.scrollY > 520)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const whatsappMessage = encodeURIComponent(
    'Olá! Vim pelo site da Tai Fernandes e gostaria de saber mais sobre os produtos.'
  )

  const categoryCatalog = useMemo(() => {
    let products = customerCatalogProducts
    if (activeCategory === ALL_PRODUCTS_CATEGORY) {
      products = products.filter((product) => product.categorySlug !== 'sex-shop' && product.category !== 'Sex Shop')
    } else if (activeCategory) {
      products = products.filter((product) => product.category === activeCategory)
    }
    if (activeCategorySlug === 'pijamas' && pajamaAudience !== 'Todos') {
      products = products.filter((product) => product.audience === pajamaAudience)
    }
    return products
  }, [activeCategory, activeCategorySlug, pajamaAudience, customerCatalogProducts])

  const productList = useMemo(
    () => filterCatalog(categoryCatalog, catalogFilters, search),
    [categoryCatalog, catalogFilters, search]
  )

  function clearCatalogFilters() {
    setSearch('')
    setCatalogFilters(DEFAULT_CATALOG_FILTERS)
  }

  const newestProducts = useMemo(() => {
    const publicProducts = customerCatalogProducts.filter((product) => product.categorySlug !== 'sex-shop' && product.category !== 'Sex Shop')
    const markedNew = publicProducts.filter(isRecent)
    const source = markedNew.length ? markedNew : publicProducts
    return [...source].slice(-4).reverse()
  }, [customerCatalogProducts])

  const globalSearchResults = useMemo(() => {
    const source = customerCatalogProducts
    const query = normalizeSearch(headerSearch)

    if (!query) return []

    return source
      .filter((product) => {
        const searchable = normalizeSearch([
          product.name,
          product.originalName,
          product.category,
          String(product.price).replace('.', ','),
          formatBRL(product.price),
        ]
          .join(' '))

        return searchable.includes(query)
      })
      .slice(0, 6)
  }, [headerSearch, customerCatalogProducts])

  const matchingCategories = useMemo(() => {
    const query = normalizeSearch(headerSearch)
    if (!query) return []

    return categories
      .filter((category) => normalizeSearch(category.name).includes(query))
      .slice(0, 3)
  }, [headerSearch, categories])

  const favoriteProducts = useMemo(() => {
    return customerCatalogProducts.filter((product) => favorites.includes(product.id))
  }, [favorites, customerCatalogProducts])

  function scrollToSection(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    setMenuOpen(false)
  }

  function setStoreUrl(categoryName,productId,replace=false){
    const url=new URL(location.href)
    const category=categories.find(c=>c.name===categoryName)
    if(categoryName===ALL_PRODUCTS_CATEGORY)url.searchParams.set('categoria','todos')
    else if(category && category.slug!=='sex-shop')url.searchParams.set('categoria',category.slug)
    else url.searchParams.delete('categoria')
    if(productId)url.searchParams.set('peca',productId)
    else url.searchParams.delete('peca')
    if(url.href!==location.href)history[replace?'replaceState':'pushState'](null,'',url)
  }
  function navigateToCategory(categoryName, updateUrl=true) {
    if(updateUrl)setStoreUrl(categoryName)
    setActiveCategory(categoryName)
    clearCatalogFilters()
    setQuickBuyId(null)
    setPajamaAudience('Todos')
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function selectMenuCategory(name, filter) {
    if (name === ALL_PRODUCTS_CATEGORY) openAllProducts()
    else openCategory(name)
    if (filter) setCatalogFilters({...DEFAULT_CATALOG_FILTERS,...filter})
  }

  function openAllProducts() {
    navigateToCategory(ALL_PRODUCTS_CATEGORY)
  }

  function openNewArrivals() {
    if (activeCategory) {
      goHome()
      window.setTimeout(() => scrollToSection('novidades'), 100)
    } else {
      scrollToSection('novidades')
    }
  }

  const categoryTrackRef = useRef(null)
  const categoryAutoDirectionRef = useRef(1)
  const categoryAutoPauseUntilRef = useRef(0)
function pauseCategoryAutoplay(ms = 5000) {
  categoryAutoPauseUntilRef.current = Date.now() + ms
}

function scrollCategories(direction) {
  const track = categoryTrackRef.current
  if (!track) return

  categoryAutoDirectionRef.current = direction
  pauseCategoryAutoplay()

  const amount = Math.max(track.clientWidth * 0.72, 240)

  track.scrollBy({
    left: direction * amount,
    behavior: 'smooth',
  })
}

useEffect(() => {
  const prefersReducedMotion = window.matchMedia?.(
    '(prefers-reduced-motion: reduce)'
  ).matches

  if (prefersReducedMotion) return undefined

  const intervalId = window.setInterval(() => {
    const track = categoryTrackRef.current

    if (!track) return
    if (Date.now() < categoryAutoPauseUntilRef.current) return

    const maxScroll = track.scrollWidth - track.clientWidth

    if (maxScroll <= 8) return

    const tolerance = 12

    if (track.scrollLeft >= maxScroll - tolerance) {
      categoryAutoDirectionRef.current = -1
    } else if (track.scrollLeft <= tolerance) {
      categoryAutoDirectionRef.current = 1
    }

    const amount = Math.max(track.clientWidth * 0.72, 240)

    const targetScroll = Math.max(
      0,
      Math.min(
        maxScroll,
        track.scrollLeft +
          categoryAutoDirectionRef.current * amount
      )
    )

    track.scrollTo({
      left: targetScroll,
      behavior: 'smooth',
    })
  }, 3500)

  return () => {
    window.clearInterval(intervalId)
  }
}, [categories.length])

  function openCategory(categoryName) {
    const category = categories.find((item) => item.name === categoryName)
    const isAdultCategory = category?.slug === 'sex-shop' || categoryName === 'Sex Shop'

    if (isAdultCategory && localStorage.getItem('tf-adult-confirmed') !== 'true') {
      setPendingAdultCategory(categoryName)
      setAdultGateOpen(true)
      setMenuOpen(false)
      return
    }

    navigateToCategory(categoryName)
  }

  function confirmAdultAccess() {
    localStorage.setItem('tf-adult-confirmed', 'true')
    const product = pendingAdultProduct
    const categoryName = pendingAdultCategory || 'Sex Shop'

    setAdultGateOpen(false)
    setPendingAdultCategory(null)
    setPendingAdultProduct(null)

    if (product) {
      openPreview(product)
      return
    }

    navigateToCategory(categoryName)
  }

  function cancelAdultAccess() {
    setAdultGateOpen(false)
    setPendingAdultCategory(null)
    setPendingAdultProduct(null)
    goHome()
  }

  function goHome(updateUrl=true) {
    if(updateUrl!==false)setStoreUrl(null)
    setActiveCategory(null)
    clearCatalogFilters()
    setQuickBuyId(null)
    setPajamaAudience('Todos')
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function selectSearchProduct(product) {
    setHeaderSearch('')
    setSearchOpen(false)

    if ((product.categorySlug === 'sex-shop' || product.category === 'Sex Shop') && localStorage.getItem('tf-adult-confirmed') !== 'true') {
      setPendingAdultProduct(product)
      setAdultGateOpen(true)
      return
    }

    openPreview(product)
  }

  function selectSearchCategory(categoryName) {
    setHeaderSearch('')
    setSearchOpen(false)
    openCategory(categoryName)
  }

  function handleHeaderSearchKeyDown(event) {
    if (event.key === 'Escape') {
      setSearchOpen(false)
      return
    }

    if (event.key === 'Enter' && globalSearchResults.length) {
      event.preventDefault()
      selectSearchProduct(globalSearchResults[0])
    }
  }

  function hasSizeOptions(product) {
    return product?.categorySlug !== 'sex-shop' && product?.category !== 'Sex Shop' && Array.isArray(product?.sizes) && product.sizes.length > 0
  }

  function hasColorOptions(product) {
    return Array.isArray(product?.colors) && product.colors.length > 0
  }

  function getSizeOptions(product) {
    return hasSizeOptions(product) ? product.sizes : []
  }

  function getColorOptions(product) {
    return hasColorOptions(product) ? product.colors : []
  }

  function isProductSoldOut(product) {
    return !!product && isSoldOut(product)
  }

  function getProductMedia(product) {
    if (Array.isArray(product.media) && product.media.length) {
      return product.media
    }

    const media = []

    if (Array.isArray(product.images)) {
      product.images.forEach((src) => media.push({ type: 'image', src }))
    } else if (product.image) {
      media.push({ type: 'image', src: product.image })
    }

    if (product.video) {
      media.push({ type: 'video', src: product.video })
    }

    return media
  }

  function toggleFavorite(productId) {
    setFavorites((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId]
    )
  }

  function saveProfile() {
    localStorage.setItem('tf-profile', JSON.stringify(profile))

    if (profile.name.trim()) {
      setCustomerName(profile.name.trim())
    }

    if (profile.phone.trim()) {
      setCustomerPhone(profile.phone.trim())
    }

    setAccountOpen(false)
    setToast('Dados salvos neste aparelho')
  }

  function clearProfile() {
    const shouldClear = window.confirm(
      'Remover o nome e o WhatsApp salvos neste aparelho?'
    )

    if (!shouldClear) return

    localStorage.removeItem('tf-profile')
    setProfile({ name: '', phone: '' })
    setCustomerName('')
    setCustomerPhone('')
    setToast('Nome e WhatsApp removidos deste aparelho')
  }

  function applyInitialSelection(product) {
    const matchingCategory = activeCategory === product.category || activeCategory === ALL_PRODUCTS_CATEGORY
    const { size, color } = getInitialSelection(product, matchingCategory ? catalogFilters : DEFAULT_CATALOG_FILTERS)
    setSelectedSize(hasSizeOptions(product) ? size : '')
    setSelectedColor(hasColorOptions(product) ? color : '')
    return color
  }

  function openQuickBuy(product) {
    if (isProductSoldOut(product)) {
      setToast('Este produto está esgotado no momento.')
      return
    }

    setQuickBuyId((current) => (current === product.id ? null : product.id))
    applyInitialSelection(product)
  }

  function openRecommendation(product,size,color) {
    setCartOpen(false)
    setMenuOpen(false)
    setAccountOpen(false)
    setFavoritesOpen(false)
    setSearchOpen(false)
    openPreview(product)
    const variant=product.variants?.find(v=>v.active!==false && (v.stock_quantity==null||Number(v.stock_quantity)>0) && (!size||size===v.size) && (!color||color===v.color))
    const selection=resolveSelection(product,variant?.size||size||product.sizes?.[0],variant?.color||color||product.colors?.[0],color?'color':'size')
    const nextSize=selection.size
    const nextColor=selection.color
    if(nextSize)setSelectedSize(nextSize)
    if(nextColor){
      setSelectedColor(nextColor)
      setPreviewMediaIndex(Math.max(0,photoIndex(product,getProductMedia(product),nextColor)))
    }
    document.querySelector('.tf-piece-dialog')?.scrollTo(0,0)
  }
  useEffect(()=>{
    if(catalogLoading)return
    function restoreURL(){
      const params=new URLSearchParams(location.search), id=params.get('peca'), cat=params.get('categoria')
      const name=cat==='todos'?ALL_PRODUCTS_CATEGORY:categories.find(c=>c.slug===cat&&c.slug!=='sex-shop')?.name
      if(name)setActiveCategory(name)
      else setActiveCategory(null)
      const item=id&&customerCatalogProducts.find(p=>p.id===id&&p.categorySlug!=='sex-shop')
      if(item)openPreview(item,false)
      else setPreviewProduct(null)
    }
    restoreURL()
    window.addEventListener('popstate',restoreURL)
    return ()=>window.removeEventListener('popstate',restoreURL)
  },[catalogLoading,customerCatalogProducts,categories])
  function openPreview(product, updateUrl=true) {
    setQuickBuyId(null)
    setPreviewProduct(product)
    setPreviewQuantity(1)
    if(updateUrl&&product.categorySlug!=='sex-shop'&&product.category!=='Sex Shop')setStoreUrl(activeCategory,product.id)
    const color = applyInitialSelection(product)
    setPreviewMediaIndex(Math.max(0, photoIndex(product, getProductMedia(product), color)))
  }
  function closePreview(){
    setPreviewProduct(null)
    setStoreUrl(activeCategory,null,true)
  }
  function selectVariant(product,size,color,preferred){
    const resolved=resolveSelection(product,size,color,preferred)
    setSelectedSize(resolved.size)
    setSelectedColor(resolved.color)
    setPreviewQuantity(1)
    if(previewProduct?.id===product.id && resolved.color!==selectedColor){
      const index=photoIndex(product,getProductMedia(product),resolved.color)
      if(index>=0)setPreviewMediaIndex(index)
    }
  }
  function choosePreviewColor(color, event) {
    selectVariant(previewProduct,selectedSize,color,'color')
    const index=photoIndex(previewProduct,getProductMedia(previewProduct),color)
    if(index>=0)setPreviewMediaIndex(index)
  }
  function canChoose(product,field,value){
    if(isProductSoldOut(product))return false
    const variants=availableVariants(product)
    return !product.variants?.length ? (field==='size'?getSizeOptions(product):getColorOptions(product)).includes(value) : variants.some(v=>normalizeSearch(v[field])===normalizeSearch(value))
  }
  async function sharePiece(product){
    const url=new URL(location.origin+'/')
    url.searchParams.set('peca',product.id)
    if(navigator.share){
      try{await navigator.share({title:product.name+' | Tai Fernandes',url:url.href});return}catch(error){if(error.name==='AbortError')return}
    }
    try{await navigator.clipboard.writeText(url.href);setToast('Link da peça copiado.')}catch{setToast('Copie o link na barra de endereço.')}
  }

  function chooseThumbnail(media, index) {
    const color = photoColor(previewProduct, media)
    if (color && canChoose(previewProduct,'color',color)) selectVariant(previewProduct,selectedSize,color,'color')
    setPreviewMediaIndex(index)
  }

  function addToCart(product, quantity = 1) {
    if (isProductSoldOut(product)) {
      setToast('Este produto está esgotado no momento.')
      return
    }

    const size = hasSizeOptions(product) ? (selectedSize || getSizeOptions(product)[0] || '') : ''
    const color = hasColorOptions(product) ? (selectedColor || getColorOptions(product)[0] || '') : ''
    const gallery = getProductMedia(product)
    const cartImage = gallery[photoIndex(product, gallery, color)]?.src || product.image
    const safeQuantity = Math.max(1, Math.floor(Number(quantity) || 1))
    const cartKey = `${product.id}-${size || 'sem-tamanho'}-${color || 'sem-cor'}`

    const existingQuantity=cart.find(item=>item.cartKey===cartKey)?.quantity||0
    const warning=validateLine(product,size,color,existingQuantity+safeQuantity)
    if(warning){setToast(warning);return}
    const availability=selectionStock(product,size,color).state
    setCart((current) => {
      const existing = current.find((item) => item.cartKey === cartKey)

      if (existing) {
        return current.map((item) =>
          item.cartKey === cartKey
            ? { ...item, image: cartImage, quantity: item.quantity + safeQuantity }
            : item
        )
      }

      return [
        ...current,
        {
          ...product,
          cartKey,
          image: cartImage,
          selectedSize: size,
          selectedColor: color,
          quantity: safeQuantity,
          availability,
        },
      ]
    })

    setPreviewQuantity(1)

    const feedbackToken = Date.now()
    setAddedFeedback({ productId: product.id, token: feedbackToken })
    window.setTimeout(() => {
      setAddedFeedback((current) =>
        current?.token === feedbackToken ? null : current
      )
    }, 1800)

    setToast(`${safeQuantity > 1 ? `${safeQuantity} itens adicionados` : 'Produto adicionado'} à sacola`)
    setCartPulse(true)
    window.setTimeout(() => setCartPulse(false), 520)
  }

  function changeQuantity(cartKey, delta) {
    const item=cart.find(i=>i.cartKey===cartKey)
    if(delta>0&&item){
      const p=customerCatalogProducts.find(p=>p.id===item.id)
      const warning=validateLine(p,item.selectedSize,item.selectedColor,item.quantity+delta)
      if(warning){setToast(warning);return}
    }
    setCart((current) =>
      current
        .map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    )
  }

  function removeFromCart(cartKey) {
    const item = cart.find((product) => product.cartKey === cartKey)
    if (!item) return

    const confirmed = window.confirm(`Remover ${item.name} da sacola?`)
    if (!confirmed) return

    setCart((current) => current.filter((product) => product.cartKey !== cartKey))
    setToast('Produto removido da sacola')
  }

  function clearCart() {
    if (!cart.length) return
    const confirmed = window.confirm('Esvaziar toda a sacola?')
    if (!confirmed) return
    setCart([])
    setToast('Sacola esvaziada')
  }

  function updateAddress(field, value) {
    setAddress((current) => ({ ...current, [field]: value }))
  }

  function showCheckoutError(message, fieldId = '') {
    setCheckoutError(message)

    window.setTimeout(() => {
      const target = fieldId ? document.getElementById(fieldId) : document.querySelector('.checkout-error')
      if (!target) return
      target.scrollIntoView({ behavior: 'smooth', block: 'center' })
      if (typeof target.focus === 'function') target.focus()
    }, 60)
  }

  function clearCheckoutError() {
    if (checkoutError) setCheckoutError('')
  }

  async function finishOrder() {
    if(checkoutBusy)return
    setCheckoutError('')
    if (!cart.length) {
      showCheckoutError('Sua sacola está vazia.')
      return
    }

    if (!customerName.trim()) {
      showCheckoutError('Informe seu nome para finalizar o pedido.', 'checkout-name')
      return
    }

    if (
      fulfillment === 'Entrega' &&
      (!address.street.trim() || !address.number.trim() || !address.neighborhood.trim())
    ) {
      const missingAddressField = !address.street.trim()
        ? 'checkout-street'
        : !address.number.trim()
          ? 'checkout-number'
          : 'checkout-neighborhood'
      showCheckoutError('Preencha endereço, número e bairro para a entrega.', missingAddressField)
      return
    }

    if (paymentMethod === 'Dinheiro' && needsChange && !changeFor.trim()) {
      showCheckoutError('Informe o valor para o troco.', 'checkout-change')
      return
    }

    setCheckoutBusy(true)
    try{
      const current=supabaseConfigured?await fetchCatalogProducts():customerCatalogProducts
      const check=validateCart(cart,current.filter(p=>visibleCategoryNames.has(p.category)))
      if(check.error){showCheckoutError(check.error);return}
      if(check.changed){setCart(check.cart);showCheckoutError('O catálogo foi atualizado. Confira os valores da sacola e continue.');return}
      // Test checkout never contacts customers or writes the production database.
      if(previewEnvironment){
        const previous=readPreview().checkoutTests||[]
        const test={id:crypto.randomUUID(),created_at:new Date().toISOString(),items:check.cart.map(p=>({product_id:p.id,variant_id:selectionStock(p,p.selectedSize,p.selectedColor).variant?.id||null,name:p.name,size:p.selectedSize,color:p.selectedColor,quantity:p.quantity,price:p.price})),total:check.cart.reduce((sum,p)=>sum+p.quantity*p.price,0)}
        savePreview({checkoutTests:[test,...previous].slice(0,50)})
        setPreviewOrderDone(true)
        return
      }
      const orderUrl=buildOrderUrl(whatsappNumber,{cart:check.cart,customerName,customerPhone,fulfillment,address,storeSettings,paymentMethod,needsChange,changeFor,orderNotes})
      setProfile(current=>({...current,name:customerName.trim(),phone:customerPhone.trim()}))
      window.location.assign(orderUrl)
    }catch(error){showCheckoutError('Não consegui verificar a disponibilidade. Tente novamente ou fale com a equipe.')}
    finally{setCheckoutBusy(false)}
  }

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)
  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )

  return (
    <div className="site">
      {previewEnvironment&&<div className="tf-preview-strip">Ambiente de teste · <a href="/admin">Painel de teste</a></div>}
      <PieceAssistant store={storeSettings} payments={paymentOptions} phone={whatsappNumber}
        products={customerCatalogProducts} onOpen={openRecommendation} onCategory={openCategory} launcher={launcher}
        hidden={!!previewProduct || cartOpen || menuOpen || favoritesOpen || accountOpen || adultGateOpen}/>
      <header className={`header ${headerCompact ? 'compact' : ''}`}>
        <div className="header-main">
          <button
            className="mobile-menu-button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen} aria-label={menuOpen?"Fechar menu":"Abrir menu"}
          >
            <Icon name="menu" size={26} />
          </button>

          <div className="search-wrap desktop-only global-search">
            <Icon name="search" size={20} />
            <input
              type="search"
              value={headerSearch}
              onChange={(event) => {
                setHeaderSearch(event.target.value)
                setSearchOpen(true)
              }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={handleHeaderSearchKeyDown}
              placeholder="O que você está buscando?"
              autoComplete="off"
              aria-label="Buscar produtos e categorias"
            />

            {headerSearch && (
              <button
                type="button"
                className="search-clear"
                onClick={() => {
                  setHeaderSearch('')
                  setSearchOpen(false)
                }}
                aria-label="Limpar busca"
              >
                ×
              </button>
            )}

            {searchOpen && headerSearch.trim() && (
              <div className="search-results-panel">
                {matchingCategories.length > 0 && (
                  <div className="search-result-section">
                    <span className="search-section-title">Categorias</span>
                    {matchingCategories.map((category) => (
                      <button
                        type="button"
                        className="search-category-result"
                        key={`search-category-${category.name}`}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => selectSearchCategory(category.name)}
                      >
                        <span>{category.name}</span>
                        <Icon name="arrow" size={15} />
                      </button>
                    ))}
                  </div>
                )}

                <div className="search-result-section">
                  <span className="search-section-title">Produtos</span>

                  {globalSearchResults.length > 0 ? (
                    globalSearchResults.map((product) => (
                      <button
                        type="button"
                        className="search-product-result"
                        key={`search-product-${product.id}`}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => selectSearchProduct(product)}
                      >
                        <span className="search-result-thumb">
                          {product.image ? (
                            <img src={product.image} alt="" />
                          ) : (
                            <span className={`tone-${product.tone}`} />
                          )}
                        </span>

                        <span className="search-result-copy">
                          <small>{product.category}</small>
                          <strong>{product.name}</strong>
                          <em>{formatBRL(product.price)}</em>
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="search-no-results">
                      Nenhum produto encontrado para “{headerSearch}”.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

       <button
  className="brand"
  type="button"
  onClick={goHome}
  aria-label="Voltar para a página inicial"
>
  <img
    src="/logo-header.webp"
    alt="Tai Fernandes Moda Íntima"
    width="438"
    height="149"
    loading="eager"
    fetchPriority={
      window.matchMedia('(max-width: 980px)').matches
        ? 'high'
        : 'auto'
    }
    decoding="async"
  />
</button>

          <nav inert={!menuOpen} className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
            <button onClick={goHome}>Início</button>
                {lunaAccess}
            {menuOpen && <ShopMenu mobile categories={categories} active={activeCategory} products={customerCatalogProducts} onSelect={selectMenuCategory} onDetails={p=>{setMenuOpen(false);openPreview(p)}} onNews={openNewArrivals}/>}
            {storeAdmin ? (
              <button
                onClick={() => {
                  setMenuOpen(false)
                  window.open('/admin', '_blank', 'noopener,noreferrer')
                }}
              >
                Painel administrativo
              </button>
            ) : (
              <button onClick={() => { setAccountOpen(true); setMenuOpen(false) }}>
                Meus dados
              </button>
            )}
            <button onClick={() => { setFavoritesOpen(true); setMenuOpen(false) }}>
              Favoritos {favorites.length ? `(${favorites.length})` : ''}
            </button>
            <a href={instagramUrl} target="_blank" rel="noreferrer">Instagram</a>
            <a
              href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp
            </a>
          </nav>

          <div className="header-actions">
            {storeAdmin ? (
              <button
                className="header-action desktop-only admin-store-action"
                type="button"
                onClick={() => window.open('/admin', '_blank', 'noopener,noreferrer')}
                title={storeAdmin.email ? `Administrador: ${storeAdmin.email}` : 'Abrir painel administrativo'}
              >
                <Icon name="user" size={22} />
                <small>Painel</small>
              </button>
            ) : (
              <button
                className="header-action desktop-only"
                type="button"
                onClick={() => setAccountOpen(true)}
              >
                <Icon name="user" size={22} />
                <small>Meus dados</small>
              </button>
            )}

            <button
              className="header-action favorites-action"
              type="button"
              onClick={() => setFavoritesOpen(true)}
              aria-label={favorites.length ? `Abrir favoritos (${favorites.length})` : 'Abrir favoritos'}
            >
              <Icon name="heart" size={22} />
              <small>Favoritos</small>
              {favorites.length > 0 && <b>{favorites.length}</b>}
            </button>

            <button
              className={`header-action bag-action ${cartPulse ? 'pulse' : ''}`}
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Abrir sacola (${cartCount} ${cartCount === 1 ? "item" : "itens"}), subtotal ${formatBRL(cartTotal)}`}
            >
              <Icon name="bag" size={23} />
              <span aria-live="polite">{formatBRL(cartTotal)}</span>
              <b>{cartCount}</b>
            </button>
          </div>
        </div>

        <div className="search-wrap mobile-only global-search mobile-global-search">
          <button className="luna-mobile" type="button" aria-label="Fale com a Luna" onClick={()=>launcher.current?.click()}>☾ Luna</button>
          <Icon name="search" size={20} />
          <input
            type="search"
            value={headerSearch}
            onChange={(event) => {
              setHeaderSearch(event.target.value)
              setSearchOpen(true)
            }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={handleHeaderSearchKeyDown}
            placeholder="Buscar peças"
            autoComplete="off"
            aria-label="Buscar produtos e categorias"
          />

          {headerSearch && (
            <button
              type="button"
              className="search-clear"
              onClick={() => {
                setHeaderSearch('')
                setSearchOpen(false)
              }}
              aria-label="Limpar busca"
            >
              ×
            </button>
          )}

          {searchOpen && headerSearch.trim() && (
            <div className="search-results-panel mobile-search-results">
              {matchingCategories.length > 0 && (
                <div className="search-result-section">
                  <span className="search-section-title">Categorias</span>
                  {matchingCategories.map((category) => (
                    <button
                      type="button"
                      className="search-category-result"
                      key={`mobile-search-category-${category.name}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => selectSearchCategory(category.name)}
                    >
                      <span>{category.name}</span>
                      <Icon name="arrow" size={15} />
                    </button>
                  ))}
                </div>
              )}

              <div className="search-result-section">
                <span className="search-section-title">Produtos</span>
                {globalSearchResults.length > 0 ? (
                  globalSearchResults.map((product) => (
                    <button
                      type="button"
                      className="search-product-result"
                      key={`mobile-search-product-${product.id}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => selectSearchProduct(product)}
                    >
                      <span className="search-result-thumb">
                        {product.image ? (
                          <img src={product.image} alt="" />
                        ) : (
                          <span className={`tone-${product.tone}`} />
                        )}
                      </span>

                      <span className="search-result-copy">
                        <small>{product.category}</small>
                        <strong>{product.name}</strong>
                        <em>{formatBRL(product.price)}</em>
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="search-no-results">
                    Nenhum produto encontrado para “{headerSearch}”.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <ShopMenu categories={categories} active={activeCategory} products={customerCatalogProducts} onSelect={selectMenuCategory} onDetails={p=>{setMenuOpen(false);openPreview(p)}} onNews={openNewArrivals}/>
      </header>

      {catalogLoading && (
        <div className="catalog-sync-indicator">Atualizando catálogo…</div>
      )}

      <main>
        {!activeCategory ? (
          <>
        <CampaignCarousel categories={categories} onCategory={openCategory} onAll={openAllProducts}/>

        <section className="categories-section" id="categorias">
          <aside className="categories-intro">
            <p className="eyebrow">NOSSAS CATEGORIAS</p>
            <h2>Tudo para o seu bem-estar, em um só lugar.</h2>
            <p className="categories-intro-copy">
              Explore cada coleção e encontre o que combina com você.
            </p>
            <div className="categories-intro-hint">
              <span>Deslize para ver mais</span>
              <Icon name="arrow" size={15} />
            </div>
          </aside>

          <div className="categories-carousel-shell">
            <div className="categories-carousel-topline">
              <span>{categories.length} {categories.length === 1 ? 'categoria' : 'categorias'}</span>
              <div className="categories-carousel-controls" aria-label="Navegação das categorias">
                <button
                  type="button"
                  aria-label="Categorias anteriores"
                  onClick={() => scrollCategories(-1)}
                >
                  <span aria-hidden="true">←</span>
                </button>
                <button
                  type="button"
                  aria-label="Próximas categorias"
                  onClick={() => scrollCategories(1)}
                >
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>

            <div
  className="categories-track"
  ref={categoryTrackRef}
  onPointerDown={() => pauseCategoryAutoplay(5000)}
  onWheel={() => pauseCategoryAutoplay(5000)}
>
              {categories.map((category) => (
                <article className={`category-card tone-${category.tone}`} key={category.id || category.name}>
                  <button
                    type="button"
                    className="category-card-hitarea"
                    onClick={() => openCategory(category.name)}
                    aria-label={`Abrir categoria ${category.name}`}
                  >
                    <div className={`category-visual ${category.image ? 'has-image' : ''}`}>
                      {category.image ? (
                        <img src={category.image} alt="" loading="lazy" decoding="async" />
                      ) : (
                        <span className="category-monogram">{category.name.slice(0, 2).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="category-card-content">
                      <div className="category-title-row">
                        <h3>{category.name}</h3>
                        {category.adult && <span className="adult-badge">18+</span>}
                      </div>
                      <p>{category.subtitle}</p>
                      <span className="category-explore">
                        Explorar <Icon name="arrow" size={16} />
                      </span>
                    </div>
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="new-arrivals-section" id="novidades">
          <div className="tf-section-heading">
            <h2>{newestProducts.some(isRecent) ? 'Novidades' : 'Destaques da loja'}</h2>
          </div>

          <div className="new-arrivals-grid">
            {newestProducts.map((product) => (
              <article className="new-arrival-card" key={`new-${product.id}`}>
                <div className={`new-arrival-media ${product.image ? 'has-photo' : `tone-${product.tone}`}`}>
                  {product.image ? (
                    <ProductPhoto product={product} onOpen={() => openPreview(product)} />
                  ) : (
                    <span>{product.category}</span>
                  )}
                  {isProductSoldOut(product) ? (
                    <span className="new-badge sold-out-badge">Esgotado</span>
                  ) : null}
                  <button
                    type="button"
                    className={`favorite-button ${favorites.includes(product.id) ? 'active' : ''}`}
                    aria-label={favorites.includes(product.id) ? 'Remover dos favoritos' : 'Favoritar produto'}
                    aria-pressed={favorites.includes(product.id)}
                    onClick={() => toggleFavorite(product.id)}
                  ><Icon name="heart" size={20} /></button>
                </div>

                <div className="new-arrival-info">
                  <p>{product.category}</p>
                  <h3><button type="button" className="tf-product-title" onClick={() => openPreview(product)}>{product.name}</button></h3>
                  <strong>{formatBRL(product.price)}</strong>
                  <div className="tf-product-specs">{hasSizeOptions(product) && <span>{getSizeOptions(product).join(' · ')}</span>}{hasColorOptions(product) && <span>{getColorOptions(product).length} {getColorOptions(product).length === 1 ? 'cor' : 'cores'}</span>}</div>

                  <div className="new-arrival-actions">
                    <button
                      onClick={() => openQuickBuy(product)}
                      disabled={isProductSoldOut(product)}
                    >
                      {isProductSoldOut(product) ? 'Esgotado' : 'Comprar'}
                    </button>
                    <button onClick={() => openPreview(product)}>Ver detalhes</button>
                  </div>

                  {quickBuyId === product.id && (
                    <div className="home-quick-buy">
                      <button
                        className="home-quick-buy-close"
                        onClick={() => setQuickBuyId(null)}
                        aria-label="Fechar compra rápida"
                      >
                        ×
                      </button>

                      {hasSizeOptions(product) && (
                        <label>
                          <span>Tamanho</span>
                          <select
                            value={selectedSize}
                            onChange={(event) => selectVariant(product,event.target.value,selectedColor,'size')}
                          >
                            {displaySizes(getSizeOptions(product)).map((size) => (
                              <option key={size} value={size} disabled={!canChoose(product,'size',size)}>{size}{!canChoose(product,'size',size) ? " — indisponível" : ""}</option>
                            ))}
                          </select>
                        </label>
                      )}

                      {hasColorOptions(product) && (
                        <label>
                          <span>Cor</span>
                          <select
                            value={selectedColor}
                            onChange={(event) => selectVariant(product,selectedSize,event.target.value,'color')}
                          >
                            {getColorOptions(product).map((color) => (
                              <option value={color} key={color} disabled={!canChoose(product,'color',color)}>{color}</option>
                            ))}
                          </select>
                        </label>
                      )}

                      <button
                        className={`home-quick-buy-add ${addedFeedback?.productId === product.id ? 'is-added' : ''}`}
                        onClick={() => addToCart(product)}
                      >
                        {addedFeedback?.productId === product.id ? '✓ Adicionado' : 'Adicionar à sacola'}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

          </>
        ) : (

        <section className="category-page">
          <div className="category-page-top">
            <nav className="tf-breadcrumb" aria-label="Localização no catálogo">
              <button className="back-home" onClick={goHome}>Início</button><span aria-hidden="true">/</span><span>{activeCategory}</span>
            </nav>
            <div className="category-page-heading">
              <h1>{activeCategory}</h1>
              <p>{activeCategory === ALL_PRODUCTS_CATEGORY
                ? 'Explore nossa seleção de moda íntima e encontre suas peças favoritas.'
                : activeCategorySlug === 'pijamas'
                  ? 'Escolha entre modelos femininos, masculinos e infantis.'
                  : activeCategorySlug === 'sex-shop'
                    ? 'Produtos selecionados com discrição e atendimento pelo WhatsApp.'
                    : activeCategoryRecord?.subtitle || 'Confira os produtos disponíveis nesta categoria.'}</p>
            </div>
          </div>

          {SHOW_DEMO_PRODUCTS && ['conjuntos', 'camisolas', 'pijamas'].includes(activeCategorySlug) && (
            <div className="demo-category-notice">
              <strong>Produtos demonstrativos</strong>
              <span>
                Estes itens servem apenas para visualizar e testar a loja. Depois, serão substituídos pelos produtos reais no painel administrativo.
              </span>
            </div>
          )}

          {activeCategorySlug === 'pijamas' && (
            <div className="pajama-subcategories">
              {['Todos', 'Feminino', 'Masculino', 'Infantil'].map((audience) => (
                <button
                  type="button"
                  key={audience}
                  className={pajamaAudience === audience ? 'active' : ''}
                  onClick={() => { setPajamaAudience(audience); clearCatalogFilters(); setQuickBuyId(null) }}
                >
                  {audience}
                </button>
              ))}
            </div>
          )}

          <div className="tf-catalog-layout">
          <CatalogControls
            key={activeCategory}
            products={categoryCatalog}
            filters={catalogFilters}
            search={search}
            setFilters={setCatalogFilters}
            setSearch={setSearch}
            clear={clearCatalogFilters}
            count={productList.length}
            category={activeCategory}
          />

          <div className="tf-catalog-results">
          <div className="tf-result-heading"><span role="status">{productList.length} {productList.length === 1 ? 'produto' : 'produtos'}</span></div>
          {productList.length ? (
            <div className="products-grid category-products-grid">
              {productList.map((product) => (
                <article className="product-card" key={product.id}>
                  <div className={`product-media ${product.image ? 'has-photo' : `tone-${product.tone}`}`}>
                    {product.image && <ProductPhoto product={product} onOpen={() => openPreview(product)} />}

                    {isProductSoldOut(product) ? (
                      <span className="product-badge sold-out-badge">Esgotado</span>
                    ) : (isRecent(product) || product.badge) ? (
                      <span className="product-badge">{isRecent(product) ? 'Novidade' : product.badge}</span>
                    ) : null}

                    <button
                      className={`favorite-button ${favorites.includes(product.id) ? 'active' : ''}`}
                      aria-label={favorites.includes(product.id) ? 'Remover dos favoritos' : 'Favoritar produto'}
                      aria-pressed={favorites.includes(product.id)}
                      onClick={() => toggleFavorite(product.id)}
                    >
                      <Icon name="heart" size={20} />
                    </button>

                    {!product.image && (
                      <div className="product-silhouette">
                        <span>{product.category}</span>
                      </div>
                    )}
                  </div>

                  <div className="product-info">
                    <p className="product-category">{product.category}</p>
                    <h3><button type="button" className="tf-product-title" onClick={() => openPreview(product)}>{product.name}</button></h3>

                    <div className="price-row">
                      <strong>{formatBRL(product.price)}</strong>
                      {product.oldPrice && <del>{formatBRL(product.oldPrice)}</del>}
                    </div>
                    <div className="tf-product-specs">{hasSizeOptions(product) && <span>{getSizeOptions(product).join(' · ')}</span>}{hasColorOptions(product) && <span>{getColorOptions(product).length} {getColorOptions(product).length === 1 ? 'cor' : 'cores'}</span>}</div>
                    {product.demo && (
                      <small className="demo-product-label">Item fictício para demonstração</small>
                    )}

                    <div className="product-actions">
                      <button
                        className="buy-button"
                        onClick={() => openQuickBuy(product)}
                        aria-expanded={quickBuyId === product.id}
                        disabled={isProductSoldOut(product)}
                      >
                        {isProductSoldOut(product) ? 'Esgotado' : 'Comprar'}
                      </button>

                      <button
                        className="peek-button"
                        onClick={() => openPreview(product)}
                      >
                        Ver detalhes
                      </button>
                    </div>

                    {quickBuyId === product.id && (
                      <div className="quick-buy-panel">
                        <button
                          className="quick-buy-close"
                          onClick={() => setQuickBuyId(null)}
                          aria-label="Fechar compra rápida"
                        >
                          ×
                        </button>

                        {hasSizeOptions(product) && (
                          <label>
                            <span>Tamanho</span>
                            <select
                              value={selectedSize}
                              onChange={(event) => selectVariant(product,event.target.value,selectedColor,'size')}
                            >
                              {displaySizes(getSizeOptions(product)).map((size) => (
                              <option key={size} value={size} disabled={!canChoose(product,'size',size)}>{size}{!canChoose(product,'size',size) ? " — indisponível" : ""}</option>
                              ))}
                            </select>
                          </label>
                        )}

                        {hasColorOptions(product) && (
                          <label>
                            <span>Cor</span>
                            <select
                              value={selectedColor}
                              onChange={(event) => selectVariant(product,selectedSize,event.target.value,'color')}
                            >
                              {getColorOptions(product).map((color) => (
                                <option value={color} key={color} disabled={!canChoose(product,'color',color)}>{color}</option>
                              ))}
                            </select>
                          </label>
                        )}

                        <button
                          className={`quick-buy-add ${addedFeedback?.productId === product.id ? 'is-added' : ''}`}
                          onClick={() => addToCart(product)}
                        >
                          {addedFeedback?.productId === product.id ? '✓ Adicionado' : 'Adicionar à sacola'}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : hasCatalogFilters(catalogFilters, search) ? (
            <div className="category-empty catalog-v2-empty">
              <h2>Nenhum produto encontrado</h2>
              <p>Experimente outras opções de tamanho, cor ou busca.</p>
              <button type="button" onClick={clearCatalogFilters}>Limpar filtros</button>
            </div>
          ) : (
            <div className="category-empty empty-premium">
              <h2>Novidades chegando em breve</h2>
              <p>Estamos preparando novos produtos para esta categoria.</p>
              <div className="empty-actions">
                <button onClick={goHome}>Ver outras categorias</button>
                <a
                  href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Olá! Vim pelo site da Tai Fernandes e gostaria de saber quando chegam novidades em ${activeCategory}.`)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Perguntar no WhatsApp
                </a>
              </div>
            </div>
          )}
          </div>
          </div>
        </section>

        )}
      </main>




      {adultGateOpen && (
        <div className="adult-gate-backdrop" onClick={cancelAdultAccess}>
          <div className="adult-gate" onClick={(event) => event.stopPropagation()}>
            <span className="adult-gate-badge">18+</span>
            <p className="eyebrow">ACESSO RESTRITO</p>
            <h2>Esta seção é destinada a maiores de 18 anos.</h2>
            <p>
              Confirme sua idade para acessar os produtos da categoria Sex Shop.
            </p>
            <div className="adult-gate-actions">
              <button className="adult-confirm" onClick={confirmAdultAccess}>
                Tenho 18 anos ou mais
              </button>
              <button className="adult-cancel" onClick={cancelAdultAccess}>
                Voltar
              </button>
            </div>
            <small>A confirmação fica salva neste navegador.</small>
          </div>
        </div>
      )}

      {toast && (
        <div className="store-toast" role="status" aria-live="polite">
          <Icon name="bag" size={18} />
          <span>{toast}</span>
          {(toast.includes('adicionado') || toast.includes('adicionados')) && (
            <button
              type="button"
              className="store-toast-action"
              onClick={() => {
                setToast('')
                closePreview()
                setCartOpen(true)
              }}
            >
              Ver sacola
            </button>
          )}
        </div>
      )}

      {showBackToTop && (
        <button
          className="back-to-top"
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Voltar ao topo"
        >
          <Icon name="up" size={22} />
        </button>
      )}

      {favoritesOpen && (
        <div className="utility-backdrop" onClick={() => setFavoritesOpen(false)}>
          <aside className="utility-panel" onClick={(event) => event.stopPropagation()}>
            <div className="utility-header">
              <div>
                <p className="eyebrow">SALVOS PARA DEPOIS</p>
                <h2>Favoritos</h2>
                {lunaAccess}
              </div>
              <button onClick={() => setFavoritesOpen(false)} aria-label="Fechar favoritos">×</button>
            </div>

            {favoriteProducts.length ? (
              <div className="favorites-list">
                {favoriteProducts.map((product) => (
                  <article className="favorite-item" key={`favorite-${product.id}`}>
                    <div className="favorite-item-media">
                      {product.image ? (
                        <img src={product.image} alt={product.name} loading="lazy" decoding="async" />
                      ) : (
                        <div className={`tone-${product.tone}`} />
                      )}
                    </div>

                    <div className="favorite-item-copy">
                      <small>{product.category}</small>
                      <h3>{product.name}</h3>
                      <strong>{formatBRL(product.price)}</strong>

                      <div>
                        <button onClick={() => {
                          setFavoritesOpen(false)
                          openPreview(product)
                        }}>
                          Ver detalhes
                        </button>
                        <button className="favorite-remove" onClick={() => toggleFavorite(product.id)}>
                          Remover
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="utility-empty">
                <Icon name="heart" size={34} />
                <h3>Nenhum favorito ainda</h3>
                <p>Toque no coração de um produto para salvá-lo aqui.</p>
              </div>
            )}
          </aside>
        </div>
      )}

      {accountOpen && (
        <div className="utility-backdrop" onClick={() => setAccountOpen(false)}>
          <div className="account-panel" onClick={(event) => event.stopPropagation()}>
            <div className="utility-header">
              <div>
                <p className="eyebrow">SEUS DADOS</p>
                <h2>Meus dados</h2>
                {lunaAccess}
              </div>
              <button onClick={() => setAccountOpen(false)} aria-label="Fechar minha conta">×</button>
            </div>

            <div className="account-content">
              <div className="account-intro">
                <Icon name="user" size={32} />
                <div>
                  <h3>Deixe o pedido mais rápido</h3>
                  <p>
                    Salve seu nome e WhatsApp neste aparelho para preencher seus pedidos mais rápido.
                  </p>
                </div>
              </div>

              <label className="account-field">
                <span>Nome</span>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Seu nome"
                  maxLength={80}
                  autoComplete="name"
                />
              </label>

              <label className="account-field">
                <span>Telefone / WhatsApp</span>
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))}
                  placeholder="(75) 99999-9999"
                  maxLength={30}
                  autoComplete="tel"
                  inputMode="tel"
                />
              </label>

              <button className="account-save" onClick={saveProfile}>
                Salvar meus dados
              </button>

              <button className="account-clear" type="button" onClick={clearProfile}>
                Limpar nome e WhatsApp
              </button>

              <small className="account-note">
                Não é necessário criar conta para comprar. Esses dados ficam salvos somente neste navegador.
              </small>
            </div>
          </div>
        </div>
      )}

      {cartOpen && (
        <div className="cart-backdrop" onClick={() => setCartOpen(false)}>
          <aside ref={drawerRef} className="cart-drawer tf-order" role="dialog" aria-modal="true" aria-label="Sacola e finalização do pedido" onClick={(event) => event.stopPropagation()}>
            <div className="cart-header">
              <div>
                {checkoutStep && <button type="button" className="tf-return" onClick={()=>setCheckoutStep(false)}>← Voltar à sacola</button>}
                <h2>{checkoutStep?'Finalizar pedido':'Minha sacola'}</h2>
                {lunaAccess}
                {!!cart.length && (
                  <p className="cart-header-summary">
                    {cartCount} {cartCount === 1 ? 'item' : 'itens'}
                  </p>
                )}
              </div>
              <button
                className="cart-close"
                onClick={() => setCartOpen(false)}
                aria-label="Fechar sacola"
              >
                ×
              </button>
            </div>

            {!cart.length ? (
              <div className="cart-empty">
                <Icon name="bag" size={34} />
                <h3>Sua sacola está vazia</h3>
                <p>Adicione produtos para montar seu pedido.</p>
                <button onClick={() => setCartOpen(false)}>Continuar comprando</button>
              </div>
            ) : (
              <>
                {!checkoutStep ? <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <article className="cart-item" key={item.cartKey}>
                      <div className="cart-item-image">
                        {item.image ? (
                          <img src={item.image} alt={item.name} loading="lazy" decoding="async" />
                        ) : (
                          <div className={`tone-${item.tone}`} />
                        )}
                      </div>

                      <div className="cart-item-info">
                        <div className="cart-item-title">
                          <div>
                            <p>{item.category}</p>
                            <h3>{item.name}</h3>
                          </div>

                          <button
                            className="cart-remove"
                            onClick={() => removeFromCart(item.cartKey)}
                          >
                            Remover
                          </button>
                        </div>

                        <div className="cart-variants">
                          {item.selectedSize &&
                            !['A definir', 'Não se aplica'].includes(item.selectedSize) && (
                              <span>Tamanho: {item.selectedSize}</span>
                            )}
                          {item.selectedColor && item.selectedColor !== 'A definir' && (
                            <span>Cor: {item.selectedColor}</span>
                          )}
                        </div>

                        <div className="cart-item-bottom">
                          <div className="quantity-control">
                            <button type="button" aria-label={`Diminuir quantidade de ${item.name}`} onClick={() => changeQuantity(item.cartKey, -1)}>−</button>
                            <span>{item.quantity}</span>
                            <button type="button" aria-label={`Aumentar quantidade de ${item.name}`} onClick={() => changeQuantity(item.cartKey, 1)}>+</button>
                          </div>
                          <strong>{formatBRL(item.price * item.quantity)}</strong>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="cart-secondary-actions">
                  <button type="button" onClick={() => setCartOpen(false)}>Continuar comprando</button>
                  <button type="button" className="clear-cart-button" onClick={clearCart}>Esvaziar sacola</button>
                </div>

                </> : <div className="checkout-box">
                  <h3>Seus dados</h3>
                  {checkoutError && (
                    <div className="checkout-error" role="alert">
                      <strong>Confira antes de enviar</strong>
                      <span>{checkoutError}</span>
                    </div>
                  )}

                  <label className="checkout-field">
                    <span>Seu nome</span>
                    <input
                      id="checkout-name"
                      type="text"
                      value={customerName}
                      onChange={(event) => {
                        setCustomerName(event.target.value)
                        clearCheckoutError()
                      }}
                      placeholder="Nome da cliente"
                      autoComplete="name"
                      maxLength={80}
                      enterKeyHint="next"
                    />
                  </label>

                  <label className="checkout-field">
                    <span>Telefone / WhatsApp</span>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(event) => {
                        setCustomerPhone(event.target.value)
                        clearCheckoutError()
                      }}
                      placeholder="(75) 99999-9999"
                      autoComplete="tel"
                      maxLength={30}
                      inputMode="tel"
                      enterKeyHint="next"
                    />
                  </label>

                  <div className="checkout-group">
                    <span className="checkout-label">Forma de pagamento</span>
                    <div className="choice-grid">
                      {paymentOptions.map((method) => (
                        <button
                          key={method}
                          type="button"
                          className={paymentMethod === method ? 'active' : ''}
                          onClick={() => {
                            setPaymentMethod(method)
                            if (method !== 'Dinheiro') setNeedsChange(false)
                            clearCheckoutError()
                          }}
                        >
                          {method}
                        </button>
                      ))}
                    </div>
                  </div>

                  {paymentMethod === 'Dinheiro' && (
                    <div className="cash-options">
                      <label className="toggle-row">
                        <input
                          type="checkbox"
                          checked={needsChange}
                          onChange={(event) => {
                            setNeedsChange(event.target.checked)
                            clearCheckoutError()
                          }}
                        />
                        <span>Precisa de troco?</span>
                      </label>

                      {needsChange && (
                        <label className="checkout-field">
                          <span>Troco para quanto?</span>
                          <input
                            id="checkout-change"
                            type="text"
                            value={changeFor}
                            onChange={(event) => {
                              setChangeFor(event.target.value)
                              clearCheckoutError()
                            }}
                            placeholder="Ex.: R$ 100,00"
                            maxLength={20}
                            inputMode="decimal"
                            enterKeyHint="done"
                          />
                        </label>
                      )}
                    </div>
                  )}

                  <div className="checkout-group">
                    <span className="checkout-label">Como deseja receber?</span>
                    <div className="choice-grid two">
                      {fulfillmentOptions.map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={fulfillment === option ? 'active' : ''}
                          onClick={() => {
                            setFulfillment(option)
                            clearCheckoutError()
                          }}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="tf-note">{fulfillment==='Entrega'?storeSettings.delivery_note:storeSettings.pickup_note}</p>
                  {fulfillment === 'Entrega' && (
                    <div className="delivery-fields">
                      <label className="checkout-field full">
                        <span>Endereço</span>
                        <input
                          id="checkout-street"
                          type="text"
                          value={address.street}
                          onChange={(event) => {
                            updateAddress('street', event.target.value)
                            clearCheckoutError()
                          }}
                          placeholder="Rua / Avenida"
                          maxLength={120}
                          autoComplete="street-address"
                          enterKeyHint="next"
                        />
                      </label>

                      <label className="checkout-field">
                        <span>Número</span>
                        <input
                          id="checkout-number"
                          type="text"
                          value={address.number}
                          onChange={(event) => {
                            updateAddress('number', event.target.value)
                            clearCheckoutError()
                          }}
                          placeholder="Nº"
                          maxLength={20}
                          inputMode="numeric"
                          enterKeyHint="next"
                        />
                      </label>

                      <label className="checkout-field">
                        <span>Bairro</span>
                        <input
                          id="checkout-neighborhood"
                          type="text"
                          value={address.neighborhood}
                          onChange={(event) => {
                            updateAddress('neighborhood', event.target.value)
                            clearCheckoutError()
                          }}
                          placeholder="Bairro"
                          maxLength={80}
                          enterKeyHint="next"
                        />
                      </label>

                      <label className="checkout-field">
                        <span>Complemento</span>
                        <input
                          type="text"
                          value={address.complement}
                          onChange={(event) => {
                            updateAddress('complement', event.target.value)
                            clearCheckoutError()
                          }}
                          placeholder="Opcional"
                          maxLength={100}
                        />
                      </label>

                      <label className="checkout-field">
                        <span>Referência</span>
                        <input
                          type="text"
                          value={address.reference}
                          onChange={(event) => {
                            updateAddress('reference', event.target.value)
                            clearCheckoutError()
                          }}
                          placeholder="Opcional"
                          maxLength={120}
                        />
                      </label>
                    </div>
                  )}

                  <label className="checkout-field">
                    <span>Observações</span>
                    <textarea
                      value={orderNotes}
                      onChange={(event) => {
                        setOrderNotes(event.target.value)
                        clearCheckoutError()
                      }}
                      placeholder="Alguma observação sobre o pedido?"
                      maxLength={500}
                      rows="3"
                    />
                  </label>

                </div>}
                <div className="tf-order-footer">
                  <div className="checkout-total" aria-live="polite">
                    <span>Subtotal</span><strong>{formatBRL(cartTotal)}</strong>
                  </div>
                  {previewOrderDone&&<p className="tf-preview-result" role="status">Pedido de teste registrado neste navegador. Nenhuma mensagem foi enviada. Confira em Pedidos no painel de teste.</p>}
                  {checkoutStep ? <button className="finish-order-button" disabled={checkoutBusy||previewOrderDone} onClick={finishOrder}>
                    <Icon name="chat" size={20}/> {checkoutBusy?'Conferindo disponibilidade…':previewEnvironment?'Simular pedido':'Finalizar pelo WhatsApp'}
                  </button> : <button className="finish-order-button" onClick={()=>setCheckoutStep(true)}>
                    Continuar pedido →
                  </button>}
                </div>
              </>
            )}
          </aside>
        </div>
      )}


      {previewProduct && (
        <div className="product-modal-backdrop" onClick={closePreview}>
          <div className="product-modal product-modal-gallery tf-piece-dialog" role="dialog" aria-modal="true" aria-label={`Detalhes de ${previewProduct.name}`} onClick={(event) => event.stopPropagation()}>
            <button
              className="product-modal-close"
              onClick={closePreview}
              aria-label="Fechar detalhes"
            >
              ×
            </button>

            <div className="product-gallery">
              <div className="product-gallery-main">
                {getProductMedia(previewProduct).length ? (
                  getProductMedia(previewProduct)[previewMediaIndex]?.type === 'video' ? (
                    <video
                      src={getProductMedia(previewProduct)[previewMediaIndex].src}
                      controls
                      playsInline
                      preload="metadata"
                    />
                  ) : (
                    <ZoomPhoto key={previewMediaIndex}
                      src={getProductMedia(previewProduct)[previewMediaIndex]?.src}
                      alt={previewProduct.name}
                    />
                  )
                ) : (
                  <div className={`product-modal-placeholder tone-${previewProduct.tone}`}>
                    {previewProduct.category}
                  </div>
                )}
              </div>

              {getProductMedia(previewProduct).length > 1 && (
                <div className="product-gallery-thumbs">
                  {getProductMedia(previewProduct).map((media, index) => (
                    <button
                      type="button"
                      key={`${previewProduct.id}-media-${index}`}
                      className={previewMediaIndex === index ? 'active' : ''}
                      onClick={() => chooseThumbnail(media, index)}
                      aria-current={previewMediaIndex === index ? "true" : undefined}
                      aria-label={photoLabel(previewProduct,media,index)} title={photoLabel(previewProduct,media,index)}
                    >
                      {media.type === 'video' ? (
                        <span className="video-thumb">
                          <Icon name="play" size={24} />
                          <small>Vídeo</small>
                        </span>
                      ) : (
                        <img src={media.src} alt="" loading="lazy" decoding="async" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="product-modal-content">
              <div className="product-modal-topline">
                <p className="product-category">{previewProduct.category}</p>
                <button
                  className={`modal-favorite ${favorites.includes(previewProduct.id) ? 'active' : ''}`}
                  onClick={() => toggleFavorite(previewProduct.id)}
                >
                  <Icon name="heart" size={19} />
                  {favorites.includes(previewProduct.id) ? 'Favoritado' : 'Favoritar'}
                </button>
              </div>

              <h2>{previewProduct.name}</h2>
              <div className="tf-piece-share"><button type="button" onClick={()=>sharePiece(previewProduct)}>Compartilhar peça ↗</button>{previewProduct.categorySlug!=='sex-shop'&&<a target="_blank" rel="noopener noreferrer" href={'https://wa.me/?text='+encodeURIComponent(previewProduct.name+' — '+location.origin+'/?peca='+previewProduct.id)}>WhatsApp</a>}</div>
              <strong className="product-modal-price">{formatBRL(previewProduct.price)}</strong>
              {isProductSoldOut(previewProduct) && (
                <span className="modal-stock-status">Esgotado no momento</span>
              )}
              {previewProduct.demo && (
                <div className="modal-demo-warning">
                  Produto fictício usado apenas para testar a loja.
                </div>
              )}

              {!hasSizeOptions(previewProduct) && previewProduct.categorySlug !== "sex-shop" && previewProduct.category !== "Sex Shop" && <p className="tf-catalog-note">Tamanho a confirmar com a equipe.</p>}
              {!hasColorOptions(previewProduct) && <p className="tf-catalog-note">Cores disponíveis a confirmar.</p>}
              <div className="tf-choices">
                {hasSizeOptions(previewProduct) && (
                  <fieldset>
                    <legend>Tamanho</legend>
                    {displaySizes(getSizeOptions(previewProduct)).map(size =>
                      <button type="button" key={size} aria-pressed={selectedSize === size}
                        disabled={!canChoose(previewProduct,'size',size)}
                        onClick={() => selectVariant(previewProduct,size,selectedColor,'size')}>{size}</button>
                    )}
                  </fieldset>
                )}
                {hasColorOptions(previewProduct) && (
                  <fieldset>
                    <legend>Cor</legend>
                    {getColorOptions(previewProduct).map(color =>
                      <button type="button" key={color} aria-pressed={selectedColor === color}
                        disabled={!canChoose(previewProduct,'color',color)}
                        onClick={event => choosePreviewColor(color, event)}>
                        {selectedColor === color && <span aria-hidden="true">✓ </span>}{color}
                      </button>
                    )}
                  </fieldset>
                )}
              </div>

              <p className={'tf-stock-note '+selectionStock(previewProduct,selectedSize,selectedColor).state} role="status">{stockLabel(selectionStock(previewProduct,selectedSize,selectedColor))}</p>
              <SizeGuide product={previewProduct} phone={whatsappNumber}/>
              <div className="modal-purchase-row">
                <div className="modal-quantity">
                  <span>Quantidade</span>
                  <div className="quantity-control">
                    <button
                      type="button"
                      aria-label="Diminuir quantidade"
                      onClick={() => setPreviewQuantity((current) => Math.max(1, current - 1))}
                    >
                      −
                    </button>
                    <strong>{previewQuantity}</strong>
                    <button
                      type="button"
                      aria-label="Aumentar quantidade"
                      disabled={selectionStock(previewProduct,selectedSize,selectedColor).max!==null&&previewQuantity>=selectionStock(previewProduct,selectedSize,selectedColor).max || previewQuantity>=99}
                      onClick={() => setPreviewQuantity((current) => Math.min(99,current + 1))}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="modal-total-preview">
                  <span>Total</span>
                  <strong>{formatBRL(previewProduct.price * previewQuantity)}</strong>
                </div>
              </div>

              <div className="tf-purchase-sticky"><button
                className={`modal-add-button ${addedFeedback?.productId === previewProduct.id ? 'is-added' : ''}`}
                onClick={() => addToCart(previewProduct, previewQuantity)}
                disabled={selectionStock(previewProduct,selectedSize,selectedColor).max===0}
              >
                <Icon name="bag" size={19} />
                {isProductSoldOut(previewProduct)
                  ? 'Produto esgotado'
                  : addedFeedback?.productId === previewProduct.id
                    ? '✓ Adicionado'
                    : 'Adicionar à sacola'}
              </button></div>
              {previewProduct.description && (
                <details className="tf-piece" key={previewProduct.id} open>
                  <summary>Detalhes da peça</summary>
                  <p>{previewProduct.description}</p>{previewProduct.composition&&<p><b>Composição:</b> {previewProduct.composition}</p>}{previewProduct.care&&<p><b>Cuidados:</b> {previewProduct.care}</p>}
                </details>
              )}
              <PieceAssistant products={customerCatalogProducts} onOpen={openRecommendation} onCategory={name=>{closePreview();openCategory(name)}} key={"lia-"+previewProduct.id} product={previewProduct} payments={paymentOptions} store={storeSettings} phone={whatsappNumber}/>

            </div>
          </div>
        </div>
      )}

      <footer className="premium-footer">
        <div className="premium-footer-main">
          <div className="footer-about">
            <img
  src="/logo-header.webp"
  alt="Tai Fernandes Moda Íntima"
  width="438"
  height="149"
  loading="lazy"
  decoding="async"
/>
            <p>{storeSettings.footer_about}</p>
            <div className="footer-social">
              <a href={instagramUrl} target="_blank" rel="noreferrer">
                <Icon name="instagram" size={20} />
                <span>Instagram</span>
              </a>
            </div>
          </div>

          <div className="footer-column">
            <h3>Atendimento</h3>
            <a
              href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
              target="_blank"
              rel="noreferrer"
            >
              Falar no WhatsApp
            </a>
            {storeSettings.service_hours && <span>{storeSettings.service_hours}</span>}
            {storeSettings.address && <span>{storeSettings.address}</span>}
            {storeSettings.pickup_enabled && <span>{storeSettings.pickup_note}</span>}
            {storeSettings.delivery_enabled && <span>{storeSettings.delivery_note}</span>}
          </div>

          <div className="footer-column">
            <h3>Links úteis</h3>
            <a href="/privacidade">Política de privacidade</a>
            <div className="tf-footer-payments"><h3>Formas de pagamento</h3><div className="payment-pills">{paymentOptions.map(method => <span key={method}>{method}</span>)}</div></div>
          </div>
        </div>

        <div className="footer-bottom footer-bottom-simple">
          <span>© 2026 Tai Fernandes — Moda Íntima. Todos os direitos reservados.</span>
        </div>
      </footer>

      <a
        className="floating-whatsapp"
        href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
        target="_blank"
        rel="noreferrer"
        aria-label="Falar no WhatsApp"
      >
        <Icon name="whatsapp" size={25} />
        <span>WhatsApp</span>
      </a>
    </div>
  )
}

export default App
