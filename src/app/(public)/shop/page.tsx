"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Product, Category, ProductFilters, PaginatedResponse } from "@/types/index";
import { ProductGrid } from "@/components/product-grid";
import { ProductCard } from "@/components/product-card";
import {
    ProductFiltersComponent,
    MobileSearchBar,
} from "@/components/product-filters";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    Drawer,
    DrawerContent,
    DrawerHeader,
    DrawerTitle,
    DrawerClose,
} from "@/components/ui/drawer";
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
    PaginationEllipsis,
} from "@/components/ui/pagination";
import { AlertCircle, RefreshCw, Filter, X } from "lucide-react";
import { useProducts, useFeaturedProducts, useActiveCategories } from "@/hooks/use-products";
import { useQueryClient } from "@tanstack/react-query";

function ShopContent() {
    const searchParams = useSearchParams();
    const [filters, setFilters] = useState<ProductFilters>({});
    const [showMobileFilters, setShowMobileFilters] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [productsPerPage] = useState(15); // Default page size
    const queryClient = useQueryClient();

    // Initialize filters from URL parameters
    useEffect(() => {
        const initialFilters: ProductFilters = {};

        const category = searchParams.get("category");
        const search = searchParams.get("search");
        const minPrice = searchParams.get("minPrice");
        const maxPrice = searchParams.get("maxPrice");
        const minRating = searchParams.get("minRating");
        const maxRating = searchParams.get("maxRating");
        const sortBy = searchParams.get("sortBy");
        const sortOrder = searchParams.get("sortOrder");
        const featured = searchParams.get("featured");

        if (category) initialFilters.category = category;
        if (search) initialFilters.search = search;
        if (minPrice) initialFilters.minPrice = Number(minPrice);
        if (maxPrice) initialFilters.maxPrice = Number(maxPrice);
        if (minRating) initialFilters.minRating = Number(minRating);
        if (maxRating) initialFilters.maxRating = Number(maxRating);
        if (sortBy)
            initialFilters.sortBy = sortBy as
                | "name"
                | "price"
                | "createdAt"
                | "rating";
        if (sortOrder) initialFilters.sortOrder = sortOrder as "asc" | "desc";

        // Handle featured products logic
        if (featured === "true") {
            initialFilters.isFeatured = true;
        } else if (featured === "false") {
            initialFilters.isFeatured = false;
        }

        setFilters(initialFilters);
    }, [searchParams]);

    // Fetch data using React Query hooks
    const { data: paginatedProducts, isLoading: isLoadingProducts, isError: isErrorProducts, error: productsError, refetch: refetchProducts } = useProducts(filters, currentPage, productsPerPage);
    const products = paginatedProducts?.products || [];
    const totalCount = paginatedProducts?.totalCount || 0;
    const { data: categories = [], isLoading: isLoadingCategories, isError: isErrorCategories, error: categoriesError, refetch: refetchCategories } = useActiveCategories();
    const { data: featuredProducts = [], isLoading: isLoadingFeatured, isError: isErrorFeatured, error: featuredError, refetch: refetchFeatured } = useFeaturedProducts();

    const isLoading = isLoadingProducts || isLoadingCategories || isLoadingFeatured;
    const isError = isErrorProducts || isErrorCategories || isErrorFeatured;
    const error = productsError || categoriesError || featuredError;

    const handleFiltersChange = (newFilters: ProductFilters) => {
        setFilters(newFilters);
    };

    const handleRetry = () => {
        queryClient.invalidateQueries(); // Invalidate all queries to refetch data
        refetchProducts();
        refetchCategories();
        refetchFeatured();
    };

    if (isError && products.length === 0) {
        return (
            <div className="container mx-auto px-6 py-8">
                <Card className="max-w-md mx-auto border-destructive/20 bg-destructive/5">
                    <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-4">
                        <AlertCircle className="h-12 w-12 text-destructive" />
                        <div className="space-y-2">
                            <h3 className="text-lg font-semibold">
                                Error Loading Products
                            </h3>
                            <p className="text-muted-foreground">
                                {error?.message || 'Failed to load products'}
                            </p>
                        </div>
                        <Button
                            onClick={handleRetry}
                            className="flex items-center gap-2">
                            <RefreshCw className="h-4 w-4" />
                            Try Again
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }
    return (
        <div className="min-h-screen bg-background flex flex-col">
            {/* Mobile Search Bar with Filter Button */}
            <MobileSearchBar
                onSearch={(searchTerm) => {
                    const newFilters = { ...filters, search: searchTerm };
                    setFilters(newFilters);
                }}
                onFiltersOpen={() => setShowMobileFilters(!showMobileFilters)}
            />

            {/* Mobile Filters Drawer */}
            <Drawer
                open={showMobileFilters}
                onOpenChange={setShowMobileFilters}>
                <DrawerContent className="max-h-[90vh]">
                    {/* <DrawerHeader className="flex flex-row items-center justify-between">
                        <DrawerTitle>Filters</DrawerTitle>
                        <DrawerClose asChild>
                            <Button variant="ghost" size="sm">
                                <X className="h-4 w-4" />
                            </Button>
                        </DrawerClose>
                    </DrawerHeader> */}
                    <div className="overflow-y-auto flex-1">
                        <ProductFiltersComponent
                            categories={categories}
                            filters={filters}
                            onFiltersChange={handleFiltersChange}
                            loading={isLoading}
                        />
                    </div>
                </DrawerContent>
            </Drawer>

            {/* Main Content Layout */}
            <div className="flex flex-1">
                {/* Desktop Filters Sidebar */}
                <aside className="hidden lg:block w-80 fixed left-0 top-0 h-[calc(100vh-64px)] overflow-y-auto pb-8 bg-background border-r mt-16 scrollbar-hide">
                    {/*                         
                        <div className="space-y-1 border-b border-border pb-6 mb-6">
                            <h3 className="text-lg font-semibold">Filters</h3>
                            <p className="text-sm text-muted-foreground">
                                Refine your search
                            </p>
                        </div> */}
                    <ProductFiltersComponent
                        categories={categories}
                        filters={filters}
                        onFiltersChange={handleFiltersChange}
                        loading={isLoading}
                    />
                </aside>

                {/* Main Content Area */}
                <main className="flex-1 lg:ml-80 min-h-0">
                    <div className="container mx-auto px-6 py-8 space-y-8">
                        {/* Featured Products Section - Only show when not in featured mode */}
                        {featuredProducts.length > 0 && !filters.isFeatured && (
                            <section className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-2xl font-semibold">
                                        Featured Products
                                    </h2>
                                    <Button variant="outline" size="sm" asChild>
                                        <Link href="/shop?featured=true">
                                            View All Featured
                                        </Link>
                                    </Button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                    {featuredProducts
                                        .slice(0, 4)
                                        .map((product) => (
                                            <ProductCard
                                                key={product.id}
                                                product={product}
                                            />
                                        ))}
                                </div>
                            </section>
                        )}

                        {/* Show featured mode header when in featured mode */}
                        {filters.isFeatured && (
                            <div className="space-y-2">
                                <h1 className="text-4xl font-bold tracking-tight">
                                    Featured Products
                                </h1>
                                <p className="text-xl text-muted-foreground">
                                    Discover our handpicked selection of premium
                                    products
                                </p>
                            </div>
                        )}

                        {/* Results and Filters Bar */}
                        <div className="flex items-center justify-between py-4 border-b">
                            <div className="flex items-center gap-4">
                                <p className="text-sm text-muted-foreground">
                                    {filters.isFeatured
                                        ? `${products.length} featured products found`
                                        : `${totalCount} products found`}
                                </p>
                                {Object.keys(filters).some(
                                    (key) =>
                                        filters[key as keyof ProductFilters]
                                ) && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleFiltersChange({})}
                                        className="text-muted-foreground hover:text-foreground">
                                        Clear filters
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Pagination */}
                        {totalCount > productsPerPage && (
                            <div className="flex justify-center mt-8">
                                <Pagination>
                                    <PaginationContent>
                                        <PaginationPrevious
                                            href="#"
                                            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                                            className={currentPage === 1 ? "pointer-events-none opacity-50" : undefined}
                                        />
                                        {Array.from({ length: Math.ceil(totalCount / productsPerPage) }, (_, i) => (
                                            <PaginationItem key={i}>
                                                <PaginationLink
                                                    href="#"
                                                    isActive={currentPage === i + 1}
                                                    onClick={() => setCurrentPage(i + 1)}
                                                >
                                                    {i + 1}
                                                </PaginationLink>
                                            </PaginationItem>
                                        ))}
                                        <PaginationNext
                                            href="#"
                                            onClick={() => setCurrentPage((prev) => Math.min(Math.ceil(totalCount / productsPerPage), prev + 1))}
                                            className={currentPage === Math.ceil(totalCount / productsPerPage) ? "pointer-events-none opacity-50" : undefined}
                                        />
                                    </PaginationContent>
                                </Pagination>
                            </div>
                        )}

                        {/* Error Banner */}
                        {isError && products.length > 0 && (
                            <Card className="border-destructive/20 bg-destructive/5">
                                <CardContent className="flex items-center gap-3 py-4">
                                    <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
                                    <span className="text-sm text-destructive font-medium">
                                        {error?.message || 'Failed to load products'}
                                    </span>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleRetry}
                                        className="ml-auto text-destructive hover:text-destructive hover:bg-destructive/10">
                                        <RefreshCw className="h-4 w-4 mr-2" />
                                        Retry
                                    </Button>
                                </CardContent>
                            </Card>
                        )}

                        {/* Products Grid */}
                        <ProductGrid products={products} loading={isLoading} />
                    </div>
                </main>
            </div>
        </div>
    );
}

export default function ShopPage() {
    return <ShopContent />;
}
