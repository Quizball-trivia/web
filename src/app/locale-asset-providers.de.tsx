"use client";

import dictionary from "@/lib/i18n/dictionaries/de";
import { Providers, type ProvidersProps } from "./providers";

export function LocaleAssetProviders(props: ProvidersProps) {
  return <Providers {...props} initialMessages={props.initialMessages ?? (props.initialLocale === "de" ? dictionary : undefined)} />;
}
