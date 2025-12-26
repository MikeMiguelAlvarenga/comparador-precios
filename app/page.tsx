"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import Header from "@/components/Header";

type Product = {
  id: string;
  title: string;
  store: string;
  category: string;
  price: number;
  oldPrice?: number;
  discountPct?: number;
  imageUrl: string;
  href: string;
};

const PRODUCTS: Product[] = [
  {
    id: "1",
    title: "Samsung Galaxy S25 256GB",
    store: "Compumarket",
    category: "Celulares",
    price: 5299000,
    oldPrice: 9396000,
    discountPct: 44,
    imageUrl:
      "https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?q=80&w=800&auto=format&fit=crop",
    href: "#",
  },
  {
    id: "2",
    title: "iPhone 15 128GB",
    store: "Naranja",
    category: "Celulares",
    price: 6790000,
    oldPrice: 7490000,
    discountPct: 9,
    imageUrl:
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?q=80&w=800&auto=format&fit=crop",
    href: "#",
  },
  {
    id: "3",
    title: "Notebook HP 15 i5 8GB 512GB",
    store: "Naranja",
    category: "Notebooks",
    price: 5100000,
    oldPrice: 6600000,
    discountPct: 23,
    imageUrl:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=800&auto=format&fit=crop",
    href: "#",
  },
  {
    id: "4",
    title: "Smart TV 55” 4K",
    store: "Bristol",
    category: "TVs",
    price: 3200000,
    imageUrl:
      "https://images.unsplash.com/photo-1593784991095-a205069470b6?q=80&w=800&auto=format&fit=crop",
    href: "#",
  },
  {
    id: "5",
    title: "Heladera 345L",
    store: "Sara Comercial",
    category: "Heladeras",
    price: 4550000,
    oldPrice: 5385000,
    discountPct: 16,
    imageUrl:
      "https://images.unsplash.com/photo-1586208958839-06c17cacdf08?q=80&w=800&auto=format&fit=crop",
    href: "#",
  },
];

function formatPYG(value: number) {
  return `Gs ${value.toLocaleString("es-PY")}`;
}

function groupByCategory(products: Product[]) {
  const map = new Map<string, Product[]>();
  for (const p of products) {
    const list = map.get(p.category) ?? [];
    list.push(p);
    map.set(p.category, list);
  }
  return map;
}

function ProductCard({ p }: { p: Product }) {
  return (
    <a
      href={p.href}
      className="group relative block w-[280px] overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-4 shadow-lg shadow-black/30 backdrop-blur transition hover:border-white/20"
    >
      {typeof p.discountPct === "number" && (
        <span className="absolute left-3 top-3 rounded-md bg-orange-500 px-2 py-1 text-xs font-semibold text-black">
          -{p.discountPct}%
        </span>
      )}

      <div className="mt-6 flex justify-center">
        <div className="h-[160px] w-[160px] overflow-hidden rounded-xl bg-white">
          <Image
            src={p.imageUrl}
            alt={p.title}
            width={320}
            height={320}
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <h3 className="line-clamp-2 text-base font-semibold text-white">
          {p.title}
        </h3>
        <p className="text-sm text-white/60">{p.store}</p>

        <div className="mt-2 flex items-end gap-2">
          <span className="text-lg font-extrabold text-orange-500">
            {formatPYG(p.price)}
          </span>
          {p.oldPrice && (
            <span className="text-sm text-white/40 line-through">
              {formatPYG(p.oldPrice)}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4">
        <div className="flex h-11 items-center justify-center rounded-full bg-orange-500 font-semibold text-black transition group-hover:bg-orange-400">
          Ver oferta
        </div>
      </div>
    </a>
  );
}

export default function Home() {
  const categories = useMemo(
    () => Array.from(groupByCategory(PRODUCTS).keys()),
    []
  );

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const productsFiltered = useMemo(() => {
    if (!selectedCategory) return PRODUCTS;
    return PRODUCTS.filter((p) => p.category === selectedCategory);
  }, [selectedCategory]);

  const grouped = useMemo(
    () => groupByCategory(productsFiltered),
    [productsFiltered]
  );

  return (
    <div className="min-h-screen bg-black text-white">
      <Header
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      <main className="mx-auto max-w-6xl px-4 py-10">
        {Array.from(grouped.entries()).map(([category, items]) => (
          <section key={category} className="py-8">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl font-bold">{category}</h2>
              <button className="rounded-full border border-orange-500/40 px-4 py-2 text-sm font-semibold text-orange-400 hover:border-orange-500/70">
                Ver más
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.slice(0, 6).map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
