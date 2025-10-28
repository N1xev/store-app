import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { Cart } from '@/types'; 


// Query keys for React Query
export const cartQueryKeys = {
  all: ['cart'] as const,
  detail: () => [...cartQueryKeys.all, 'detail'] as const,
};

// Custom hook to fetch user's cart
export function useCartQuery() {
  const { data: session } = useSession();

  return useQuery<Cart, Error>({
    queryKey: cartQueryKeys.detail(),
    queryFn: async () => {
      const response = await fetch('/api/cart');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to fetch cart');
      }
      const data = await response.json();
      return data.cart;
    },
    enabled: !!session?.user, // Only fetch cart if user is logged in
    staleTime: 2 * 60 * 1000, // Cart data is stale after 2 minutes
  });
}

// Custom hook for cart mutations (add, update, remove, clear)
export function useCartMutations() {
  const queryClient = useQueryClient();
  const { data: session } = useSession();

  const addOrUpdateCartItem = useMutation<Cart, Error, { productId: string; quantity: number }, { previousCart: Cart | undefined; operationType: 'add' | 'update' }>({
    mutationFn: async ({ productId, quantity }) => {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ productId, quantity }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to add/update cart item');
      }
      const data = await response.json();
      return data.cart;
    },
    onMutate: async (newItem) => {
      // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
      await queryClient.cancelQueries({ queryKey: cartQueryKeys.detail() });

      // Snapshot the previous value
      const previousCart = queryClient.getQueryData<Cart>(cartQueryKeys.detail());

      let operationType: 'add' | 'update' = 'add'; // Initialize operationType

      // Optimistically update to the new value
      queryClient.setQueryData<Cart>(cartQueryKeys.detail(), (oldCart) => {
        if (!oldCart) {
          return oldCart;
        }

        const existingItemIndex = oldCart.items.findIndex(item => item.product.id === newItem.productId);

        if (existingItemIndex > -1) {
          // Update existing item quantity
          operationType = 'update';
          const updatedItems = oldCart.items.map((item, index) =>
            index === existingItemIndex ? { ...item, quantity: newItem.quantity } : item
          );
          const newSubtotal = updatedItems.reduce(
            (sum, item) => sum + item.quantity * Number(item.product.price),
            0
          );
          return { ...oldCart, items: updatedItems, itemCount: updatedItems.reduce((sum, item) => sum + item.quantity, 0), subtotal: newSubtotal };
        } else {
          // Add new placeholder item
          operationType = 'add';
          const placeholderProduct = {
            id: newItem.productId,
            name: 'Loading...',
            price: 0, // Placeholder price, will be reconciled on success
            images: [],
            slug: 'loading',
            description: 'Loading...',
            category: {id: 'loading', name: 'Loading...', slug: 'loading', isActive: true, sortOrder: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()},
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            stock: 0, // Added missing property
            isActive: true, // Added missing property
            isFeatured: false, // Added missing property
            categoryId: 'loading', // Added missing property
            variants: [], // Added missing property
          };
          const newItemToAdd = {
            id: `optimistic-${newItem.productId}`, // Unique ID for optimistic item
            product: placeholderProduct,
            quantity: newItem.quantity,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          const updatedItems = [...oldCart.items, newItemToAdd];
          const newSubtotal = updatedItems.reduce(
            (sum, item) => sum + item.quantity * Number(item.product.price),
            0
          );

          return {
            ...oldCart,
            items: updatedItems,
            itemCount: oldCart.itemCount + newItem.quantity,
            subtotal: newSubtotal,
          };
        }
      });

      return { previousCart, operationType };
    },
    onSuccess: (newCart, variables, context) => {
      // No need to set query data here, optimistic update is already done
      if (context?.operationType === 'add') {
        toast.success('Item added to cart!');
      } else {
        toast.success('Item quantity updated!');
      }
    },
    onError: (error, variables, context) => {
      if (error.message.includes('Insufficient stock')) {
        toast.error(error.message);
      } else {
        toast.error(error.message || `Failed to ${context?.operationType === 'add' ? 'add' : 'update'} cart item`);
      }
      if (context?.previousCart) {
        queryClient.setQueryData<Cart>(cartQueryKeys.detail(), context.previousCart);
      }
    },
    onSettled: (data, error) => {
      if (error) {
        queryClient.invalidateQueries({ queryKey: cartQueryKeys.detail() });
      }
    },
  });

  const removeCartItem = useMutation<Cart, Error, string, { previousCart: Cart | undefined }>({
    mutationFn: async (productId) => {
      const response = await fetch(`/api/cart?productId=${productId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to remove cart item');
      }
      const data = await response.json();
      return data.cart;
    },
    onMutate: async (productId) => {
      await queryClient.cancelQueries({ queryKey: cartQueryKeys.detail() });
      const previousCart = queryClient.getQueryData<Cart>(cartQueryKeys.detail());

      queryClient.setQueryData<Cart>(cartQueryKeys.detail(), (oldCart) => {
        if (!oldCart) return previousCart;

        const updatedItems = oldCart.items.filter(item => item.product.id !== productId);

        const newSubtotal = updatedItems.reduce(
          (sum, item) => sum + item.quantity * Number(item.product.price),
          0
        );
        const newItemCount = updatedItems.reduce(
          (sum, item) => sum + item.quantity,
          0
        );

        return {
          ...oldCart,
          items: updatedItems,
          subtotal: newSubtotal,
          itemCount: newItemCount,
        };
      });
      return { previousCart };
    },
    onSuccess: () => {
      toast.success('Item removed from cart!');
    },
    onError: (error, variables, context?: { previousCart: Cart | undefined }) => {
      toast.error(error.message || 'Failed to remove item from cart');
      if (context?.previousCart) {
        queryClient.setQueryData<Cart>(cartQueryKeys.detail(), context.previousCart);
      }
    },
    onSettled: (data, error) => {
      if (error) {
        queryClient.invalidateQueries({ queryKey: cartQueryKeys.detail() });
      }
    },
  });

  const clearCart = useMutation<Cart, Error, void, { previousCart: Cart | undefined }>({
    mutationFn: async () => {
      const response = await fetch('/api/cart?clearAll=true', {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to clear cart');
      }
      const data = await response.json();
      return data.cart;
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: cartQueryKeys.detail() });
      const previousCart = queryClient.getQueryData<Cart>(cartQueryKeys.detail());

      queryClient.setQueryData<Cart>(cartQueryKeys.detail(), (oldCart) => {
        if (!oldCart) return previousCart;
        return {
          ...oldCart,
          items: [],
          subtotal: 0,
          itemCount: 0,
        };
      });
      return { previousCart };
    },
    onSuccess: () => {
      toast.success('Cart cleared successfully!');
    },
    onSettled: (data, error) => {
      if (error) {
        queryClient.invalidateQueries({ queryKey: cartQueryKeys.detail() });
      }
    },
    onError: (error, variables, context?: { previousCart: Cart | undefined }) => {
      toast.error(error.message || 'Failed to clear cart');
      if (context?.previousCart) {
        queryClient.setQueryData<Cart>(cartQueryKeys.detail(), context.previousCart);
      }
    },
  });

  return {
    addOrUpdateCartItem,
    removeCartItem,
    clearCart,
  };
}