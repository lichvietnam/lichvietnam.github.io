// ===================== GIA ĐÌNH CỦA TÔI =====================
// Dữ liệu riêng (ảnh, sinh nhật, ngày giỗ, lời chào) CHỈ lưu trên máy người dùng (IndexedDB),
// không nằm trong code công khai. Chuyển máy bằng file sao lưu .json.
import { jdFromDate, jdToDate, solar2lunar, lunarMonthLength } from "./lich.js";
const { useState, useRef } = React;

const DB_NAME = "lichvietnam";
const STORE = "kv";
const KEY = "family";
export const FAMILY_FILE_TYPE = "lichvietnam-family";

export const DEFAULT_FAMILY = {
  version: 1,
  greet: { name: "", pronoun: "" },
  subtitle: "",
  albumTitle: "Gia đình mình",
  footer: "",
  splashPhoto: true,
  photos: [],
  events: []
};

export const EVENT_KINDS = {
  sinhnhat: { label: "Sinh nhật", icon: "🎂" },
  gio: { label: "Ngày giỗ", icon: "🕯️" },
  cuoi: { label: "Kỷ niệm cưới", icon: "💍" },
  khac: { label: "Ngày đặc biệt", icon: "⭐" }
};

// ---------- Lưu trữ ----------
function openDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error("no-idb"));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function loadFamily() {
  try {
    const db = await openDB();
    const v = await new Promise((res, rej) => {
      const r = db.transaction(STORE, "readonly").objectStore(STORE).get(KEY);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return normalizeFamily(v);
  } catch (e) {
    return normalizeFamily(null);
  }
}
export async function saveFamily(data) {
  try {
    const db = await openDB();
    await new Promise((res, rej) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(data, KEY);
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    // Xin trình duyệt giữ dữ liệu lâu dài (không tự xoá khi máy đầy bộ nhớ)
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    return true;
  } catch (e) {
    return false;
  }
}
const str = (v, max = 400) => (typeof v === "string" ? v.slice(0, max) : "");
const int = (v, lo, hi) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= lo && n <= hi ? n : null;
};
let idSeq = 0;
export const newId = () => Date.now().toString(36) + (idSeq++).toString(36) + Math.random().toString(36).slice(2, 6);

// Làm sạch dữ liệu (khi đọc từ máy hoặc nhập file) — giữ được file sao lưu của các bản cũ hơn
export function normalizeFamily(raw) {
  const f = JSON.parse(JSON.stringify(DEFAULT_FAMILY));
  if (!raw || typeof raw !== "object") return f;
  const g = raw.greet || {};
  f.greet = { name: str(g.name, 40), pronoun: str(g.pronoun, 20) };
  f.subtitle = str(raw.subtitle, 80);
  f.albumTitle = str(raw.albumTitle, 40) || DEFAULT_FAMILY.albumTitle;
  f.footer = str(raw.footer, 60);
  f.splashPhoto = raw.splashPhoto !== false;
  f.photos = (Array.isArray(raw.photos) ? raw.photos : [])
    .filter(p => p && typeof p.data === "string" && /^data:image\/(jpeg|png|webp|gif);base64,/.test(p.data))
    .map(p => ({ id: str(p.id, 40) || newId(), label: str(p.label, 40), data: p.data }));
  const photoIds = new Set(f.photos.map(p => p.id));
  f.events = (Array.isArray(raw.events) ? raw.events : [])
    .map(e => ({
      id: str(e && e.id, 40) || newId(),
      name: str(e && e.name, 40),
      kind: e && EVENT_KINDS[e.kind] ? e.kind : "sinhnhat",
      cal: e && e.cal === "am" ? "am" : "duong",
      day: int(e && e.day, 1, 31),
      month: int(e && e.month, 1, 12),
      year: int(e && e.year, 1800, 2200),
      photoId: e && photoIds.has(e.photoId) ? e.photoId : "",
      message: str(e && e.message, 500)
    }))
    .filter(e => e.name && e.day && e.month);
  return f;
}
export function hasFamilyData(f) {
  return !!(f && (f.photos.length || f.events.length || f.greet.name || f.subtitle || f.footer));
}

// Thu nhỏ ảnh trước khi lưu (cạnh dài tối đa 900px, JPEG) để app nhẹ, không vượt bộ nhớ trình duyệt
export function resizeImage(file, maxSide = 900, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Không đọc được ảnh"));
    };
    img.src = url;
  });
}

