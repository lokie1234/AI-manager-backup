import webAppManifest from "../course-content/web-app-development/manifest.json";
import aiForManagersManifest from "../course-content/ai-for-managers/manifest.json";
import sources from "../course-content/sources.json";
export type ShowcaseGuide = { title: string; message: string; cards: { title: string; text: string; logo?: string; logoSrc?: string; detail?: string; code?: string; summary?: string[]; modes?: { title: string; text: string }[]; points?: string[] }[] };

// Course-specific wording for a course-scoped showcase board.
export type ShowcaseText = { title: string; message: string; placeholder?: string };

type CompiledMetadata = { courseId: string; path: string; revision: string; bytes: number; teachingSlides: number; learnerSlides: number; preservesBusinessTemplate: boolean;
  nativeSlides?: { teaching: Record<string, "showcase" | "quiz" | "answers">; learner: Record<string, "showcase" | "quiz" | "answers"> };
  answerBoards?: Record<string, { question: string; hint?: string; key?: string; options?: string[]; anonymous?: boolean; requireReason?: boolean }>;
  showcaseGuide?: ShowcaseGuide;
  showcaseText?: ShowcaseText;
};
export function getCompiledSectionMetadata(sectionId: string): CompiledMetadata | undefined {
  const entry = ({ ...webAppManifest, ...aiForManagersManifest } as Record<string, CompiledMetadata>)[sectionId];
  return entry && sources.some(source => source.sectionId === sectionId && source.courseId === entry.courseId && source.path === entry.path) ? entry : undefined;
}

