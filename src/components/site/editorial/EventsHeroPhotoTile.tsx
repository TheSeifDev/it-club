"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { Memory } from "@/lib/ui/memories";

export function EventsHeroPhotoTile({ memories }: { memories: Memory[] }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (memories.length <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % memories.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [memories.length]);

  if (!memories.length) return null;

  return (
    <>
      {memories.map((memory, index) => (
        <Image
          key={memory.src}
          src={memory.src}
          alt=""
          fill
          sizes="30vw"
          priority={index === 0}
          unoptimized={memory.src.startsWith("/manus-storage")}
          className={`object-cover transition-opacity duration-700 motion-reduce:transition-none ${
            index === active ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
    </>
  );
}
