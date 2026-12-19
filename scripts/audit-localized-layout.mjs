// Run at the web root with Playwright (Chromium) and esbuild installed.
// Optional directory contains one <locale>.json per language. Each object
// maps a category (prompt, answer, name, clue, etc.) to an array of strings.
// These are content stress tests in representative containers. The live
// choice fixture tests typography independently of available host locales.
// Load local assets only. Never write question or answer text to CI logs.
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const { build } = require(process.env.ESBUILD_PATH || "esbuild");
const load = (file) => JSON.parse(readFileSync(file, "utf8"));
const locales = readdirSync("src/messages")
  .filter((f) => /^[a-z]{2}\.json$/.test(f))
  .map((f) => f.slice(0, 2));
const { outputFiles } = await build({
  stdin: {
    contents: `
    export { PossessionQuestionPanel } from './src/components/game/PossessionQuestionPanel';
    export { footballText } from './src/components/game/FootballText';
    export { Button } from './src/components/ui/button';
    export { ChoiceButton } from './src/features/live-show/views/QuestionViews';
  `,
    resolveDir: process.cwd(),
  },
  outfile: "layout.cjs",
  bundle: true,
  platform: "node",
  jsx: "automatic",
  write: false,
  format: "cjs",
  external: ["react", "react-dom"],
  plugins: [
    {
      name: "fixture-locale",
      setup(b) {
        b.onResolve({ filter: /contexts\/LocaleContext$/ }, () => ({
          path: "locale",
          namespace: "fixture",
        }));
        b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
          contents: "export const useLocale=()=>({locale:'en',t:k=>k})",
        }));
      },
    },
  ],
});
const mod = { exports: {} };
new Function("module", "exports", "require", outputFiles[0].text)(
  mod,
  mod.exports,
  require,
);
const { PossessionQuestionPanel, Button, ChoiceButton, footballText } = mod.exports;
function render(component, props) {
  return renderToStaticMarkup(createElement(component, props));
}
const panel = (stack, party) =>
  render(PossessionQuestionPanel, {
    question: {
      id: "sample",
      prompt: "فاز 3-0 في موسم 2025/26 والنتيجة ٢ – ١",
      options: [
        stack ? "Long option for the vertical layout" : "A",
        "B",
        "C",
        "D",
      ],
      correctIndex: 1,
    },
    phase: "playing",
    isPenaltyPhase: false,
    isShotPhase: false,
    isLastAttackPhase: false,
    qIndex: 0,
    totalQuestions: 12,
    timeRemaining: 10,
    showOptions: true,
    selectedAnswer: null,
    answerStates: Array(4).fill("default"),
    opponentAnswer: null,
    onAnswer: () => {},
    partyMatchHeader: party ? {} : null,
  });
const fixtures = {
  grid: panel(false, false),
  stack: panel(true, false),
  party: panel(false, true),
  button: render(Button, { children: "LABEL" }),
  live: render(ChoiceButton, {
    option: { id: "1", label: { en: "ANSWER" }, art: { kind: "shirt", seed: "test", era: 1 } },
    compact: true,
    locale: "en",
    state: "correct",
    share: 1,
  }),
};
let css = "";
for (const name of ["poppins", "globals", "application-utilities"]) {
  const from = resolve("src/styles/" + name + ".css");
  css += (
    await postcss([tailwind()]).process(readFileSync(from, "utf8"), { from })
  ).css;
}
css = css.replace(
  /url\(['"]?(\/(?:fonts|assets\/fonts)\/[^)'"]+\.woff2)['"]?\)/g,
  (_, s) =>
    "url(data:font/woff2;base64," + readFileSync("public" + s, "base64") + ")",
);

