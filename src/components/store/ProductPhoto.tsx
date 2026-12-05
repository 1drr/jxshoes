"use client";

import { useRef, type PointerEvent } from "react";

export function ProductPhoto({ src, alt }: { src: string; alt: string }) {
  const image = useRef<HTMLImageElement>(null);

  const followCursor = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || !image.current) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = Math.max(0, Math.min(100, (event.clientX - bounds.left) / bounds.width * 100));
    const y = Math.max(0, Math.min(100, (event.clientY - bounds.top) / bounds.height * 100));
    image.current.style.transformOrigin = `${x}% ${y}%`;
    event.currentTarget.dataset["zoomed"] = "true";
  };

  const reset = (event: PointerEvent<HTMLDivElement>) => {
    delete event.currentTarget.dataset["zoomed"];
  };

  return (
    <div className="product-photo aspect-[4/5] overflow-hidden rounded-md bg-muted"
      onPointerEnter={followCursor} onPointerMove={followCursor}
      onPointerLeave={reset} onPointerCancel={reset}>
      <img
        ref={image}
        src={src}
        alt={alt}
        draggable={false}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = "/images/p-tee-teal.jpg";
        }}
        className="size-full object-cover"
      />
    </div>
  );
}