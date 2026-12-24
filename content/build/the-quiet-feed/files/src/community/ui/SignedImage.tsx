// SignedImage.tsx
// Resolves a private storage PATH into a 1-hour signed link the moment the
// image is rendered, caching it across re-renders so the CDN cache works.

"use client";

import { useEffect, useState } from "react";
import { signedUrl } from "../api";

interface SignedImageProps {
  path: string;
  alt?: string;
  className?: string;
}

export function SignedImage({ path, alt = "Post attachment", className = "" }: SignedImageProps) {
  const [resolved, setResolved] = useState<{ path: string; url: string } | null>(null);
  const [failedPath, setFailedPath] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    signedUrl(path)
      .then((url) => {
        if (active) setResolved({ path, url });
      })
      .catch(() => {
        if (active) setFailedPath(path);
      });
    return () => {
      active = false;
    };
  }, [path]);

  const url = resolved?.path === path ? resolved.url : null;
  const failed = failedPath === path;

  if (failed) {
    return (
      <div className={`flex items-center justify-center rounded-lg bg-neutral-100 text-xs text-neutral-400 ${className}`}>
        Photo unavailable
      </div>
    );
  }

  if (!url) {
    return <div aria-hidden className={`animate-pulse rounded-lg bg-neutral-100 ${className}`} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={`rounded-lg object-cover ${className}`}
    />
  );
}
