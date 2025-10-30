"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ArrowUpDown } from "lucide-react";

export function ProductSortComponent() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const handleFilterChange = (
        key: string,
        value: string | number | boolean | undefined
    ) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value !== undefined && value !== "") {
            params.set(key, String(value));
        } else {
            params.delete(key);
        }
        params.set("page", "1"); // Reset page on any filter change
        router.push(`${pathname}?${params.toString()}`, { scroll: false });
    };

    return (
        <div className="flex items-center">
            <Select
                value={searchParams.get("sort") || ""}
                onValueChange={(value) => handleFilterChange("sort", value)}>
                {/* Desktop / tablet: show full select with text */}
                <div className="hidden md:inline-flex items-center">
                    <ArrowUpDown className="h-4 w-6 text-muted-foreground" />
                    <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Sort By" />
                    </SelectTrigger>
                </div>

                {/* Mobile: show icon-only trigger */}
                <SelectTrigger className="inline-flex md:hidden w-16 h-8 items-center justify-center p-1">
                    <ArrowUpDown className="h-4 w-6 text-muted-foreground" />
                    <SelectValue className="sr-only" />
                </SelectTrigger>

                <SelectContent>
                    <SelectItem value="price_asc">
                        Price: Low to High
                    </SelectItem>
                    <SelectItem value="price_desc">
                        Price: High to Low
                    </SelectItem>
                    <SelectItem value="newest">Newest</SelectItem>
                    <SelectItem value="popularity">Popularity</SelectItem>
                </SelectContent>
            </Select>
        </div>
    );
}
