"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "./gsap";

export function Parallax({ className }: { className: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const node = ref.current;
      if (!node?.parentElement) return;
      gsap.to(node, {
        yPercent: 18,
        ease: "none",
        scrollTrigger: { trigger: node.parentElement, start: "top top", end: "bottom top", scrub: true },
      });
    });
    return () => media.revert();
  });

  return <div ref={ref} aria-hidden="true" className={className} />;
}
