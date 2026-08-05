import * as React from "react"
import { cn } from "@/lib/utils"

/**
 * Simple image wrapper. Supports object-fit via fittingType ("fill" | "fit").
 */
const Image = React.forwardRef(
  (
    {
      src,
      alt = "",
      fittingType = "fill",
      className,
      onError,
      ...props
    },
    ref
  ) => {
    if (!src) {
      return (
        <div
          ref={ref}
          className={cn("w-full h-full bg-gradient-to-br from-[#E8F2FF] to-[#D6E8FF]", className)}
          aria-hidden
          data-empty-image
        />
      )
    }

    return (
      <img
        ref={ref}
        src={src}
        alt={alt}
        className={cn(
          "w-full h-full",
          fittingType === "fit" ? "object-contain" : "object-cover",
          className
        )}
        onError={onError}
        {...props}
      />
    )
  }
)
Image.displayName = "Image"

export { Image }
