"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { ProductImage } from "./product";

/** A product's photos: swipe them, or pick one from the small ones below. */
export function ProductGallery({ urls, name }: { urls: string[]; name: string }) {
  const t = useTranslations();
  const rail = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const sizes = "(min-width: 768px) 560px, 100vw";
  if (urls.length < 2) {
    return (
      <ProductImage
        src={urls[0]}
        alt={name}
        sizes={sizes}
        eager
        className="aspect-square md:rounded-card"
      />
    );
  }
  return (
    <div>
      <div
        ref={rail}
        className="rail scroll-px-0 snap-mandatory md:rounded-card"
        onScroll={(e) => {
          const el = e.currentTarget;
          setAt(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {urls.map((url, i) => (
          <ProductImage
            key={url}
            src={url}
            alt={i === 0 ? name : `${name}, ${i + 1}`}
            sizes={sizes}
            eager={i === 0}
            className="aspect-square w-full"
          />
        ))}
      </div>
      <div className="flex justify-center gap-1 py-2">
        {urls.map((url, i) => (
          <button
            key={url}
            type="button"
            aria-label={t("webPhoto", { n: i + 1, count: urls.length })}
            aria-current={i === at}
            onClick={() =>
              rail.current?.scrollTo({ left: i * rail.current.clientWidth })
            }
            className={`rounded-control border-2 p-0.5 ${i === at ? "border-accent" : "border-transparent"}`}
          >
            <ProductImage
              src={url}
              sizes="56px"
              className="size-12 rounded-chip md:size-14"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
