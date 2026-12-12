import Image from "next/image";
import type { MenuItem } from "./types";

type Props = { item: MenuItem; placeholder: string; sizes: string; priority?: boolean };

export function DishPhoto({ item, placeholder, sizes, priority }: Props) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[radial-gradient(90%_90%_at_70%_25%,#8a6239,#493326_55%,#211a16)]">
      {item.image ? (
        <Image
          src={item.image}
          alt={item.name}
          fill
          sizes={sizes}
          preload={priority}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <span className="absolute bottom-3 left-3 text-xs text-cream/75">{placeholder}</span>
      )}
    </div>
  );
}
