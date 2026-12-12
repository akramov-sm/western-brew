import type { ReactNode } from "react";

const tones = {
  light: "bg-ivory text-espresso",
  cream: "bg-cream text-espresso",
  dark: "bg-espresso text-cream",
  wood: "bg-walnut text-cream",
};

type Props = { id?: string; tone?: keyof typeof tones; children: ReactNode };

export const containerClass = "mx-auto w-full max-w-[1200px] px-5 sm:px-8";

export function Section({ id, tone = "light", children }: Props) {
  return (
    <section id={id} className={`py-20 sm:py-28 ${tones[tone]}`}>
      <div className={containerClass}>{children}</div>
    </section>
  );
}
