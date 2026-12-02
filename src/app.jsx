import { TIMEZONE, jdFromDate, jdToDate, CAN, CHI, MONTHS_VI, solar2lunar, lunar2solar, getLeapMonthOfYear, getYearCanChi, getAnimal, getDayCanChi, getHourCanChi, TRUC_INFO, TRUC_RATING_COLOR, getBadDayWarning, getGioHoangDao, SOLAR_TERMS, getTietKhiInfo, getYearTietKhi, SEASON_GROUPS, getSunLongitudeDeg, orbitPoint, describeArc, getTuTru, getTrucTheoTiet, lunarMonthLength, getFestival, SOLAR_HOLIDAYS, DAYS_VI, getDaysInMonth, buildCalendarGrid, fmtDate } from "./lich.js";
import { THEMES, getTimeBand, getGreeting, SPLASH_MOODS } from "./themes.js";
import { loadFamily, saveFamily, FamilyAlbum, FamilyEventCard, FamilyPanel, UpcomingEvents, getEventsForDate, getEventsForMonth, EVENT_KINDS } from "./family.jsx";
import { registerSW, UpdateBanner, InstallHint } from "./pwa.jsx";
const {
  useState,
  useEffect,
  useMemo,
  useRef
} = React;
const YEAR_MIN = 1800,
  YEAR_MAX = 2200;
const SPLASH_KEY = "lvn_splash_shown";
const THEME_KEY = "lvn_theme";
const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  }
};

