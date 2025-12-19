import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { Category } from "@/lib/models/Category";
import { withCache, LONG_TTL } from "@/lib/cache";

interface CategoryTree {
  _id: string;
  name: string;
  description?: string;
  parentId: string | null;
  children: CategoryTree[];
}

// Pre-computed category tree cache key
const CATEGORIES_CACHE_KEY = "categories:tree:v1";

// Track seeding status to avoid redundant checks
let categoriesSeeded = false;
let seedingPromise: Promise<void> | null = null;

async function getCategoryTree(): Promise<CategoryTree[]> {
  // Only select needed fields for performance
  const allCategories = await Category.find()
    .select("_id name description parentId")
    .lean()
    .exec();

  const categoryMap = new Map<string, CategoryTree>();
  const rootCategories: CategoryTree[] = [];

  // First pass: Create map
  for (const category of allCategories) {
    categoryMap.set(category._id.toString(), {
      _id: category._id.toString(),
      name: category.name,
      description: category.description,
      parentId: category.parentId ? category.parentId.toString() : null,
      children: [],
    });
  }

  // Second pass: Build tree
  for (const category of allCategories) {
    const cat = categoryMap.get(category._id.toString())!;

    if (category.parentId) {
      const parent = categoryMap.get(category.parentId.toString());
      if (parent) {
        parent.children.push(cat);
      }
    } else {
      rootCategories.push(cat);
    }
  }

  return rootCategories;
}

async function seedCategories(): Promise<void> {
  // Fast path: already seeded
  if (categoriesSeeded) return;

  // Prevent concurrent seeding operations
  if (seedingPromise) return seedingPromise;

  seedingPromise = (async () => {
    try {
      const existingCount = await Category.estimatedDocumentCount();
      if (existingCount > 0) {
        categoriesSeeded = true;
        return;
      }

      const categories = [
        {
          name: "Electronics",
          description: "Electronic devices and accessories",
        },
        { name: "Clothing", description: "Clothes, shoes, and accessories" },
        { name: "Documents", description: "ID cards, documents, and papers" },
        { name: "Accessories", description: "Bags, wallets, jewelry, etc." },
        {
          name: "Books & Stationery",
          description: "Books, notebooks, and writing materials",
        },
        { name: "Sports Equipment", description: "Sports gear and equipment" },
        { name: "Other", description: "Miscellaneous items" },
      ];

      const created = await Category.insertMany(categories);

      // Create subcategories in bulk for better performance
      const subcategories: Array<{ name: string; parentId: unknown }> = [];

      const electronics = created.find((c) => c.name === "Electronics");
      const clothing = created.find((c) => c.name === "Clothing");
      const documents = created.find((c) => c.name === "Documents");
      const accessories = created.find((c) => c.name === "Accessories");

      if (electronics) {
        subcategories.push(
          { name: "Mobile Phones", parentId: electronics._id },
          { name: "Laptops", parentId: electronics._id },
          { name: "Chargers & Cables", parentId: electronics._id },
          { name: "Headphones & Earbuds", parentId: electronics._id },
          { name: "Power Banks", parentId: electronics._id }
        );
      }

      if (clothing) {
        subcategories.push(
          { name: "Jackets & Coats", parentId: clothing._id },
          { name: "Shoes", parentId: clothing._id },
          { name: "Caps & Hats", parentId: clothing._id }
        );
      }

      if (documents) {
        subcategories.push(
          { name: "Student ID Cards", parentId: documents._id },
          { name: "National ID (CNIC)", parentId: documents._id },
          { name: "Library Cards", parentId: documents._id }
        );
      }

      if (accessories) {
        subcategories.push(
          { name: "Wallets", parentId: accessories._id },
          { name: "Bags & Backpacks", parentId: accessories._id },
          { name: "Watches", parentId: accessories._id },
          { name: "Keys", parentId: accessories._id },
          { name: "Water Bottles", parentId: accessories._id }
        );
      }

      // Single bulk insert for all subcategories
      if (subcategories.length > 0) {
        await Category.insertMany(subcategories);
      }

      categoriesSeeded = true;
    } finally {
      seedingPromise = null;
    }
  })();

  return seedingPromise;
}

export async function GET() {
  try {
    await dbConnect();

    // Seed categories if empty (non-blocking check)
    await seedCategories();

    // Cache categories for 5 minutes (they rarely change)
    const tree = await withCache(
      CATEGORIES_CACHE_KEY,
      getCategoryTree,
      LONG_TTL // 5 minutes
    );

    return NextResponse.json({
      success: true,
      data: { categories: tree },
    });
  } catch (error) {
    console.error("Get categories error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to get categories" },
      },
      { status: 500 }
    );
  }
}
