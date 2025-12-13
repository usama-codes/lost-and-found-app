"use client";

import { CATEGORIES } from "@/lib/utils";

interface CategoryFilterProps {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
}

export default function CategoryFilter({
  selectedCategory,
  onCategoryChange,
}: CategoryFilterProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => onCategoryChange("all")}
        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
          selectedCategory === "all"
            ? "bg-primary text-white"
            : "bg-white text-gray-700 border border-gray-300 hover:bg-secondary"
        }`}
      >
        All
      </button>
      {CATEGORIES.map((category) => (
        <button
          key={category}
          onClick={() => onCategoryChange(category)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            selectedCategory === category
              ? "bg-primary text-white"
              : "bg-white text-gray-700 border border-gray-300 hover:bg-secondary"
          }`}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
