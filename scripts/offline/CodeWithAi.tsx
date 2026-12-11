import base from "../../components/section1/SectionOneSlide14.module.css";
import styles from "./CodeWithAi.module.css";

// AI for Managers Section 2, slide 24: replaces "Bước 1 - Làm quen với Gemini" with any-AI code generation.
const files = [
  { name: "Code.gs", kind: "GS", role: "Server · đọc/ghi Google Sheets", lines: [
    ["k", "function "], ["f", "doGet"], ["t", "() {\n  "], ["k", "return "], ["t", "HtmlService\n    ."], ["f", "createHtmlOutputFromFile"], ["t", "(\n      "], ["s", "'Index'"], ["t", ");\n}\n"],
    ["k", "function "], ["f", "submitLeave"], ["t", "(form) {\n  "], ["k", "const "], ["t", "sheet = SpreadsheetApp\n    ."], ["f", "getActive"], ["t", "()\n    ."], ["f", "getSheetByName"], ["t", "("], ["s", "'Requests'"], ["t", ");\n  sheet."], ["f", "appendRow"], ["t", "([form.name,\n    form.type, form.from]);\n}"],
  ] },
  { name: "Index.html", kind: "HTML", role: "Giao diện · biểu mẫu người dùng", lines: [
    ["k", "<form"], ["t", " id="], ["s", "\"leaveForm\""], ["k", ">"], ["t", "\n  "], ["k", "<input"], ["t", " name="], ["s", "\"name\""], ["k", ">"], ["t", "\n  "], ["k", "<select"], ["t", " name="], ["s", "\"type\""], ["k", ">"], ["t", "…"], ["k", "</select>"], ["t", "\n  "], ["k", "<button>"], ["t", "Gửi đơn"], ["k", "</button>"], ["t", "\n"], ["k", "</form>"], ["t", "\n"], ["k", "<script>"], ["t", "\n  google.script."], ["f", "run"], ["t", "\n    ."], ["f", "submitLeave"], ["t", "(form);\n"], ["k", "</script>"],
  ] },
] as const;

export default function CodeWithAi() {
  return (
    <section className={base.slide}>
      <div className={base.canvas}>
        <div className={base.grid} aria-hidden="true" />
        <div className={base.trace} aria-hidden="true" />
        <header className={base.header}>
          <span className={base.dot} />
          <h1>Bước 1 - Tạo code với&nbsp;AI</h1>
        </header>
        <p className={styles.lead}>Dùng AI bất kỳ (Claude, GPT, Gemini, ...) để tạo mã nguồn cho ứng&nbsp;dụng</p>
        <main className={styles.main}>
          <article className={styles.chat}>
            <div className={styles.models}>{["Claude", "GPT", "Gemini", "..."].map(m => <span key={m}>{m}</span>)}</div>
            <p className={styles.prompt}>Tạo Web App quản lý nghỉ phép chạy trên Google Apps Script, gồm 2 file: Code.gs và Index.html.</p>
            <p className={styles.reply}><b>AI</b> Đây là mã nguồn hoàn chỉnh cho 2&nbsp;file:</p>
          </article>
          <strong className={styles.arrow} aria-hidden="true">→</strong>
          {files.map(file => (
            <article className={styles.file} key={file.name}>
              <div className={styles.bar}><span className={styles.badge}>{file.kind}</span><b>{file.name}</b></div>
              <pre className={styles.code}>{file.lines.map(([type, text], index) => <span key={index} className={styles[type]}>{text}</span>)}</pre>
              <small className={styles.role}>{file.role}</small>
            </article>
          ))}
        </main>
      </div>
    </section>
  );
}
