"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Category, ProductFilters } from "@/types";
import {
    X,
    Filter,
    Star,
    Tag,
    DollarSign,
    ArrowUpDown,
    Search,
} from "lucide-react";

export function MobileSearchBar({
    onSearch,
    onFiltersOpen,
}: {
    onSearch: (searchTerm: string) => void;
    onFiltersOpen: () => void;
}) {
    const [searchValue, setSearchValue] = useState("");

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchValue.trim()) {
            onSearch(searchValue.trim());
            setSearchValue("");
        }
    };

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
    filters: ProductFilters;
    onFiltersChange: (filters: ProductFilters) => void;
    loading?: boolean;
}

export function ProductFiltersComponent({
    categories,
    filters,
    onFiltersChange,
    loading = false,
}: ProductFiltersProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [localFilters, setLocalFilters] = useState<ProductFilters>(filters);
    const [searchTerm, setSearchTerm] = useState("");
    const [priceValues, setPriceValues] = useState({
        minPrice: filters.minPrice?.toString() || "",
        maxPrice: filters.maxPrice?.toString() || "",
    });
    const [ratingRange, setRatingRange] = useState([
        filters.minRating || 0,
        filters.maxRating || 5,
    ]);

    const priceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const ratingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        setLocalFilters(filters);
        setSearchTerm(filters.search || "");
        setPriceValues({
            minPrice: filters.minPrice?.toString() || "",
            maxPrice: filters.maxPrice?.toString() || "",
        });
        setRatingRange([filters.minRating || 0, filters.maxRating || 5]);
    }, [filters]);

    // Debounced price handler
    const debouncedPriceChange = useCallback(
        (minPrice: string, maxPrice: string) => {
            if (priceTimeoutRef.current) {
                clearTimeout(priceTimeoutRef.current);
            }

            priceTimeoutRef.current = setTimeout(() => {
                const newFilters = {
                    ...localFilters,
                    minPrice: minPrice ? Number(minPrice) : undefined,
                    maxPrice: maxPrice ? Number(maxPrice) : undefined,
                };
                setLocalFilters(newFilters);
                onFiltersChange(newFilters);
            }, 500); // 500ms debounce delay for price
        },
        [localFilters, onFiltersChange]
    );

    // Debounced rating handler
    const debouncedRatingChange = useCallback(
        (ratingRange: number[]) => {
            if (ratingTimeoutRef.current) {
                clearTimeout(ratingTimeoutRef.current);
            }

            ratingTimeoutRef.current = setTimeout(() => {
                const newFilters = {
                    ...localFilters,
                    minRating: ratingRange[0] || undefined,
                    maxRating: ratingRange[1] || undefined,
                };
                setLocalFilters(newFilters);
                onFiltersChange(newFilters);
            }, 500); // 500ms debounce delay for rating
        },
        [localFilters, onFiltersChange]
    );

    const handlePriceChange = (
        type: "minPrice" | "maxPrice",
        value: string
    ) => {
        const newPriceValues = { ...priceValues, [type]: value };
        setPriceValues(newPriceValues);
        debouncedPriceChange(newPriceValues.minPrice, newPriceValues.maxPrice);
    };

    const handleRatingChange = (ratingRange: number[]) => {
        setRatingRange(ratingRange);
        debouncedRatingChange(ratingRange);
    };

    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            handleSearch();
        }
    };

    const handleSearch = () => {
        if (searchTerm.trim()) {
            const newFilters = { ...localFilters, search: searchTerm.trim() };
            setLocalFilters(newFilters);
            onFiltersChange(newFilters);
        }
    };

    const handleFilterChange = (
        key: keyof ProductFilters,
        value: string | number | boolean | undefined
    ) => {
        const newFilters = { ...localFilters, [key]: value };
        setLocalFilters(newFilters);
        onFiltersChange(newFilters);
    };

    // Cleanup timeouts on unmount
    useEffect(() => {
        return () => {
            if (priceTimeoutRef.current) {
                clearTimeout(priceTimeoutRef.current);
            }
            if (ratingTimeoutRef.current) {
                clearTimeout(ratingTimeoutRef.current);
            }
        };
    }, []);

    const clearFilters = () => {
        const clearedFilters: ProductFilters = {};
        setLocalFilters(clearedFilters);
        setSearchTerm("");
        setPriceValues({ minPrice: "", maxPrice: "" });
        setRatingRange([0, 5]);

        // Clear any pending timeouts
        if (priceTimeoutRef.current) {
            clearTimeout(priceTimeoutRef.current);
        }
        if (ratingTimeoutRef.current) {
            clearTimeout(ratingTimeoutRef.current);
        }

        onFiltersChange(clearedFilters);
    };

    const hasActiveFilters = Object.keys(filters).some(
        (key) =>
            filters[key as keyof ProductFilters] !== undefined &&
            filters[key as keyof ProductFilters] !== ""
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
                                            !localFilters.category
                                                ? "default"
                                                : "ghost"
                                        }
                                        size="sm"
                                        className={`w-full justify-start h-10 transition-all duration-200 ${
                                            !localFilters.category
                                                ? "bg-primary text-primary-foreground shadow-sm"
                                                : "hover:bg-primary/10 hover:text-primary"
                                        }`}
                                        onClick={() =>
                                            handleFilterChange(
                                                "category",
                                                undefined
                                            )
                                        }
                                        disabled={loading}>
                                        All Categories
                                    </Button>
                                    {categories.map((category) => (
                                        <Button
                                            key={category.id}
                                            variant={
                                                localFilters.category ===
                                                category.slug
                                                    ? "default"
                                                    : "ghost"
                                            }
                                            size="sm"
                                            className={`w-full justify-start h-10 transition-all duration-200 ${
                                                localFilters.category ===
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
                                            value={priceValues.minPrice}
                                            onChange={(e) =>
                                                handlePriceChange(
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
                                            value={priceValues.maxPrice}
                                            onChange={(e) =>
                                                handlePriceChange(
                                                    "maxPrice",
                                                    e.target.value
                                                )
                                            }
                                            disabled={loading}
                                            className="h-9 border-muted hover:border-primary/50 focus:border-primary transition-colors"
                                        />
                                    </div>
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

                    {/* Sort */}
                    <Card className="border-0 shadow-none bg-transparent">
                        <CardContent className="p-0">
                            <div className="space-y-3">
                                <div className="flex items-center gap-2">
                                    <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                                    <label className="text-sm font-medium text-foreground">
                                        Sort By
                                    </label>
                                </div>
                                <div className="space-y-1">
                                    {[
                                        { value: "name", label: "Name" },
                                        { value: "price", label: "Price" },
                                        { value: "createdAt", label: "Newest" },
                                        { value: "rating", label: "Rating" },
                                    ].map((option) => (
                                        <Button
                                            key={option.value}
                                            variant={
                                                localFilters.sortBy ===
                                                option.value
                                                    ? "default"
                                                    : "ghost"
                                            }
                                            size="sm"
                                            className={`w-full justify-start h-9 transition-all duration-200 ${
                                                localFilters.sortBy ===
                                                option.value
                                                    ? "bg-primary text-primary-foreground shadow-sm"
                                                    : "hover:bg-primary/10 hover:text-primary"
                                            }`}
                                            onClick={() =>
                                                handleFilterChange(
                                                    "sortBy",
                                                    option.value
                                                )
                                            }
                                            disabled={loading}>
                                            {option.label}
                                            {localFilters.sortBy ===
                                                option.value && (
                                                <span className="ml-auto text-xs">
                                                    {localFilters.sortOrder ===
                                                    "desc"
                                                        ? "↓"
                                                        : "↑"}
                                                </span>
                                            )}
                                        </Button>
                                    ))}
                                </div>

                                {localFilters.sortBy && (
                                    <div className="flex gap-1 pt-1">
                                        <Button
                                            variant={
                                                localFilters.sortOrder === "asc"
                                                    ? "default"
                                                    : "outline"
                                            }
                                            size="sm"
                                            className={`flex-1 h-8 text-xs transition-all duration-200 ${
                                                localFilters.sortOrder === "asc"
                                                    ? "bg-primary text-primary-foreground shadow-sm"
                                                    : "hover:bg-primary/10 hover:text-primary"
                                            }`}
                                            onClick={() =>
                                                handleFilterChange(
                                                    "sortOrder",
                                                    "asc"
                                                )
                                            }
                                            disabled={loading}>
                                            ↑ Low
                                        </Button>
                                        <Button
                                            variant={
                                                localFilters.sortOrder ===
                                                "desc"
                                                    ? "default"
                                                    : "outline"
                                            }
                                            size="sm"
                                            className={`flex-1 h-8 text-xs transition-all duration-200 ${
                                                localFilters.sortOrder ===
                                                "desc"
                                                    ? "bg-primary text-primary-foreground shadow-sm"
                                                    : "hover:bg-primary/10 hover:text-primary"
                                            }`}
                                            onClick={() =>
                                                handleFilterChange(
                                                    "sortOrder",
                                                    "desc"
                                                )
                                            }
                                            disabled={loading}>
                                            ↓ High
                                        </Button>
                                    </div>
                                )}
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
