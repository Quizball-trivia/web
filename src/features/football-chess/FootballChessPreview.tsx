"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, Check, Hourglass, Minus, Plus, X } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { ChessPitch, FORMATIONS, FormationPitch, POSITION_COLOR, type ChessPosition, type FormationId } from "./ChessPitch";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;
const POSITIONS: readonly ChessPosition[] = ["keeper", "defender", "playmaker", "winger", "striker"];
const FORMATION_IDS: readonly FormationId[] = ["balanced", "fortress", "counter", "control", "strikePair", "allOut"];
const OUTCOMES = [
  { id: "rightWrong", you: true, rival: false },
  { id: "wrongRight", you: false, rival: true },
  { id: "bothRight", you: true, rival: true },
  { id: "bothWrong", you: false, rival: false },
] as const;

/** Seconds the right answer must beat for a goal: "sure" = any right answer, null = no chance. */
type Window = "sure" | number | null;
const SHOOTING: Array<{ who: "striker" | "midfield" | "defender" | "keeper"; box: Window; edge: Window; long: Window }> = [
  { who: "striker", box: "sure", edge: 4, long: 2 },
  { who: "midfield", box: 2, edge: 2, long: null },
  { who: "defender", box: 2, edge: null, long: null },
  { who: "keeper", box: null, edge: null, long: null },
];

