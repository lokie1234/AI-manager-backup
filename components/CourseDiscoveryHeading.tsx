"use client";

import { useLearningLanguage } from "@/lib/learningLanguage";
import styles from "./CourseDiscoveryHeading.module.css";

function OnlineCounter({ count }: { count: number }) {
  const { t } = useLearningLanguage();
  return <span className={styles.onlineCounter} role="status" aria-live="polite" aria-atomic="true" aria-label={t(`${count} learners online`, `${count} học viên trực tuyến`)}>
    <i aria-hidden="true" /><strong>{count}</strong>{" "}<span>{t("online", "trực tuyến")}</span>
  </span>;
}

export default function CourseDiscoveryHeading({ onlineCount }: { onlineCount?: number }) {
  const { t } = useLearningLanguage();
  return <div className={styles.heading}>
    <span className={styles.plainIcon} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="m2 9 10-5 10 5-10 5Z" /><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v6" />
      </svg>
    </span>
    <div className={styles.copy}>
      <div className={styles.eyebrowLine}><span className={styles.eyebrow} aria-hidden="true"><i />{t("YOUR NEXT DISCOVERY")}</span>{onlineCount !== undefined && <OnlineCounter count={onlineCount} />}</div>
      <h1 className={styles.title}>{t("Choose a", "Chọn")} <span className={styles.word}>{t("course")}</span></h1>
    </div>
  </div>;
}
