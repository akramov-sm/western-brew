import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AdminView } from "@/features/admin/admin-view";
import { isLocale } from "@/i18n/config";

export const metadata: Metadata = { title: "Админ-панель — WESTERN BREW", robots: { index: false, follow: false } };

export default async function AdminPage({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <div className="min-h-svh bg-neutral-100 text-neutral-950">
      <header className="border-b border-neutral-800 bg-neutral-950 text-white">
        <div className="mx-auto flex max-w-[92rem] flex-wrap items-center justify-between gap-4 px-5 py-4 lg:px-10">
          <p className="text-sm font-extrabold tracking-[0.12em]">WESTERN BREW <span className="ml-2 text-neutral-400">/ STAFF</span></p>
          <Link href={`/${locale}`} className="flex min-h-11 items-center border border-white/40 px-4 text-sm font-bold hover:bg-white hover:text-black">
            ← {({ ru: "Сайт ресторана", uz: "Restoran sayti", en: "Restaurant website" })[locale]}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-[92rem] px-5 py-9 lg:px-10">
        <h1 className="mb-7 text-3xl font-extrabold sm:text-4xl">Админ-панель</h1>
        <div className="border border-neutral-300 bg-white p-4 sm:p-7">
          <AdminView locale={locale} />
        </div>
      </main>
    </div>
  );
}
