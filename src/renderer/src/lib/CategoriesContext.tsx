import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { Category } from '../../../../shared/types'

interface CategoriesContextValue {
  categories: Category[]
  activeCategories: Category[]
  loading: boolean
  refresh: () => Promise<void>
  categoryById: (id: number | null) => Category | null
}

const CategoriesContext = createContext<CategoriesContextValue | null>(null)

export function CategoriesProvider({ children }: { children: React.ReactNode }){
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const cats = await window.api.categories.list()
    setCategories(cats)
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const categoryById = useCallback(
    (id: number | null) => categories.find((c) => c.id === id) ?? null,
    [categories]
  )

  return (
    <CategoriesContext.Provider
      value={{
        categories,
        activeCategories: categories.filter((c) => !c.archived),
        loading,
        refresh,
        categoryById
      }}
    >
      {children}
    </CategoriesContext.Provider>
  )
}

export function useCategories(): CategoriesContextValue {
  const ctx = useContext(CategoriesContext)
  if (!ctx) throw new Error('useCategories must be used within CategoriesProvider')
  return ctx
}
