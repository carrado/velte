"use client";

import type { CSSProperties } from "react";
import type { IconProps } from "@/types/common";

/**
 * Material Symbols Outlined icon factory (2026-12-30).
 *
 * Every icon in `src/components/icons/*` is now a direct Material Symbols
 * ligature glyph — no Phosphor or Lucide intermediate. `createIcon` takes
 * the exact symbol name from
 * https://fonts.google.com/icons?icon.set=Material+Symbols+Outlined
 * (e.g. "add", "arrow_back", "shopping_cart").
 */
export function createIcon(glyph: string) {
  const Icon = ({
    size = 24,
    strokeWidth: _strokeWidth,
    weight,
    style,
    className,
    ...props
  }: IconProps) => {
    const fontSize = typeof size === "number" ? `${size}px` : size;
    const filled = weight === "fill" || weight === "duotone";
    const iconStyle: CSSProperties = {
      fontSize,
      width: fontSize,
      height: fontSize,
      fontVariationSettings: `"FILL" ${filled ? 1 : 0}, "wght" ${
        weight === "bold" ? 600 : 400
      }, "GRAD" 0, "opsz" 24`,
      ...style,
    };
    return (
      <span
        aria-hidden="true"
        className={`material-symbols-outlined ${className ?? ""}`}
        style={iconStyle}
        {...(props as Record<string, unknown>)}
      >
        {glyph}
      </span>
    );
  };
  Icon.displayName = glyph;
  return Icon;
}
