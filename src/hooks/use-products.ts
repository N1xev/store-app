import { useQuery } from '@tanstack/react-query';
import { productApi, categoryApi } from '@/lib/api';
import { Product, Category, ProductFilters, PaginatedResponse } from '@/types';

// Query keys for React Query
export const productQueryKeys = {
  all: ['products'] as const,
  lists: () => [...productQueryKeys.all, 'list'] as const,
  list: (filters: ProductFilters, page: number, pageSize: number) => [...productQueryKeys.lists(), filters, page, pageSize] as const,
  details: () => [...productQueryKeys.all, 'detail'] as const,
  detail: (slug: string) => [...productQueryKeys.details(), slug] as const,
  featured: () => [...productQueryKeys.all, 'featured'] as const,
};

export const categoryQueryKeys = {
  all: ['categories'] as const,
  lists: () => [...categoryQueryKeys.all, 'list'] as const,
  active: () => [...categoryQueryKeys.lists(), 'active'] as const,
  details: () => [...categoryQueryKeys.all, 'detail'] as const,
  detail: (slug: string) => [...categoryQueryKeys.details(), slug] as const,
};

// Custom hook to fetch all active products (used for initial load and filtering)
export function useProducts(filters: ProductFilters = {}, page: number = 1, pageSize: number = 15) {
  return useQuery<PaginatedResponse<Product>, Error>({
    queryKey: productQueryKeys.list(filters, page, pageSize),
    queryFn: () => {
      console.log('Fetching filtered products with filters:', filters, 'page:', page, 'pageSize:', pageSize);
      return productApi.getFilteredProducts(filters, page, pageSize);
    },
    placeholderData: (previousData) => previousData, // Keep previous data while fetching new
    // Keep data in cache for 5 minutes (staleTime is already set in QueryProvider)
    // gcTime: 5 * 60 * 1000,
  });
}

// Custom hook to fetch a single product by slug
export function useProduct(slug: string) {
  return useQuery<Product, Error>({
    queryKey: productQueryKeys.detail(slug),
    queryFn: () => {
      console.log('Fetching product details for slug:', slug);
      return productApi.getProduct(slug);
    },
    enabled: !!slug, // Only fetch if slug is available
    placeholderData: (previousData) => previousData,
  });
}

// Custom hook to fetch featured products
export function useFeaturedProducts() {
  return useQuery<Product[], Error>({
    queryKey: productQueryKeys.featured(),
    queryFn: () => {
      console.log('Fetching featured products');
      return productApi.getFeaturedProducts();
    },
    placeholderData: (previousData) => previousData,
  });
}

// Custom hook to fetch all active categories
export function useActiveCategories() {
  return useQuery<Category[], Error>({
    queryKey: categoryQueryKeys.active(),
    queryFn: () => {
      console.log('Fetching active categories');
      return categoryApi.getActiveCategories();
    },
    placeholderData: (previousData) => previousData,
  });
}