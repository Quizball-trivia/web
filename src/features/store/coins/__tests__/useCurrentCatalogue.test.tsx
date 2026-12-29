import { renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { useCurrentCatalogue } from "../useCurrentCatalogue";

it("asks for the catalogue again when something has gone on sale since, once", () => {
  const client = new QueryClient();
  const again = vi.spyOn(client, "invalidateQueries").mockResolvedValue();
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const of = (...slugs: string[]) => slugs.map((slug) => ({ slug })) as never;
  const view = renderHook(({ offers, products }) => useCurrentCatalogue(offers, products), { wrapper, initialProps: { offers: of("a"), products: of("a", "b") } });
  expect(again).not.toHaveBeenCalled();
  view.rerender({ offers: of("a", "new"), products: of("a", "b") });
  view.rerender({ offers: of("new", "a"), products: of("a", "b") });
  expect(again).toHaveBeenCalledTimes(1);
});