// ---------- Tính ngày sự kiện ----------
// Sự kiện rơi vào ngày dương lịch (d, m, y) không? Ngày âm 30 mà tháng đó thiếu thì tính vào ngày 29.
function eventMatches(ev, d, m, y, lunar) {
  if (ev.cal === "duong") {
    if (ev.day === d && ev.month === m) return true;
    // 29/2 vào năm không nhuận → hiện ngày 28/2
    return ev.day === 29 && ev.month === 2 && m === 2 && d === 28 && new Date(y, 1, 29).getMonth() !== 1;
  }
  if (lunar.leap || ev.month !== lunar.month) return false;
  if (ev.day === lunar.day) return true;
  return ev.day === 30 && lunar.day === 29 && lunarMonthLength(lunar.month, lunar.year, 0) === 29;
}
export function getEventsForDate(family, d, m, y, lunar) {
  if (!family || !family.events.length) return [];
  const l = lunar || solar2lunar(d, m, y);
  return family.events.filter(ev => eventMatches(ev, d, m, y, l)).map(ev => ({ ...ev, ...eventAge(ev, y, l) }));
}
function eventAge(ev, y, lunar) {
  if (!ev.year) return {};
  const n = (ev.cal === "am" ? lunar.year : y) - ev.year;
  if (n <= 0) return {};
  if (ev.kind === "sinhnhat") return { ageText: `${n} tuổi` };
  if (ev.kind === "cuoi") return { ageText: `${n} năm ngày cưới` };
  if (ev.kind === "gio") return { ageText: `giỗ năm thứ ${n}` };
  return { ageText: `${n} năm` };
}
// Map ngày dương → danh sách sự kiện cho 1 tháng đang xem (để đánh dấu trên lưới lịch)
export function getEventsForMonth(family, year, monthIdx) {
  const out = {};
  if (!family || !family.events.length) return out;
  const days = new Date(year, monthIdx + 1, 0).getDate();
  for (let d = 1; d <= days; d++) {
    const evs = getEventsForDate(family, d, monthIdx + 1, year);
    if (evs.length) out[d] = evs;
  }
  return out;
}
// Sự kiện trong N ngày tới (kể cả hôm nay) — hiện nhắc khi mở app
export function getUpcomingEvents(family, today, withinDays = 7) {
  const res = [];
  if (!family || !family.events.length) return res;
  const jd0 = jdFromDate(today.getDate(), today.getMonth() + 1, today.getFullYear());
  for (let i = 0; i <= withinDays; i++) {
    const dt = jdToDate(jd0 + i);
    getEventsForDate(family, dt.day, dt.month, dt.year).forEach(ev => res.push({ ...ev, inDays: i, date: dt }));
  }
  return res;
}
export const photoById = (family, id) => (family.photos.find(p => p.id === id) || {}).data || "";

// ---------- Sao lưu ----------
export async function exportFamily(family) {
  const payload = { type: FAMILY_FILE_TYPE, exportedAt: new Date().toISOString(), ...family };
  const json = JSON.stringify(payload);
  const d = new Date();
  const name = `lich-gia-dinh-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.json`;
  const blob = new Blob([json], { type: "application/json" });
  // iPhone (nhất là khi đã cài ra màn hình chính) tải file không ổn định → dùng bảng Chia sẻ nếu có
  try {
    const file = new File([blob], name, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "Sao lưu Lịch gia đình" });
      return "shared";
    }
  } catch (e) {
    if (e && e.name === "AbortError") return "cancel";
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1000);
  return "downloaded";
}
export async function readFamilyFile(file) {
  const text = await file.text();
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    throw new Error("File không đúng định dạng sao lưu của lịch");
  }
  if (!raw || raw.type !== FAMILY_FILE_TYPE) throw new Error("Đây không phải file sao lưu của Lịch Việt Nam");
  return normalizeFamily(raw);
}

