"use client";

import { useEffect, useMemo, useState } from "react";
import AdminWorkspaceNav from "./AdminWorkspaceNav";
import styles from "./AdminReports.module.css";

type Option = { value: string; label: string; folderGroupId?: string; courseId?: string };
type Table = { id: string; label: string; columns: { key: string; label: string }[]; rows: Record<string, string | number>[] };
type Range = "all" | "today" | "custom";

type TrashEntry = { id: string; label: string; count: number; deletedAt: string; daysLeft: number };

const today = () => new Date().toLocaleDateString("en-CA");
const TRASH_DAYS = 30;
const dateTime = (value: string) => new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour12: false });

function TrashPanel({ onRestored }: { onRestored: () => void }) {
  const [entries, setEntries] = useState<TrashEntry[] | null>(null);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/report/trash", { cache: "no-store", signal: controller.signal }).then(async response => {
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || "Không tải được thùng rác.");
      setEntries(payload.entries);
      setPicked(new Set());
      setError("");
    }).catch(failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Không tải được thùng rác."); });
    return () => controller.abort();
  }, [reload]);

  async function act(action: "restore" | "purge") {
    if (action === "purge" && !window.confirm(`Xóa vĩnh viễn ${picked.size} mục? Sau bước này không thể khôi phục.`)) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/report/trash", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ids: [...picked] }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success) throw new Error(payload.message || "Không thực hiện được thao tác.");
      setReload(value => value + 1);
      if (action === "restore") onRestored();
    } catch (failure) {
      window.alert(failure instanceof Error ? failure.message : "Không thực hiện được thao tác.");
    } finally {
      setBusy(false);
    }
  }

  const all = entries ?? [];
  const allPicked = all.length > 0 && all.every(entry => picked.has(entry.id));
  const toggle = (id: string) => setPicked(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  return <>
    <div className={styles.trashBar}>
      <p>Dữ liệu đã xóa được giữ {TRASH_DAYS} ngày, sau đó tự xóa vĩnh viễn.</p>
      <button type="button" className={styles.restore} disabled={!picked.size || busy} onClick={() => void act("restore")}>Khôi phục ({picked.size})</button>
      <button type="button" className={styles.delete} disabled={!picked.size || busy} onClick={() => void act("purge")}>Xóa vĩnh viễn</button>
    </div>
    <div className={styles.tableWrap} aria-busy={busy || entries === null}>
      {error ? <p className={styles.notice} role="alert">{error}</p>
        : entries === null ? <p className={styles.notice}>Đang tải thùng rác…</p>
        : <table className={styles.table}>
          <thead><tr><th><input type="checkbox" aria-label="Chọn tất cả" checked={allPicked} onChange={() => setPicked(allPicked ? new Set() : new Set(all.map(entry => entry.id)))} /></th><th>#</th><th>Mục đã xóa</th><th>Số bản ghi</th><th>Xóa lúc</th><th>Tự xóa sau</th></tr></thead>
          <tbody>
            {all.length === 0 ? <tr><td colSpan={6} className={styles.empty}>Thùng rác trống.</td></tr>
              : all.map((entry, index) => <tr key={entry.id} aria-selected={picked.has(entry.id)}>
                <td><input type="checkbox" aria-label={`Chọn mục ${index + 1}`} checked={picked.has(entry.id)} onChange={() => toggle(entry.id)} /></td>
                <td>{index + 1}</td><td>{entry.label || "—"}</td><td>{entry.count}</td><td>{dateTime(entry.deletedAt)}</td>
                <td>{entry.daysLeft} ngày</td>
              </tr>)}
          </tbody>
        </table>}
    </div>
  </>;
}

