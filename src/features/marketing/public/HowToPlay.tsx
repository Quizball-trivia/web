export function HowToPlay({ title, steps }: { title: string; steps: readonly string[] }) {
  return (
    <section className="mt-4 max-w-3xl md:mt-0">
      <h2 className="text-xl font-bold uppercase md:text-2xl">{title}</h2>
      <ol className="mt-4 space-y-3">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-yellow text-sm font-black text-black">{index + 1}</span>
            <p className="pt-0.5 text-sm leading-relaxed text-white/85 md:text-base">{step}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
