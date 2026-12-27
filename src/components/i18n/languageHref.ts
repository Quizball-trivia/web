export type LanguageHref = typeof import("./PublicLanguageLink").publicLanguageHref;

let loaded: LanguageHref | undefined;

/** The page-address helper, if it has loaded. */
export const peekLanguageHref = () => loaded;

/** Loads it (it carries the full catalogue of pages). A failed load can be tried again. */
export const loadLanguageHref = (): Promise<LanguageHref> =>
  import("./PublicLanguageLink").then((module) => (loaded = module.publicLanguageHref));
