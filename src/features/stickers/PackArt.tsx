import type { CSSProperties } from "react";

import { PackFront, type PackKind } from "./PackFront";

/** A closed Panini pack at any size (the wrapper for its kind). Give it a 5:7 box. */
export function PackArt({ kind = "matchday", className, style }: { kind?: PackKind; className?: string; style?: CSSProperties }) {
  return <PackFront kind={kind} className={className} style={style} />;
}
