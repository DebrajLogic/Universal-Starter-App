import type { HTMLAttributes } from "react";

type SkeletonProps = HTMLAttributes<HTMLDivElement> & {
  width?: string;
  height?: string;
  rounded?: string;
};

/** Theme-aware shimmer placeholder for shared and mini-app loading states. */
export function Skeleton({
  width = "100%",
  height = "1rem",
  rounded = "rounded-lg",
  className = "",
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-color_3/70 ${rounded} ${className}`}
      style={{ width, height }}
      {...props}
    />
  );
}
