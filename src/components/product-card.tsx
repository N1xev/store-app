"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCart } from "@/contexts/cart-context";
import Image from "next/image";
import Link from "next/link";
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShoppingCart, Heart, RefreshCw, Star } from "lucide-react";
import { useWishlistQuery, useWishlistMutations } from "@/hooks/use-wishlist";
import { toast } from 'sonner';
import { Product } from "@/types";


interface ProductCardProps {
    product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
    const { data: session } = useSession();
    const router = useRouter();
    const { addToCart, loading: cartLoading } = useCart();
    const { data: wishlist } = useWishlistQuery();
    const { addWishlistItem, removeWishlistItem } = useWishlistMutations();

    const [addingToCart, setAddingToCart] = useState(false);
    // Determine initial wishlist status
    const isWishlisted = wishlist?.items.some(item => item.productId === product.id) || false;

    const primaryImage = product.images[0];
    const formattedPrice = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
    }).format(Number(product.price));

    // Check if product is on sale
    const isOnSale =
        product.comparePrice &&
        Number(product.comparePrice) > Number(product.price);
    const formattedComparePrice = product.comparePrice
        ? new Intl.NumberFormat("en-US", {
              style: "currency",
              currency: "USD",
          }).format(Number(product.comparePrice))
        : null;

    // Calculate discount percentage
    const discountPercentage = isOnSale
        ? Math.round(
              ((Number(product.comparePrice) - Number(product.price)) /
                  Number(product.comparePrice)) *
                  100
          )
        : 0;

    const handleAddToCart = async () => {
        // Check if user is logged in
        if (!session) {
            router.push(
                "/login?callbackUrl=" +
                    encodeURIComponent(window.location.pathname)
            );
            return;
        }

        setAddingToCart(true);
        try {
            await addToCart(product.id, 1);
        } finally {
            setAddingToCart(false);
        }
    };

    const handleWishlistToggle = async () => {
        if (!session) {
            router.push(
                "/login?callbackUrl=" +
                    encodeURIComponent(window.location.pathname)
            );
            return;
        }

        if (isWishlisted) {
            removeWishlistItem.mutate(product.id);
        } else {
            addWishlistItem.mutate(product.id);
        }
    };

    return (
        <Card className="group overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 border-2 hover:border-primary/20 m-0 p-0">
            <div
                className="relative w-full h-48 overflow-hidden m-0 p-0"
                style={{ margin: 0, padding: 0 }}>
                {primaryImage ? (
                    <Image
                        src={primaryImage.url}
                        alt={primaryImage.alt || product.name}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105 absolute inset-0 m-0 p-0"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-muted">
                        <span className="text-muted-foreground text-sm">
                            No Image
                        </span>
                    </div>
                )}

                {/* Badges */}
                <div className="absolute top-3 left-3 flex flex-col gap-2">
                    {product.stock === 0 && (
                        <div className="bg-destructive text-destructive-foreground px-3 py-1.5 text-xs rounded-md font-medium shadow-sm">
                            Out of Stock
                        </div>
                    )}
                    {isOnSale && (
                        <div className="bg-green-700/55 backdrop-blur-2xl border border-green-600/80 text-white px-2 py-1 text-xs rounded-md font-medium shadow-sm">
                            -{discountPercentage}% OFF
                        </div>
                    )}
                    {product.isFeatured && (
                        <div className="bg-primary/55 backdrop-blur-lg border border-primary/80 text-primary-foreground px-2 py-1 text-xs rounded-md font-medium shadow-sm">
                            Featured
                        </div>
                    )}
                </div>

                {/* Wishlist icon */}
                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-all duration-300">
                    <Button
                        size="icon"
                        variant="secondary"
                        className={`w-9 h-9 rounded-full shadow-md ${
                            isWishlisted
                                ? "bg-red-500 hover:bg-red-600 text-white border-red-500"
                                : "bg-background/90 hover:bg-background text-muted-foreground hover:text-red-500 border-border"
                        }`}
                        onClick={handleWishlistToggle}
                        disabled={addWishlistItem.isPending || removeWishlistItem.isPending}
                        >
                        {addWishlistItem.isPending || removeWishlistItem.isPending ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                            <Heart className="h-4 w-4" />
                        )}
                    </Button>
                </div>
            </div>

            <CardContent className="p-4 space-y-3">
                <div className="space-y-2">
                    <CardTitle className="text-lg line-clamp-2 group-hover:text-primary transition-colors">
                        <Link
                            href={`/product/${product.slug}`}
                            className="hover:underline">
                            {product.name}
                        </Link>
                    </CardTitle>
                    <CardDescription className="line-clamp-2 text-sm">
                        {product.description}
                    </CardDescription>
                </div>

                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                                <span className="text-xl font-bold text-primary">
                                    {formattedPrice}
                                </span>
                                {isOnSale && formattedComparePrice && (
                                    <span className="text-sm text-muted-foreground line-through">
                                        {formattedComparePrice}
                                    </span>
                                )}
                            </div>
                            {isOnSale && (
                                <span className="text-xs text-green-600 font-medium">
                                    Save {discountPercentage}%
                                </span>
                            )}
                        </div>
                        <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-md">
                            {product.category?.name || "Uncategorized"}
                        </span>
                    </div>

                    {product.averageRating && (
                        <div className="flex items-center gap-2">
                            <div className="flex">
                                {Array.from({ length: 5 }, (_, i) => (
                                    <Star
                                        key={i}
                                        className={`h-4 w-4 ${
                                            i <
                                            Math.floor(product.averageRating!)
                                                ? "text-yellow-400 fill-current"
                                                : "text-muted-foreground/30"
                                        }`}
                                    />
                                ))}
                            </div>
                            <span className="text-xs text-muted-foreground">
                                ({product.reviewCount || 0})
                            </span>
                        </div>
                    )}
                </div>
            </CardContent>

            <div className="p-4 pt-0">
                <Button
                    className="w-full h-10"
                    disabled={product.stock === 0 || addingToCart || cartLoading}
                    onClick={handleAddToCart}>
                    {addingToCart ? (
                        <>
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            Adding to Cart...
                        </>
                    ) : product.stock === 0 ? (
                        "Out of Stock"
                    ) : (
                        <>
                            <ShoppingCart className="h-4 w-4 mr-2" />
                            Add to Cart
                        </>
                    )}
                </Button>
            </div>
        </Card>
    );
}
