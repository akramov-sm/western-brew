"use client";

import Image from "next/image";
import { useRef, useState } from "react";

type Photo = { src: string; title: string };
type Props = {
  photos: Photo[];
  labels: { close: string; previous: string; next: string };
};

export function ExperienceGallery({ photos, labels }: Props) {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const active = photos[index];

  function move(step: number) {
    setIndex((current) => (current + step + photos.length) % photos.length);
  }

  return (
    <>
      <ul className="experience-gallery">
        {photos.map((photo, position) => (
          <li key={photo.src}>
            <button type="button" aria-haspopup="dialog" className="experience-gallery-trigger"
              onClick={() => {
                setIndex(position);
                dialog.current?.showModal();
              }}>
              <span className="relative block aspect-[4/3] overflow-hidden">
                <Image src={photo.src} alt="" fill sizes="(max-width: 767px) 82vw, 31vw"
                  className="object-cover transition-transform duration-500 hover:scale-105" />
              </span>
              <span className="block pt-3 text-left font-bold">{photo.title}</span>
            </button>
          </li>
        ))}
      </ul>
      {active && (
        <dialog ref={dialog} className="gallery-dialog" aria-labelledby="experience-gallery-title"
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") move(-1);
            if (event.key === "ArrowRight") move(1);
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) event.currentTarget.close();
          }}>
          <div className="bg-espresso text-cream">
            <header className="flex items-center justify-between gap-3 px-4 py-2">
              <h3 id="experience-gallery-title" className="font-bold">{active.title}</h3>
              <button type="button" aria-label={labels.close} className="grid size-11 place-items-center text-2xl"
                onClick={() => dialog.current?.close()}>×</button>
            </header>
            <div className="relative h-[min(60dvh,600px)]">
              <Image src={active.src} alt={active.title} fill sizes="(max-width: 900px) 94vw, 900px" className="object-contain" />
            </div>
            <div className="flex items-center justify-between px-4 py-2">
              <button type="button" aria-label={labels.previous} className="grid size-11 place-items-center border border-cream/30"
                onClick={() => move(-1)}>←</button>
              <p aria-live="polite" className="text-sm">{index + 1} / {photos.length}</p>
              <button type="button" aria-label={labels.next} className="grid size-11 place-items-center border border-cream/30"
                onClick={() => move(1)}>→</button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
