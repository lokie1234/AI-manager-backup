export type SectionOneDeckItem =
  | { kind: "native"; pdfPage: number }
  | { kind: "slide14"; slide: "gemini-model" }
  | { kind: "html"; slide: "slide3" | "leave-demo" | "slide4" | "idea-results" | "deployment" | "apply-idea" | "realtime-dashboard" }
  | { kind: "showcase" }
  | { kind: "quiz" };

export function buildSectionOneDeckItems(isAdmin: boolean): SectionOneDeckItem[] {
  const items: SectionOneDeckItem[] = [];
  for (let pdfPage = 1; pdfPage <= 38; pdfPage += 1) {
    if (pdfPage === 10) continue;
    if (pdfPage === 3) {
      items.push({ kind: "html", slide: "slide3" });
      items.push({ kind: "html", slide: "leave-demo" });
    }
    else if (pdfPage === 4) items.push({ kind: "html", slide: "slide4" });
    else if (pdfPage === 14) items.push({ kind: "slide14", slide: "gemini-model" });
    else if (pdfPage === 38) {
      items.push({ kind: "showcase" });
      items.push({ kind: "html", slide: "realtime-dashboard" });
    } else items.push({ kind: "native", pdfPage });
    if (pdfPage === 4 && isAdmin) items.push({ kind: "html", slide: "idea-results" });
    if (pdfPage === 34) items.push({ kind: "html", slide: "deployment" });
    if (pdfPage === 37) items.push({ kind: "html", slide: "apply-idea" });
  }
  items.push({ kind: "quiz" });
  return items;
}

type SectionTwoDeckItem = { kind: "content"; page: number } | { kind: "showcase" } | { kind: "quiz" } | { kind: "checkin" };
export const sectionTwoDeckItems: SectionTwoDeckItem[] = [
  // Page 35 (Gems và Skills) is retired.
  ...Array.from({ length: 37 }, (_, index) => ({ kind: "content" as const, page: index + 1 })).filter(item => item.page !== 35),
  { kind: "showcase" },
  { kind: "quiz" },
  { kind: "content", page: 40 },
  { kind: "content", page: 38 },
  { kind: "content", page: 39 },
  // Closing check-in slide, drawn by the Section 1 native renderer (page 39).
  { kind: "checkin" },
];
