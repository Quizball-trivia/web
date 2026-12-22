// Every language at once, for tests: the app reads the one on screen through useFlairCopy.
import type { Locale } from "@/lib/i18n/locale-config";
import { ar } from "./ar";
import { de } from "./de";
import { el } from "./el";
import { en, type FlairCopy } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { id } from "./id";
import { it } from "./it";
import { ka } from "./ka";
import { pt } from "./pt";
import { ru } from "./ru";
import { tr } from "./tr";

export const FLAIR_COPY: Record<Locale, FlairCopy> = { en, ka, es, tr, ru, pt, de, fr, el, it, id, ar };