// ===================== MAIN COMPONENT =====================
function LichAmVietNam({
  family,
  setFamily,
  updateApply
}) {
  // "Hôm nay" tự đổi khi qua nửa đêm hoặc khi mở lại app từ nền
  const [today, setToday] = useState(() => new Date());
  const todayKey = today.toDateString();
  useEffect(() => {
    const tick = () => {
      const n = new Date();
      if (n.toDateString() !== todayKey) setToday(n);
    };
    const iv = setInterval(tick, 60000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(iv);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [todayKey]);
  const [showFamily, setShowFamily] = useState(false);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(today);
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const detailRef = useRef(null);
  useEffect(() => {
    if (showDetail && detailRef.current) {
      setTimeout(() => {
        detailRef.current && detailRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }, 60);
    }
  }, [showDetail, selectedDate]);
  const [showTietKhi, setShowTietKhi] = useState(false);
  const [showConverter, setShowConverter] = useState(false);
  const [convMode, setConvMode] = useState("d2a"); // "d2a" = Dương->Âm, "a2d" = Âm->Dương
  const [convDay, setConvDay] = useState(today.getDate());
  const [convMonth, setConvMonth] = useState(today.getMonth() + 1);
  const [convYear, setConvYear] = useState(today.getFullYear());
  const [convLeap, setConvLeap] = useState(false);
  const [convResult, setConvResult] = useState(null);
  const [convError, setConvError] = useState("");
  const [themeKey, setThemeKey] = useState(() => THEMES[store.get(THEME_KEY)] ? store.get(THEME_KEY) : "dark");
  const theme = THEMES[themeKey];
  useEffect(() => {
    store.set(THEME_KEY, themeKey);
    document.body.style.background = theme.statusBar;
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", theme.statusBar);
  }, [themeKey]);

  // Splash chào mừng lúc mở app: chữ chạy dần, sáng dần, ~3s rồi vào lịch
  const timeBand = useMemo(() => getTimeBand(today.getHours(), today.getMinutes()), []);
  const greeting = useMemo(() => getGreeting(timeBand, family.greet), [timeBand]);
  const splashMood = SPLASH_MOODS[timeBand];
  // Màn chào chỉ hiện 1 lần mỗi phiên mở app, chạm để bỏ qua
  const [splashPhase, setSplashPhase] = useState(() => {
    try {
      return sessionStorage.getItem(SPLASH_KEY) ? "done" : "typing";
    } catch (e) {
      return "typing";
    }
  }); // typing -> fadeout -> done
  const [typedLen, setTypedLen] = useState(0);
  const [splashPhoto] = useState(() => family.splashPhoto && family.photos.length ? family.photos[Math.floor(Math.random() * family.photos.length)].data : "");
  useEffect(() => {
    if (splashPhase === "done") return;
    try {
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch (e) {}
    const typeDurationMs = 1400;
    const stepMs = Math.max(25, typeDurationMs / greeting.length);
    let count = 0;
    const typer = setInterval(() => {
      count++;
      setTypedLen(count);
      if (count >= greeting.length) clearInterval(typer);
    }, stepMs);
    // Dùng dạng hàm: nếu người dùng đã chạm bỏ qua thì không đưa màn chào quay lại
    const fadeTimer = setTimeout(() => setSplashPhase(p => p === "typing" ? "fadeout" : p), 2300);
    const doneTimer = setTimeout(() => setSplashPhase("done"), 3000);
    return () => {
      clearInterval(typer);
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, []);
  const todayLunar = useMemo(() => solar2lunar(today.getDate(), today.getMonth() + 1, today.getFullYear()), [todayKey]);
  const grid = useMemo(() => buildCalendarGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const selLunar = useMemo(() => solar2lunar(selectedDate.getDate(), selectedDate.getMonth() + 1, selectedDate.getFullYear()), [selectedDate]);
  const animal = getAnimal(selLunar.year);
  const selJd = useMemo(() => jdFromDate(selectedDate.getDate(), selectedDate.getMonth() + 1, selectedDate.getFullYear()), [selectedDate]);
  const festival = getFestival(selLunar.day, selLunar.month, selLunar.leap, selJd);
  const solarHoliday = SOLAR_HOLIDAYS[`${selectedDate.getDate()}-${selectedDate.getMonth() + 1}`];
  const familyEvents = useMemo(() => getEventsForDate(family, selectedDate.getDate(), selectedDate.getMonth() + 1, selectedDate.getFullYear(), selLunar), [family, selectedDate, selLunar]);
  const monthEvents = useMemo(() => getEventsForMonth(family, viewYear, viewMonth), [family, viewYear, viewMonth]);
  // Tứ Trụ: Trụ Năm đổi ở Lập Xuân, Trụ Tháng theo Tiết
  const tuTru = useMemo(() => getTuTru(selectedDate.getDate(), selectedDate.getMonth() + 1, selectedDate.getFullYear(), 0, TIMEZONE), [selectedDate]);
  const dayCanChi = useMemo(() => getDayCanChi(selJd), [selJd]);
  const truc = useMemo(() => getTrucTheoTiet(selectedDate.getDate(), selectedDate.getMonth() + 1, selectedDate.getFullYear(), TIMEZONE), [selectedDate]);
  const gioHoangDao = useMemo(() => getGioHoangDao(dayCanChi.chiIdx, dayCanChi.canIdx), [dayCanChi]);
  const gioTy = useMemo(() => getHourCanChi(dayCanChi.canIdx, 0), [dayCanChi]);
  const badDay = useMemo(() => getBadDayWarning(selLunar.day), [selLunar.day]);
  const tietKhi = useMemo(() => getTietKhiInfo(selectedDate.getDate(), selectedDate.getMonth() + 1, selectedDate.getFullYear(), TIMEZONE), [selectedDate]);
  const yearTietKhi = useMemo(() => getYearTietKhi(selectedDate.getFullYear(), TIMEZONE), [selectedDate]);
  const tkByIdx = useMemo(() => {
    const m = {};
    yearTietKhi.forEach(t => {
      m[t.idx] = t;
    });
    return m;
  }, [yearTietKhi]);
  const thangTru = tuTru.month;
  const earthAngle = useMemo(() => (getSunLongitudeDeg(selJd, TIMEZONE) + 180) % 360, [selJd]);
  // Năm âm lịch tương ứng với tháng dương lịch đang xem (lấy ngày giữa tháng để tránh lệch đầu/cuối tháng) — đặt TRƯỚC early-return của splash để không vi phạm Rules of Hooks
  const viewLunarYear = useMemo(() => solar2lunar(15, viewMonth + 1, viewYear).year, [viewYear, viewMonth]);
  const leapMonthOfViewYear = useMemo(() => getLeapMonthOfYear(viewLunarYear, TIMEZONE), [viewLunarYear]);
  // Ô chọn năm: tự cuộn tới năm đang xem
  const yearPickerRef = useRef(null);
  useEffect(() => {
    if (!showYearPicker || !yearPickerRef.current) return;
    const el = yearPickerRef.current.querySelector(`[data-year="${viewYear}"]`);
    if (el) el.scrollIntoView({ block: "center" });
  }, [showYearPicker]);
  // Vuốt trái/phải trên lưới lịch để đổi tháng
  const touchRef = useRef(null);
  const onGridTouchStart = e => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
  };
  const onGridTouchEnd = e => {
    const st = touchRef.current;
    touchRef.current = null;
    if (!st) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - st.x,
      dy = t.clientY - st.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) dx < 0 ? nextMonth() : prevMonth();
  };
  if (splashPhase !== "done") {
    return (
      <div onClick={e => {
        // Không gỡ màn chào ngay: giữ lớp phủ thêm chút để cú chạm không "lọt" xuống nút bên dưới
        e.preventDefault();
        e.stopPropagation();
        if (splashPhase !== "typing") return;
        setSplashPhase("fadeout");
        setTimeout(() => setSplashPhase("done"), 450);
      }} style={{ position: "fixed", inset: 0, zIndex: 9999, overflow: "hidden", cursor: "pointer", opacity: splashPhase === "fadeout" ? 0 : 1, transition: "opacity 0.9s ease" }}>
        {splashPhoto && <img src={splashPhoto} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
        <div className="splash-gradient" style={{ position: "absolute", inset: 0, background: splashMood.bg, backgroundSize: "220% 220%", opacity: splashPhoto ? 0.8 : 1 }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 30px" }}>
          <div className="splash-text" style={{ textAlign: "center", fontFamily: "Playfair Display, serif", position: "relative", zIndex: 1, fontSize: "23px", fontWeight: 700, color: splashMood.text, maxWidth: "320px", textShadow: `0 0 24px ${splashMood.glow}`, lineHeight: 1.55 }}>
            {greeting.slice(0, typedLen)}
            <span className="blink-cursor" style={{ color: splashMood.text }}>▍</span>
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: "calc(24px + env(safe-area-inset-bottom))", textAlign: "center", fontSize: "12px", color: splashMood.text, opacity: 0.6, fontFamily: "EB Garamond, serif" }}>Chạm để vào lịch</div>
      </div>
    );
  }
  function prevMonth() {
    if (viewMonth === 0) {
      setViewYear(y => y - 1);
      setViewMonth(11);
    } else setViewMonth(m => m - 1);
  }
  function nextMonth() {
    if (viewMonth === 11) {
      setViewYear(y => y + 1);
      setViewMonth(0);
    } else setViewMonth(m => m + 1);
  }
  function goToday() {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDate(today);
    setShowDetail(true);
  }
  function handleConvert() {
    setConvError("");
    setConvResult(null);
    const d = parseInt(convDay, 10),
      m = parseInt(convMonth, 10),
      y = parseInt(convYear, 10);
    if (!d || !m || !y || d < 1 || d > 31 || m < 1 || m > 12 || y < YEAR_MIN || y > YEAR_MAX) {
      setConvError("Vui lòng nhập ngày / tháng / năm hợp lệ");
      return;
    }
    if (convMode === "d2a") {
      if (d > getDaysInMonth(y, m - 1)) {
        setConvError("Ngày không tồn tại trong tháng dương lịch này");
        return;
      }
      const lunar = solar2lunar(d, m, y);
      setConvResult({
        type: "a",
        day: lunar.day,
        month: lunar.month,
        year: lunar.year,
        leap: lunar.leap
      });
    } else {
      const len = lunarMonthLength(m, y, convLeap ? 1 : 0, TIMEZONE);
      if (!len) {
        setConvError(`Năm ${y} âm lịch không có tháng nhuận ${m} — kiểm tra lại`);
        return;
      }
      if (d > len) {
        setConvError(`Tháng ${m}${convLeap ? " nhuận" : ""} năm ${y} âm lịch chỉ có ${len} ngày (tháng thiếu)`);
        return;
      }
      const solar = lunar2solar(d, m, y, convLeap ? 1 : 0, TIMEZONE);
      setConvResult({
        type: "d",
        day: solar.day,
        month: solar.month,
        year: solar.year
      });
    }
  }
  function jumpToConvResult() {
    if (!convResult) return;
    const target = convResult.type === "d" ? new Date(convResult.year, convResult.month - 1, convResult.day) : new Date(parseInt(convYear, 10), parseInt(convMonth, 10) - 1, parseInt(convDay, 10));
    setSelectedDate(target);
    setViewYear(target.getFullYear());
    setViewMonth(target.getMonth());
    setShowDetail(true);
    setShowConverter(false);
  }
  const isToday = d => d && d.solar === today.getDate() && viewMonth === today.getMonth() && viewYear === today.getFullYear();
  const isSelected = d => d && d.solar === selectedDate.getDate() && viewMonth === selectedDate.getMonth() && viewYear === selectedDate.getFullYear();
  const years = Array.from({
    length: YEAR_MAX - YEAR_MIN + 1
  }, (_, i) => YEAR_MIN + i);
  const monthName = new Date(viewYear, viewMonth).toLocaleDateString("vi-VN", {
    month: "long"
  }).replace(/^tháng /, "Tháng ");
  const convInputStyle = {
    width: "100%",
    background: theme.cardBgSoft,
    border: `1px solid ${theme.cardBorder}`,
    borderRadius: "6px",
    padding: "7px 4px",
    fontSize: "13px",
    color: theme.textMain,
    fontFamily: "EB Garamond, serif",
    textAlign: "center",
    outline: "none"
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "app-root",
    style: {
      minHeight: "100vh",
      background: theme.bgGradient,
      fontFamily: "'EB Garamond', 'Palatino Linotype', Georgia, serif",
      color: theme.textMain,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "calc(16px + env(safe-area-inset-top)) 10px calc(32px + env(safe-area-inset-bottom))",
      position: "relative",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      top: "-80px",
      left: "-80px",
      width: "280px",
      height: "280px",
      borderRadius: "50%",
      background: `radial-gradient(circle, ${theme.orb1} 0%, transparent 70%)`,
      pointerEvents: "none",
      zIndex: 0
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      bottom: "-60px",
      right: "-60px",
      width: "240px",
      height: "240px",
      borderRadius: "50%",
      background: `radial-gradient(circle, ${theme.orb2} 0%, transparent 70%)`,
      pointerEvents: "none",
      zIndex: 0
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      top: "40%",
      right: "-40px",
      width: "180px",
      height: "180px",
      borderRadius: "50%",
      background: `radial-gradient(circle, ${theme.orb3} 0%, transparent 70%)`,
      pointerEvents: "none",
      zIndex: 0
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      width: "100%",
      maxWidth: "480px",
      position: "relative",
      zIndex: 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      marginBottom: "10px",
      animationDelay: "0ms"
    },
    className: "fade-in"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "11px",
      letterSpacing: "4px",
      color: theme.gold,
      textTransform: "uppercase",
      marginBottom: "3px",
      fontFamily: "Playfair Display, serif"
    }
  }, "Lịch Âm Dương"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "26px",
      fontFamily: "Playfair Display, serif",
      fontWeight: 900,
      color: theme.textMain,
      letterSpacing: "2px",
      textShadow: `0 2px 20px ${theme.goldBg4}`,
      textAlign: "center"
    }
  }, "Việt Nam"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
      marginTop: "8px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: "24px",
      height: "1px",
      background: `linear-gradient(90deg, transparent, ${theme.gold})`
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      width: "4px",
      height: "4px",
      borderRadius: "50%",
      background: theme.gold,
      opacity: 0.7
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      width: "24px",
      height: "1px",
      background: `linear-gradient(90deg, ${theme.gold}, transparent)`
    }
  })), family.subtitle && <div style={{ fontSize: "12px", color: theme.goldText65, marginTop: "8px", fontStyle: "italic" }}>{family.subtitle}</div>), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      gap: "6px",
      marginBottom: "12px",
      animationDelay: "60ms"
    },
    className: "fade-in"
  }, Object.keys(THEMES).map(key => /*#__PURE__*/React.createElement("button", {
    key: key,
    className: "theme-pill",
    onClick: () => setThemeKey(key),
    style: {
      fontFamily: "EB Garamond, serif",
      fontSize: "11px",
      padding: "5px 10px",
      borderRadius: "20px",
      cursor: "pointer",
      border: `1px solid ${key === themeKey ? theme.gold : theme.btnGhostBorder}`,
      background: key === themeKey ? theme.goldBg15 : "transparent",
      color: key === themeKey ? theme.gold : theme.btnGhostText,
      fontWeight: key === themeKey ? 700 : 400
    }
  }, THEMES[key].label))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: theme.cardBg,
      border: `1px solid ${theme.goldBorder25}`,
      borderRadius: "12px",
      padding: "10px 14px",
      marginBottom: "10px",
      boxShadow: theme.shadow,
      animationDelay: "120ms"
    },
    className: "fade-in"
  }, /*#__PURE__*/React.createElement("div", {
    onClick: goToday,
    style: {
      display: "flex",
      alignItems: "center",
      cursor: "pointer"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "9px",
      letterSpacing: "2px",
      color: theme.goldText6,
      marginBottom: "3px"
    }
  }, "DƯƠNG LỊCH"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "12px",
      color: theme.textMain,
      textTransform: "capitalize"
    }
  }, today.toLocaleDateString("vi-VN", {
    weekday: "long"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "13px",
      color: theme.textMain,
      fontWeight: 600
    }
  }, today.getDate(), "/", today.getMonth() + 1, "/", today.getFullYear())), /*#__PURE__*/React.createElement("div", {
    style: {
      width: "1px",
      alignSelf: "stretch",
      background: theme.cardBorder,
      margin: "0 12px"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "9px",
      letterSpacing: "2px",
      color: theme.goldText6,
      marginBottom: "3px"
    }
  }, "ÂM LỊCH"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "12px",
      color: theme.textMain
    }
  }, getAnimal(todayLunar.year), " ", todayLunar.leap ? "(nhuận)" : ""), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "13px",
      color: theme.textMain,
      fontWeight: 600
    }
  }, todayLunar.day, "/", todayLunar.month, "/", todayLunar.year))), /*#__PURE__*/React.createElement("button", {
    className: "btn-press",
    onClick: goToday,
    style: {
      width: "100%",
      marginTop: "10px",
      background: theme.goldBg15,
      border: `1px solid ${theme.goldBorder35}`,
      borderRadius: "8px",
      color: theme.gold,
      padding: "6px 10px",
      fontSize: "12px",
      cursor: "pointer",
      fontFamily: "EB Garamond, serif",
      transition: "all 0.13s"
    }
  }, "Xem chi tiết hôm nay")), <InstallHint theme={theme} />, <UpcomingEvents family={family} theme={theme} today={today} onPick={dt => {
    const t = new Date(dt.year, dt.month - 1, dt.day);
    setSelectedDate(t);
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
    setShowDetail(true);
  }} />, <FamilyAlbum family={family} theme={theme} />, /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: "12px",
      animationDelay: "150ms"
    },
    className: "fade-in"
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn-press",
    onClick: () => setShowConverter(v => !v),
    style: {
      width: "100%",
      background: theme.goldBg08,
      border: `1px solid ${theme.goldBorder25}`,
      borderRadius: "10px",
      color: theme.gold,
      padding: "9px 12px",
      fontSize: "13px",
      cursor: "pointer",
      fontFamily: "EB Garamond, serif",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between"
    }
  }, /*#__PURE__*/React.createElement("span", null, "🔄 Chuyển đổi Âm ⇄ Dương"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "11px",
      color: theme.goldText6
    }
  }, showConverter ? "▲" : "▼")), showConverter && /*#__PURE__*/React.createElement("div", {
    className: "slide-up",
    style: {
      background: theme.cardBg,
      border: `1px solid ${theme.goldBorder25}`,
      borderRadius: "10px",
      padding: "12px",
      marginTop: "6px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "6px",
      marginBottom: "10px"
    }
  }, [{
    key: "d2a",
    label: "Dương → Âm"
  }, {
    key: "a2d",
    label: "Âm → Dương"
  }].map(m => /*#__PURE__*/React.createElement("button", {
    key: m.key,
    className: "theme-pill",
    onClick: () => {
      setConvMode(m.key);
      setConvResult(null);
      setConvError("");
    },
    style: {
      flex: 1,
      fontFamily: "EB Garamond, serif",
      fontSize: "12px",
      padding: "6px 8px",
      borderRadius: "8px",
      cursor: "pointer",
      border: `1px solid ${convMode === m.key ? theme.gold : theme.btnGhostBorder}`,
      background: convMode === m.key ? theme.goldBg15 : "transparent",
      color: convMode === m.key ? theme.gold : theme.btnGhostText,
      fontWeight: convMode === m.key ? 700 : 400
    }
  }, m.label))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr 1.3fr",
      gap: "6px",
      marginBottom: convMode === "a2d" ? "8px" : "10px"
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "number",
    placeholder: "Ngày",
    value: convDay,
    min: "1",
    max: "31",
    onChange: e => setConvDay(e.target.value),
    style: convInputStyle
  }), /*#__PURE__*/React.createElement("input", {
    type: "number",
    placeholder: "Tháng",
    value: convMonth,
    min: "1",
    max: "12",
    onChange: e => setConvMonth(e.target.value),
    style: convInputStyle
  }), /*#__PURE__*/React.createElement("input", {
    type: "number",
    placeholder: "Năm",
    value: convYear,
    min: "1800",
    max: "2200",
    onChange: e => setConvYear(e.target.value),
    style: convInputStyle
  })), convMode === "a2d" && /*#__PURE__*/React.createElement("label", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "6px",
      marginBottom: "10px",
      fontSize: "12px",
      color: theme.textMuted55,
      cursor: "pointer"
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: convLeap,
    onChange: e => setConvLeap(e.target.checked)
  }), "Tháng nhuận"), /*#__PURE__*/React.createElement("button", {
    className: "btn-press",
    onClick: handleConvert,
    style: {
      width: "100%",
      background: theme.goldBg15,
      border: `1px solid ${theme.goldBorder35}`,
      borderRadius: "8px",
      color: theme.gold,
      padding: "8px 10px",
      fontSize: "13px",
      cursor: "pointer",
      fontFamily: "EB Garamond, serif",
      fontWeight: 700
    }
  }, "Chuyển đổi"), convError && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: "8px",
      fontSize: "12px",
      color: theme.red,
      textAlign: "center"
    }
  }, convError), convResult && !convError && /*#__PURE__*/React.createElement("div", {
    className: "fade-in",
    style: {
      marginTop: "10px",
      background: theme.goldBg08,
      border: `1px solid ${theme.goldBorder2}`,
      borderRadius: "8px",
      padding: "10px 12px",
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "10px",
      letterSpacing: "2px",
      color: theme.textMuted45,
      marginBottom: "4px"
    }
  }, convResult.type === "a" ? "ÂM LỊCH" : "DƯƠNG LỊCH"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "20px",
      fontFamily: "Playfair Display, serif",
      fontWeight: 700,
      color: theme.textMain
    }
  }, convResult.day, "/", convResult.month, "/", convResult.year, convResult.type === "a" && convResult.leap ? " (nhuận)" : ""), /*#__PURE__*/React.createElement("button", {
    className: "btn-press",
    onClick: jumpToConvResult,
    style: {
      marginTop: "8px",
      background: "transparent",
      border: `1px solid ${theme.goldBorder35}`,
      borderRadius: "6px",
      color: theme.gold,
      padding: "5px 12px",
      fontSize: "11px",
      cursor: "pointer",
      fontFamily: "EB Garamond, serif"
    }
  }, "Xem chi tiết ngày này →")))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: "12px",
      animationDelay: "180ms"
    },
    className: "fade-in"
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn-press",
    onClick: () => setShowTietKhi(v => !v),
    style: {
      width: "100%",
      background: theme.blueBg08,
      border: `1px solid ${theme.blueBorder25}`,
      borderRadius: "10px",
      color: theme.blueText,
      padding: "9px 12px",
      fontSize: "13px",
      cursor: "pointer",
      fontFamily: "EB Garamond, serif",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between"
    }
  }, /*#__PURE__*/React.createElement("span", null, "🌾 Tiết khí — ", SOLAR_TERMS[tietKhi.current ? tietKhi.current.idx : 0]), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "11px",
      color: theme.blueTextSoft
    }
  }, showTietKhi ? "▲" : "▼")), showTietKhi && tietKhi.current && /*#__PURE__*/React.createElement("div", {
    className: "slide-up",
    style: {
      background: theme.cardBg,
      border: `1px solid ${theme.blueBorder25}`,
      borderRadius: "10px",
      padding: "12px",
      marginTop: "6px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      marginBottom: "10px"
    }
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "-40 0 300 220",
    width: "300",
    height: "220",
    style: {
      maxWidth: "100%",
      overflow: "visible"
    }
  }, /*#__PURE__*/React.createElement("circle", {
    cx: "110",
    cy: "110",
    r: "82",
    fill: "none",
    stroke: theme.cardBorder,
    strokeWidth: "1"
  }), (() => {
    const startAngle = (tietKhi.current.idx * 15 + 180) % 360;
    return /*#__PURE__*/React.createElement("path", {
      d: describeArc(110, 110, 82, startAngle, earthAngle),
      fill: "none",
      stroke: theme.gold,
      strokeWidth: "3",
      strokeLinecap: "round",
      opacity: "0.85"
    });
  })(), /*#__PURE__*/React.createElement("circle", {
    cx: "110",
    cy: "110",
    r: "11",
    fill: theme.goldBright,
    opacity: "0.9"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "110",
    cy: "110",
    r: "16",
    fill: "none",
    stroke: theme.goldBright,
    strokeWidth: "1",
    opacity: "0.3"
  }), /*#__PURE__*/React.createElement("text", {
    x: "110",
    y: "114",
    textAnchor: "middle",
    fontSize: "13"
  }, "☀️"), SOLAR_TERMS.map((name, i) => {
    const angle = (i * 15 + 180) % 360;
    const isCardinal = i % 6 === 0;
    const isCurrent = i === tietKhi.current.idx;
    const isNext = tietKhi.next && i === tietKhi.next.idx;
    const isPrev = tietKhi.prev && i === tietKhi.prev.idx;
    const p = orbitPoint(110, 110, 82, angle);
    const lp = orbitPoint(110, 110, isCardinal ? 98 : 92, angle);
    const dotR = isCurrent ? 5 : isCardinal ? 3 : 2;
    const dotColor = isCurrent ? theme.gold : isNext ? theme.blue : isPrev ? theme.textMuted3 : isCardinal ? theme.goldText6 : theme.textMuted18;
    return /*#__PURE__*/React.createElement("g", {
      key: i
    }, /*#__PURE__*/React.createElement("circle", {
      cx: p.x,
      cy: p.y,
      r: dotR,
      fill: dotColor
    }), (isCardinal || isCurrent) && /*#__PURE__*/React.createElement("text", {
      x: lp.x,
      y: lp.y + 3,
      textAnchor: lp.x > 140 ? "start" : lp.x < 80 ? "end" : "middle",
      fontSize: "8",
      fill: isCurrent ? theme.gold : theme.textMuted38,
      fontWeight: isCurrent ? 700 : 400
    }, name));
  }), (() => {
    const ep = orbitPoint(110, 110, 82, earthAngle);
    return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("circle", {
      cx: ep.x,
      cy: ep.y,
      r: "9",
      fill: theme.cardBg,
      stroke: theme.gold,
      strokeWidth: "1.5"
    }), /*#__PURE__*/React.createElement("text", {
      x: ep.x,
      y: ep.y + 4,
      textAnchor: "middle",
      fontSize: "11"
    }, "🌍"));
  })())), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      fontSize: "10px",
      color: theme.textMuted38,
      marginBottom: "10px"
    }
  }, "Vị trí Trái Đất trên quỹ đạo quanh Mặt Trời · vòng vàng = tiến độ trong tiết hiện tại"), tietKhi.prev && /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      paddingBottom: "8px",
      marginBottom: "8px",
      borderBottom: `1px dashed ${theme.cardBorder}`
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "9px",
      letterSpacing: "2px",
      color: theme.textMuted3
    }
  }, "ĐÃ QUA"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "14px",
      color: theme.textMuted45
    }
  }, SOLAR_TERMS[tietKhi.prev.idx])), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "11px",
      color: theme.textMuted38,
      textAlign: "right"
    }
  }, fmtDate(tietKhi.prev.jd), /*#__PURE__*/React.createElement("br", null), tietKhi.todayJd - tietKhi.prev.jd, " ngày trước")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      paddingBottom: tietKhi.next ? "8px" : 0,
      marginBottom: tietKhi.next ? "8px" : 0,
      borderBottom: tietKhi.next ? `1px dashed ${theme.cardBorder}` : "none"
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "9px",
      letterSpacing: "2px",
      color: theme.goldText6
    }
  }, "ĐANG Ở"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "17px",
      fontFamily: "Playfair Display, serif",
      fontWeight: 700,
      color: theme.gold
    }
  }, SOLAR_TERMS[tietKhi.current.idx])), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "11px",
      color: theme.textMuted45,
      textAlign: "right"
    }
  }, "Từ ", fmtDate(tietKhi.current.jd), /*#__PURE__*/React.createElement("br", null), "(được ", tietKhi.todayJd - tietKhi.current.jd, " ngày)")), tietKhi.next && /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "9px",
      letterSpacing: "2px",
      color: theme.textMuted3
    }
  }, "SẮP ĐẾN"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "14px",
      color: theme.textMuted45
    }
  }, SOLAR_TERMS[tietKhi.next.idx])), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "11px",
      color: theme.textMuted38,
      textAlign: "right"
    }
  }, fmtDate(tietKhi.next.jd), /*#__PURE__*/React.createElement("br", null), "còn ", tietKhi.next.jd - tietKhi.todayJd, " ngày")), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: "10px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "10px",
      letterSpacing: "2px",
      color: theme.textMuted38,
      marginBottom: "6px",
      textAlign: "center"
    }
  }, "24 TIẾT KHÍ NĂM ", selectedDate.getFullYear(), " · ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: theme.gold
    }
  }, "● Tiết"), " · ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: theme.blue
    }
  }, "● Trung Khí")), SEASON_GROUPS.map(season => /*#__PURE__*/React.createElement("div", {
    key: season.label,
    style: {
      background: theme.cardBgSoft,
      border: `1px solid ${theme.cardBorder}`,
      borderRadius: "8px",
      padding: "8px 10px",
      marginBottom: "6px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "11px",
      fontWeight: 700,
      color: theme.textMain,
      marginBottom: "5px"
    }
  }, season.label), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: "3px 8px"
    }
  }, [0, 2, 4].map(row => {
    const tietIdx = season.idxs[row],
      khiIdx = season.idxs[row + 1];
    const tiet = tkByIdx[tietIdx],
      khi = tkByIdx[khiIdx];
    return [tiet ? {
      idx: tietIdx,
      t: tiet,
      kind: "tiet"
    } : null, khi ? {
      idx: khiIdx,
      t: khi,
      kind: "khi"
    } : null].map((e, ci) => {
      if (!e) return /*#__PURE__*/React.createElement("div", {
        key: ci
      });
      const isCurrent = tietKhi.current && e.idx === tietKhi.current.idx;
      const isPast = e.t.jd < tietKhi.todayJd && !isCurrent;
      return /*#__PURE__*/React.createElement("div", {
        key: ci,
        style: {
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "3px 6px",
          borderRadius: "5px",
          background: isCurrent ? theme.goldBg15 : "transparent",
          border: isCurrent ? `1px solid ${theme.goldBorder35}` : "1px solid transparent",
          opacity: isPast ? 0.5 : 1
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: "11px",
          color: e.kind === "tiet" ? theme.gold : theme.blue
        }
      }, isCurrent ? "🌍 " : "", SOLAR_TERMS[e.idx]), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: "10px",
          color: theme.textMuted38
        }
      }, jdToDate(e.t.jd).day, "/", jdToDate(e.t.jd).month));
    });
  }))))))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: theme.cardBg,
      border: `1px solid ${theme.goldBorder28}`,
      borderRadius: "16px",
      padding: "16px",
      backdropFilter: "blur(10px)",
      boxShadow: theme.shadow,
      marginBottom: "12px",
      animationDelay: "240ms"
    },
    className: "fade-in"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: "12px"
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "nav-btn",
    onClick: prevMonth,
    style: {
      background: theme.goldBg12,
      border: `1px solid ${theme.goldBorder35}`,
      borderRadius: "8px",
      color: theme.gold,
      width: "38px",
      height: "38px",
      fontSize: "20px",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }
  }, "‹"), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center"
    },
    onClick: () => setShowYearPicker(v => !v)
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "18px",
      fontFamily: "Playfair Display, serif",
      fontWeight: 700,
      color: theme.textMain,
      cursor: "pointer",
      letterSpacing: "1px"
    }
  }, monthName), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "12px",
      color: theme.gold,
      cursor: "pointer",
      letterSpacing: "2px"
    }
  }, viewYear, " ", showYearPicker ? "▲" : "▼")), /*#__PURE__*/React.createElement("button", {
    className: "nav-btn",
    onClick: nextMonth,
    style: {
      background: theme.goldBg12,
      border: `1px solid ${theme.goldBorder35}`,
      borderRadius: "8px",
      color: theme.gold,
      width: "38px",
      height: "38px",
      fontSize: "20px",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }
  }, "›")), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      fontSize: "11px",
      marginBottom: "10px",
      padding: "5px 8px",
      borderRadius: "6px",
      color: leapMonthOfViewYear ? theme.red : theme.textMuted45,
      background: leapMonthOfViewYear ? theme.redBg18 : "transparent",
      border: leapMonthOfViewYear ? `1px solid ${theme.redBorder35}` : "none"
    }
  }, "Năm ", getYearCanChi(viewLunarYear), " (", viewLunarYear, ")", " ", leapMonthOfViewYear ? `— có tháng nhuận: tháng ${leapMonthOfViewYear} 🔴` : "— không có tháng nhuận"), showYearPicker && /*#__PURE__*/React.createElement("div", {
    ref: yearPickerRef,
    style: {
      maxHeight: "160px",
      overflowY: "auto",
      display: "flex",
      flexWrap: "wrap",
      gap: "4px",
      marginBottom: "10px",
      padding: "8px",
      background: theme.cardBgSoft,
      borderRadius: "8px",
      border: `1px solid ${theme.goldBorder2}`
    }
  }, years.map(y => /*#__PURE__*/React.createElement("button", {
    key: y,
    "data-year": y,
    onClick: () => {
      setViewYear(y);
      setShowYearPicker(false);
    },
    style: {
      flex: "0 0 auto",
      padding: "3px 9px",
      fontSize: "12px",
      borderRadius: "4px",
      border: `1px solid ${theme.goldBorder2}`,
      background: y === viewYear ? theme.goldBg4 : "transparent",
      color: y === viewYear ? theme.textMain : theme.gold,
      cursor: "pointer"
    }
  }, y))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(7,1fr)",
      marginBottom: "5px"
    }
  }, DAYS_VI.map((d, i) => /*#__PURE__*/React.createElement("div", {
    key: d,
    style: {
      textAlign: "center",
      fontSize: "10px",
      fontWeight: 700,
      color: i === 0 ? theme.red : i === 6 ? theme.blue : theme.textMuted45,
      padding: "3px 0",
      letterSpacing: "0.3px"
    }
  }, d))), /*#__PURE__*/React.createElement("div", {
    onTouchStart: onGridTouchStart,
    onTouchEnd: onGridTouchEnd,
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "3px"
    }
  }, grid.map((week, wi) => /*#__PURE__*/React.createElement("div", {
    key: wi,
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(7,1fr)",
      gap: "3px"
    }
  }, week.map((cell, ci) => {
    if (!cell) return /*#__PURE__*/React.createElement("div", {
      key: ci
    });
    const tod = isToday(cell),
      sel = isSelected(cell);
    const lFest = getFestival(cell.lunar.day, cell.lunar.month, cell.lunar.leap, cell.jd);
    const fam = monthEvents[cell.solar];
    const sSun = ci === 0,
      sSat = ci === 6;
    const isRam = cell.lunar.day === 15,
      isMong1 = cell.lunar.day === 1;
    return /*#__PURE__*/React.createElement("div", {
      key: ci,
      className: `cell${tod ? " today-glow" : ""}`,
      onClick: () => {
        setSelectedDate(new Date(viewYear, viewMonth, cell.solar));
        setShowDetail(true);
      },
      style: {
        background: sel ? theme.goldBg4 : tod ? theme.redBg45 : lFest ? theme.goldBg08 : theme.cardBgSoft,
        border: sel ? `1px solid ${theme.gold}` : tod ? `1px solid ${theme.redBorder6}` : lFest ? `1px solid ${theme.goldBorder25}` : `1px solid ${theme.cardBorder05}`,
        borderRadius: "8px",
        padding: "4px 1px",
        textAlign: "center",
        minHeight: "48px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        position: "relative"
      }
    }, fam && /*#__PURE__*/React.createElement("span", {
      style: {
        position: "absolute",
        top: "1px",
        right: "2px",
        fontSize: "9px",
        lineHeight: 1
      }
    }, [...new Set(fam.map(ev => EVENT_KINDS[ev.kind].icon))].slice(0, 2).join("")), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: "15px",
        fontWeight: tod || sel ? 700 : 400,
        color: sSun ? theme.red : sSat ? theme.blue : theme.textMain,
        lineHeight: 1
      }
    }, cell.solar), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: "9px",
        color: lFest ? theme.goldBright : isRam ? theme.gold : isMong1 ? theme.red : theme.textMuted38,
        fontWeight: isRam || isMong1 || lFest ? 600 : 400,
        lineHeight: 1.3,
        marginTop: "2px"
      }
    }, cell.lunar.leap ? "🔴" : "", cell.lunar.day, cell.lunar.day === 1 ? `/${cell.lunar.month}` : ""));
  }))))), showDetail && /*#__PURE__*/React.createElement("div", {
    ref: detailRef,
    className: "slide-up",
    style: {
      background: theme.cardBg,
      border: `1px solid ${theme.goldBorder35}`,
      borderRadius: "16px",
      padding: "16px",
      backdropFilter: "blur(10px)",
      boxShadow: theme.shadow,
      marginBottom: "12px",
      scrollMarginTop: "16px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "space-between",
      marginBottom: "12px"
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "10px",
      letterSpacing: "3px",
      color: theme.goldText65,
      textTransform: "uppercase",
      marginBottom: "4px"
    }
  }, "Ngày đã chọn"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "42px",
      fontFamily: "Playfair Display, serif",
      fontWeight: 900,
      color: theme.textMain,
      lineHeight: 1
    }
  }, selectedDate.getDate()), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "13px",
      color: theme.textMuted55
    }
  }, selectedDate.toLocaleDateString("vi-VN", {
    weekday: "long",
    month: "long",
    year: "numeric"
  }))), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowDetail(false),
    style: {
      background: "transparent",
      border: `1px solid ${theme.btnGhostBorder}`,
      borderRadius: "6px",
      color: theme.btnGhostText,
      padding: "4px 8px",
      fontSize: "14px",
      cursor: "pointer"
    }
  }, "✕")), badDay && /*#__PURE__*/React.createElement("div", {
    style: {
      background: theme.redBg18,
      border: `1px solid ${theme.red}`,
      borderRadius: "10px",
      padding: "9px 12px",
      marginBottom: "8px",
      display: "flex",
      alignItems: "center",
      gap: "10px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "20px"
    }
  }, "⚠️"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "13px",
      fontWeight: 700,
      color: theme.red
    }
  }, badDay.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "10px",
      color: theme.textMuted55
    }
  }, badDay.note))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: theme.redBg18,
      border: `1px solid ${theme.redBorder35}`,
      borderRadius: "10px",
      padding: "10px 12px",
      marginBottom: "8px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "10px",
      color: theme.textMuted45,
      letterSpacing: "2px",
      marginBottom: "3px"
    }
  }, "🌙 ÂM LỊCH"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "20px",
      fontFamily: "Playfair Display, serif",
      fontWeight: 700,
      color: theme.textMain
    }
  }, selLunar.day, "/", selLunar.month, selLunar.leap ? " (nhuận)" : "", " — ", selLunar.year), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "11px",
      color: theme.textMuted45,
      marginTop: "2px"
    }
  }, MONTHS_VI[selLunar.month - 1], " năm ", selLunar.year)), /*#__PURE__*/React.createElement("div", {
    style: {
      background: theme.goldBg08,
      border: `1px solid ${theme.goldBorder25}`,
      borderRadius: "10px",
      padding: "10px 12px",
      marginBottom: "8px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: "8px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "10px",
      color: theme.goldText65,
      letterSpacing: "2px"
    }
  }, "🀄 TỨ TRỤ"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "20px"
    }
  }, getAnimal(tuTru.tuTruYear))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(4,1fr)",
      gap: "4px"
    }
  }, [{
    label: "NĂM",
    can: tuTru.year.can,
    chi: tuTru.year.chi
  }, {
    label: "THÁNG",
    can: thangTru.can,
    chi: thangTru.chi
  }, {
    label: "NGÀY",
    can: dayCanChi.can,
    chi: dayCanChi.chi
  }, {
    label: "GIỜ",
    can: gioTy.can,
    chi: gioTy.chi
  }].map(p => /*#__PURE__*/React.createElement("div", {
    key: p.label,
    style: {
      textAlign: "center",
      background: theme.cardBg,
      border: `1px solid ${theme.goldBorder2}`,
      borderRadius: "8px",
      padding: "6px 2px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "8px",
      letterSpacing: "1px",
      color: theme.textMuted3,
      marginBottom: "4px"
    }
  }, p.label), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "14px",
      fontFamily: "Playfair Display, serif",
      fontWeight: 700,
      color: theme.gold,
      lineHeight: 1.3
    }
  }, p.can), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "14px",
      fontFamily: "Playfair Display, serif",
      fontWeight: 700,
      color: theme.textMain,
      lineHeight: 1.3
    }
  }, p.chi)))), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "9px",
      color: theme.textMuted3,
      marginTop: "6px",
      textAlign: "center"
    }
  }, "Trụ Năm đổi ở Lập Xuân (không phải Tết), Trụ Tháng theo Tiết khí · Giờ mặc định là giờ Tý (23h-1h)"), tietKhi.current && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: "8px",
      paddingTop: "8px",
      borderTop: `1px dashed ${theme.goldBorder2}`,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "11px",
      color: theme.blueText
    }
  }, "🌾 Theo tiết: ", /*#__PURE__*/React.createElement("strong", null, SOLAR_TERMS[tietKhi.current.idx])), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "10px",
      color: theme.textMuted38
    }
  }, " (từ ", fmtDate(tietKhi.current.jd), ")"))), (() => {
    const ti = TRUC_INFO[truc];
    const badgeColor = TRUC_RATING_COLOR[ti.rating] === "gold" ? theme.gold : TRUC_RATING_COLOR[ti.rating] === "red" ? theme.red : theme.textMuted45;
    return /*#__PURE__*/React.createElement("div", {
      style: {
        background: theme.cardBgSoft,
        border: `1px solid ${theme.goldBorder2}`,
        borderRadius: "10px",
        padding: "10px 12px",
        marginBottom: "8px"
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: "6px"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: "10px",
        color: theme.goldText6,
        letterSpacing: "2px"
      }
    }, "🎯 TRỰC: ", truc.toUpperCase()), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: "10px",
        fontWeight: 700,
        color: badgeColor,
        border: `1px solid ${badgeColor}`,
        borderRadius: "10px",
        padding: "1px 8px"
      }
    }, ti.rating)), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: "12px",
        color: theme.textMain,
        marginBottom: "3px"
      }
    }, "✅ Nên: ", ti.good), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: "12px",
        color: theme.textMuted55
      }
    }, "⚠️ Kỵ: ", ti.avoid), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: "9px",
        color: theme.textMuted18,
        marginTop: "5px"
      }
    }, "* Theo quan niệm dân gian (Thập Nhị Kiến Trừ), chỉ mang tính tham khảo"));
  })(), /*#__PURE__*/React.createElement("div", {
    style: {
      background: theme.blueBg08,
      border: `1px solid ${theme.blueBorder25}`,
      borderRadius: "10px",
      padding: "10px 12px",
      marginBottom: "8px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "10px",
      color: theme.goldText6,
      letterSpacing: "2px",
      marginBottom: "6px"
    }
  }, "⏰ GIỜ HOÀNG ĐẠO (CAN CHI GIỜ)"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px"
    }
  }, gioHoangDao.map(g => /*#__PURE__*/React.createElement("div", {
    key: g.text,
    style: {
      background: theme.blueBg12,
      border: `1px solid ${theme.blueBorder3}`,
      borderRadius: "6px",
      padding: "3px 8px",
      fontSize: "11px",
      color: theme.blueText
    }
  }, g.text, " ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: theme.blueTextSoft
    }
  }, "(", g.range, ")"))))), (festival || solarHoliday || familyEvents.length > 0) && /*#__PURE__*/React.createElement("div", {
    style: {
      background: theme.goldBg08,
      border: `1px solid ${theme.goldBorder35}`,
      borderRadius: "10px",
      padding: "10px 12px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "10px",
      letterSpacing: "2px",
      color: theme.goldText65,
      marginBottom: "5px"
    }
  }, "🎉 LỄ / SỰ KIỆN"), festival && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "14px",
      color: theme.textMain,
      marginBottom: solarHoliday ? "4px" : 0
    }
  }, festival), solarHoliday && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "12px",
      color: theme.gold
    }
  }, "🇻🇳 ", solarHoliday), familyEvents.map(ev => <FamilyEventCard key={ev.id} ev={ev} family={family} theme={theme} />))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: theme.cardBgSoft,
      border: `1px solid ${theme.cardBorder}`,
      borderRadius: "10px",
      padding: "10px 14px",
      marginBottom: "8px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "10px",
      letterSpacing: "2px",
      color: theme.textMuted3,
      marginBottom: "5px"
    }
  }, "📖 CHÚ THÍCH"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "11px",
      color: theme.textMuted45,
      lineHeight: "1.8",
      display: "flex",
      flexWrap: "wrap",
      gap: "0 16px"
    }
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: theme.red
    }
  }, "●"), " Hôm nay"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: theme.gold
    }
  }, "●"), " Đã chọn"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: theme.goldBright
    }
  }, "●"), " Lễ tết âm lịch"), /*#__PURE__*/React.createElement("span", {
    style: {
      color: theme.textMuted3
    }
  }, "Số nhỏ = ngày âm · x/m = mồng 1 tháng m · 🔴 = tháng nhuận"))), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "10px",
      color: theme.textMuted18,
      letterSpacing: "2px",
      textAlign: "center",
      marginTop: "4px"
    }
  }, "LỊCH ÂM VIỆT NAM · UTC+7 · ", new Date().getFullYear(), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: "3px",
      color: theme.textMuted18
    }
  }, "© Bản quyền: ", family.footer || "Mèo Đen")), <button className="btn-press" onClick={() => setShowFamily(true)} style={{ display: "block", margin: "14px auto 0", background: "transparent", border: `1px solid ${theme.btnGhostBorder}`, color: theme.textMuted45, borderRadius: "20px", padding: "8px 16px", fontSize: "13px", cursor: "pointer", fontFamily: "EB Garamond, serif" }}>👨‍👩‍👦‍👦 Gia đình của tôi</button>), showFamily && <FamilyPanel family={family} onChange={setFamily} onClose={() => setShowFamily(false)} theme={theme} />, <UpdateBanner apply={updateApply} theme={theme} />);
}
// Nạp dữ liệu gia đình (trên máy) trước khi hiện lịch để màn chào có đúng lời chào/ảnh riêng
function App() {
  const [family, setFamilyState] = useState(null);
  const [updateApply, setUpdateApply] = useState(null);
  useEffect(() => {
    loadFamily().then(setFamilyState);
    registerSW(apply => setUpdateApply(() => apply));
  }, []);
  const setFamily = f => {
    setFamilyState(f);
    saveFamily(f);
  };
  if (!family) return null;
  return <LichAmVietNam family={family} setFamily={setFamily} updateApply={updateApply} />;
}
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
