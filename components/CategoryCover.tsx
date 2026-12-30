"use client";

import { useState } from "react";

type CategoryCoverProps = {
  src: string | null;
  name: string;
  className?: string;
};

export function CategoryCover({ src, name, className }: CategoryCoverProps) {
  const [failed, setFailed] = useState(!src);

  if (failed || !src) {
    return (
      <div className={`category-fallback ${className ?? ""}`} aria-hidden="true">
        <span>{name.slice(0, 1).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
