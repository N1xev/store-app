// Product Types
export interface ProductImage {
  id: string
  productId: string
  url: string
  alt?: string
  sortOrder: number
  isPrimary: boolean
  createdAt: string
}

export interface ProductVariant {
  id: string
  productId: string
  name: string
  value: string
  price?: number
  stock?: number
  sku?: string
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  image?: string
  isActive: boolean
  sortOrder: number
  metaTitle?: string
  metaDescription?: string
  createdAt: string
  updatedAt: string
}

export interface Product {
  id: string
  name: string
  slug: string
  description: string
  shortDescription?: string
  price: number
  comparePrice?: number
  stock: number
  sku?: string
  barcode?: string
  weight?: number
  dimensions?: string
  isActive: boolean
  isFeatured: boolean
  averageRating?: number
  reviewCount?: number
  metaTitle?: string
  metaDescription?: string
  categoryId: string
  category: Category
  images: ProductImage[]
  variants: ProductVariant[]
  createdAt: string
  updatedAt: string
}

// Cart Types
export interface CartItem {
  id: string
  quantity: number
  product: Product
}

export interface Cart {
  id: string
  items: CartItem[]
  subtotal: number
  itemCount: number
}

// API Response Types
export interface ProductsResponse {
  products: Product[]
  total?: number
  page?: number
  limit?: number
}

export interface ApiError {
  error: string
}

// Filter Types
export interface ProductFilters {
  category?: string
  minPrice?: number | string
  maxPrice?: number | string
  search?: string
  minRating?: number | string
  maxRating?: number | string
  isFeatured?: boolean
  sort?: 'price_asc' | 'price_desc' | 'newest' | 'popularity'
}

// Admin Types
export interface AdminProductFilters extends ProductFilters {
  isActive?: boolean
  isFeatured?: boolean
  hasStock?: boolean
  page?: number
  limit?: number
}

export interface CreateProductData {
  name: string
  slug: string
  description: string
  shortDescription?: string
  price: number
  comparePrice?: number
  stock: number
  sku?: string
  barcode?: string
  weight?: number
  dimensions?: string
  isActive?: boolean
  isFeatured?: boolean
  metaTitle?: string
  metaDescription?: string
  categoryId: string
  images?: CreateProductImageData[]
  variants?: CreateProductVariantData[]
}

export interface UpdateProductData extends Partial<CreateProductData> {
  id: string
}

export interface CreateProductImageData {
  url: string
  alt?: string
  sortOrder?: number
  isPrimary?: boolean
}

export interface CreateProductVariantData {
  name: string
  value: string
  price?: number
  stock?: number
  sku?: string
  isActive?: boolean
  sortOrder?: number
}

export interface CreateCategoryData {
  name: string
  slug: string
  description?: string
  image?: string
  isActive?: boolean
  sortOrder?: number
  metaTitle?: string
  metaDescription?: string
}

export interface UpdateCategoryData extends Partial<CreateCategoryData> {
  id: string
}

export interface PaginatedResponse<T> {
  products: T[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

export interface AdminStats {
  totalProducts: number
  activeProducts: number
  totalCategories: number
  lowStockProducts: number
  featuredProducts: number
}

// Cart Types
export interface CartItem {
  id: string
  quantity: number
  product: Product
}

export interface Cart {
  id: string
  items: CartItem[]
  subtotal: number
  itemCount: number
}

// Wishlist Types
export interface WishlistItem {
  id: string;
  wishlistId: string;
  productId: string;
  product: Product; // Full product details
  createdAt: string;
  updatedAt: string;
}

export interface Wishlist {
  id: string;
  userId: string;
  items: WishlistItem[];
  createdAt: string;
  updatedAt: string;
}
