"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
	useRouter,
	usePathname,
	useSearchParams,
	ReadonlyURLSearchParams,
} from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Category } from "@/types";
import {
	X,
	Filter,
	Star,
	Tag,
	DollarSign,
	ArrowUpDown,
	Search,
} from "lucide-react";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

// A debounced version of router.push to avoid excessive re-renders
const useDebouncedRouter = (delay: number) => {
	const router = useRouter();
	const timeoutRef = useRef<NodeJS.Timeout | null>(null);

	const debouncedPush = useCallback(
		(url: string) => {
			if (timeoutRef.current) {
				clearTimeout(timeoutRef.current);
			}
			timeoutRef.current = setTimeout(() => {
				router.push(url, { scroll: false });
			}, delay);
		},
		[router, delay]
	);

	useEffect(() => {
		// Cleanup on unmount
		return () => {
			if (timeoutRef.current) {
				clearTimeout(timeoutRef.current);
			}
		};
	}, []);

	return debouncedPush;
};

export function MobileSearchBar({ onFiltersOpen }: { onFiltersOpen: () => void }) {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const [searchValue, setSearchValue] = useState(
		searchParams.get("search") || ""
	);

	const handleSearch = (e: React.FormEvent) => {
		e.preventDefault();
		const params = new URLSearchParams(searchParams.toString());
		if (searchValue.trim()) {
			params.set("search", searchValue.trim());
		} else {
			params.delete("search");
		}
		params.set("page", "1"); // Reset to page 1
		router.push(`${pathname}?${params.toString()}`, { scroll: false });
	};

	// Update search value if URL changes
	useEffect(() => {
		setSearchValue(searchParams.get("search") || "");
	}, [searchParams]);

	return (
		<div className="sticky top-0 z-50 bg-background border-b border-border md:hidden">
			<div className="container mx-auto px-6 py-4">
				<div className="flex items-center gap-2">
					<form onSubmit={handleSearch} className="flex-1">
						<div className="relative">
							<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
							<Input
								type="text"
								placeholder="Search products..."
								value={searchValue}
								onChange={(e) => setSearchValue(e.target.value)}
								className="pl-10 pr-12 h-10"
							/>
							{searchValue && (
								<Button
									type="button"
									variant="ghost"
									size="sm"
									onClick={() => setSearchValue("")}
									className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0">
									<X className="h-3 w-3" />
								</Button>
							)}
						</div>
					</form>
					<Button
						variant="outline"
						size="lg"
						onClick={onFiltersOpen}
						className="shrink-0">
						<Filter className="h-6 w-6" />
					</Button>
				</div>
			</div>
		</div>
	);
}

interface ProductFiltersProps {
	categories: Category[];
	loading?: boolean;
}

