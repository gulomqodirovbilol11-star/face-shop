import type { Product } from "@prisma/client";
import type { ProductDTO } from "@/types/shop";
import { parseSpecsJson } from "./format";

export function toProductDTO(product: Product): ProductDTO {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    priceUzs: product.priceUzs,
    oldPriceUzs: product.oldPriceUzs,
    badge: product.badge,
    description: product.description,
    specs: parseSpecsJson(product.specsJson),
    imageUrl: product.imageUrl,
    stock: product.stock,
    rating: product.rating,
    reviewCount: product.reviewCount,
    accentColor: product.accentColor,
    featured: product.featured,
  };
}
