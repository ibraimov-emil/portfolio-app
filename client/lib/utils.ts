import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Build an absolute URL for a Strapi media file.
 * Strapi returns relative paths like `/uploads/cover.jpg`, so the base URL
 * has to be prepended. Absolute URLs are returned untouched.
 */
export function getStrapiMediaUrl(url?: string | null): string | null {
  if (!url) return null
  if (/^https?:\/\//i.test(url)) return url

  const base =
    process.env.NEXT_PUBLIC_STRAPI_URL ||
    process.env.NEXT_PUBLIC_API_URL_IMAGE

  if (!base) return url

  return `${base.replace(/\/$/, "")}${url.startsWith("/") ? url : `/${url}`}`
}
