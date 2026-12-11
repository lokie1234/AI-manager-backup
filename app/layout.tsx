import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EIU · Interactive Learning Space",
  description: "AI learning, automation and interactive course experiences at EIU.",
};

// Report reduced motion to every component before hydration, so animated
// scenes, tilts and transitions render their static variants.
const reducedMotion = `(() => {
  const match = window.matchMedia.bind(window);
  window.matchMedia = query => match(String(query)
    .replace(/\\(\\s*prefers-reduced-motion\\s*:\\s*no-preference\\s*\\)/gi, "(max-width: 0px)")
    .replace(/\\(\\s*prefers-reduced-motion\\s*(:\\s*reduce\\s*)?\\)/gi, "(min-width: 0px)"));
})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <head>
        <script dangerouslySetInnerHTML={{ __html: reducedMotion }} />
        <link rel="preconnect" href="https://apis.google.com" />
        <link rel="preconnect" href="https://www.googleapis.com" />
        <link rel="dns-prefetch" href="https://drive.google.com" />
      </head>
      <body>{children}</body>
    </html>
  );
}
