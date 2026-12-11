import type { Metadata } from "next";
import styles from "./plan.module.css";

export const metadata: Metadata = {
  title: "Kế hoạch 2 buổi học · Applied Agentic AI for Business",
  description: "Lịch trình chi tiết 2 session, mỗi session 3 tiếng.",
};

type Row = { time: string; slides?: string; activity: string; fun?: string; pause?: boolean };

const sessions: { title: string; subtitle: string; prep: string; rows: Row[] }[] = [
  {
    title: "Session 1 · Xây Business Web App đầu tiên với Gemini",
    subtitle: "Section 1 · 43 slide · 180 phút",
    prep: "Chuẩn bị trước: tài khoản Google (Drive, Sheets, Apps Script) và truy cập được Gemini.",
    rows: [
      { time: "0:00–0:10", slides: "1–2", activity: "Khởi động, kết quả đầu ra của khóa học", fun: "Bình chọn: “Việc lặp lại nào bạn muốn AI làm thay?”" },
      { time: "0:10–0:25", slides: "3–7", activity: "Định hướng, demo app nghỉ phép hoàn thiện, ý tưởng từ nhu cầu", fun: "Mỗi người gửi 1 ý tưởng app, chiếu “Ý tưởng từ lớp học” ngay trên slide 6" },
      { time: "0:25–0:45", slides: "8–13", activity: "AI không chỉ viết code, quy trình 8 bước, vai trò con người, phần mềm gồm những gì", fun: "Lật thẻ “Nhà hàng”: lớp đoán Frontend, Logic, Database, Integrations là ai trước khi lật" },
      { time: "0:45–1:00", slides: "14–17", activity: "Lab 1: flow, chọn model Gemini, tạo thư mục Drive và Sheets làm database", fun: "Làm theo cặp, báo trạng thái bằng thẻ xanh/đỏ" },
      { time: "1:00–1:10", activity: "Nghỉ 10 phút", pause: true },
      { time: "1:10–1:35", slides: "18–25", activity: "Yêu cầu nghiệp vụ trước, prompt sau: checklist và ví dụ prompt", fun: "Garbage in, garbage out: chạy prompt mơ hồ và prompt đầy đủ, lớp đoán trước kết quả" },
      { time: "1:35–2:05", slides: "26–32", activity: "Apps Script: tạo file, dán code, deploy, authorize, kiểm thử", fun: "Ai có URL chạy được đầu tiên thắng; gửi đơn nghỉ phép cho bạn bên cạnh duyệt" },
      { time: "2:05–2:15", activity: "Nghỉ 10 phút", pause: true },
      { time: "2:15–2:35", slides: "33–39", activity: "Cải tiến bằng AI, làm lại với Design DNA, vòng lặp phát triển", fun: "Chụp màn hình trước và sau Design DNA, đặt cạnh nhau để so sánh" },
      { time: "2:35–2:50", slides: "40–41", activity: "Tự áp dụng với ý tưởng ban đầu, chia sẻ bài làm", fun: "Cả lớp thả emoji bình chọn 3 app hay nhất" },
      { time: "2:50–3:00", slides: "42–43", activity: "Demo dashboard real time, quiz và chốt buổi", fun: "Cả lớp gửi đơn cùng lúc, xem dashboard nhảy số trực tiếp" },
    ],
  },
  {
    title: "Session 2 · AI Business Framework và Gemini SKILL",
    subtitle: "Section 2 · 42 slide · 180 phút",
    prep: "Chuẩn bị trước: mang theo app từ Session 1, tài khoản Gemini dùng được SKILL.",
    rows: [
      { time: "0:00–0:10", slides: "1–4", activity: "Từ Section 1 sang Section 2, mục tiêu buổi học", fun: "Trò “2 thật 1 giả” về những gì đã làm ở Session 1" },
      { time: "0:10–0:20", slides: "5–6", activity: "Sai lầm phổ biến, yêu cầu quyết định chất lượng đầu ra", fun: "Với câu “Tạo giúp tôi một app quản lý”, nhóm nào liệt kê được nhiều điều AI phải tự đoán nhất" },
      { time: "0:20–0:50", slides: "7–14", activity: "Mô phỏng app Báo cáo sự cố: quy trình, dữ liệu, quy tắc, tiêu chí chấp nhận, báo cáo, demo", fun: "Nhập vai theo nhóm 3 người: nhân viên, quản lý, bộ phận an toàn" },
      { time: "0:50–1:05", slides: "15–18", activity: "Vì sao phải làm lại từ đầu, giới thiệu AI Business Framework", fun: "Phân loại nhanh từng thành phần: “dùng lại” hay “viết riêng”?" },
      { time: "1:05–1:15", activity: "Nghỉ 10 phút", pause: true },
      { time: "1:15–1:40", slides: "19–25", activity: "SKILL là gì, bên trong một SKILL, công thức Instructions, business-web-app-builder", fun: "So sánh dễ nhớ: Framework là chuẩn của bếp, SKILL là công thức nấu ăn ai cũng làm theo được" },
      { time: "1:40–2:10", slides: "26–31", activity: "Lab 2: phân tích, tách Framework, tạo SKILL, cài đặt SKILL", fun: "Làm theo cặp; cặp xong trước đi hỗ trợ cặp khác" },
      { time: "2:10–2:20", activity: "Nghỉ 10 phút", pause: true },
      { time: "2:20–2:40", slides: "32–34", activity: "Lưu ý theo gói AI, kiểm tra SKILL, lưu và chia sẻ", fun: "Thử thách 10': dùng SKILL tạo một app hoàn toàn mới, không phải Báo cáo sự cố" },
      { time: "2:40–2:45", slides: "35–36", activity: "Thông điệp “01 Framework, 100 ứng dụng”, dashboard động", fun: "Chiếu nhanh các app vừa tạo bằng cùng một SKILL" },
      { time: "2:45–2:55", slides: "37–38", activity: "Chia sẻ bài làm và quiz", fun: "Công bố điểm quiz và người thắng bảng điểm" },
      { time: "2:55–3:00", slides: "39–42", activity: "Giới hạn của Apps Script, bước tiếp theo Agentic AI 2, feedback", fun: "“Còn một điều nữa…” làm phần gợi tò mò cho khóa tiếp theo, quét QR gửi feedback" },
    ],
  },
];

