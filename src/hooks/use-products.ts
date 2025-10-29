import { useQuery } from '@tanstack/react-query';
import { productApi, categoryApi } from '@/lib/api';
import { Product, Category, PaginatedResponse } from '@/types';
import { ReadonlyURLSearchParams } from 'next/navigation';

// Query keys for React Query
export const productQueryKeys = {
  all: ['products'] as const,
  lists: () => [...productQueryKeys.all, 'list'] as const,
  list: (params: string) => [...productQueryKeys.lists(), params] as const,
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
export function useProducts(searchParams: ReadonlyURLSearchParams) {
  return useQuery<PaginatedResponse<Product>, Error>({
    queryKey: productQueryKeys.list(searchParams.toString()),
    queryFn: () => {
      const params = new URLSearchParams(searchParams.toString());
      console.log('Fetching filtered products with params:', params.toString());

      // Construct a filters object from searchParams
      const filters: { [key: string]: any } = {
        category: params.get('category') || undefined,
        search: params.get('search') || undefined,
        minPrice: params.get('minPrice') || undefined,
        maxPrice: params.get('maxPrice') || undefined,
        minRating: params.get('minRating') || undefined,
        maxRating: params.get('maxRating') || undefined,
        sort: params.get('sort') || undefined,
        isFeatured: params.get('featured') === 'true' ? true : undefined,
      };
      console.log('Filters object being sent to API:', filters);
      
      const page = Number(params.get('page') || '1');
      const pageSize = Number(params.get('pageSize') || '15');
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