// ===================== GIAO DIỆN =====================
function sectionTitle(theme, text) {
  return <div style={{ fontSize: "10px", letterSpacing: "2px", color: theme.goldText65, margin: "18px 0 8px", textTransform: "uppercase" }}>{text}</div>;
}
const inputStyle = theme => ({
  width: "100%",
  background: theme.cardBgSoft,
  border: `1px solid ${theme.cardBorder}`,
  borderRadius: "8px",
  padding: "9px 10px",
  fontSize: "16px", // ≥16px để iPhone không tự phóng to khi gõ
  color: theme.textMain,
  fontFamily: "EB Garamond, serif",
  outline: "none"
});
const btnStyle = (theme, kind = "ghost") => ({
  background: kind === "solid" ? theme.goldBg15 : kind === "danger" ? theme.redBg18 : "transparent",
  border: `1px solid ${kind === "solid" ? theme.gold : kind === "danger" ? theme.redBorder35 : theme.btnGhostBorder}`,
  color: kind === "solid" ? theme.gold : kind === "danger" ? theme.red : theme.textMuted55,
  borderRadius: "8px",
  padding: "9px 12px",
  fontSize: "14px",
  cursor: "pointer",
  fontFamily: "EB Garamond, serif"
});

export function FamilyAlbum({ family, theme }) {
  const [open, setOpen] = useState(true);
  if (!family.photos.length) return null;
  return (
    <div className="fade-in" style={{ marginBottom: "12px", animationDelay: "130ms" }}>
      <button className="btn-press" onClick={() => setOpen(v => !v)} style={{ width: "100%", background: theme.goldBg08, border: `1px solid ${theme.goldBorder25}`, borderRadius: "10px", color: theme.gold, padding: "9px 12px", fontSize: "13px", cursor: "pointer", fontFamily: "EB Garamond, serif", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>💛 {family.albumTitle || "Gia đình mình"}</span>
        <span style={{ fontSize: "11px", color: theme.goldText6 }}>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="slide-up" style={{ display: "flex", gap: "10px", overflowX: "auto", padding: "12px 4px", marginTop: "6px", scrollSnapType: "x mandatory" }}>
          {family.photos.map(p => (
            <div key={p.id} style={{ flex: "0 0 auto", width: "110px", scrollSnapAlign: "start", textAlign: "center" }}>
              <img src={p.data} alt={p.label} style={{ width: "110px", height: "110px", borderRadius: "14px", objectFit: "cover", border: `2px solid ${theme.goldBorder35}`, boxShadow: theme.shadow }} />
              <div style={{ fontSize: "10px", color: theme.textMuted55, marginTop: "5px" }}>{p.label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function FamilyEventCard({ ev, family, theme }) {
  const k = EVENT_KINDS[ev.kind];
  const photo = photoById(family, ev.photoId);
  return (
    <div className="fade-in" style={{ background: theme.goldBg08, border: `1px solid ${theme.goldBorder35}`, borderRadius: "12px", padding: "14px", marginTop: "8px", textAlign: "center" }}>
      {photo && <img src={photo} alt={ev.name} style={{ width: "76px", height: "76px", borderRadius: "50%", objectFit: "cover", border: `3px solid ${theme.gold}`, boxShadow: theme.shadow, marginBottom: "8px" }} />}
      <div style={{ fontSize: "15px", fontFamily: "Playfair Display, serif", fontWeight: 700, color: theme.textMain, marginBottom: "4px" }}>
        {k.icon} {k.label} {ev.name}
      </div>
      <div style={{ fontSize: "11px", color: theme.goldText65, marginBottom: ev.message ? "6px" : 0 }}>
        {ev.cal === "am" ? `Ngày ${ev.day}/${ev.month} âm lịch` : `Ngày ${ev.day}/${ev.month} dương lịch`}
        {ev.ageText ? ` · ${ev.ageText}` : ""}
      </div>
      {ev.message && <div style={{ fontSize: "12px", color: theme.textMuted55, lineHeight: "1.6", padding: "0 6px" }}>{ev.message}</div>}
    </div>
  );
}

export function UpcomingEvents({ family, theme, today, onPick }) {
  const list = getUpcomingEvents(family, today, 7);
  if (!list.length) return null;
  return (
    <div className="fade-in" style={{ marginBottom: "12px", animationDelay: "125ms", background: theme.goldBg08, border: `1px solid ${theme.goldBorder25}`, borderRadius: "10px", padding: "8px 12px" }}>
      {list.map((ev, i) => {
        const k = EVENT_KINDS[ev.kind];
        const when = ev.inDays === 0 ? "Hôm nay" : ev.inDays === 1 ? "Ngày mai" : `${ev.inDays} ngày nữa`;
        return (
          <div key={ev.id + "-" + i} onClick={() => onPick(ev.date)} style={{ fontSize: "13px", color: theme.textMain, padding: "4px 0", cursor: "pointer", display: "flex", justifyContent: "space-between", gap: "8px" }}>
            <span>{k.icon} {k.label} {ev.name}{ev.ageText ? ` (${ev.ageText})` : ""}</span>
            <span style={{ color: ev.inDays === 0 ? theme.red : theme.gold, whiteSpace: "nowrap", fontWeight: 600 }}>{when} · {ev.date.day}/{ev.date.month}</span>
          </div>
        );
      })}
    </div>
  );
}

const EMPTY_EVENT = { name: "", kind: "sinhnhat", cal: "duong", day: "", month: "", year: "", photoId: "", message: "" };

export function FamilyPanel({ family, onChange, onClose, theme }) {
  const [draft, setDraft] = useState(null); // sự kiện đang thêm/sửa
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const photoInput = useRef(null);
  const importInput = useRef(null);
  const set = patch => onChange({ ...family, ...patch });
  const inp = inputStyle(theme);
  const flash = t => {
    setMsg(t);
    setTimeout(() => setMsg(m => (m === t ? "" : m)), 3500);
  };

  async function addPhotos(files) {
    setBusy(true);
    const added = [];
    for (const f of Array.from(files || [])) {
      try {
        added.push({ id: newId(), label: "", data: await resizeImage(f) });
      } catch (e) {
        flash("⚠️ Có ảnh không đọc được, hãy chọn ảnh JPG/PNG");
      }
    }
    if (added.length) set({ photos: [...family.photos, ...added] });
    setBusy(false);
  }
  function saveDraft() {
    const day = parseInt(draft.day, 10),
      month = parseInt(draft.month, 10);
    const year = draft.year ? parseInt(draft.year, 10) : null;
    if (!draft.name.trim()) return flash("⚠️ Nhập tên người / sự kiện");
    if (!(month >= 1 && month <= 12)) return flash("⚠️ Tháng phải từ 1 đến 12");
    const maxDay = draft.cal === "am" ? 30 : new Date(2024, month, 0).getDate();
    if (!(day >= 1 && day <= maxDay)) return flash(`⚠️ Ngày phải từ 1 đến ${maxDay}`);
    if (draft.year && !(year >= 1800 && year <= 2200)) return flash("⚠️ Năm không hợp lệ (để trống nếu không nhớ)");
    const ev = { ...draft, name: draft.name.trim(), day, month, year, id: draft.id || newId() };
    const events = draft.id ? family.events.map(e => (e.id === draft.id ? ev : e)) : [...family.events, ev];
    set({ events });
    setDraft(null);
  }
  async function doExport() {
    const r = await exportFamily(family);
    if (r === "downloaded") flash("✅ Đã tải file sao lưu — hãy cất vào Zalo Cloud / Google Drive");
    if (r === "shared") flash("✅ Đã gửi file sao lưu");
  }
  async function doImport(file) {
    if (!file) return;
    try {
      const data = await readFamilyFile(file);
      if (hasFamilyData(family) && !window.confirm("Nhập file này sẽ THAY THẾ toàn bộ dữ liệu gia đình đang có trên máy. Tiếp tục?")) return;
      onChange(data);
      flash(`✅ Đã nhập: ${data.photos.length} ảnh, ${data.events.length} ngày đặc biệt`);
    } catch (e) {
      flash("⚠️ " + e.message);
    }
  }
  function clearAll() {
    if (!window.confirm("Xoá toàn bộ ảnh, ngày đặc biệt và lời chào riêng trên máy này? Nên xuất file sao lưu trước.")) return;
    onChange(normalizeFamily(null));
    flash("Đã xoá dữ liệu gia đình trên máy này");
  }
  const sortedEvents = [...family.events].sort((a, b) => a.month - b.month || a.day - b.day);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={onClose}>
      <div className="slide-up" onClick={e => e.stopPropagation()} style={{ width: "100%", maxWidth: "520px", maxHeight: "92vh", overflowY: "auto", background: theme.sheetBg, color: theme.textMain, borderRadius: "18px 18px 0 0", padding: "16px 16px calc(24px + env(safe-area-inset-bottom))", fontFamily: "EB Garamond, serif", boxShadow: theme.shadow }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontFamily: "Playfair Display, serif", fontSize: "19px", fontWeight: 700 }}>👨‍👩‍👦‍👦 Gia đình của tôi</div>
          <button onClick={onClose} style={{ ...btnStyle(theme), padding: "6px 12px" }}>Xong</button>
        </div>
        <div style={{ fontSize: "12px", color: theme.textMuted45, marginTop: "6px", lineHeight: 1.5 }}>
          Mọi thứ ở đây chỉ lưu trên máy này, không ai khác xem được. Nhớ "Xuất file sao lưu" để chuyển sang máy khác.
        </div>
        {msg && <div style={{ marginTop: "10px", padding: "8px 10px", borderRadius: "8px", background: theme.goldBg12, color: theme.textMain, fontSize: "13px" }}>{msg}</div>}

        {sectionTitle(theme, "Ngày đặc biệt")}
        {sortedEvents.length === 0 && !draft && <div style={{ fontSize: "13px", color: theme.textMuted45 }}>Chưa có ngày nào. Thêm sinh nhật, ngày giỗ… (theo ngày dương hoặc âm).</div>}
        {sortedEvents.map(ev => {
          const k = EVENT_KINDS[ev.kind];
          const ph = photoById(family, ev.photoId);
          return (
            <div key={ev.id} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 0", borderBottom: `1px solid ${theme.cardBorder05}` }}>
              {ph ? <img src={ph} alt="" style={{ width: "36px", height: "36px", borderRadius: "50%", objectFit: "cover" }} /> : <div style={{ width: "36px", textAlign: "center", fontSize: "20px" }}>{k.icon}</div>}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "14px" }}>{k.label} {ev.name}</div>
                <div style={{ fontSize: "11px", color: theme.textMuted45 }}>{ev.day}/{ev.month}{ev.year ? "/" + ev.year : ""} {ev.cal === "am" ? "âm lịch" : "dương lịch"}</div>
              </div>
              <button onClick={() => setDraft({ ...ev, year: ev.year || "" })} style={{ ...btnStyle(theme), padding: "5px 9px", fontSize: "12px" }}>Sửa</button>
              <button onClick={() => window.confirm(`Xoá "${k.label} ${ev.name}"?`) && set({ events: family.events.filter(e => e.id !== ev.id) })} style={{ ...btnStyle(theme, "danger"), padding: "5px 9px", fontSize: "12px" }}>Xoá</button>
            </div>
          );
        })}
        {draft ? (
          <div style={{ marginTop: "10px", padding: "12px", borderRadius: "10px", border: `1px solid ${theme.goldBorder25}`, display: "flex", flexDirection: "column", gap: "8px" }}>
            <input style={inp} placeholder="Tên (vd: Bin, Ông nội)" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} />
            <div style={{ display: "flex", gap: "8px" }}>
              <select style={inp} value={draft.kind} onChange={e => setDraft({ ...draft, kind: e.target.value })}>
                {Object.keys(EVENT_KINDS).map(k => <option key={k} value={k}>{EVENT_KINDS[k].icon} {EVENT_KINDS[k].label}</option>)}
              </select>
              <select style={inp} value={draft.cal} onChange={e => setDraft({ ...draft, cal: e.target.value })}>
                <option value="duong">Ngày dương</option>
                <option value="am">Ngày âm</option>
              </select>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <input style={inp} inputMode="numeric" placeholder="Ngày" value={draft.day} onChange={e => setDraft({ ...draft, day: e.target.value })} />
              <input style={inp} inputMode="numeric" placeholder="Tháng" value={draft.month} onChange={e => setDraft({ ...draft, month: e.target.value })} />
              <input style={inp} inputMode="numeric" placeholder="Năm (nếu nhớ)" value={draft.year} onChange={e => setDraft({ ...draft, year: e.target.value })} />
            </div>
            {family.photos.length > 0 && (
              <div>
                <div style={{ fontSize: "12px", color: theme.textMuted45, marginBottom: "4px" }}>Ảnh hiện trong ngày đó:</div>
                <div style={{ display: "flex", gap: "6px", overflowX: "auto", paddingBottom: "4px" }}>
                  <button onClick={() => setDraft({ ...draft, photoId: "" })} style={{ ...btnStyle(theme, draft.photoId ? "ghost" : "solid"), flex: "0 0 auto", width: "52px", height: "52px", padding: 0, fontSize: "11px" }}>Không</button>
                  {family.photos.map(p => (
                    <img key={p.id} src={p.data} alt="" onClick={() => setDraft({ ...draft, photoId: p.id })} style={{ flex: "0 0 auto", width: "52px", height: "52px", borderRadius: "8px", objectFit: "cover", cursor: "pointer", border: `3px solid ${draft.photoId === p.id ? theme.gold : "transparent"}` }} />
                  ))}
                </div>
              </div>
            )}
            <textarea style={{ ...inp, minHeight: "70px", resize: "vertical" }} placeholder="Lời chúc / ghi chú (tuỳ chọn)" value={draft.message} onChange={e => setDraft({ ...draft, message: e.target.value })} />
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button onClick={() => setDraft(null)} style={btnStyle(theme)}>Huỷ</button>
              <button onClick={saveDraft} style={btnStyle(theme, "solid")}>Lưu</button>
            </div>
          </div>
        ) : (
          <button onClick={() => setDraft({ ...EMPTY_EVENT })} style={{ ...btnStyle(theme, "solid"), marginTop: "10px", width: "100%" }}>＋ Thêm ngày đặc biệt</button>
        )}

        {sectionTitle(theme, "Ảnh gia đình")}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
          {family.photos.map((p, i) => (
            <div key={p.id}>
              <div style={{ position: "relative" }}>
                <img src={p.data} alt="" style={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: "10px", display: "block" }} />
                <button onClick={() => window.confirm("Xoá ảnh này?") && set({ photos: family.photos.filter(x => x.id !== p.id), events: family.events.map(e => (e.photoId === p.id ? { ...e, photoId: "" } : e)) })} style={{ position: "absolute", top: "4px", right: "4px", width: "26px", height: "26px", borderRadius: "50%", border: "none", background: "rgba(0,0,0,0.6)", color: "#fff", fontSize: "14px", cursor: "pointer" }}>×</button>
              </div>
              <input style={{ ...inp, fontSize: "13px", padding: "5px 6px", marginTop: "4px" }} placeholder="Chú thích" value={p.label} onChange={e => set({ photos: family.photos.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
            </div>
          ))}
        </div>
        <input ref={photoInput} type="file" accept="image/*" multiple style={{ display: "none" }} onChange={e => { addPhotos(e.target.files); e.target.value = ""; }} />
        <button disabled={busy} onClick={() => photoInput.current.click()} style={{ ...btnStyle(theme, "solid"), marginTop: "10px", width: "100%" }}>{busy ? "Đang xử lý ảnh…" : "＋ Thêm ảnh"}</button>
        <label style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "10px", fontSize: "14px" }}>
          <input type="checkbox" checked={family.splashPhoto} onChange={e => set({ splashPhoto: e.target.checked })} /> Dùng ảnh làm nền màn chào (ngẫu nhiên mỗi lần mở)
        </label>
        <div style={{ marginTop: "8px" }}>
          <div style={{ fontSize: "12px", color: theme.textMuted45, marginBottom: "4px" }}>Tên album</div>
          <input style={inp} value={family.albumTitle} onChange={e => set({ albumTitle: e.target.value })} />
        </div>

        {sectionTitle(theme, "Lời chào & chữ riêng")}
        <div style={{ display: "flex", gap: "8px" }}>
          <div style={{ flex: 2 }}>
            <div style={{ fontSize: "12px", color: theme.textMuted45, marginBottom: "4px" }}>Gọi người dùng là</div>
            <input style={inp} placeholder="vd: vợ yêu" value={family.greet.name} onChange={e => set({ greet: { ...family.greet, name: e.target.value } })} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "12px", color: theme.textMuted45, marginBottom: "4px" }}>Xưng là</div>
            <input style={inp} placeholder="vd: em" value={family.greet.pronoun} onChange={e => set({ greet: { ...family.greet, pronoun: e.target.value } })} />
          </div>
        </div>
        <div style={{ marginTop: "8px" }}>
          <div style={{ fontSize: "12px", color: theme.textMuted45, marginBottom: "4px" }}>Dòng chữ dưới tiêu đề</div>
          <input style={inp} placeholder="vd: 💛 Dành riêng cho cả nhà 💛" value={family.subtitle} onChange={e => set({ subtitle: e.target.value })} />
        </div>
        <div style={{ marginTop: "8px" }}>
          <div style={{ fontSize: "12px", color: theme.textMuted45, marginBottom: "4px" }}>Ký tên cuối trang</div>
          <input style={inp} placeholder="vd: Nhà Bin & Bông" value={family.footer} onChange={e => set({ footer: e.target.value })} />
        </div>

        {sectionTitle(theme, "Sao lưu & chuyển máy")}
        <div style={{ display: "flex", gap: "8px" }}>
          <button onClick={doExport} disabled={!hasFamilyData(family)} style={{ ...btnStyle(theme, "solid"), flex: 1, opacity: hasFamilyData(family) ? 1 : 0.5 }}>⬆️ Xuất file sao lưu</button>
          <button onClick={() => importInput.current.click()} style={{ ...btnStyle(theme, "solid"), flex: 1 }}>⬇️ Nhập file sao lưu</button>
        </div>
        <input ref={importInput} type="file" accept=".json,application/json" style={{ display: "none" }} onChange={e => { doImport(e.target.files[0]); e.target.value = ""; }} />
        <button onClick={clearAll} style={{ ...btnStyle(theme, "danger"), marginTop: "10px", width: "100%" }}>Xoá dữ liệu gia đình trên máy này</button>
      </div>
    </div>
  );
}
