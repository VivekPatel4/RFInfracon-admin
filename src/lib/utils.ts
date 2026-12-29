import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatPhoneNumberIntl } from 'react-phone-number-input';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getImages(imagePath: string) {
  if (!imagePath) return "";
  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }
  const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";
  return `${BASE_URL}${imagePath}`;
}

export const formatPhoneNumber = (phoneNumber: string | undefined) => {
  if (!phoneNumber) return "";
  try {
    // formatPhoneNumberIntl handles the formatting based on the country code in the string
    return formatPhoneNumberIntl(phoneNumber) || phoneNumber;
  } catch (error) {
    return phoneNumber;
  }
};

export function slugify(text: string): string {
  if (!text) return "";
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[–—]/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getProjectSlug(project: any): string {
  if (project?.slug && typeof project.slug === "string" && project.slug.trim() !== "") {
    return slugify(project.slug);
  }

  const titleSlug = slugify(project?.title || "");
  const locationSlug = project?.location ? slugify(project.location) : "";

  if (locationSlug && !titleSlug.includes(locationSlug)) {
    return `${titleSlug}-${locationSlug}`;
  }

  return titleSlug || project?._id || "project";
}
