"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useLiveRefresh, cancelledRefresh } from "@/lib/liveRefresh";
import styles from "./AnswerBoardSlide.module.css";

// options: pick exactly one; anonymous hides names from the class; requireReason keeps the text box mandatory.
export type AnswerBoard = { question: string; hint?: string; key?: string; options?: string[]; anonymous?: boolean; requireReason?: boolean };
type Answer = { id: string; name: string; answer: string; sharedAt: string };
type Props = { scale: number; isAdmin: boolean; sectionId: string; courseTitle?: string; board: AnswerBoard };

// Learners post a short answer; everyone (presenter screen included) sees the live wall.
export default function AnswerBoardSlide({ scale, isAdmin, sectionId, courseTitle, board }: Props) {
  const endpoint = `/api/sections/${encodeURIComponent(sectionId)}/answers${board.key ? `?board=${encodeURIComponent(board.key)}` : ""}`;
  const options = board.options ?? [];
  const textRequired = !options.length || Boolean(board.requireReason);
  const [items, setItems] = useState<Answer[]>([]);
  const [answer, setAnswer] = useState("");
  const [choice, setChoice] = useState("");
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState({ text: "", error: false });

  const readItems = useCallback(async (signal: AbortSignal) => {
    try {
      const response = await fetch(endpoint, { cache: "no-store", signal });
      const payload = await response.json().catch(() => ({}));
      signal.throwIfAborted();
      if (!response.ok) throw new Error(payload.message || "Không thể tải câu trả lời.");
      setItems(Array.isArray(payload.items) ? payload.items : []);
    } catch (error) {
      if (cancelledRefresh(signal)) return;
      setMessage({ text: error instanceof Error ? error.message : "Không thể tải câu trả lời.", error: true });
    } finally {
      if (!cancelledRefresh(signal)) setLoading(false);
    }
  }, [endpoint]);
  const loadItems = useLiveRefresh(readItems);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadItems(), 0);
    const poll = () => { if (document.visibilityState === "visible") void loadItems(false); };
    const interval = window.setInterval(poll, 4_000);
    document.addEventListener("visibilitychange", poll);
    return () => { window.clearTimeout(timer); window.clearInterval(interval); document.removeEventListener("visibilitychange", poll); };
  }, [loadItems]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setMessage({ text: "", error: false });
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answer: [choice, answer.trim()].filter(Boolean).join(" — "), board: board.key, anonymous: board.anonymous, website }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || "Không thể gửi câu trả lời.");
      if (payload.item) setItems(current => [payload.item, ...current.filter(item => item.id !== payload.item.id)]);
      setAnswer("");
      setChoice("");
      setMessage({ text: "Đã gửi. Câu trả lời của bạn đã lên bảng.", error: false });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Không thể gửi câu trả lời.", error: true });
    } finally {
      setSending(false);
    }
  }

  return (
    <section className={styles.root} style={{ transform: `scale(${scale})` }} data-interactive="true" aria-label={board.question}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>{courseTitle} · Cả lớp cùng trả lời</span>
        <h1>{board.question}</h1>
        {board.hint && <p>{board.hint}</p>}
      </header>
      <div className={`${styles.columns} ${isAdmin ? styles.wallOnly : ""}`}>
        <section className={styles.wall}>
          <div className={styles.wallHead}>
            <strong>{items.length} câu trả lời</strong>
            <span className={styles.live}><i /> Cập nhật trực tiếp</span>
          </div>
          {options.length > 0 && <div className={styles.tally}>
            {options.map(option => <span key={option}>{option} <b>{items.filter(item => item.answer.startsWith(option)).length}</b></span>)}
          </div>}
          <div className={styles.cards} aria-live="polite">
            {loading ? <p className={styles.empty}>Đang tải...</p>
              : items.length === 0 ? <p className={styles.empty}>Chưa có câu trả lời. Mời học viên gửi câu đầu tiên!</p>
              : items.map(item => <article key={item.id} className={styles.card}><p>{item.answer}</p>{!board.anonymous && <small>{item.name}</small>}</article>)}
          </div>
          {isAdmin && message.text && <p className={`${styles.message} ${message.error ? styles.error : ""}`} role="status">{message.text}</p>}
        </section>
        {!isAdmin && <form className={styles.form} onSubmit={submit}>
          {options.length > 0 && <fieldset className={styles.options}>
            <legend>Chọn 1 đáp án</legend>
            {options.map(option => <label key={option}><input type="radio" name="answer-board-choice" value={option} checked={choice === option} onChange={() => setChoice(option)} required />{option}</label>)}
          </fieldset>}
          <label htmlFor="answer-board-input">{options.length ? (textRequired ? "Lý do của bạn" : "Lý do (không bắt buộc)") : "Câu trả lời của bạn"}</label>
          <textarea id="answer-board-input" value={answer} onChange={event => setAnswer(event.target.value)} maxLength={200} rows={5} placeholder={options.length ? "Viết ngắn gọn lý do..." : "Ví dụ: lọc email của sếp và khách hàng trước..."} required={textRequired} />
          <label className={styles.honeypot} aria-hidden="true">Trang web<input value={website} onChange={event => setWebsite(event.target.value)} tabIndex={-1} autoComplete="off" /></label>
          <small>{answer.length}/{options.length ? 200 : 280} · {board.anonymous ? "ẩn danh với cả lớp" : "tên bạn hiện kèm câu trả lời"}</small>
          <button type="submit" disabled={sending || (options.length > 0 && !choice) || (textRequired && !answer.trim())}>{sending ? "Đang gửi..." : "Gửi lên bảng"}</button>
          {message.text && <p className={`${styles.message} ${message.error ? styles.error : ""}`} role="status">{message.text}</p>}
        </form>}
      </div>
    </section>
  );
}