function strings(data) {
  if (typeof data === "string") return [data];
  return data && typeof data === "object"
    ? Object.values(data).flatMap(strings)
    : [];
}
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on("console", (msg) => {
    if (msg.type() === "warning") console.warn(msg.text());
  });
  await page.route("**/*", (route) => route.abort());
  await page.setContent(
    "<!doctype html><html><head><style>" +
      css +
      '</style></head><body><main style="max-width:680px;margin:auto"></main></body></html>',
  );
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 850 });
    for (const locale of locales) {
      const messages = load("src/messages/" + locale + ".json");
      const data = process.argv[2]
        ? load(resolve(process.argv[2], locale + ".json"))
        : {};
      data.ui = strings(messages);
      const sample = "W".repeat(40);
      const labels = [
        messages.possession.questionCounter,
        messages.possession.penaltyRound,
        messages.possession.suddenDeath,
      ].map((s) => s.replace(/\{\w+\}/g, "12"));
      const panels = await page.evaluate(
        async ({ fixtures, locale, labels, sample }) => {
          const html = document.documentElement;
          html.lang = locale;
          html.dir = locale === "ar" ? "rtl" : "ltr";
          const root = document.querySelector("main");
          root.innerHTML =
            fixtures.grid +
            fixtures.stack +
            fixtures.party +
            fixtures.button +
            fixtures.live;
          await document.fonts.ready;
          if (locale === "ar")
            await document.fonts.load('700 16px "Quizball Arabic"', "المباراة");
          await Promise.all(
            [400, 600, 700, 900].map((w) =>
              document.fonts.load(w + ' 16px "Poppins"', "Áabc"),
            ),
          );
          // Invisible flight origins intentionally sit 12px outside the prompt.
          // They have no text and the panel gutter already reserves their space.
          root
            .querySelectorAll("[data-splash-anchor]:empty")
            .forEach((el) => el.remove());
          const [grid, stack, party, button, live] = root.children;
          const option = (el) => el.querySelector("[data-mcq-option-index]");
          const templates = {
            grid: [option(grid), "span span"],
            stack: [option(stack), "span span"],
            prompt: [grid.querySelector("p").parentElement, "p"],
            button: [button, null],
            live: [live, "[data-choice-label]"],
          };
          const overflow = (el) =>
            el.scrollWidth > el.clientWidth + 1 ||
            el.scrollHeight > el.clientHeight + 1;
          let bad = 0;
          // Read actual glyph positions, since textContent alone does not detect
          // a score visually changing from 3-0 to 0-3 in a right-to-left line.
          if (locale === "ar") {
            const groups = grid.querySelectorAll("p bdi");
            for (const [n, expected] of ["3-0", "2025/26", "٢ – ١"].entries()) {
              const score = groups[n];
              if (score?.textContent !== expected)
                throw Error("Missing isolated numeric group " + expected);
              const pos = (i) => {
                const range = document.createRange();
                range.setStart(score.firstChild, i);
                range.setEnd(score.firstChild, i + 1);
                return range.getBoundingClientRect().left;
              };
              if (pos(0) >= pos(expected.length - 1))
                throw Error("Reversed numeric group " + expected);
            }
          }
          for (const panel of [grid, stack, party]) {
            const header = Array.from(panel.querySelectorAll("div")).filter(
              (d) => d.textContent === "possession.questionCounter",
            );
            panel.querySelector("p").textContent = sample.repeat(3);
            panel
              .querySelectorAll("[data-mcq-option-index] span span")
              .forEach(
                (el) =>
                  (el.textContent = sample.slice(0, panel === stack ? 40 : 28)),
              );
            for (const label of labels) {
              header.forEach((el) => (el.textContent = label));
              const problems = [
                panel,
                ...panel.querySelectorAll("div,p,span,button"),
              ].filter((el) => el.clientWidth && overflow(el));
              if (problems.length) {
                if (!bad)
                  console.warn(
                    JSON.stringify(
                      problems.map((el) => [
                        el.className.slice(0, 60),
                        el.clientWidth,
                        el.scrollWidth,
                        el.clientHeight,
                        el.scrollHeight,
                      ]),
                    ),
                  );
                bad++;
              }
            }
          }
          window.checkBatch = (kind, items) => {
            root.replaceChildren();
            const rows = items.map((item) => {
              const text = typeof item === "string" ? item : item.text;
              const key = ["answer", "word", "name"].includes(kind)
                ? text.length > 28
                  ? "stack"
                  : "grid"
                : ["label", "ui"].includes(kind)
                  ? "button"
                  : kind === "live"
                    ? "live"
                    : "prompt";
              const [template, selector] = templates[key],
                box = template.cloneNode(true),
                target = selector ? box.querySelector(selector) : box;
              // Only insert escaped server-rendered markup from footballText.
              if (typeof item === "string") target.textContent = text;
              else target.innerHTML = item.markup;
              box.style.width =
                key === "grid" || key === "live" ? "calc(50% - 21px)" : "calc(100% - 32px)";
              root.append(box);
              return [box, target];
            });
            return rows.flatMap(([box, target], index) => {
              const r = box.getBoundingClientRect(),
                t = target.getBoundingClientRect();
              return !r.width ||
                !t.height ||
                (kind === "live" && t.width < 80) ||
                t.left < r.left - 1 ||
                t.right > r.right + 1 ||
                t.top < r.top - 1 ||
                t.bottom > r.bottom + 1 ||
                overflow(target) ||
                overflow(box)
                ? [index]
                : [];
            });
          };
          return bad;
        },
        { fixtures, locale, labels, sample },
      );
      let count = 0,
        bad = panels;
      data.live = data.answer ?? [sample];
      for (const [kind, values] of Object.entries(data)) {
        for (let i = 0; i < values.length; i += 1200) {
          const indices = await page.evaluate(
            ([k, v]) => window.checkBatch(k, v),
            [kind, values.slice(i, i + 1200).map((text) => {
              if (kind === "ui" || kind === "label") return text;
              const parts = footballText(text);
              return typeof parts === "string"
                ? text
                : { text, markup: renderToStaticMarkup(parts) };
            })],
          );
          if (indices.length)
            console.error(
              locale,
              width,
              kind,
              "overflow indices",
              indices.slice(0, 5).map((n) => n + i),
            );
          bad += indices.length;
        }
        count += values.length;
      }
      console.log(
        locale,
        width,
        count,
        "text checks + 9 panel checks, failures",
        bad,
      );
      if (bad) process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
}
