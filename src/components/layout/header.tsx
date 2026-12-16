"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { containerClass } from "@/components/ui/section";
import type { Locale } from "@/i18n/config";
import { LocaleSwitcher } from "./locale-switcher";

type Props = {
  locale: Locale;
  links: { href: string; label: string }[];
  labels: { open: string; close: string; language: string };
};

export function Header({ locale, links, labels }: Props) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      // Мелкие колебания прокрутки не должны дёргать шапку.
      if (Math.abs(y - lastY.current) < 8) return;
      setHidden(y > lastY.current && y > 240);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    // Закреплённые панели под шапкой поднимаются, когда она спрятана.
    document.documentElement.toggleAttribute("data-header-hidden", hidden && !open);
  }, [hidden, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const solid = scrolled || open || pathname !== `/${locale}`;
  const primary = links.filter(({ href }) => ["menu", "about", "contacts"].some((part) => href === `/${locale}/${part}`));
  const booking = links.find(({ href }) => href === `/${locale}/booking`);
  const cart = links.find(({ href }) => href === `/${locale}/cart`);
  const account = links.find(({ href }) => href === `/${locale}/account`);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-header text-cream transition-[translate,background-color,box-shadow] duration-300 focus-within:translate-y-0 ${
        solid ? "bg-espresso/90 shadow-lg shadow-black/25 backdrop-blur-md" : "bg-transparent"
      } ${hidden && !open ? "-translate-y-full" : "translate-y-0"}`}
    >
      <div
        className={`${containerClass} flex items-center justify-between gap-2 transition-[height] duration-300 ${scrolled ? "h-16" : "h-[4.5rem]"}`}
      >
        <Link href={`/${locale}`} className="flex min-h-11 items-center whitespace-nowrap text-[0.85rem] font-extrabold tracking-[0.1em] sm:text-base">
          WESTERN BREW
        </Link>
        <nav className="hidden items-center gap-6 lg:flex">
          {primary.map((link) => (
            <Link key={link.href} href={link.href} className="py-3 text-sm font-semibold hover:text-brass">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <LocaleSwitcher current={locale} label={labels.language} />
          {cart && (
            <Link href={cart.href} aria-label={cart.label} className="hidden size-11 place-items-center rounded-full hover:text-brass lg:grid">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M4 8h16l-1.5 12h-13L4 8Zm5 1V6a3 3 0 0 1 6 0v3" />
              </svg>
            </Link>
          )}
          {account && (
            <Link href={account.href} aria-label={account.label} className="hidden size-11 place-items-center rounded-full hover:text-brass lg:grid">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <circle cx="12" cy="7.5" r="3.5" /><path d="M4.5 20v-1.5a7.5 7.5 0 0 1 15 0V20" />
              </svg>
            </Link>
          )}
          {booking && (
            <Link href={booking.href} className="hidden min-h-11 items-center border border-brass px-4 text-sm font-bold transition-colors hover:bg-brass hover:text-espresso lg:inline-flex">
              {booking.label}
            </Link>
          )}
          <button
            type="button"
            className="grid size-11 place-items-center lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? labels.close : labels.open}
            onClick={() => setOpen((value) => !value)}
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 8h16M4 16h16"} />
            </svg>
          </button>
        </div>
      </div>
      <nav id="mobile-nav" hidden={!open} className="border-t border-cream/15 lg:hidden">
        <div className={`${containerClass} flex flex-col py-3`}>
          {links.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className="py-3 font-semibold">
              {link.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
