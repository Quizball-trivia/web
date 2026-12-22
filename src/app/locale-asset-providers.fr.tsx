"use client";

import dictionary from "@/lib/i18n/dictionaries/fr";
import { Providers, type ProvidersProps } from "./providers";

export function LocaleAssetProviders(props: ProvidersProps) {
  return <Providers {...props} initialMessages={props.initialMessages ?? (props.initialLocale === "fr" ? dictionary : undefined)} />;
}
