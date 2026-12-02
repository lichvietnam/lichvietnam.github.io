// ===================== THEMES =====================
const THEMES = {
  dark: {
    statusBar: "#12060a",
    sheetBg: "#1c0c08",
    label: "🌙 Đêm Cổ Kính",
    bgGradient: "linear-gradient(160deg, #12060a 0%, #1e0c02 40%, #0d1020 100%)",
    orb1: "rgba(180,30,30,0.15)",
    orb2: "rgba(200,149,42,0.12)",
    orb3: "rgba(40,60,180,0.08)",
    textMain: "#f5e6c8",
    textMuted55: "rgba(245,230,200,0.55)",
    textMuted45: "rgba(245,230,200,0.45)",
    textMuted4: "rgba(245,230,200,0.4)",
    textMuted38: "rgba(245,230,200,0.38)",
    textMuted3: "rgba(245,230,200,0.3)",
    textMuted18: "rgba(245,230,200,0.18)",
    gold: "#c8952a",
    goldBright: "#e8b545",
    goldText65: "rgba(200,149,42,0.65)",
    goldText6: "rgba(200,149,42,0.6)",
    goldText55: "rgba(200,149,42,0.55)",
    goldBorder35: "rgba(200,149,42,0.35)",
    goldBorder28: "rgba(200,149,42,0.28)",
    goldBorder25: "rgba(200,149,42,0.25)",
    goldBorder2: "rgba(200,149,42,0.2)",
    goldBg12: "rgba(200,149,42,0.12)",
    goldBg15: "rgba(200,149,42,0.15)",
    goldBg08: "rgba(200,149,42,0.08)",
    goldBg4: "rgba(200,149,42,0.4)",
    cardBg: "rgba(255,255,255,0.04)",
    cardBgSoft: "rgba(255,255,255,0.025)",
    cardBorder: "rgba(255,255,255,0.06)",
    cardBorder05: "rgba(255,255,255,0.05)",
    red: "#e05c5c",
    redBg45: "rgba(180,30,30,0.45)",
    redBorder6: "rgba(220,80,80,0.6)",
    redBg18: "rgba(180,30,30,0.18)",
    redBorder35: "rgba(180,30,30,0.35)",
    blue: "#7ec8e3",
    blueBg08: "rgba(126,200,227,0.08)",
    blueBorder25: "rgba(126,200,227,0.25)",
    blueBg12: "rgba(126,200,227,0.12)",
    blueBorder3: "rgba(126,200,227,0.3)",
    blueText: "#cfeaf5",
    blueTextSoft: "rgba(207,234,245,0.55)",
    shadow: "0 8px 40px rgba(0,0,0,0.5)",
    btnGhostBorder: "rgba(245,230,200,0.15)",
    btnGhostText: "rgba(245,230,200,0.4)"
  },
  light: {
    statusBar: "#fdf6ea",
    sheetBg: "#fbf3e4",
    label: "☀️ Ngày Thanh Nhã",
    bgGradient: "linear-gradient(160deg, #fdf6ea 0%, #f7ecd8 45%, #f2e6ee 100%)",
    orb1: "rgba(180,30,30,0.06)",
    orb2: "rgba(200,149,42,0.10)",
    orb3: "rgba(90,60,160,0.05)",
    textMain: "#3a2210",
    textMuted55: "rgba(58,34,16,0.62)",
    textMuted45: "rgba(58,34,16,0.55)",
    textMuted4: "rgba(58,34,16,0.5)",
    textMuted38: "rgba(58,34,16,0.48)",
    textMuted3: "rgba(58,34,16,0.4)",
    textMuted18: "rgba(58,34,16,0.3)",
    gold: "#a8721c",
    goldBright: "#c9911f",
    goldText65: "rgba(168,114,28,0.85)",
    goldText6: "rgba(168,114,28,0.8)",
    goldText55: "rgba(168,114,28,0.75)",
    goldBorder35: "rgba(168,114,28,0.4)",
    goldBorder28: "rgba(168,114,28,0.32)",
    goldBorder25: "rgba(168,114,28,0.28)",
    goldBorder2: "rgba(168,114,28,0.22)",
    goldBg12: "rgba(168,114,28,0.1)",
    goldBg15: "rgba(168,114,28,0.13)",
    goldBg08: "rgba(168,114,28,0.07)",
    goldBg4: "rgba(168,114,28,0.22)",
    cardBg: "rgba(255,255,255,0.55)",
    cardBgSoft: "rgba(255,255,255,0.4)",
    cardBorder: "rgba(58,34,16,0.08)",
    cardBorder05: "rgba(58,34,16,0.07)",
    red: "#c23b3b",
    redBg45: "rgba(194,59,59,0.14)",
    redBorder6: "rgba(194,59,59,0.4)",
    redBg18: "rgba(194,59,59,0.08)",
    redBorder35: "rgba(194,59,59,0.25)",
    blue: "#2b7ea3",
    blueBg08: "rgba(43,126,163,0.07)",
    blueBorder25: "rgba(43,126,163,0.25)",
    blueBg12: "rgba(43,126,163,0.1)",
    blueBorder3: "rgba(43,126,163,0.3)",
    blueText: "#1d5a75",
    blueTextSoft: "rgba(29,90,117,0.7)",
    shadow: "0 8px 30px rgba(120,90,40,0.15)",
    btnGhostBorder: "rgba(58,34,16,0.15)",
    btnGhostText: "rgba(58,34,16,0.4)"
  },
  color: {
    statusBar: "#041b1a",
    sheetBg: "#062523",
    label: "💎 Ngọc Lam Hoàng Gia",
    bgGradient: "linear-gradient(160deg, #041b1a 0%, #062a29 45%, #1a0f2e 100%)",
    orb1: "rgba(230,100,60,0.15)",
    orb2: "rgba(45,201,168,0.14)",
    orb3: "rgba(140,80,220,0.10)",
    textMain: "#e8f6f1",
    textMuted55: "rgba(232,246,241,0.6)",
    textMuted45: "rgba(232,246,241,0.5)",
    textMuted4: "rgba(232,246,241,0.45)",
    textMuted38: "rgba(232,246,241,0.4)",
    textMuted3: "rgba(232,246,241,0.32)",
    textMuted18: "rgba(232,246,241,0.2)",
    gold: "#2dc9a8",
    goldBright: "#4ee2c0",
    goldText65: "rgba(45,201,168,0.75)",
    goldText6: "rgba(45,201,168,0.7)",
    goldText55: "rgba(45,201,168,0.65)",
    goldBorder35: "rgba(45,201,168,0.4)",
    goldBorder28: "rgba(45,201,168,0.32)",
    goldBorder25: "rgba(45,201,168,0.28)",
    goldBorder2: "rgba(45,201,168,0.22)",
    goldBg12: "rgba(45,201,168,0.14)",
    goldBg15: "rgba(45,201,168,0.16)",
    goldBg08: "rgba(45,201,168,0.09)",
    goldBg4: "rgba(45,201,168,0.35)",
    cardBg: "rgba(255,255,255,0.05)",
    cardBgSoft: "rgba(255,255,255,0.03)",
    cardBorder: "rgba(232,246,241,0.08)",
    cardBorder05: "rgba(232,246,241,0.06)",
    red: "#e8734a",
    redBg45: "rgba(232,115,74,0.4)",
    redBorder6: "rgba(232,115,74,0.55)",
    redBg18: "rgba(232,115,74,0.16)",
    redBorder35: "rgba(232,115,74,0.35)",
    blue: "#9b7fe0",
    blueBg08: "rgba(155,127,224,0.1)",
    blueBorder25: "rgba(155,127,224,0.28)",
    blueBg12: "rgba(155,127,224,0.15)",
    blueBorder3: "rgba(155,127,224,0.32)",
    blueText: "#d8cdf5",
    blueTextSoft: "rgba(216,205,245,0.6)",
    shadow: "0 8px 40px rgba(0,0,0,0.55)",
    btnGhostBorder: "rgba(232,246,241,0.15)",
    btnGhostText: "rgba(232,246,241,0.4)"
  }
};


