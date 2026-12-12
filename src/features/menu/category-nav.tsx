"use client";

import { useEffect, useRef, useState } from "react";
import { containerClass } from "@/components/ui/section";
import type { Category } from "./types";

export function CategoryNav({ categories, label }: { categories: Category[]; label: string }) {
  const [active, setActive] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const key = categories.map((category) => category.slug).join();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-25% 0px -65% 0px" },
    );
    for (const slug of key.split(",")) {
      const node = document.getElementById(slug);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  }, [key]);

  useEffect(() => {
    const box = list.current;
    const link = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (box && link) box.scrollTo({ left: link.offsetLeft - box.clientWidth / 2 + link.clientWidth / 2 });
  }, [active]);

  return (
    <nav aria-label={label} className="sticky top-(--sticky-top) z-30 border-b border-walnut/20 bg-ivory/95 backdrop-blur transition-[top] duration-300">
      <div ref={list} className={`${containerClass} relative flex gap-2 overflow-x-auto py-2`}>
        {categories.map((category) => (
          <a
            key={category.slug}
            href={`#${category.slug}`}
            aria-current={active === category.slug ? "true" : undefined}
            className="flex min-h-11 shrink-0 items-center rounded px-4 text-sm font-bold aria-[current=true]:bg-walnut aria-[current=true]:text-ivory"
          >
            {category.name}
          </a>
        ))}
      </div>
    </nav>
  );
}
