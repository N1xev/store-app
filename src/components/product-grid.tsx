'use client'

import { Product } from '@/types'
import { ProductCard } from './product-card'
import { Card, CardContent } from '@/components/ui/card'

interface ProductGridProps {
  products: Product[]
  loading?: boolean
}

export function ProductGrid({ products, loading = false }: ProductGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="overflow-hidden">
            <div className="relative w-full aspect-square bg-muted"></div>
            <CardContent className="p-4 space-y-3">
              <div className="space-y-2">
                <div className="h-5 bg-muted-foreground/20 rounded w-3/4"></div>
                <div className="h-4 bg-muted-foreground/20 rounded w-full"></div>
              </div>
              <div className="flex items-center justify-between">
                <div className="h-6 bg-muted-foreground/20 rounded w-20"></div>
                <div className="h-5 bg-muted-foreground/20 rounded w-16"></div>
              </div>
              <div className="h-10 bg-muted-foreground/20 rounded w-full"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Card className="border-dashed border-2 max-w-md w-full">
          <CardContent className="flex flex-col items-center justify-center py-12 space-y-4">
            <div className="text-6xl">🛍️</div>
            <div className="space-y-2">
              <h3 className="text-xl font-semibold">No products found</h3>
              <p className="text-muted-foreground">
                Try adjusting your search or filter criteria
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}
