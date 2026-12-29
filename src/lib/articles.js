import { useEffect, useState } from 'react'
import { supabaseConfigured, supabaseRest } from './supabaseRest'

export function articleImage(path) {
  if (!path?.startsWith('articles/')) return path
  return import.meta.env.VITE_SUPABASE_URL + '/storage/v1/object/public/product-media/' + path
}

export function useArticles() {
  const [items, setItems] = useState(null)
  useEffect(() => {
    if (!supabaseConfigured) {
      import('./sampleArticles').then(module => setItems(module.default))
      return
    }
    const controller = new AbortController()
    supabaseRest('store_articles?select=id,title,tag,cover,steps&order=created_at.desc,id.desc', {
      signal: controller.signal, cache: 'no-store',
    }).then(setItems).catch(() => {
      if (!controller.signal.aborted) setItems([])
    })
    return () => controller.abort()
  }, [])
  return items
}
