import { describe, expect, it } from "vitest";
import {
  buildEditorialPageStructuredData,
  buildResearchReportStructuredData,
  serializeJsonLd,
  SITE_SCHEMA_IDS,
} from "../structured-data";

describe("site structured data", () => {
  it("escapes markup when serializing JSON-LD", () => {
    expect(serializeJsonLd({ value: "</script>" })).toBe('{"value":"\\u003c/script>"}');
  });
});

describe("editorial page structured data", () => {
  it("describes the localized methodology page as part of the site entity graph", () => {
    expect(buildEditorialPageStructuredData({
      locale: "es",
      path: "/editorial-methodology",
      title: "Metodología editorial",
      description: "Cómo revisamos preguntas.",
      pageType: "WebPage",
    })).toMatchObject({
      "@id": "https://quizball.io/es/editorial-methodology#webpage",
      inLanguage: "es",
      dateModified: "2026-08-30",
      isPartOf: { "@id": SITE_SCHEMA_IDS.website },
      about: { "@id": SITE_SCHEMA_IDS.organization },
    });
  });
});

describe("research report structured data", () => {
  it("connects the report article and aggregate dataset to the site graph", () => {
    const result = buildResearchReportStructuredData({
      locale: "es",
      title: "Índice de conocimiento futbolístico",
      description: "Resultados agregados y anónimos.",
    });

    expect(result["@graph"]).toEqual(expect.arrayContaining([
      expect.objectContaining({
        "@type": "Article",
        "@id": "https://quizball.io/es/football-knowledge-index#article",
        publisher: { "@id": SITE_SCHEMA_IDS.organization },
      }),
      expect.objectContaining({
        "@type": "Dataset",
        temporalCoverage: "2026-06-01/2026-08-30",
        distribution: expect.objectContaining({
          contentUrl: "https://quizball.io/data/quizball-football-knowledge-index-2026.csv",
        }),
      }),
    ]));
  });
});
