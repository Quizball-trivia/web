"use client";

import dictionary from "@/lib/i18n/dictionaries/ru";
import { Providers, type ProvidersProps } from "./providers";

export function LocaleAssetProviders(props: ProvidersProps) {
  return <Providers {...props} initialMessages={props.initialMessages ?? (props.initialLocale === "ru" ? dictionary : undefined)} />;
}
