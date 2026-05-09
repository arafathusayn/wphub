/* biome-ignore-all lint/security/noDangerouslySetInnerHtml: WP Gutenberg HTML
 * is pre-rendered server-side from a trusted source and baked at build time —
 * never injected from user input. Centralising the suppression in one file
 * keeps every other call site clean. */
import type { CSSProperties, JSX } from "react";

export interface HtmlTextProps {
  html: string | undefined;
  as?: keyof JSX.IntrinsicElements;
  style?: CSSProperties;
  className?: string;
}

export function HtmlText({ html, as = "span", style, className }: HtmlTextProps) {
  const Tag = as as keyof JSX.IntrinsicElements;
  const props = { style, className, dangerouslySetInnerHTML: { __html: html ?? "" } };
  return <Tag {...props} />;
}
