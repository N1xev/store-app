"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ProductGrid } from "@/components/product-grid";
import { ProductCarousel } from "@/components/product-carousel";
import { ProductCard } from "@/components/product-card";
import { Testimonials } from "@/components/testimonials";
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious,
} from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { Product, Category } from "@/types";
import { productApi, categoryApi, ApiError } from "@/lib/api";
import {
    ArrowRight,
    ShoppingBag,
    Star,
    TrendingUp,
    Sparkles,
    RefreshCw,
} from "lucide-react";

export default function HomePage() {
    const router = useRouter();
    const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
    const [randomProducts, setRandomProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [randomLoading, setRandomLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [randomError, setRandomError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                setError(null);

                const [featuredData, categoriesData] = await Promise.all([
                    productApi.getFeaturedProducts(),
                    categoryApi.getActiveCategories(),
                ]);

                setFeaturedProducts(featuredData.slice(0, 4)); // Show max 4 featured products
            } catch (err) {
                console.error("Error loading homepage data:", err);
                setError(
                    err instanceof ApiError
                        ? err.message
                        : "Failed to load data"
                );
            } finally {
                setLoading(false);
            }
        };

        loadData();
        loadRandomProducts();
    }, []);

    const loadRandomProducts = async () => {
        try {
            setRandomLoading(true);
            setRandomError(null);

            const randomData = await productApi.getRandomProducts(12); // Get 12 random products for better variety
            setRandomProducts(randomData);
        } catch (err) {
            console.error("Error loading random products:", err);
            setRandomError(
                err instanceof ApiError
                    ? err.message
                    : "Failed to load products"
            );
        } finally {
            setRandomLoading(false);
        }
    };

    const handleSearch = () => {
        if (searchTerm.trim()) {
            router.push(
                `/shop?search=${encodeURIComponent(searchTerm.trim())}`
            );
        } else {
            router.push("/shop");
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            handleSearch();
        }
    };

    return (
        <div className="min-h-screen">
            {/* Hero Section with Featured Products */}
            <section className="py-16 bg-linear-to-br from-primary/10 via-background to-secondary/10">
                <div className="container mx-auto px-4">
                    <div className="text-center mb-12">
                        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-4">
                            <Sparkles className="h-4 w-4" />
                            Limited Time: 20% Off New Arrivals!
                        </div>
                        <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
                            Discover Your Perfect Style
                        </h1>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
                            Explore our curated collection of premium fashion
                            pieces designed to make you look and feel your best.
                        </p>
                        {/* Search Bar */}
                        <div className="max-w-md mx-auto mb-8">
                            <div className="relative">
                                <Input
                                    type="text"
                                    placeholder="Search for products..."
                                    className="pr-24"
                                    value={searchTerm}
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                    onKeyPress={handleKeyPress}
                                />
                                <Button
                                    size="sm"
                                    className="absolute right-1 top-1/2 -translate-y-1/2 px-3  h-7 text-xs"
                                    onClick={handleSearch}>
                                    Search
                                </Button>
                            </div>
                        </div>
                    </div>

                    {error ? (
                        <div className="text-center py-12">
                            <p className="text-destructive mb-4">{error}</p>
                            <Button onClick={() => window.location.reload()}>
                                Try Again
                            </Button>
                        </div>
                    ) : (
                        <>
                            <ProductGrid
                                products={featuredProducts}
                                loading={loading}
                            />
                            <div className="text-center mt-12">
                                <Button size="lg" asChild>
                                    <Link href="/shop?featured=true">
                                        View Featured Products
                                        <ArrowRight className="h-5 w-5 ml-2" />
                                    </Link>
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </section>

            {/* Random Products Carousel */}
            <section className="py-16 bg-muted/50">
                <div className="container mx-auto px-4">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
                            Discover More
                        </h2>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                            Explore our handpicked selection of unique pieces
                            that complement your style
                        </p>
                    </div>

                    {randomError ? (
                        <div className="text-center py-12">
                            <p className="text-destructive mb-4">
                                {randomError}
                            </p>
                            <Button
                                onClick={loadRandomProducts}
                                variant="outline">
                                <RefreshCw className="h-4 w-4 mr-2" />
                                Try Again
                            </Button>
                        </div>
                    ) : (
                        <>
                            <div className="relative">
                                {/* Left Gradient Overlay */}
                                <div className="absolute left-0 top-0 bottom-0 w-16  z-10 pointer-events-none"></div>

                                {/* Right Gradient Overlay */}
                                <div className="absolute right-0 top-0 bottom-0 w-16 z-10 pointer-events-none"></div>

                                <Carousel
                                    opts={{
                                        align: "start",
                                        loop: randomProducts.length > 4,
                                    }}
                                    plugins={[
                                        Autoplay({
                                            delay: 4000,
                                            stopOnInteraction: true,
                                            stopOnMouseEnter: true,
                                        }),
                                    ]}
                                    className="w-full">
                                    <CarouselContent className="-ml-2 md:-ml-4">
                                        {randomProducts.map((product) => (
                                            <CarouselItem
                                                key={product.id}
                                                className="pl-2 md:pl-4 basis-1/2 md:basis-1/3 lg:basis-1/4 xl:basis-1/5">
                                                <div className="p-1">
                                                    <ProductCard
                                                        product={product}
                                                    />
                                                </div>
                                            </CarouselItem>
                                        ))}
                                    </CarouselContent>
                                    <CarouselPrevious className="-left-12 bg-background/90 hover:bg-background border shadow-lg" />
                                    <CarouselNext className="-right-12 bg-background/90 hover:bg-background border shadow-lg" />
                                </Carousel>
                            </div>

                            <div className="text-center mt-12">
                                <Button size="lg" asChild>
                                    <Link href="/shop">
                                        View All Products
                                        <ArrowRight className="h-5 w-5 ml-2" />
                                    </Link>
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </section>

            {/* Testimonials Section */}
            <Testimonials />
        </div>
    );
}
