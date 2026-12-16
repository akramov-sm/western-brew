import { Section } from "@/components/ui/section";

export default function Loading() {
  return (
    <Section>
      <div aria-busy="true" className="mt-14 max-w-3xl space-y-5">
        <div aria-hidden="true" className="h-10 w-2/3 bg-cream motion-safe:animate-pulse" />
        <div aria-hidden="true" className="h-4 w-5/6 bg-cream motion-safe:animate-pulse" />
        <div aria-hidden="true" className="h-4 w-1/2 bg-cream motion-safe:animate-pulse" />
      </div>
    </Section>
  );
}
