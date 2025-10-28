"use client";

import {useCallback, useEffect, useState} from "react";
import {useSession} from "next-auth/react";
import {useRouter} from "next/navigation";
import {useCart} from "@/contexts/cart-context";
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Badge} from "@/components/ui/badge";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {ArrowRight, Minus, Plus, ShoppingBag, Trash2,} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {toast} from 'sonner';

// Force dynamic rendering
export const dynamic = "force-dynamic";

export default function CartPage() {
    const {data: session, status} = useSession();
    const router = useRouter();
    const {cart, loading, updateQuantity, removeFromCart, clearCart} =
        useCart();
    const [isConfirmClearCartOpen, setIsConfirmClearCartOpen] = useState(false);

    // Redirect to login if not authenticated
    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login?callbackUrl=/cart");
        }
    }, [status, router]);

    const handleUpdateQuantity = useCallback(
        async (productId: string, newQuantity: number) => {
            if (!cart || !cart.items || newQuantity < 1) return;

            const currentItem = cart.items.find(item => item.product.id === productId);
            if (!currentItem) {
                toast.error('Product not found in cart.');
                return;
            }
            if (newQuantity > currentItem.product.stock) {
                toast.error(`Insufficient stock for ${currentItem.product.name}. Available: ${currentItem.product.stock}`);
                return;
            }

            try {
                await updateQuantity(productId, newQuantity);
                toast.success('Cart quantity updated!');
            } catch (error) {
                console.error("Error updating cart:", error);
                // The onError in use-cart.ts will handle the toast and rollback
            }
        },
        [updateQuantity, cart]
    );

    const handleRemoveItem = useCallback(
        async (productId: string) => {
            if (!cart) return;
            try {
                await removeFromCart(productId);
                toast.success('Item removed from cart!');
            } catch (error) {
                console.error("Error removing item:", error);
                // The onError in use-cart.ts will handle the toast and rollback
            }
        },
        [removeFromCart, cart]
    );

    const handleClearCart = useCallback(() => {
        setIsConfirmClearCartOpen(true);
    }, []);

    const confirmClearCart = useCallback(async () => {
        if (!cart) return;

        try {
            await clearCart();
            toast.success('Cart cleared successfully!');
            setIsConfirmClearCartOpen(false);
        } catch (error) {
            console.error("Error clearing cart:", error);
            toast.error('Failed to clear cart. Please try again.');
        }
    }, [clearCart, cart]);

    // Calculate real-time totals based on cart data from context
    const calculateTotals = useCallback(() => {
        const subtotal = cart?.items?.reduce(
            (sum, item) => sum + item.product.price * item.quantity,
            0
        ) || 0;
        const itemCount = cart?.items?.reduce(
            (count, item) => count + item.quantity,
            0
        ) || 0;
        return {subtotal, itemCount};
    }, [cart?.items]);

    const {subtotal, itemCount} = calculateTotals();


    if (!session) {
        return null;
    }

    // Empty cart state
    if (!cart || cart.items.length === 0) {
        return (
            <div className="w-full px-6 py-8">
                <div className="text-center py-20">
                    <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6">
                        <ShoppingBag className="h-12 w-12 text-muted-foreground"/>
                    </div>
                    <h1 className="text-3xl font-bold text-foreground mb-3">
                        Your cart is empty
                    </h1>
                    <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                        Looks like you haven't added anything to your cart yet.
                        Start exploring our amazing products!
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <Link href="/shop">
                            <Button size="lg" className="w-full sm:w-auto">
                                Start Shopping
                                <ArrowRight className="ml-2 h-4 w-4"/>
                            </Button>
                        </Link>
                        <Link href="/categories">
                            <Button
                                variant="outline"
                                size="lg"
                                className="w-full sm:w-auto">
                                Browse Categories
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full px-6 py-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">
                        Shopping Cart
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Review and manage your items
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Badge
                        variant="secondary"
                        className="self-start sm:self-center">
                        {itemCount} {itemCount === 1 ? "item" : "items"}
                    </Badge>
                    {loading && (
                        <Badge variant="outline" className="text-xs">
                            Updating...
                        </Badge>
                    )}
                </div>
            </div>

            {/* Cart Grid */}
            <div className="grid gap-8 lg:grid-cols-3 max-w-7xl mx-auto bg-muted/5 rounded-lg p-6">
                {/* Cart Items */}
                <div className="lg:col-span-2">
                    <Card className="shadow-lg bg-background">
                        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6">
                            <CardTitle className="text-xl text-foreground">
                                Items in your cart
                            </CardTitle>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleClearCart}
                                disabled={loading}
                                className="self-start sm:self-center">
                                Clear Cart
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {cart.items.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 border border-border rounded-lg shadow-sm hover:shadow-md transition-shadow bg-background">
                                    {/* Product Image */}
                                    <div className="relative w-full h-48 sm:w-20 sm:h-20 shrink-0 mx-auto sm:mx-0">
                                        {item.product.images[0] ? (
                                            <Image
                                                src={item.product.images[0].url}
                                                alt={
                                                    item.product.images[0]
                                                        ?.alt ?? "Product image"
                                                }
                                                fill
                                                className="object-cover rounded-lg"
                                            />
                                        ) : (
                                            <div
                                                className="w-full h-full bg-muted rounded-lg flex items-center justify-center">
                                                <ShoppingBag className="h-8 w-8 text-muted-foreground"/>
                                            </div>
                                        )}
                                    </div>

                                    {/* Product Details */}
                                    <div className="flex-1 text-center sm:text-left">
                                        <Link
                                            href={`/product/${item.product.slug}`}>
                                            <h3 className="font-semibold text-lg text-foreground hover:text-primary transition-colors truncate">
                                                {item.product.name}
                                            </h3>
                                        </Link>
                                        <p className="text-sm text-muted-foreground mb-2">
                                            {item.product.category.name}
                                        </p>
                                        <div className="flex items-center justify-center sm:justify-start space-x-2">
                                            <span className="font-bold text-lg text-primary">
                                                {Number(item.product?.price ?? 0).toFixed(2)}
                                            </span>
                                            {item.product.comparePrice &&
                                                Number(item.product.comparePrice) > Number(item.product.price) && (
                                                    <span className="text-sm text-muted-foreground line-through">
      ${Number(item.product.comparePrice).toFixed(2)}
    </span>
                                                )}
                                        </div>
                                    </div>

                                    {/* Quantity Controls */}
                                    <div className="flex items-center justify-center sm:justify-start space-x-3">
                                        <Button
                                            variant="outline"
                                            size="lg"
                                            onClick={() =>
                                                handleUpdateQuantity(
                                                    item.product.id,
                                                    item.quantity - 1
                                                )
                                            }
                                            disabled={loading || item.quantity <= 1}
                                            className={`h-10 w-10 p-0 ${loading ? 'opacity-50' : ''}`}>
                                            <Minus className="h-4 w-4"/>
                                        </Button>
                                        <div className="relative">
                                            <Input
                                                type="number"
                                                value={item.quantity}
                                                onChange={(e) => {
                                                    const newQuantity =
                                                        parseInt(
                                                            e.target.value
                                                        ) || 1;
                                                    if (
                                                        newQuantity > 0 &&
                                                        newQuantity <=
                                                        item.product.stock
                                                    ) {
                                                        handleUpdateQuantity(
                                                            item.product.id,
                                                            newQuantity
                                                        );
                                                    }
                                                }}
                                                className={`w-20 text-center h-10 ${loading ? 'opacity-50' : ''}`}
                                                min="1"
                                                max={item.product.stock}
                                                disabled={loading}
                                            />
                                        </div>
                                        <Button
                                            variant="outline"
                                            size="lg"
                                            onClick={() =>
                                                handleUpdateQuantity(
                                                    item.product.id,
                                                    item.quantity + 1
                                                )
                                            }
                                            disabled={loading || item.quantity >= item.product.stock}
                                            className={`h-10 w-10 p-0 ${loading ? 'opacity-50' : ''}`}>
                                            <Plus className="h-4 w-4"/>
                                        </Button>
                                    </div>

                                    {/* Item Total and Remove */}
                                    <div
                                        className="flex flex-col sm:flex-row items-center justify-between sm:justify-end gap-2">
                                        <div className="flex flex-col items-end">
                                            <p className="font-bold text-xl text-primary">
                                                $
                                                {(
                                                    item.product.price *
                                                    item.quantity
                                                ).toFixed(2)}
                                            </p>
                                            {loading && (
                                                <p className="text-xs text-muted-foreground">
                                                    Updating...
                                                </p>
                                            )}
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                handleRemoveItem(
                                                    item.product.id
                                                )
                                            }
                                            disabled={loading}
                                            className="text-destructive hover:text-destructive hover:bg-destructive/10">
                                            <Trash2 className="h-4 w-4 mr-1"/>
                                            Remove
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>

                {/* Order Summary */}
                <div className="lg:sticky lg:top-4">
                    <Card className="shadow-lg bg-background">
                        <CardHeader className="pb-4">
                            <CardTitle className="text-xl text-foreground">
                                Order Summary
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex justify-between items-center py-2">
                                <span className="text-muted-foreground">
                                    Subtotal ({itemCount} items)
                                </span>
                                <span className="font-medium">
                                    ${subtotal.toFixed(2)}
                                </span>
                            </div>
                            <div className="flex justify-between items-center py-2">
                                <span className="text-muted-foreground">
                                    Shipping
                                </span>
                                <span className="text-muted-foreground">
                                    Calculated at checkout
                                </span>
                            </div>
                            <div className="flex justify-between items-center py-2">
                                <span className="text-muted-foreground">
                                    Tax
                                </span>
                                <span className="text-muted-foreground">
                                    Calculated at checkout
                                </span>
                            </div>
                            <hr className="my-4 border-border"/>
                            <div className="flex justify-between items-center py-2 text-lg font-bold">
                                <span className="text-foreground">Total</span>
                                <span className="text-primary">
                                    ${subtotal.toFixed(2)}
                                </span>
                            </div>
                            <div className="space-y-3 pt-4">
                                <Link href="/checkout" className="w-full">
                                    <Button className="w-full" size="lg">
                                        Proceed to Checkout
                                        <ArrowRight className="ml-2 h-4 w-4"/>
                                    </Button>
                                </Link>
                                <Link href="/shop" className="w-full">
                                    <Button
                                        variant="outline"
                                        className="w-full">
                                        Continue Shopping
                                    </Button>
                                </Link>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Clear Cart Confirmation Dialog */}
            <Dialog open={isConfirmClearCartOpen} onOpenChange={setIsConfirmClearCartOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Confirm Clear Cart</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to clear your cart? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" onClick={() => setIsConfirmClearCartOpen(false)}>
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button variant="destructive" onClick={confirmClearCart}>
                            Clear
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