export function ProductFiltersComponent({
	categories,
	loading = false,
}: ProductFiltersProps) {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const debouncedRouterPush = useDebouncedRouter(500);
	
	const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "");
	const [priceValues, setPriceValues] = useState({
		minPrice: searchParams.get("minPrice") || "",
		maxPrice: searchParams.get("maxPrice") || "",
	});
	const [pendingMinPrice, setPendingMinPrice] = useState(priceValues.minPrice);
	const [pendingMaxPrice, setPendingMaxPrice] = useState(priceValues.maxPrice);
	const [ratingRange, setRatingRange] = useState([
		Number(searchParams.get("minRating") || 0),
		Number(searchParams.get("maxRating") || 5),
	]);

	// Update local state if URL changes from outside
	useEffect(() => {
		setSearchTerm(searchParams.get("search") || "");
		const minPrice = searchParams.get("minPrice") || "";
		const maxPrice = searchParams.get("maxPrice") || "";
		setPriceValues({ minPrice, maxPrice });
		setPendingMinPrice(minPrice);
		setPendingMaxPrice(maxPrice);
		setRatingRange([
			Number(searchParams.get("minRating") || 0),
			Number(searchParams.get("maxRating") || 5),
		]);
	}, [searchParams]);

	const createUrlWithFilter = useCallback(
		(
			updates: { key: string; value: string | number | boolean | undefined }[]
		) => {
			const params = new URLSearchParams(searchParams.toString());
			updates.forEach(({ key, value }) => {
				if (value !== undefined && value !== "") {
					params.set(key, String(value));
				} else {
					params.delete(key);
				}
			});
			params.set("page", "1"); // Reset page on any filter change
			return `${pathname}?${params.toString()}`;
		},
		[pathname, searchParams]
	);

	const handlePendingPriceChange = (
		type: "minPrice" | "maxPrice",
		value: string
	) => {
		if (type === "minPrice") {
			setPendingMinPrice(value);
		} else {
			setPendingMaxPrice(value);
		}
	};
	
	const applyPriceFilters = () => {
		const url = createUrlWithFilter([
			{ key: "minPrice", value: pendingMinPrice },
			{ key: "maxPrice", value: pendingMaxPrice },
		]);
		router.push(url, { scroll: false });
	};

	const handleRatingChange = (newRatingRange: number[]) => {
		setRatingRange(newRatingRange);
		const url = createUrlWithFilter([
			{ key: "minRating", value: newRatingRange[0] },
			{ key: "maxRating", value: newRatingRange[1] },
		]);
		debouncedRouterPush(url);
	};

	const handleSearch = () => {
		const url = createUrlWithFilter([{ key: "search", value: searchTerm.trim() }]);
		router.push(url, { scroll: false });
	};

	const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter") {
			handleSearch();
		}
	};

	const handleFilterChange = (
		key: string,
		value: string | number | boolean | undefined
	) => {
		const url = createUrlWithFilter([{ key, value }]);
		router.push(url, { scroll: false });
	};

	const clearFilters = () => {
		// Keep search term if user wants to clear other filters
		const currentSearch = searchParams.get("search");
		const params = new URLSearchParams();
		if (currentSearch) {
			params.set("search", currentSearch);
		}
		router.push(`${pathname}?${params.toString()}`, { scroll: false });
	};

	const hasActiveFilters = Array.from(searchParams.keys()).some(
		(key) => key !== "page" && key !== "pageSize"
	);

    return (
        <div className="   md:py-8 space-y-6">
            <div className="space-y-1 px-6 border-b border-border pb-6 mb-6 hidden md:block">
                {/* Search Bar */}
                <div className="max-w-md mx-auto">
                    <div className="relative">
                        <Input
                            type="text"
                            placeholder="Search for products..."
                            className="pr-24"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyPress={handleKeyPress}
                        />
                        <Button
                            size="sm"
                            className="absolute right-1 top-1/2 -translate-y-1/2 px-3  h-7 rounded-sm text-xs"
                            onClick={handleSearch}>
                            Search
                        </Button>
                    </div>
                </div>
            </div>
            <div className="hidden md:block  px-6 border-b border-border pb-6 mb-6">
                <h3 className="text-lg font-semibold">Filters</h3>
                <p className="text-sm text-muted-foreground">
                    Refine your search
                </p>
            </div>
            <div className="px-6 space-y-4 pb-4 mb-4">
                {/* Filters Content */}
                <div className={`space-y-4 block`}>
                    {/* Categories */}
                    <Card className="border-0 shadow-none bg-background">
                        <CardContent className="p-0">
                            <div className="space-y-3">
                                <div className="flex items-center gap-2">
                                    <Tag className="h-4 w-4 text-muted-foreground" />
                                    <label className="text-sm font-medium text-foreground">
                                        Categories
                                    </label>
                                </div>
                                <div className="space-y-1">
         <Button
          variant={
           !searchParams.get("category")
            ? "default"
            : "ghost"
          }
          size="sm"
          className={`w-full justify-start h-10 transition-all duration-200 ${
           !searchParams.get("category")
            ? "bg-primary text-primary-foreground shadow-sm"
            : "hover:bg-primary/10 hover:text-primary"
          }`}
          onClick={() =>
           handleFilterChange("category", undefined)
          }
          disabled={loading}>
          All Categories
         </Button>
         {categories.map((category) => (
          <Button
           key={category.id}
           variant={
            searchParams.get("category") ===
            category.slug
             ? "default"
             : "ghost"
           }
           size="sm"
           className={`w-full justify-start h-10 transition-all duration-200 ${
            searchParams.get("category") ===
            category.slug
             ? "bg-primary text-primary-foreground shadow-sm"
             : "hover:bg-primary/10 hover:text-primary"
           }`}
           onClick={() =>
            handleFilterChange(
             "category",
             category.slug
            )
           }
           disabled={loading}>
           {category.name}
          </Button>
         ))}
        </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Price Range */}
                    <Card className="border-0 shadow-none bg-transparent">
                        <CardContent className="p-0">
                            <div className="space-y-3">
                                <div className="flex items-center gap-2">
                                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                                    <label className="text-sm font-medium text-foreground">
                                        Price Range
                                    </label>
                                </div>
                                <div className="space-y-3">
                                    <div className="space-y-1">
                                        <label className="text-xs font-medium text-muted-foreground">
                                            Min Price ($)
                                        </label>
                                        <Input
                                            type="number"
                                            placeholder="0"
                                            value={pendingMinPrice}
                                            onChange={(e) =>
                                                handlePendingPriceChange(
                                                    "minPrice",
                                                    e.target.value
                                                )
                                            }
                                            disabled={loading}
                                            className="h-9 border-muted hover:border-primary/50 focus:border-primary transition-colors"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-medium text-muted-foreground">
                                            Max Price ($)
                                        </label>
                                        <Input
                                            type="number"
                                            placeholder="1000"
                                            value={pendingMaxPrice}
                                            onChange={(e) =>
                                                handlePendingPriceChange(
                                                    "maxPrice",
                                                    e.target.value
                                                )
                                            }
                                            disabled={loading}
                                            className="h-9 border-muted hover:border-primary/50 focus:border-primary transition-colors"
                                        />
                                    </div>
                                    {(pendingMinPrice !== priceValues.minPrice ||
                                        pendingMaxPrice !== priceValues.maxPrice) && (
                                            <Button
                                                onClick={applyPriceFilters}
                                                className="w-full"
                                                disabled={loading}>
                                                Apply Filters
                                            </Button>
                                        )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Rating Filter */}
                    <Card className="border-0 shadow-none bg-transparent">
                        <CardContent className="p-0">
                            <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                    <Star className="h-4 w-4 text-muted-foreground" />
                                    <label className="text-sm font-medium text-foreground">
                                        Rating
                                    </label>
                                </div>
                                <div className="space-y-2">
                                    <div className="px-1">
                                        <Slider
                                            value={ratingRange}
                                            onValueChange={handleRatingChange}
                                            min={0}
                                            max={5}
                                            step={0.5}
                                            className="w-full"
                                            disabled={loading}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
                                        <span>{ratingRange[0]}★</span>
                                        <span>{ratingRange[1]}★</span>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Clear Filters */}
                    {hasActiveFilters && (
                        <Button
                            variant="outline"
                            className="w-full h-10 border-destructive/20 text-destructive hover:bg-destructive/10 hover:border-destructive/40 transition-all duration-200"
                            onClick={clearFilters}
                            disabled={loading}>
                            <X className="h-4 w-4 mr-2" />
                            Clear All Filters
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
