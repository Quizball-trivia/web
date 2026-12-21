import '@/styles/application-utilities.css';

/** Public, outside the signed-in app: anyone who sees a photograph can see its credit. */
export default function PhotoCreditsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
