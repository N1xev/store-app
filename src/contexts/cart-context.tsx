'use client'

import { createContext, useContext, ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { toast } from 'sonner'
import { useCartQuery, useCartMutations } from '@/hooks/use-cart'
import { Cart } from '@/types'

interface CartContextType {
  cart: Cart | null
  loading: boolean
  addToCart: (productId: string, quantity?: number) => Promise<boolean>
  updateQuantity: (productId: string, quantity: number) => Promise<boolean>
  removeFromCart: (productId: string) => Promise<boolean>
  clearCart: () => Promise<boolean>
  refreshCart: () => Promise<void>
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export function CartProvider({ children }: { children: ReactNode }) {
  const { data: session } = useSession()
  const { data: cart, isLoading, refetch } = useCartQuery()
  const { addOrUpdateCartItem, removeCartItem, clearCart: clearCartMutation } = useCartMutations()

  const addToCart = async (productId: string, quantity = 1): Promise<boolean> => {
    try {
      await addOrUpdateCartItem.mutateAsync({ productId, quantity });
      return true;
    } catch (error) {
      console.error('Error adding to cart:', error);
      return false;
    }
  }

  const updateQuantity = async (productId: string, quantity: number): Promise<boolean> => {
    try {
      await addOrUpdateCartItem.mutateAsync({ productId, quantity });
      return true;
    } catch (error) {
      console.error('Error updating quantity:', error);
      return false;
    }
  }

  const removeFromCart = async (productId: string): Promise<boolean> => {
    try {
      await removeCartItem.mutateAsync(productId);
      return true;
    } catch (error) {
      console.error('Error removing from cart:', error);
      return false;
    }
  }

  const clearCart = async (): Promise<boolean> => {
    try {
      await clearCartMutation.mutateAsync();
      return true;
    } catch (error) {
      console.error('Error clearing cart:', error);
      return false;
    }
  }

  const refreshCart = async () => {
    await refetch();
  }

  const value: CartContextType = {
    cart: cart || null,
    loading: isLoading,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    refreshCart,
  }

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
