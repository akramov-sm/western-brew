import Link from "next/link";
import type { ComponentProps } from "react";

const variants = {
  primary: "bg-brass text-espresso hover:bg-cream",
  outline: "border border-cream/50 text-cream hover:border-brass hover:bg-cream/10",
};

type Props = ComponentProps<typeof Link> & { variant?: keyof typeof variants };

export function ButtonLink({ variant = "primary", className = "", ...props }: Props) {
  return (
    <Link
      className={`inline-flex min-h-12 items-center justify-center rounded px-7 font-bold transition-colors ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
