import Image from "next/image";
import Link from "next/link";
import type { BrowserToy } from "@/lib/seo/browser-toys";

/** Links between the small games, and to them from the language's home page. */
export function ToyCards({ toys }: { toys: readonly BrowserToy[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {toys.map((toy) => (
        <li key={toy.modeId}>
          <Link href={toy.path} prefetch={false} className="flex h-full items-center gap-3 overflow-hidden rounded-xl bg-surface pe-3 hover:bg-raised">
            <Image src={toy.picture} alt="" width={240} height={180} sizes="120px" className="h-24 w-30 shrink-0 object-cover" />
            <span className="min-w-0"><b className="block text-base font-bold">{toy.name}</b><span className="mt-0.5 block text-sm text-white/80">{toy.line}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
