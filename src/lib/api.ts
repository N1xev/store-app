import {
  Product,
  Category,
  ProductFilters,
  PaginatedResponse,
  CreateProductData,
  UpdateProductData,
  CreateCategoryData,
  UpdateCategoryData
} from '@/types'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || ''

// Generic API error handler
class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

// Generic fetch wrapper with error handling
async function apiRequest<T>(endpoint: string, options?: RequestInit): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      credentials: 'include', // Include cookies for authentication
      ...options,
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))

      // Handle authentication errors
      if (response.status === 401) {
        // Redirect to login
        if (typeof window !== 'undefined') {
          window.location.href = '/login'
        }
        throw new ApiError(401, 'Authentication required')
      }

      if (response.status === 403) {
        // Redirect to access denied
        if (typeof window !== 'undefined') {
          window.location.href = '/access-denied'
        }
        throw new ApiError(403, 'Access denied')
      }

      throw new ApiError(response.status, errorData.error || `HTTP ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }
    throw new ApiError(500, 'Network error or server unavailable')
  }
}

// Product API functions
export const productApi = {
  // Get all products
  async getProducts(): Promise<Product[]> {
    return apiRequest<Product[]>('/api/products')
  },

  // Get single product by slug
  async getProduct(slug: string): Promise<Product> {
    return apiRequest<Product>(`/api/products/${slug}`)
  },

  // Get products with optimized filtering
  async getFilteredProducts(filters: ProductFilters, page: number = 1, pageSize: number = 15): Promise<PaginatedResponse<Product>> {
    const params = new URLSearchParams();
    if (filters.category) params.append('category', filters.category);
    if (filters.search) params.append('search', filters.search);
    if (filters.minPrice !== undefined && filters.minPrice !== '') params.append('minPrice', String(filters.minPrice));
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') params.append('maxPrice', String(filters.maxPrice));
    if (filters.minRating !== undefined) params.append('minRating', String(filters.minRating));
    if (filters.maxRating !== undefined) params.append('maxRating', String(filters.maxRating));
    if (filters.isFeatured !== undefined) params.append('isFeatured', String(filters.isFeatured));
    if (filters.sort) params.append('sort', filters.sort);

    params.append('page', String(page));
    params.append('pageSize', String(pageSize));
    console.log('API request URL:', `/api/products?${params.toString()}`);

    return apiRequest<PaginatedResponse<Product>>(`/api/products?${params.toString()}`);
  },

  // Get featured products only
  async getFeaturedProducts(): Promise<Product[]> {
    const products = await this.getProducts()
    return products.filter(product =>
      product.isActive &&
      product.isFeatured &&
      product.category?.isActive !== false
    )
  },

  // Get random products (excluding featured ones)
  async getRandomProducts(count: number = 10): Promise<Product[]> {
    const products = await this.getProducts()
    const activeProducts = products.filter(product =>
      product.isActive &&
      !product.isFeatured && // Exclude featured products
      product.category?.isActive !== false
    )

    // Shuffle array and return specified count
    const shuffled = activeProducts.sort(() => 0.5 - Math.random())
    return shuffled.slice(0, count)
  }
}

// Category API functions
export const categoryApi = {
  // Get all categories
  async getCategories(): Promise<Category[]> {
    return apiRequest<Category[]>('/api/categories')
  },

  // Get active categories only (for public shop)
  async getActiveCategories(): Promise<Category[]> {
    const categories = await this.getCategories()
    return categories.filter(category => category.isActive)
  },

  // Get single category by slug
  async getCategory(slug: string): Promise<Category> {
    return apiRequest<Category>(`/api/categories/${slug}`)
  },

  // Get products for a specific category
  async getCategoryProducts(slug: string): Promise<Product[]> {
    return apiRequest<Product[]>(`/api/categories/${slug}/products`)
  }
}

// Admin-specific types
export interface AdminProductFilters {
  page?: string
  limit?: string
  search?: string
  isActive?: string
  isFeatured?: string
  hasStock?: string
  category?: string
  sortBy?: string
  sortOrder?: string
}

export interface AdminCategoryFilters {
  search?: string
  isActive?: string
  sortBy?: string
  sortOrder?: string
}

export interface AdminDashboardStats {
  totalProducts: number
  activeProducts: number
  inactiveProducts: number
  lowStockProducts: number
  featuredProducts: number
  totalCategories: number
  activeCategories: number
  inactiveCategories: number
  totalOrders: number
  pendingOrders: number
  completedOrders: number
  totalUsers: number
  adminUsers: number
  regularUsers: number
  totalRevenue: number
  monthlyRevenue: number
  outOfStockProducts: number
  averageOrderValue: number
  recentProducts: Array<{
    id: string
    name: string
    createdAt: string
    type: string
  }>
  recentOrders: Array<{
    id: string
    status: string
    totalPrice: number
    customerName: string
    createdAt: string
    type: string
  }>
  topProducts: Array<{
    id: string
    name: string
    price: number
    images: Array<{ url: string }>
    totalSold: number
  }>
}

export interface UploadResponse {
  message: string
  files: Array<{
    url: string
    originalName: string
  }>
}

// Admin API functions
export const adminApi = {
  // Dashboard stats
  async getStats(): Promise<AdminDashboardStats> {
    return apiRequest<AdminDashboardStats>('/api/admin/stats')
  },

  // Product management
  products: {
    async getAll(filters?: AdminProductFilters): Promise<PaginatedResponse<Product>> {
      const params = new URLSearchParams(filters as Record<string, string>)
      return apiRequest<PaginatedResponse<Product>>(`/api/admin/products?${params}`)
    },

    async getById(id: string): Promise<Product> {
      return apiRequest<Product>(`/api/admin/products/${id}`)
    },

    async create(data: CreateProductData): Promise<Product> {
      return apiRequest<Product>('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify(data)
      })
    },

    async update(id: string, data: UpdateProductData): Promise<Product> {
      return apiRequest<Product>(`/api/admin/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      })
    },

    async delete(id: string): Promise<{ message: string }> {
      return apiRequest<{ message: string }>(`/api/admin/products/${id}`, {
        method: 'DELETE'
      })
    }
  },

  // Category management
  categories: {
    async getAll(filters?: AdminCategoryFilters): Promise<Category[]> {
      const params = new URLSearchParams(filters as Record<string, string>)
      return apiRequest<Category[]>(`/api/admin/categories?${params}`)
    },

    async getById(id: string): Promise<Category> {
      return apiRequest<Category>(`/api/admin/categories/${id}`)
    },

    async create(data: CreateCategoryData): Promise<Category> {
      return apiRequest<Category>('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify(data)
      })
    },

    async update(id: string, data: UpdateCategoryData): Promise<Category> {
      return apiRequest<Category>(`/api/admin/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      })
    },

    async delete(id: string): Promise<{ message: string }> {
      return apiRequest<{ message: string }>(`/api/admin/categories/${id}`, {
        method: 'DELETE'
      })
    }
  },

  // File upload
  async uploadFiles(files: File[]): Promise<UploadResponse> {
    const formData = new FormData()
    files.forEach(file => formData.append('files', file))

    return apiRequest<UploadResponse>('/api/admin/upload', {
      method: 'POST',
      body: formData,
      headers: {} // Remove Content-Type to let browser set it for FormData
    })
  },

  async deleteFile(fileUrl: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(`/api/admin/upload?url=${encodeURIComponent(fileUrl)}`, {
      method: 'DELETE'
    })
  }
}

// Export the ApiError for use in components
export { ApiError }
