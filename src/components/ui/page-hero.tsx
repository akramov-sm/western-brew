import { containerClass } from "./section";

export function PageHero({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="bg-espresso pb-12 pt-32 text-cream">
      <div className={containerClass}>
        <h1 className="experience-heading">{title}</h1>
        {lead && <p className="mt-4 max-w-prose border-t border-brass/60 pt-4 text-lg text-cream/85">{lead}</p>}
      </div>
    </div>
  );
}
