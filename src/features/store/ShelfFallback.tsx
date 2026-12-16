import type { ReactNode } from "react";
import { useLocale } from "@/contexts/LocaleContext";

export function ShelfFallback({ title, loading, children }: { title: string; loading?: boolean; children?: ReactNode }) {
  const { t } = useLocale();
  const preview = process.env.NODE_ENV === "development" && !loading && children;
  return (
    <div className="space-y-5 font-poppins text-white">
      <h3 className="text-[28px] font-semibold uppercase leading-none sm:text-[32px]">{title}</h3>
      <p role="status" className="text-sm font-semibold text-white/70">
        {loading ? t("common.loading") : preview ? "Local preview only. Purchases are disabled." : t("store.rm.unavailable")}
      </p>
      {preview}
    </div>
  );
}
