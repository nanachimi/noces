import type { CSSProperties } from "react";
import type { ImageVariant, PrivateImageData } from "./types";

export type PictureProps = {
  image: PrivateImageData;
  alt: string;
  /** `sizes` attribute: displayed width per viewport. */
  sizes: string;
  /** Main picture of the page: loaded at once, high priority. */
  priority?: boolean;
  /** Framing, CSS object-position (sources are never cropped). */
  position?: string;
  className?: string;
  imgClassName?: string;
};

const srcSet = (variants: ImageVariant[]) => variants.map((v) => `${v.src} ${v.width}w`).join(", ");

/**
 * <picture> AVIF + WebP from the private route, blurred preview behind and intrinsic size set (no
 * layout shift). A plain <img>: next/image cannot optimise a route behind a session. Server and
 * browser (lightbox) alike.
 */
export function Picture({ image, alt, sizes, priority = false, position = "50% 50%", className, imgClassName }: PictureProps) {
  const style: CSSProperties = { objectPosition: position, backgroundImage: `url(${image.blurDataURL})`, backgroundSize: "cover", backgroundPosition: position };
  const fallback = image.webp[image.webp.length - 1]!;
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={srcSet(image.avif)} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(image.webp)} sizes={sizes} />
      <img
        src={fallback.src}
        width={image.width}
        height={image.height}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : "auto"}
        style={style}
        className={imgClassName}
      />
    </picture>
  );
}
