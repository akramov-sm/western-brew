import Image from "next/image";
import type { MenuItem } from "./types";

type Props = { item: MenuItem; sizes: string; priority?: boolean };

export function DishPhoto({ item, sizes, priority }: Props) {
  if (!item.image) return null;

  return (
    <div className="relative aspect-[4/3] overflow-hidden bg-cream">
      <Image
        src={item.image}
        alt={item.name}
        fill
        sizes={sizes}
        preload={priority}
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
    </div>
  );
}