const principles = [
  ["Đổi nhịp 10–25 phút", "Nghe → làm → thi → chia sẻ, không để một kiểu hoạt động kéo dài."],
  ["Bạn đồng hành", "2 người ngồi cạnh làm một cặp. Kẹt thì hỏi bạn trước, rồi mới hỏi giảng viên."],
  ["Thẻ xanh/đỏ", "Xong thả ✅, kẹt thả 🆘. Giảng viên nhìn là biết lớp đang ở đâu."],
  ["Bảng điểm vui", "Cộng điểm cho ai xong thử thách đầu tiên hoặc giúp được bạn."],
];

export default function PlanPage() {
  return (
    <main className={styles.page}>
      <div className={styles.wrap}>
        <header className={styles.hero}>
          <span className={styles.kicker}>EIU · Kế hoạch giảng dạy</span>
          <h1>Applied Agentic AI for Business</h1>
          <p>2 session × 3 tiếng, có giờ nghỉ, xen kẽ thực hành và trò chơi để lớp luôn vui và tập trung. Số slide theo màn hình giảng viên.</p>
        </header>

        <section className={styles.principles}>
          {principles.map(([title, text]) => (
            <div key={title} className={styles.card}>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </section>

        {sessions.map((session) => (
          <section key={session.title} className={styles.session}>
            <div className={styles.sessionHead}>
              <h2>{session.title}</h2>
              <span>{session.subtitle}</span>
            </div>
            <p className={styles.prep}>{session.prep}</p>
            <div className={styles.tableWrap}>
              <table>
                <thead>
                  <tr><th>Thời gian</th><th>Slide</th><th>Hoạt động</th><th>Cách làm cho vui</th></tr>
                </thead>
                <tbody>
                  {session.rows.map((row) => row.pause ? (
                    <tr key={row.time} className={styles.pause}>
                      <td>{row.time}</td><td colSpan={3}>☕ {row.activity}</td>
                    </tr>
                  ) : (
                    <tr key={row.time}>
                      <td>{row.time}</td><td>{row.slides}</td><td>{row.activity}</td><td>{row.fun}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

        <section className={styles.tips}>
          <h2>Mẹo cho giảng viên</h2>
          <ul>
            <li>Phần dễ trễ giờ nhất là deploy và authorize Apps Script (Session 1, slide 26–32) và cài SKILL (Session 2, slide 28–31). Nếu quá 5', nhờ người xong trước kèm người chậm, giảng viên đi tiếp với cả lớp.</li>
            <li>Chuẩn bị sẵn một bản code app nghỉ phép và một file SKILL hoàn chỉnh. Ai kẹt thì dùng bản này để theo kịp lớp.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
