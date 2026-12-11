"use client";

import styles from "./LearningInnovationIcon.module.css";

type Props = { kind: "folder" | "course" | "section" | "spark"; className?: string; active?: boolean; compact?: boolean };

/** Classic static line icons: folder, book (course) and presentation (section). */
export default function LearningInnovationIcon({ kind, className = "", active = false, compact = false }: Props) {
  return <span className={`${styles.icon} ${compact ? styles.compact : styles.large} ${className}`} data-kind={kind} data-active={active || undefined} aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={compact ? 1.7 : 1.3} strokeLinecap="round" strokeLinejoin="round" focusable="false">
      {kind === "folder" ? <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.6l2 2.2h8.4A1.5 1.5 0 0 1 21 8.7v9.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5Z M3 10h18" />
        : kind === "course" ? <path d="M12 6.5C10.4 5.3 8 4.8 4 5v13c4-.2 6.4.3 8 1.5m0-13c1.6-1.2 4-1.7 8-1.5v13c-4-.2-6.4.3-8 1.5m0-13v13" />
        : kind === "section" ? <path d="M3 4h18M4.5 4v10.5a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1V4M12 15.5V18m-3.5 2.5L12 18l3.5 2.5M8 11l2.5-2.5 2 2L16 7" />
        : <path d="M12 3v3m0 12v3M3 12h3m12 0h3M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />}
    </svg>
  </span>;
}
