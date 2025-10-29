"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Product, Category, PaginatedResponse } from "@/types/index";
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
import { ProductCarousel } from "@/components/product-carousel"; // Import ProductCarousel
import { ProductSortComponent } from "@/components/product-sort-component";

function ShopContent() {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const [showMobileFilters, setShowMobileFilters] = useState(false);
	const queryClient = useQueryClient();

	const {
		data: productData,
		isLoading,
		isError,
		error,
		refetch: refetchProducts,
	} = useProducts(searchParams);

	const { products = [], pagination } = productData ?? {};
	const { total: totalCount = 0, totalPages = 1 } = pagination ?? {};

	const { data: categories = [], isLoading: isLoadingCategories, isError: isErrorCategories, error: categoriesError, refetch: refetchCategories } = useActiveCategories();
	const { data: featuredProducts = [], isLoading: isLoadingFeatured, isError: isErrorFeatured, error: featuredError, refetch: refetchFeatured } = useFeaturedProducts();


	const handleRetry = () => {
		refetchProducts();
		refetchCategories();
		refetchFeatured();
	};

	const currentPage = Number(searchParams.get("page") || "1");
	const isFeaturedMode = searchParams.get("featured") === "true";

	const handlePageChange = (page: number) => {
		const params = new URLSearchParams(searchParams.toString());
		params.set("page", String(page));
		router.push(`${pathname}?${params.toString()}`, { scroll: false });
	};

	const clearFilters = () => {
		router.push(pathname, { scroll: false });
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
				onFiltersOpen={() => setShowMobileFilters(!showMobileFilters)}
			/>

			{/* Mobile Filters Drawer */}
			<Drawer
				open={showMobileFilters}
				onOpenChange={setShowMobileFilters}>
				<DrawerContent className="max-h-[90vh]">
					<DrawerHeader className="flex flex-row items-center justify-between">
						<DrawerTitle>Filters</DrawerTitle>
						<DrawerClose asChild>
							<Button variant="ghost" size="sm">
								<X className="h-4 w-4" />
							</Button>
						</DrawerClose>
					</DrawerHeader>
					<div className="overflow-y-auto flex-1">
						<ProductFiltersComponent
							categories={categories}
							loading={isLoading}
						/>
					</div>
				</DrawerContent>
			</Drawer>

			{/* Main Content Layout */}
			<div className="flex flex-1">
				{/* Desktop Filters Sidebar */}
				<aside className="hidden lg:block w-80 fixed left-0 top-0 h-[calc(100vh-64px)] overflow-y-auto pb-8 bg-background border-r mt-16 scrollbar-hide">
					<ProductFiltersComponent
						categories={categories}
						loading={isLoading}
					/>
				</aside>

				{/* Main Content Area */}
				<main className="flex-1 lg:ml-80 min-h-0">
					<div className="container mx-auto px-6 py-8 space-y-8">
						{/* Featured Products Section */}
						{featuredProducts.length > 0 && !isFeaturedMode && (
							<section className="space-y-6">
                                <div className="flex items-center justify-between mb-6">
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
                                    {featuredProducts.slice(0, 4).map(product => (
                                        <ProductCard key={product.id} product={product} />
                                    ))}
                                </div>
							</section>
						)}

						{/* Show featured mode header when in featured mode */}
						{isFeaturedMode && (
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
									{isFeaturedMode
										? `${products.length} featured products found`
										: `${totalCount} products found`}
								</p>
								{searchParams.toString() && (
										<Button
											variant="ghost"
											size="sm"
											onClick={clearFilters}
											className="text-muted-foreground hover:text-foreground">
											Clear filters
										</Button>
									)}
							</div>
							<ProductSortComponent />
						</div>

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
						<div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
							{products.map(product => <ProductCard key={product.id} product={product} />)}
						</div>

						{/* Pagination */}
						{totalPages > 1 && (
							<div className="flex justify-center mt-8">
								<Pagination>
									<PaginationContent>
										<PaginationPrevious
											href="#"
											onClick={() => handlePageChange(currentPage - 1)}
											className={currentPage === 1 ? "pointer-events-none opacity-50" : undefined}
										/>
										{Array.from({ length: totalPages }, (_, i) => (
											<PaginationItem key={i}>
												<PaginationLink
													href="#"
													isActive={currentPage === i + 1}
													onClick={() => handlePageChange(i + 1)}
												>
													{i + 1}
												</PaginationLink>
											</PaginationItem>
										))}
										<PaginationNext
											href="#	"
											onClick={() => handlePageChange(currentPage + 1)}
											className={currentPage === totalPages ? "pointer-events-none opacity-50" : undefined}
										/>
									</PaginationContent>
								</Pagination>
							</div>
						)}

					</div>
				</main>
			</div>
		</div>
	);
}

export default function ShopPage() {
    return (
        <Suspense>
            <ShopContent />
        </Suspense>
    );
}
