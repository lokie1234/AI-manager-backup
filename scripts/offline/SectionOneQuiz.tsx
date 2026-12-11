import { useState } from "react";
import base from "../../components/section1/SectionOneSlide14.module.css";
import styles from "./SectionOneQuiz.module.css";

// AI for Managers Section 2, last slide: the Applied Agentic AI Section 1 quiz (components/QuizSlide.tsx SECTION_ONE_QUESTIONS),
// played locally because the bundle has no quiz server; "Gemini" reads "AI" as in the rest of this course.
const QUESTIONS = [
  { q: "Sau khóa học, bạn sẽ tạo Web App bằng công cụ nào?", options: ["AI tạo code (Claude, GPT, Gemini, ...)", "Google Drive", "Gmail", "QR Code"], answer: 0 },
  { q: "Google Sheets giữ vai trò nào trong Web App?", options: ["Frontend", "Business Logic", "Database", "Integrations"], answer: 2 },
  { q: "Theo slide Vai trò của con người, việc nào được nhấn mạnh?", options: ["Hiểu nghiệp vụ", "Viết Framework", "Học thuộc JavaScript", "Quản trị Server"], answer: 0 },
  { q: "Trong ví dụ nhà hàng, Frontend tương ứng với gì?", options: ["Bếp nấu ăn", "Kho nguyên liệu", "Nhân viên nhận order", "GrabFood"], answer: 2 },
  { q: "Trong Web App xin nghỉ, Database là gì?", options: ["Form xin nghỉ", "Kiểm tra phép · Gửi duyệt", "Google Sheets", "Gmail · Google Drive"], answer: 2 },
  { q: "Trong quy trình cơ bản, bước nào đứng ngay sau Google Sheets?", options: ["Tạo code với AI", "Google App Script", "Business Web App", "Google Drive"], answer: 1 },
  { q: "Bước đầu tiên không phải Code hay Prompt, mà là gì?", options: ["Yêu cầu nghiệp vụ", "Thiết kế giao diện", "Triển khai", "Kiểm thử"], answer: 0 },
  { q: "Nội dung nào thuộc nhóm Prompt tốt cần có?", options: ["Mục tiêu · Người dùng · Dữ liệu cần nhập", "HTML · CSS · JavaScript", "Logo · Email · QR Code", "Copy · Paste · Save"], answer: 0 },
  { q: "Khi Authorize, Google cần xác nhận ứng dụng được phép làm gì?", options: ["Đọc Google Sheets", "Tạo Gems", "Tạo QR Code", "Đổi tên folder"], answer: 0 },
  { q: "Khi kiểm thử, dấu hiệu nào cho thấy Web App thành công?", options: ["Google Sheets xuất hiện dòng mới", "Code.gs bị xóa", "URL đổi màu", "AI tự đóng"], answer: 0 },
];

export default function SectionOneQuiz() {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState(-1);
  const done = index >= QUESTIONS.length;
  const question = QUESTIONS[index];
  const pick = (k: number) => { if (picked >= 0) return; setPicked(k); if (k === question.answer) setScore(s => s + 1); };
  const next = () => { setIndex(i => i + 1); setPicked(-1); };
  const restart = () => { setIndex(0); setScore(0); setPicked(-1); };
  const status = done ? (score === QUESTIONS.length ? "Xuất sắc: bạn đã nắm vững toàn bộ quy trình." : "Xem lại các slide trước rồi làm lại để đạt điểm tối đa.")
    : picked < 0 ? "Chọn một đáp án." : picked === question.answer ? "Chính xác!" : `Chưa đúng. Đáp án: ${question.options[question.answer]}.`;
  return (
    <section className={base.slide}>
      <div className={base.canvas}>
        <div className={base.grid} aria-hidden="true" />
        <header className={base.header}>
          <span className={base.dot} />
          <h1>Quiz kiểm tra kiến&nbsp;thức</h1>
        </header>
        <p className={styles.lead}>10 câu hỏi ôn lại quy trình tạo Web App với AI và Google&nbsp;Sheets</p>
        <main className={styles.main}>
          <article className={styles.card}>
            <small>{done ? "HOÀN THÀNH" : `CÂU ${index + 1} / ${QUESTIONS.length}`}</small>
            <h2>{done ? `Bạn trả lời đúng ${score} / ${QUESTIONS.length} câu.` : question.q}</h2>
            {!done && <div className={styles.options} role="group" aria-label="Các lựa chọn">
              {question.options.map((option, k) => (
                <button key={option} type="button" disabled={picked >= 0} onClick={() => pick(k)}
                  data-result={picked < 0 ? undefined : k === question.answer ? "ok" : k === picked ? "bad" : undefined}>
                  <b>{"ABCD"[k]}</b>{option}
                </button>
              ))}
            </div>}
          </article>
          <aside className={styles.side}>
            <h3>Điểm của bạn</h3>
            <strong>{score} / {QUESTIONS.length}</strong>
            <progress value={done ? QUESTIONS.length : index} max={QUESTIONS.length} aria-label="Tiến độ" />
            <p role="status" data-kind={done ? undefined : picked < 0 ? undefined : picked === question.answer ? "good" : "bad"}>{status}</p>
            {!done && picked >= 0 && <button type="button" className={styles.primary} onClick={next}>{index === QUESTIONS.length - 1 ? "Xem kết quả →" : "Câu tiếp theo →"}</button>}
            <button type="button" className={styles.secondary} onClick={restart}>Làm lại</button>
          </aside>
        </main>
      </div>
    </section>
  );
}
