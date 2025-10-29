// src/components/admin-filter-bar.tsx
import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';

interface AdminFilterBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  filters: { [key: string]: string };
  onFilterChange: (key: string, value: string) => void;
  filterOptions: { [key: string]: { value: string; label: string }[] };
}

export function AdminFilterBar({
  searchTerm,
  onSearchChange,
  filters,
  onFilterChange,
  filterOptions,
}: AdminFilterBarProps) {
  return (
    <div className="flex flex-wrap gap-4 mb-4">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>
      {Object.keys(filters).map((key) => (
        <select
          key={key}
          value={filters[key]}
          onChange={(e) => onFilterChange(key, e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary min-w-[150px]"
        >
          <option value="">All {key}</option>
          {filterOptions[key]?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ))}
      <Button variant="outline" onClick={() => onSearchChange('')}>
        Clear Filters
      </Button>
    </div>
  );
}