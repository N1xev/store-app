import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

// Assuming Review type is defined in types/index.ts
interface Review {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  comment: string;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    avatar: string | null; // Assuming 'avatar' is the user image field
  };
}

interface PaginatedReviewsResponse {
  reviews: Review[];
  totalReviews: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface SubmitReviewData {
  rating: number;
  comment: string;
}

// Query keys for React Query
export const reviewQueryKeys = {
  all: ['reviews'] as const,
  lists: () => [...reviewQueryKeys.all, 'list'] as const,
  list: (productId: string, page: number = 1, limit: number = 10) => [...reviewQueryKeys.lists(), productId, page, limit] as const,
  detail: (reviewId: string) => [...reviewQueryKeys.all, reviewId] as const,
};

// Custom hook to fetch reviews for a product
export function useProductReviews(slug: string, page: number = 1, limit: number = 10) {
  return useQuery<PaginatedReviewsResponse, Error>({
    queryKey: reviewQueryKeys.list(slug, page, limit),
    queryFn: async () => {
      console.log(`Fetching reviews for product: ${slug}, page: ${page}, limit: ${limit}`);
      const response = await fetch(`/api/products/${slug}/reviews?page=${page}&limit=${limit}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to fetch reviews');
      }
      return response.json();
    },
    enabled: !!slug, // Only fetch if product slug is available
  });
}

// Custom hook for submitting a new review
export function useSubmitReview(slug: string) {
  const queryClient = useQueryClient();

  return useMutation<Review, Error, SubmitReviewData>({
    mutationFn: async (reviewData) => {
      console.log(`Submitting review for product: ${slug}`);
      const response = await fetch(`/api/products/${slug}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reviewData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to submit review');
      }
      return response.json();
    },
    onSuccess: () => {
      toast.success('Review submitted successfully!');
      // Invalidate product details query to refetch average rating and review count
      queryClient.invalidateQueries({ queryKey: ['products', 'detail', slug] });
      // Invalidate product reviews list query to refetch new review
      queryClient.invalidateQueries({ queryKey: reviewQueryKeys.lists() });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to submit review');
    },
  });
}

// Custom hook for updating a review
export function useUpdateReview(slug: string, reviewId: string) {
  const queryClient = useQueryClient();

  return useMutation<Review, Error, SubmitReviewData>({
    mutationFn: async (reviewData) => {
      console.log(`Updating review ${reviewId} for product: ${slug}`);
      const response = await fetch(`/api/products/${slug}/reviews/${reviewId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reviewData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to update review');
      }
      return response.json();
    },
    onSuccess: () => {
      toast.success('Review updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['products', 'detail', slug] });
      queryClient.invalidateQueries({ queryKey: reviewQueryKeys.lists() });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update review');
    },
  });
}

// Custom hook for deleting a review
export function useDeleteReview(slug: string, reviewId: string) {
  const queryClient = useQueryClient();

  return useMutation<void, Error>({
    mutationFn: async () => {
      console.log(`Deleting review ${reviewId} for product: ${slug}`);
      const response = await fetch(`/api/products/${slug}/reviews/${reviewId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to delete review');
      }
    },
    onSuccess: () => {
      toast.success('Review deleted successfully!');
      queryClient.invalidateQueries({ queryKey: ['products', 'detail', slug] });
      queryClient.invalidateQueries({ queryKey: reviewQueryKeys.lists() });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to delete review');
    },
  });
}