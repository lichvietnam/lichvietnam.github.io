// ===================== PWA: CẬP NHẬT & HƯỚNG DẪN CÀI =====================
const { useState, useEffect } = React;

// Đăng ký service worker; gọi onUpdate(apply) khi có bản mới đang chờ
export function registerSW(onUpdate) {
  if (!("serviceWorker" in navigator)) return;
  const okHost = location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (!okHost) return;
  // Chỉ tải lại khi người dùng bấm "Có bản mới" — lần cài đầu tiên (clients.claim) không được tự tải lại trang
  let accepted = false,
    reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!accepted || reloading) return;
    reloading = true;
    location.reload();
  });
  navigator.serviceWorker.register("./sw.js").then(reg => {
    const offer = w => onUpdate(() => {
      accepted = true;
      w.postMessage("SKIP_WAITING");
    });
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const w = reg.installing;
      if (!w) return;
      w.addEventListener("statechange", () => {
        if (w.state === "installed" && navigator.serviceWorker.controller) offer(w);
      });
    });
    // Mỗi lần mở lại app (từ nền) thì kiểm tra bản mới
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") reg.update().catch(() => {});
    });
  }).catch(() => {});
}

export function UpdateBanner({ apply, theme }) {
  if (!apply) return null;
  return (
    <div onClick={apply} style={{ position: "fixed", left: "50%", transform: "translateX(-50%)", bottom: "calc(16px + env(safe-area-inset-bottom))", zIndex: 2000, background: theme.gold, color: "#1a0b08", padding: "11px 18px", borderRadius: "24px", fontSize: "14px", fontWeight: 700, boxShadow: "0 6px 24px rgba(0,0,0,0.4)", cursor: "pointer", whiteSpace: "nowrap", fontFamily: "EB Garamond, serif" }}>
      ✨ Có bản mới — chạm để cập nhật
    </div>
  );
}

export const isStandalone = () => (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;

function detectEnv() {
  const ua = navigator.userAgent || "";
  const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const inApp = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|Messenger|TikTok/i.test(ua);
  return { ios, android, inApp, mobile: ios || android };
}

const DISMISS_KEY = "lvn_install_dismiss";
export function InstallHint({ theme }) {
  const [prompt, setPrompt] = useState(null);
  const [hidden, setHidden] = useState(() => {
    if (isStandalone()) return true;
    try {
      const t = parseInt(localStorage.getItem(DISMISS_KEY) || "0", 10);
      return Date.now() - t < 7 * 864e5;
    } catch (e) {
      return false;
    }
  });
  useEffect(() => {
    const h = e => {
      e.preventDefault();
      setPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", h);
    const done = () => setHidden(true);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", h);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  const env = detectEnv();
  if (hidden || (!env.mobile && !prompt)) return null;
  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch (e) {}
    setHidden(true);
  };
  let body;
  if (env.inApp) {
    body = <>Đang mở trong ứng dụng khác (Zalo, Facebook…). Bấm <b>•••</b> ở góc trên rồi chọn <b>Mở bằng trình duyệt</b> ({env.ios ? "Safari" : "Chrome"}) để cài lịch vào điện thoại.</>;
  } else if (prompt) {
    body = (
      <>
        Cài lịch ra màn hình chính để mở nhanh như app, dùng được cả khi mất mạng.
        <button onClick={async () => { prompt.prompt(); const r = await prompt.userChoice; if (r && r.outcome === "accepted") setHidden(true); setPrompt(null); }} style={{ display: "block", width: "100%", marginTop: "8px", background: theme.goldBg15, border: `1px solid ${theme.gold}`, color: theme.gold, borderRadius: "8px", padding: "9px", fontSize: "14px", fontWeight: 700, cursor: "pointer", fontFamily: "EB Garamond, serif" }}>📲 Cài lịch vào điện thoại</button>
      </>
    );
  } else if (env.ios) {
    body = <>Cài lịch như app: bấm nút <b>Chia sẻ</b> <svg viewBox="0 0 24 24" width="16" height="16" style={{ verticalAlign: "-2px" }} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" /></svg> (ô vuông có mũi tên lên) → chọn <b>Thêm vào MH chính</b>.</>;
  } else {
    body = <>Cài lịch như app: bấm <b>⋮</b> ở góc trên Chrome → chọn <b>Thêm vào màn hình chính</b> / <b>Cài đặt ứng dụng</b>.</>;
  }
  return (
    <div className="fade-in" style={{ marginBottom: "12px", background: theme.blueBg08, border: `1px solid ${theme.blueBorder25}`, borderRadius: "10px", padding: "10px 12px", fontSize: "13px", color: theme.blueText, lineHeight: 1.55, position: "relative" }}>
      <button onClick={dismiss} aria-label="Đóng" style={{ position: "absolute", top: "4px", right: "6px", background: "none", border: "none", color: theme.blueTextSoft, fontSize: "18px", cursor: "pointer" }}>×</button>
      <div style={{ paddingRight: "18px" }}>📲 {body}</div>
    </div>
  );
}
