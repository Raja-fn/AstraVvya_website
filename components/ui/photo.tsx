"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

import { env } from "@/lib/env";

/** A picture that fills its box, or [children] when there's none. */
export function Photo({
  src,
  alt = "",
  sizes,
  className = "",
  eager = false,
  children,
}: {
  src: string | null;
  alt?: string;
  sizes: string;
  /** Size and shape of the box. */
  className?: string;
  /** For the main picture of a page. */
  eager?: boolean;
  children: ReactNode;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {src && failed !== src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
          unoptimized={!src.startsWith("/images/") && !src.startsWith(`${env.supabaseUrl}/storage/`)}
          onError={() => setFailed(src)}
          className="object-cover"
        />
      ) : (
        children
      )}
    </div>
  );
}
