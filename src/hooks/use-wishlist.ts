import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { Product, Wishlist, WishlistItem } from '@/types';

// Query keys for React Query
export const wishlistQueryKeys = {
  all: ['wishlist'] as const,
  detail: () => [...wishlistQueryKeys.all, 'detail'] as const,
};

// Custom hook to fetch user's wishlist
export function useWishlistQuery() {
  const { data: session } = useSession();

  return useQuery<Wishlist, Error>({
    queryKey: wishlistQueryKeys.detail(),
    queryFn: async () => {
      console.log('Fetching wishlist data');
      const response = await fetch('/api/user/wishlist');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to fetch wishlist');
      }
      return response.json();
    },
    enabled: !!session?.user, // Only fetch wishlist if user is logged in
    staleTime: 5 * 60 * 1000, // Wishlist data is stale after 5 minutes
  });
}

// Custom hook for wishlist mutations (add/remove item)
export function useWishlistMutations() {
  const queryClient = useQueryClient();
  const { data: session } = useSession();

  const addWishlistItem = useMutation<any, Error, string, { previousWishlist: Wishlist | undefined }>({
    mutationFn: async (productId) => {
      console.log(`❤️ Adding product ${productId} to wishlist`);
      const response = await fetch('/api/user/wishlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ productId }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to add item to wishlist');
      }
      return response.json();
    },
    onMutate: async (productId) => {
      // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
      await queryClient.cancelQueries({ queryKey: wishlistQueryKeys.detail() });

      // Snapshot the previous value
      const previousWishlist = queryClient.getQueryData<Wishlist>(wishlistQueryKeys.detail());

      // Optimistically update to add the new item
      queryClient.setQueryData<Wishlist>(wishlistQueryKeys.detail(), (oldWishlist) => {
        if (!oldWishlist) return oldWishlist;
        
        // Check if item already exists
        if (oldWishlist.items.some(item => item.productId === productId)) {
          return oldWishlist;
        }

        // We don't have full product data here, so we'll add a minimal item
        // A refetch on success will fill in the details.
        const newItem: WishlistItem = {
            id: `optimistic-${productId}`, // Temporary ID
            wishlistId: oldWishlist.id, // This might not be available optimistically
            productId: productId,
            // Minimal product data - will be filled by refetch
            product: {
              id: productId, name: '', slug: '', description: '', price: 0, stock: 0, categoryId: '',
              createdAt: '', updatedAt: '', images: [], variants: [], reviews: [], cartItems: [],
              isActive: true, // Add isActive
              isFeatured: false, // Add isFeatured
              category: {id: '', name: '', slug: '', isActive: true, sortOrder: 0, createdAt: '', updatedAt: ''} // Minimal category data
            } as Product,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        return {
          ...oldWishlist,
          items: [...oldWishlist.items, newItem],
        };
      });

      return { previousWishlist };
    },
    onSuccess: () => {
      toast.success('Item added to wishlist!');
    },
    onError: (error, variables, context) => {
      toast.error(error.message || 'Failed to add item to wishlist');
      // Rollback to the previous cached value
      if (context?.previousWishlist) {
        queryClient.setQueryData<Wishlist>(wishlistQueryKeys.detail(), context.previousWishlist);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: wishlistQueryKeys.detail() }); // Ensure data is fresh
    },
  });

  const removeWishlistItem = useMutation<any, Error, string, { previousWishlist: Wishlist | undefined }>({
    mutationFn: async (productId) => {
      console.log(`💔 Removing product ${productId} from wishlist`);
      const response = await fetch(`/api/user/wishlist?productId=${productId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to remove item from wishlist');
      }
      return response.json();
    },
    onMutate: async (productId) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: wishlistQueryKeys.detail() });

      // Snapshot the previous value
      const previousWishlist = queryClient.getQueryData<Wishlist>(wishlistQueryKeys.detail());

      // Optimistically update to remove the item
      queryClient.setQueryData<Wishlist>(wishlistQueryKeys.detail(), (oldWishlist) => {
        if (!oldWishlist) return oldWishlist;
        return {
          ...oldWishlist,
          items: oldWishlist.items.filter(item => item.productId !== productId),
        };
      });

      return { previousWishlist };
    },
    onSuccess: () => {
      toast.success('Item removed from wishlist!');
    },
    onError: (error, variables, context) => {
      toast.error(error.message || 'Failed to remove item from wishlist');
      // Rollback to the previous cached value
      if (context?.previousWishlist) {
        queryClient.setQueryData<Wishlist>(wishlistQueryKeys.detail(), context.previousWishlist);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: wishlistQueryKeys.detail() }); // Ensure data is fresh
    },
  });

  return {
    addWishlistItem,
    removeWishlistItem,
  };
}