export default function AdminReports() {
  const [meta, setMeta] = useState<{ folders: Option[]; courses: Option[]; sections: Option[] }>({ folders: [], courses: [], sections: [] });
  const [folder, setFolder] = useState("all");
  const [course, setCourse] = useState("all");
  const [section, setSection] = useState("all");
  const [range, setRange] = useState<Range>("all");
  const [date, setDate] = useState(today);
  const [tables, setTables] = useState<Table[]>([]);
  const [tab, setTab] = useState("learners");
  const [search, setSearch] = useState("");
  const [loadedQuery, setLoadedQuery] = useState("");
  const [message, setMessage] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [reload, setReload] = useState(0);
  const [showTrash, setShowTrash] = useState(false);

  useEffect(() => {
    fetch("/api/admin/report?mode=sections", { cache: "no-store" }).then(response => response.json()).then(payload => {
      if (payload.success) setMeta({ folders: payload.folders, courses: payload.courses, sections: payload.courseSections });
    }).catch(() => {});
  }, []);

  const query = useMemo(() => {
    const params = new URLSearchParams({ date: range === "all" ? "all" : range === "today" ? today() : date, tzOffset: String(new Date().getTimezoneOffset()), folderId: folder, courseId: course, sectionId: section });
    return params.toString();
  }, [range, date, folder, course, section]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/report?${query}&format=json`, { cache: "no-store", signal: controller.signal }).then(async response => {
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || "Không tải được báo cáo.");
      setTables(payload.tables);
      setSelected(new Set());
      setMessage("");
      setLoadedQuery(query);
    }).catch(error => {
      if (controller.signal.aborted) return;
      setMessage(error instanceof Error ? error.message : "Không tải được báo cáo.");
      setLoadedQuery(query);
    });
    return () => controller.abort();
  }, [query, reload]);

  async function download() {
    setDownloading(true);
    try {
      const response = await fetch(`/api/admin/report?${query}`, { cache: "no-store" });
      if (!response.ok) throw new Error(((await response.json().catch(() => ({}))) as { message?: string }).message || "Không xuất được Excel.");
      const filename = response.headers.get("content-disposition")?.match(/filename="?([^";]+)"?/i)?.[1] ?? "eiu-report.xlsx";
      const url = URL.createObjectURL(await response.blob());
      const link = Object.assign(document.createElement("a"), { href: url, download: filename });
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Không xuất được Excel.");
    } finally {
      setDownloading(false);
    }
  }

  async function deleteSelected() {
    const learnerNote = active?.id === "learners" ? "\n\nXóa học viên sẽ xóa cả phiên đăng nhập và mọi bài nộp (quiz, ý tưởng, bài làm, feedback) của họ trong section đó." : "";
    if (!window.confirm(`Chuyển ${selected.size} dòng đã chọn vào thùng rác? Có thể khôi phục trong ${TRASH_DAYS} ngày.${learnerNote}`)) return;
    setDeleting(true);
    try {
      const response = await fetch("/api/admin/report", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: (active?.rows ?? []).filter(row => selected.has(String(row._ref))).map(row => ({ ...JSON.parse(String(row._ref)), label: `${active?.label} · ${row.name || row.email || ""}${row.scope ? ` · ${row.scope}` : ""}` })) }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success) throw new Error(payload.message || "Không thể xóa dữ liệu.");
      setReload(value => value + 1);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Không thể xóa dữ liệu.");
    } finally {
      setDeleting(false);
    }
  }

  function toggle(ref: string) {
    setSelected(current => {
      const next = new Set(current);
      if (next.has(ref)) next.delete(ref); else next.add(ref);
      return next;
    });
  }

  const courses = meta.courses.filter(item => folder === "all" || item.folderGroupId === folder);
  const sections = meta.sections.filter(item => (folder === "all" || item.folderGroupId === folder) && (course === "all" || item.courseId === course));
  const status = message ? "error" : loadedQuery === query ? "ready" : "loading";
  const active = tables.find(item => item.id === tab) ?? tables[0];
  const needle = search.trim().toLowerCase();
  const rows = active ? active.rows.filter(row => !needle || active.columns.some(column => String(row[column.key]).toLowerCase().includes(needle))) : [];
  const refs = rows.map(row => String(row._ref));
  const allSelected = refs.length > 0 && refs.every(ref => selected.has(ref));

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <span>EIU · LEARNING PLATFORM ADMINISTRATION</span>
          <h1>Báo cáo</h1>
          <p>Học viên, điểm quiz, ý tưởng, bài làm, feedback và đăng ký voucher</p>
        </div>
        <AdminWorkspaceNav showAdmin />
      </header>

      <section className={styles.filters}>
        <label><span>Folder</span>
          <select value={folder} onChange={event => { setFolder(event.target.value); setCourse("all"); setSection("all"); }}>
            <option value="all">Tất cả folder</option>
            {meta.folders.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label><span>Course</span>
          <select value={course} onChange={event => { setCourse(event.target.value); setSection("all"); }}>
            <option value="all">Tất cả course</option>
            {courses.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label><span>Section</span>
          <select value={section} onChange={event => setSection(event.target.value)}>
            <option value="all">Tất cả section</option>
            {sections.map(item => <option key={item.value} value={item.value}>{course === "all" ? `${item.label} · ${meta.courses.find(c => c.value === item.courseId)?.label ?? ""}` : item.label}</option>)}
          </select>
        </label>
        <label><span>Thời gian</span>
          <select value={range} onChange={event => setRange(event.target.value as Range)}>
            <option value="all">Tất cả thời gian</option>
            <option value="today">Hôm nay</option>
            <option value="custom">Chọn ngày</option>
          </select>
        </label>
        {range === "custom" && <label><span>Ngày</span><input type="date" value={date} onChange={event => setDate(event.target.value || today())} /></label>}
        <button type="button" className={styles.download} onClick={() => void download()} disabled={downloading}>{downloading ? "Đang xuất…" : "Tải Excel"}</button>
      </section>

      <nav className={styles.tabs} aria-label="Loại dữ liệu">
        {tables.map(item => <button key={item.id} type="button" aria-pressed={!showTrash && item.id === active?.id} onClick={() => { setTab(item.id); setSelected(new Set()); setShowTrash(false); }}>{item.label}<b>{item.rows.length}</b></button>)}
        <button type="button" className={styles.trashTab} aria-pressed={showTrash} onClick={() => setShowTrash(true)}>Thùng rác</button>
        {!showTrash && <>
        <input type="search" placeholder="Tìm trong bảng…" value={search} onChange={event => setSearch(event.target.value)} />
        <button type="button" className={styles.delete} disabled={!selected.size || deleting} onClick={() => void deleteSelected()}>{deleting ? "Đang xóa…" : `Xóa đã chọn (${selected.size})`}</button>
        </>}
      </nav>

      {showTrash ? <TrashPanel onRestored={() => setReload(value => value + 1)} /> : <div className={styles.tableWrap} aria-busy={status === "loading"}>
        {status === "error" ? <p className={styles.notice} role="alert">{message}</p>
          : !active ? <p className={styles.notice}>Đang tải báo cáo…</p>
          : <table className={styles.table}>
            <thead><tr><th><input type="checkbox" aria-label="Chọn tất cả" checked={allSelected} onChange={() => setSelected(allSelected ? new Set() : new Set(refs))} /></th><th>#</th>{active.columns.map(column => <th key={column.key}>{column.label}</th>)}</tr></thead>
            <tbody>
              {rows.length === 0 ? <tr><td colSpan={active.columns.length + 2} className={styles.empty}>Không có dữ liệu.</td></tr>
                : rows.map((row, index) => <tr key={`${index}-${row._ref}`} aria-selected={selected.has(String(row._ref))}><td><input type="checkbox" aria-label={`Chọn dòng ${index + 1}`} checked={selected.has(String(row._ref))} onChange={() => toggle(String(row._ref))} /></td><td>{index + 1}</td>{active.columns.map(column => <td key={column.key}>{column.key === "url" && row.url ? <a href={String(row.url)} target="_blank" rel="noreferrer">{row.url}</a> : row[column.key]}</td>)}</tr>)}
            </tbody>
          </table>}
      </div>}
    </main>
  );
}
