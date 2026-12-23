import { cn } from "@/lib/utils";
import { ArtPanel } from "./ArtPanel";

/** The picture on a game's start screen: the same art, colour and pattern as its card on the Play page. */
export function GameStartArt({ slug, className }: { slug: string; className?: string }) {
  return <ArtPanel slug={slug} className={cn("aspect-video w-full rounded-2xl", className)} artClassName="size-[82%]" sizes="(max-width: 480px) 60vw, 300px" priority />;
}