// ===================== LỜI CHÀO THEO GIỜ (SPLASH) =====================
// Khung giờ dùng chung cho cả lời chào lẫn tâm trạng màu sắc splash
function getTimeBand(hour, minute) {
  const mins = hour * 60 + minute;
  if (mins >= 5 * 60 && mins < 11 * 60 + 30) return "sang";
  if (mins >= 11 * 60 + 30 && mins < 13 * 60) return "trua";
  if (mins >= 13 * 60 && mins < 17 * 60) return "chieu";
  if (mins >= 17 * 60 && mins < 17 * 60 + 30) return "hoanghon";
  if (mins >= 17 * 60 + 30 && mins < 22 * 60) return "toi";
  return "dem";
}
// personal: { name: "vợ yêu", pronoun: "em" } — lấy từ mục Gia đình của tôi (lưu trên máy)
function getGreeting(band, personal) {
  const name = personal && personal.name ? personal.name.trim() : "";
  if (name) {
    const pr = personal.pronoun && personal.pronoun.trim() || "bạn";
    const Name = name.charAt(0).toUpperCase() + name.slice(1);
    const P = {
      sang: `Chào buổi sáng, ${name}! Chúc ${pr} một ngày thật tốt lành!`,
      trua: `${Name} ơi, chúc ${pr} bữa trưa thật ngon miệng!`,
      chieu: `Chúc ${name} có một buổi chiều thật ý nghĩa!`,
      hoanghon: `Chúc ${name} có một buổi chiều thật ý nghĩa!`,
      toi: `Chào buổi tối, ${name}! Hôm nay của ${pr} thế nào?`,
      dem: `Chúc ${name} ngủ ngon và có những giấc mơ thật ngọt ngào!`
    };
    return P[band];
  }
  const TEXT = {
    sang: "Chào buổi sáng! Chúc bạn một ngày tốt lành!",
    trua: "Chúc bạn bữa trưa vui vẻ!",
    chieu: "Chúc bạn có một buổi chiều thật ý nghĩa!",
    hoanghon: "Chúc bạn có một buổi chiều thật ý nghĩa!",
    toi: "Chào buổi tối! Hôm nay bạn thế nào?",
    dem: "Chúc bạn ngủ ngon và có những giấc mơ thật ngọt ngào!"
  };
  return TEXT[band];
}
// Tâm trạng màu sắc riêng cho splash — độc lập với theme lịch, đi theo ánh sáng bầu trời thật
const SPLASH_MOODS = {
  sang: {
    bg: "linear-gradient(160deg, #fff3e9 0%, #ffd9c0 40%, #ffb49b 75%, #ffd6e0 100%)",
    text: "#7a3b2e",
    glow: "rgba(255,154,118,0.55)"
  },
  trua: {
    bg: "linear-gradient(160deg, #fffaf0 0%, #ffedb0 50%, #ffd666 100%)",
    text: "#6b4a12",
    glow: "rgba(255,204,77,0.55)"
  },
  chieu: {
    bg: "radial-gradient(circle at 50% 32%, #e0aa4a 0%, #9a651f 45%, #2b1c0d 100%)",
    text: "#fff3d6",
    glow: "rgba(232,181,69,0.6)"
  },
  hoanghon: {
    bg: "linear-gradient(165deg, #241236 0%, #5b3a7a 42%, #b06ea8 72%, #ffb199 100%)",
    text: "#ffeef7",
    glow: "rgba(201,143,214,0.6)"
  },
  toi: {
    bg: "linear-gradient(180deg, #0a0f2e 0%, #150c33 55%, #1f1338 100%)",
    text: "#e8f0ff",
    glow: "rgba(126,200,227,0.5)"
  },
  dem: {
    bg: "linear-gradient(180deg, #04061a 0%, #0a0f28 55%, #10081f 100%)",
    text: "#dfe6ff",
    glow: "rgba(150,160,230,0.45)"
  }
};


export { THEMES, getTimeBand, getGreeting, SPLASH_MOODS };
