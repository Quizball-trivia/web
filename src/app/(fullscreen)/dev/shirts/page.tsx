import { notFound } from "next/navigation";
import { ShirtsPreview } from "./ShirtsPreview";

export default function ShirtsPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <ShirtsPreview />;
}
