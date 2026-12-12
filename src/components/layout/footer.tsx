import { containerClass } from "@/components/ui/section";

export function Footer({ note }: { note: string }) {
  return (
    <footer className="border-t border-brass/40 bg-espresso py-10 text-cream">
      <div className={`${containerClass} flex flex-col gap-3 sm:flex-row sm:justify-between`}>
        <p className="font-extrabold">WESTERN BREW</p>
        <p className="text-sm text-cream/70">{note}</p>
      </div>
    </footer>
  );
}
