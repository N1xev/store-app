"use client";

import { Product } from "@/types";
import { ProductCard } from "./product-card";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious,
} from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";

interface ProductCarouselProps {
    products: Product[];
    loading?: boolean;
    title?: string;
    subtitle?: string;
    onRetry?: () => void;
    error?: string | null;
}

export function ProductCarousel({
    products,
    loading = false,
    title = "Discover More",
    subtitle = "Explore our handpicked selection of unique pieces that complement your style",
    onRetry,
    error,
}: ProductCarouselProps) {
    if (loading) {
        return (
            <section className="py-16 bg-muted/50">
                <div className="container mx-auto px-4">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
                            {title}
                        </h2>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                            {subtitle}
                        </p>
                    </div>

                    {/* Loading skeleton */}
                    <div
                        className="relative m-0 p-0"
                        style={{ margin: 0, padding: 0 }}>
                        <div
                            className="flex gap-6 overflow-hidden m-0 p-0"
                            style={{ margin: 0, padding: 0 }}>
                            {Array.from({ length: 5 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="shrink-0 w-80 animate-pulse border shadow-md rounded-lg overflow-hidden m-0 p-0"
                                    style={{ margin: 0, padding: 0 }}>
                                    <div
                                        className="w-full h-48 bg-muted relative m-0 p-0"
                                        style={{ margin: 0, padding: 0 }}>
                                        {/* Badge placeholders */}
                                        <div className="absolute top-2 left-2 flex flex-col gap-1">
                                            <div className="h-5 bg-muted/60 rounded w-16"></div>
                                            <div className="h-5 bg-muted/60 rounded w-12"></div>
                                        </div>
                                        {/* Wishlist icon placeholder */}
                                        <div className="absolute top-2 right-2">
                                            <div className="w-6 h-6 bg-muted/60 rounded-full"></div>
                                        </div>
                                    </div>
                                    <div className="p-4 space-y-3">
                                        <div className="space-y-2">
                                            <div className="h-4 bg-muted rounded w-3/4"></div>
                                            <div className="h-3 bg-muted rounded w-full"></div>
                                            <div className="h-3 bg-muted rounded w-2/3"></div>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div className="space-y-1">
                                                <div className="h-5 bg-muted rounded w-16"></div>
                                                <div className="flex gap-1">
                                                    <div className="w-2 h-2 bg-muted rounded-full"></div>
                                                    <div className="w-2 h-2 bg-muted rounded-full"></div>
                                                    <div className="w-2 h-2 bg-muted rounded-full"></div>
                                                    <div className="w-2 h-2 bg-muted rounded-full"></div>
                                                    <div className="w-2 h-2 bg-muted rounded-full"></div>
                                                </div>
                                            </div>
                                            <div className="h-5 bg-muted rounded w-14"></div>
                                        </div>
                                        <div className="h-9 bg-muted rounded w-full"></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    if (error) {
        return (
            <section className="py-16 bg-muted/50">
                <div className="container mx-auto px-4">
                    <div className="text-center">
                        <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
                            {title}
                        </h2>
                        <p className="text-destructive mb-4">{error}</p>
                        {onRetry && (
                            <Button onClick={onRetry} variant="outline">
                                <RefreshCw className="h-4 w-4 mr-2" />
                                Try Again
                            </Button>
                        )}
                    </div>
                </div>
            </section>
        );
    }

    if (products.length === 0) {
        return null; // Don't show section if no products
    }

    return (
            <div className="container mx-auto px-4">
            

                <div
                    className="relative m-0 p-0"
                    style={{ margin: 0, padding: 0 }}>
                    <Carousel
                        opts={{
                            align: "start",
                            loop: products.length > 4,
                        }}
                        plugins={[
                            Autoplay({
                                delay: 3000,
                                stopOnInteraction: true,
                                stopOnMouseEnter: true,
                            }),
                        ]}
                        className="w-full">
                        <CarouselContent
                            className="-ml-2 md:-ml-4">
                            {products.map((product) => (
                                <CarouselItem
                                    key={product.id}
                                    className="pl-2 md:pl-4 basis-1/1 md:basis-1/3 lg:basis-1/4 xl:basis-1/5">
                                    <div
                                        className="p-1">
                                        <ProductCard product={product} />
                                    </div>
                                </CarouselItem>
                            ))}
                        </CarouselContent>
                        <div className="hidden md:block">
                            <CarouselPrevious className="-left-12 bg-background/90 hover:bg-background border shadow-lg" />
                            <CarouselNext className="-right-12 bg-background/90 hover:bg-background border shadow-lg" />
                        </div>
                    </Carousel>
                </div>
            </div>
    );
}