function Section({ title, intro, children, id }: { title: string; intro?: string; children: ReactNode; id: string }) {
  return (
    <section className="mt-10 md:mt-14" data-chess-section={id}>
      <h2 className="text-xl leading-tight text-white md:text-3xl" style={poppins}>{title}</h2>
      {intro && <p className="mt-1.5 max-w-2xl font-poppins text-sm leading-snug text-white/70 md:text-sm">{intro}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Mark({ right }: { right: boolean }) {
  return (
    <span className={cn("flex size-5 items-center justify-center rounded-full", right ? "bg-brand-green" : "bg-brand-red")}>
      {right ? <Check className="size-3 text-white" strokeWidth={3.5} /> : <X className="size-3 text-white" strokeWidth={3.5} />}
    </span>
  );
}

/** What Football Chess is, in short, with a drawn board: the game's rules sheet (`embedded`) or a page of its own. */
export function FootballChessPreview({ embedded = false }: { embedded?: boolean }) {
  const { t } = useLocale();
  const cellText = (window: Window) => {
    if (window === "sure") return <span className="rounded-md bg-brand-green px-2 py-1 text-play-ink">{t("footballChess.shooting.sure")}</span>;
    if (window === null) return <span className="text-white/50" aria-label={t("footballChess.shooting.noChance")}>—</span>;
    return (
      <span className={cn("rounded-md px-2 py-1 tabular-nums", window >= 4 ? "bg-brand-yellow text-black" : "bg-brand-orange text-black")}>
        {t("footballChess.shooting.seconds", { seconds: window })}
      </span>
    );
  };
  const facts = [t("footballChess.facts.team"), t("footballChess.facts.pitch"), t("footballChess.facts.rounds"), t("footballChess.facts.noPowerUps")];
  const steps = (["plan", "answer", "play"] as const).map((id) => ({ id, title: t(`footballChess.round.${id}.title` as const), text: t(`footballChess.round.${id}.text` as const) }));

  return (
    <div className={cn("mx-auto w-full max-w-5xl", embedded ? "pb-10" : "px-4 pb-16 pt-4 md:px-6 md:pt-8")} data-football-chess>
      {!embedded && <Link href="/play" className="inline-flex items-center gap-1.5 font-poppins text-xs font-bold text-white/70 transition-colors hover:text-white">
        <ArrowLeft className="size-3.5" />{t("footballChess.back")}
      </Link>}

      <div className="mt-4 grid items-start gap-6 md:grid-cols-[1fr_minmax(0,360px)] md:gap-10">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {!embedded && <span className="inline-flex items-center gap-1 rounded-full bg-brand-yellow px-2.5 py-1 font-poppins text-xs font-black text-black">
              <Hourglass className="size-3" />{t("footballChess.badge")}
            </span>}
            <span className="font-poppins text-xs font-bold text-white/70">{t("footballChess.kicker")}</span>
          </div>
          <h1 className="mt-3 text-4xl leading-[0.95] text-white md:text-6xl" style={poppins}>{t("playSeason3.chess.title")}</h1>
          <p className="mt-3 font-poppins text-base font-semibold leading-snug text-brand-yellow md:text-xl">{t("footballChess.tagline")}</p>
          <p className="mt-3 max-w-xl font-poppins text-sm leading-relaxed text-white/70">{t("footballChess.intro")}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {facts.map((fact) => (
              <li key={fact} className="rounded-full bg-line/50 px-3 py-1.5 font-poppins text-xs font-bold text-white">{fact}</li>
            ))}
          </ul>
        </div>
        <figure className="mx-auto w-full max-w-[340px] md:max-w-none">
          <div className="overflow-hidden rounded-xl bg-surface-deep p-3 ring-1 ring-line">
            <ChessPitch label={t("footballChess.boardCaption")} />
          </div>
          <figcaption className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-poppins text-xs text-white/70">
            <span className="inline-flex items-center gap-1.5 font-bold text-white/70"><span className="size-2.5 rounded-full bg-brand-blue" />{t("footballChess.you")}</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-white/70"><span className="size-2.5 rounded-full bg-brand-red-soft" />{t("footballChess.rival")}</span>
            <span className="basis-full leading-snug">{t("footballChess.boardCaption")}</span>
          </figcaption>
        </figure>
      </div>

      <Section id="round" title={t("footballChess.round.title")}>
        <ol className="grid gap-3 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.id} className="rounded-xl bg-surface-deep p-4 ring-1 ring-line">
              <span className="flex size-7 items-center justify-center rounded-full bg-brand-yellow text-sm text-black" style={poppins}>{index + 1}</span>
              <h3 className="mt-3 text-base text-white" style={poppins}>{step.title}</h3>
              <p className="mt-1 font-poppins text-sm leading-snug text-white/70">{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="outcomes" title={t("footballChess.outcomes.title")}>
        <div className="grid gap-3 sm:grid-cols-2">
          {OUTCOMES.map((outcome) => (
            <div key={outcome.id} className="flex gap-3 rounded-xl bg-surface-deep p-4 ring-1 ring-line">
              <div className="flex shrink-0 flex-col gap-1.5 pt-0.5">
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-brand-blue" /><Mark right={outcome.you} /></span>
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-brand-red-soft" /><Mark right={outcome.rival} /></span>
              </div>
              <div className="min-w-0">
                <h3 className="text-sm leading-tight text-white" style={poppins}>{t(`footballChess.outcomes.${outcome.id}.label` as const)}</h3>
                <p className="mt-1 font-poppins text-sm leading-snug text-white/70">{t(`footballChess.outcomes.${outcome.id}.text` as const)}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 font-poppins text-xs leading-snug text-white/70">{t("footballChess.outcomes.note")}</p>
      </Section>

      <Section id="positions" title={t("footballChess.positions.title")} intro={t("footballChess.positions.intro")}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {POSITIONS.map((pos) => (
            <div key={pos} className="rounded-xl bg-surface-deep p-4 ring-1 ring-line">
              <h3 className="flex items-center gap-2 text-sm text-white" style={poppins}>
                <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: POSITION_COLOR[pos] }} />
                {t(`footballChess.positions.${pos}.name` as const)}
              </h3>
              <p className="mt-2 flex gap-1.5 font-poppins text-xs leading-snug text-white/70">
                <Plus className="mt-0.5 size-3.5 shrink-0 text-brand-green-light" strokeWidth={3} />{t(`footballChess.positions.${pos}.plus` as const)}
              </p>
              <p className="mt-1.5 flex gap-1.5 font-poppins text-xs leading-snug text-white/70">
                <Minus className="mt-0.5 size-3.5 shrink-0 text-brand-red-light" strokeWidth={3} />{t(`footballChess.positions.${pos}.minus` as const)}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="shooting" title={t("footballChess.shooting.title")} intro={t("footballChess.shooting.intro")}>
        <div className="overflow-hidden rounded-xl bg-surface-deep ring-1 ring-line">
          <table className="w-full table-fixed font-poppins text-xs md:text-sm">
            <thead>
              <tr className="text-left text-xs text-white/50 md:text-xs">
                <th className="w-[34%] px-3 py-2.5 font-bold md:px-4">{t("footballChess.shooting.shooter")}</th>
                <th className="px-1 py-2.5 text-center font-bold">{t("footballChess.shooting.box")}</th>
                <th className="px-1 py-2.5 text-center font-bold">{t("footballChess.shooting.edge")}</th>
                <th className="px-1 py-2.5 text-center font-bold">{t("footballChess.shooting.long")}</th>
              </tr>
            </thead>
            <tbody>
              {SHOOTING.map((row) => (
                <tr key={row.who} className="border-t border-line">
                  <th scope="row" className="px-3 py-3 text-left font-bold text-white md:px-4">
                    {row.who === "midfield" ? t("footballChess.shooting.midfield") : t(`footballChess.positions.${row.who}.name` as const)}
                  </th>
                  {[row.box, row.edge, row.long].map((window, index) => (
                    <td key={index} className="px-1 py-3 text-center text-xs font-black md:text-xs">{cellText(window)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 font-poppins text-xs leading-snug text-white/70">{t("footballChess.shooting.note")}</p>
      </Section>

      <Section id="formations" title={t("footballChess.formations.title")} intro={t("footballChess.formations.intro")}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {FORMATION_IDS.map((id) => (
            <div key={id} className="rounded-xl bg-surface-deep p-3 ring-1 ring-line md:p-4">
              <FormationPitch id={id} />
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <h3 className="min-w-0 text-sm leading-tight text-white md:text-base" style={poppins}>{t(`footballChess.formations.${id}.name` as const)}</h3>
                <span className="shrink-0 font-poppins text-xs font-black tabular-nums text-brand-yellow">{FORMATIONS[id].shape}</span>
              </div>
              <p className="mt-1 font-poppins text-xs leading-snug text-white/70">{t(`footballChess.formations.${id}.idea` as const)}</p>
            </div>
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
          {POSITIONS.map((pos) => (
            <li key={pos} className="inline-flex items-center gap-1.5 font-poppins text-xs font-bold text-white/70">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: POSITION_COLOR[pos] }} />{t(`footballChess.positions.${pos}.name` as const)}
            </li>
          ))}
        </ul>
      </Section>

      {!embedded && <div className="mt-12 flex flex-col items-start gap-4 rounded-xl bg-surface p-5 md:flex-row md:items-center md:justify-between md:p-6">
        <div>
          <h2 className="flex items-center gap-2 text-xl text-white" style={poppins}><Hourglass className="size-5 text-brand-yellow" />{t("footballChess.footer.title")}</h2>
          <p className="mt-1 max-w-xl font-poppins text-sm leading-snug text-white">{t("footballChess.footer.text")}</p>
        </div>
        <Link href="/play" className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-brand-yellow px-5 text-sm text-black transition-[filter] hover:brightness-105" style={poppins}>
          {t("footballChess.back")}
        </Link>
      </div>}
    </div>
  );
}
