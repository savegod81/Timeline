'use client';

import React, { useState, useEffect } from 'react';

interface EventFiltersProps {
  onFilterChange: (filters: {
    searchTerm?: string;
    categoryId?: string;
  }) => void;
}

export function EventFilters({ onFilterChange }: EventFiltersProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryId, setCategoryId] = useState('');

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      onFilterChange({ searchTerm, categoryId });
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, categoryId, onFilterChange]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCategoryId(e.target.value);
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setCategoryId('');
    onFilterChange({});
  };

  return (
    <div className="bg-gray-50 p-4 rounded-lg mb-4">
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="Search events..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full border border-gray-300 rounded px-3 py-2"
          />
        </div>

        <select
          value={categoryId}
          onChange={handleCategoryChange}
          className="border border-gray-300 rounded px-3 py-2"
        >
          <option value="">All Categories</option>
          <option value="">All Locations</option>
        </select>

        {(searchTerm || categoryId) && (
          <button
            onClick={handleClearFilters}
            className="px-4 py-2 text-sm border border-gray-300 rounded hover:bg-gray-100"
          >
            Clear Filters
          </button>
        )}
      </div>
    </div>
  );
}