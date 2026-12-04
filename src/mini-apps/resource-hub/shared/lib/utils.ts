// SA-RESOURCE-HUB-CLASS-NAME-UTILS
// Keep shadcn class names tidy so variants never fight each other.
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}