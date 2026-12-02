// ===================== LUNAR CALENDAR ALGORITHM =====================
const TIMEZONE = 7;
function jdFromDate(dd, mm, yy) {
  const a = Math.floor((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
  if (jd < 2299161) jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
  return jd;
}
function jdToDate(jd) {
  let a, b, c;
  if (jd > 2299160) {
    a = jd + 32044;
    b = Math.floor((4 * a + 3) / 146097);
    c = a - Math.floor(b * 146097 / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor(1461 * d / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = b * 100 + d - 4800 + Math.floor(m / 10);
  return {
    day,
    month,
    year
  };
}
function newMoon(k) {
  const T = k / 1236.85,
    T2 = T * T,
    T3 = T2 * T,
    dr = Math.PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 -= 0.4068 * Math.sin(Mpr * dr) + -0.0161 * Math.sin(dr * 2 * Mpr);
  C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 += 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 -= 0.0074 * Math.sin(dr * (M - Mpr)) - 0.0004 * Math.sin(dr * (2 * F + M));
  C1 += 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 += 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  let deltat = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Jd1 + C1 - deltat;
}
function sunLongitude(jdn) {
  const T = (jdn - 2451545.0) / 36525,
    T2 = T * T,
    dr = Math.PI / 180;
  const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L -= Math.PI * 2 * Math.floor(L / (Math.PI * 2));
  return L;
}
function getSunLongitude(dayNumber, tz) {
  return Math.floor(sunLongitude(dayNumber - 0.5 - tz / 24) / Math.PI * 6);
}
function getNewMoonDay(k, tz) {
  return Math.floor(newMoon(k) + 0.5 + tz / 24);
}
function getLunarMonth11(yy, tz) {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = Math.floor(off / 29.530588853);
  let nm = getNewMoonDay(k, tz);
  if (getSunLongitude(nm, tz) >= 9) nm = getNewMoonDay(k - 1, tz);
  return nm;
}
function getLeapMonthOffset(a11, tz) {
  const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let i = 1,
    arc = getSunLongitude(getNewMoonDay(k + i, tz), tz),
    last;
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, tz), tz);
  } while (arc !== last && i < 14);
  return i - 1;
}
function solar2lunar(dd, mm, yy) {
  const dayNumber = jdFromDate(dd, mm, yy);
  let k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, TIMEZONE);
  if (monthStart > dayNumber) monthStart = getNewMoonDay(k, TIMEZONE);
  let a11 = getLunarMonth11(yy, TIMEZONE),
    b11 = a11;
  let lunarYear;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, TIMEZONE);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, TIMEZONE);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = Math.floor((monthStart - a11) / 29);
  let lunarLeap = 0,
    lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, TIMEZONE);
    if (diff >= leapOff) {
      lunarMonth = diff + 10;
      if (diff === leapOff) lunarLeap = 1;
    }
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
  return {
    day: lunarDay,
    month: lunarMonth,
    year: lunarYear,
    leap: lunarLeap
  };
}

// Đảo ngược: Âm lịch -> Dương lịch (thuật toán chuẩn Hồ Ngọc Đức)
function lunar2solar(lunarDay, lunarMonth, lunarYear, lunarLeap, tz) {
  let a11, b11;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, tz);
    b11 = getLunarMonth11(lunarYear, tz);
  } else {
    a11 = getLunarMonth11(lunarYear, tz);
    b11 = getLunarMonth11(lunarYear + 1, tz);
  }
  let k = Math.floor(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = lunarMonth - 11;
  if (off < 0) off += 12;
  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, tz);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0) leapMonth += 12;
    if (lunarLeap && lunarMonth !== leapMonth) return null; // tháng này năm đó không nhuận
    if (lunarLeap || off >= leapOff) off += 1;
  }
  k += off;
  const monthStart = getNewMoonDay(k, tz);
  return jdToDate(monthStart + lunarDay - 1);
}

// Tính năm âm lịch nào có tháng nhuận, và nhuận tháng mấy (quét toàn bộ chu kỳ năm đó bằng solar2lunar để đảm bảo chính xác kể cả trường hợp nhuận tháng 11/12 hiếm gặp)
function getLeapMonthOfYear(lunarYear, tz) {
  const a11 = getLunarMonth11(lunarYear - 1, tz);
  const b11 = getLunarMonth11(lunarYear + 1, tz);
  for (let jd = a11; jd < b11; jd++) {
    const dt = jdToDate(jd);
    const l = solar2lunar(dt.day, dt.month, dt.year);
    if (l.year === lunarYear && l.leap === 1) return l.month;
  }
  return 0;
}
function getYearCanChi(lunarYear) {
  const canIdx = (lunarYear + 6) % 10;
  const chiIdx = (lunarYear + 8) % 12;
  return `${CAN[canIdx]} ${CHI[chiIdx]}`;
}

// ===================== CAN CHI =====================
const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
const ANIMAL = ["🐭", "🐮", "🐯", "🐰", "🐲", "🐍", "🐴", "🐑", "🐵", "🐓", "🐶", "🐷"];
function getAnimal(lunarYear) {
  return ANIMAL[(lunarYear + 8) % 12];
}

// Can Chi của NGÀY (dùng jd — số ngày Julius của ngày dương lịch đó)
function getDayCanChi(jd) {
  const canIdx = (jd + 9) % 10;
  const chiIdx = (jd + 1) % 12;
  return {
    canIdx,
    chiIdx,
    can: CAN[canIdx],
    chi: CHI[chiIdx],
    text: `${CAN[canIdx]} ${CHI[chiIdx]}`
  };
}

// Can Chi của GIỜ, theo Can ngày (quy tắc Ngũ Thử Độn: Giáp Kỷ hoàn gia Giáp...)
function getHourCanChi(dayCanIdx, hourChiIdx) {
  const canIdx = (dayCanIdx * 2 + hourChiIdx) % 10;
  return {
    can: CAN[canIdx],
    chi: CHI[hourChiIdx],
    text: `${CAN[canIdx]} ${CHI[hourChiIdx]}`
  };
}

// ===================== TRỰC (12 KIẾN TRỪ) =====================
const TRUC = ["Kiến", "Trừ", "Mãn", "Bình", "Định", "Chấp", "Phá", "Nguy", "Thành", "Thu", "Khai", "Bế"];
function getTruc(lunarMonth, dayChiIdx) {
  const kienChi = (lunarMonth + 1) % 12;
  const idx = (dayChiIdx - kienChi + 12) % 12;
  return TRUC[idx];
}
// Ý nghĩa cát hung từng Trực — tổng hợp phổ biến theo Thập Nhị Kiến Trừ (Đổng Công tuyển nhật), chỉ mang tính tham khảo dân gian
const TRUC_INFO = {
  "Kiến": {
    rating: "Bình",
    good: "Xuất hành, cầu tài, khai trương",
    avoid: "Động thổ, an táng"
  },
  "Trừ": {
    rating: "Cát",
    good: "Trừ tà, giải hạn, dọn dẹp, cưới hỏi",
    avoid: "Kiện tụng, tranh chấp"
  },
  "Mãn": {
    rating: "Hung",
    good: "Cầu tài, tế tự, cúng bái",
    avoid: "An táng, nhập trạch, kiện tụng"
  },
  "Bình": {
    rating: "Bình",
    good: "Xây dựng, giao dịch, ký kết",
    avoid: "Việc trọng đại, tang lễ"
  },
  "Định": {
    rating: "Cát",
    good: "Cưới hỏi, xây nhà, ký hợp đồng",
    avoid: "Xuất hành xa, kiện tụng"
  },
  "Chấp": {
    rating: "Bình",
    good: "Tu sửa, tuyển dụng, thuê mướn",
    avoid: "Xuất nhập kho, vay mượn"
  },
  "Phá": {
    rating: "Đại Hung",
    good: "Phá dỡ, dọn nhà cũ",
    avoid: "Cưới hỏi, khai trương, hội họp"
  },
  "Nguy": {
    rating: "Hung",
    good: "Cúng bái cầu an",
    avoid: "Cưới hỏi, xuất hành, việc lớn"
  },
  "Thành": {
    rating: "Đại Cát",
    good: "Cưới hỏi, khai trương, nhậm chức",
    avoid: "Kiện tụng, tranh chấp"
  },
  "Thu": {
    rating: "Cát",
    good: "Thu hoạch, nhập kho, thu nợ",
    avoid: "Khởi sự mới, tang lễ"
  },
  "Khai": {
    rating: "Cát",
    good: "Khai trương, cưới hỏi, xuất hành",
    avoid: "Đào đất, an táng"
  },
  "Bế": {
    rating: "Hung",
    good: "Đắp nền, xây bồn, việc nhỏ",
    avoid: "Khởi sự lớn, khai trương"
  }
};
const TRUC_RATING_COLOR = {
  "Đại Cát": "gold",
  "Cát": "gold",
  "Bình": "muted",
  "Hung": "red",
  "Đại Hung": "red"
};
// Ngày xấu kinh điển trong dân gian — thống nhất cao giữa các nguồn, không phải hệ thống gây tranh cãi như giờ hoàng đạo
const TAM_NUONG_DAYS = [3, 7, 13, 18, 22, 27];
const NGUYET_KY_DAYS = [5, 14, 23];
function getBadDayWarning(lunarDay) {
  if (TAM_NUONG_DAYS.includes(lunarDay)) return {
    name: "Ngày Tam Nương",
    note: "Dân gian kỵ cưới hỏi, khai trương, động thổ, xuất hành xa"
  };
  if (NGUYET_KY_DAYS.includes(lunarDay)) return {
    name: "Ngày Nguyệt Kỵ",
    note: "Dân gian gọi là ngày \"nửa đời nửa đoạn\", kỵ khởi sự việc lớn"
  };
  return null;
}

// ===================== GIỜ HOÀNG ĐẠO =====================
const GIO_HD_GROUPS = [[0, 1, 3, 6, 8, 9], [2, 3, 5, 8, 10, 11], [0, 1, 4, 5, 7, 10], [0, 2, 3, 6, 7, 9], [2, 4, 5, 8, 9, 11], [1, 4, 6, 7, 10, 11]];
const GIO_RANGE = ["23h-1h", "1h-3h", "3h-5h", "5h-7h", "7h-9h", "9h-11h", "11h-13h", "13h-15h", "15h-17h", "17h-19h", "19h-21h", "21h-23h"];
function getGioHoangDao(dayChiIdx, dayCanIdx) {
  const group = GIO_HD_GROUPS[dayChiIdx % 6];
  return group.map(ci => ({
    ...getHourCanChi(dayCanIdx, ci),
    range: GIO_RANGE[ci]
  }));
}

// ===================== 24 TIẾT KHÍ =====================
const SOLAR_TERMS = ["Xuân phân", "Thanh minh", "Cốc vũ", "Lập hạ", "Tiểu mãn", "Mang chủng", "Hạ chí", "Tiểu thử", "Đại thử", "Lập thu", "Xử thử", "Bạch lộ", "Thu phân", "Hàn lộ", "Sương giáng", "Lập đông", "Tiểu tuyết", "Đại tuyết", "Đông chí", "Tiểu hàn", "Đại hàn", "Lập xuân", "Vũ thủy", "Kinh trập"];
function getSolarTermIndex(jd, tz) {
  const deg = sunLongitude(jd - 0.5 - tz / 24) * 180 / Math.PI;
  return Math.floor(deg / 15) % 24;
}
// Trả về tiết khí đã qua / đang ở / sắp đến, tính quanh 1 ngày dương lịch cho trước
function getTietKhiInfo(dd, mm, yy, tz) {
  const jd = jdFromDate(dd, mm, yy);
  const transitions = [];
  let prevIdx = getSolarTermIndex(jd - 40, tz);
  for (let d = jd - 39; d <= jd + 40; d++) {
    const idx = getSolarTermIndex(d, tz);
    if (idx !== prevIdx) {
      transitions.push({
        jd: d - 1,
        idx
      });
      prevIdx = idx;
    }
  }
  let pos = -1;
  for (let i = 0; i < transitions.length; i++) if (transitions[i].jd <= jd) pos = i;
  const current = transitions[pos];
  const prev = transitions[pos - 1] || null;
  const next = transitions[pos + 1] || null;
  return {
    current,
    prev,
    next,
    todayJd: jd
  };
}
// Lấy đủ 24 tiết khí (12 Tiết + 12 Trung Khí) của 1 năm dương lịch
function getYearTietKhi(yy, tz) {
  const startJd = jdFromDate(1, 1, yy) - 10;
  const endJd = jdFromDate(31, 12, yy) + 25;
  const transitions = [];
  let prevIdx = getSolarTermIndex(startJd, tz);
  for (let d = startJd + 1; d <= endJd; d++) {
    const idx = getSolarTermIndex(d, tz);
    if (idx !== prevIdx) {
      transitions.push({
        jd: d - 1,
        idx
      });
      prevIdx = idx;
    }
  }
  return transitions.filter(t => jdToDate(t.jd).year === yy).sort((a, b) => a.jd - b.jd);
}
// Chỉ số lẻ = Tiết (12 mốc mở đầu tháng), chỉ số chẵn = Trung Khí (12 mốc giữa tháng)
const SEASON_GROUPS = [{
  label: "🌸 Mùa Xuân",
  idxs: [21, 22, 23, 0, 1, 2]
}, {
  label: "☀️ Mùa Hạ",
  idxs: [3, 4, 5, 6, 7, 8]
}, {
  label: "🍂 Mùa Thu",
  idxs: [9, 10, 11, 12, 13, 14]
}, {
  label: "❄️ Mùa Đông",
  idxs: [15, 16, 17, 18, 19, 20]
}];
// Độ kinh độ mặt trời hiện tại (0-360), dùng để đặt vị trí Trái Đất trên quỹ đạo
function getSunLongitudeDeg(jd, tz) {
  let deg = sunLongitude(jd - 0.5 - tz / 24) * 180 / Math.PI;
  return deg;
}
// Toạ độ 1 điểm trên vòng tròn quỹ đạo, góc 0 = đỉnh 12h, tăng theo chiều kim đồng hồ
function orbitPoint(cx, cy, r, angleDeg) {
  const rad = (angleDeg - 90) * Math.PI / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}
function describeArc(cx, cy, r, startDeg, endDeg) {
  const s = orbitPoint(cx, cy, r, startDeg),
    e = orbitPoint(cx, cy, r, endDeg);
  let span = endDeg - startDeg;
  if (span < 0) span += 360;
  const largeArc = span > 180 ? 1 : 0;
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y}`;
}

// ===================== TỨ TRỤ (BÁT TỰ) =====================
// Trụ Tháng lấy theo TIẾT (12 mốc lẻ trong 24 tiết khí), không theo tháng âm lịch
function getThangTru(currentTermIdx, yearCanIdx) {
  const monthChiIdx = (Math.floor((currentTermIdx - 21 + 24) % 24 / 2) + 2) % 12;
  const base = (yearCanIdx % 5 * 2 + 2) % 10;
  const monthCanIdx = (base + (monthChiIdx - 2 + 12) % 12) % 10;
  return {
    can: CAN[monthCanIdx],
    chi: CHI[monthChiIdx],
    text: `${CAN[monthCanIdx]} ${CHI[monthChiIdx]}`
  };
}

// Ngày (jd) Lập Xuân của năm dương lịch yy — mốc đổi năm trong Tứ Trụ
function getLapXuanJd(yy, tz = TIMEZONE) {
  let prev = getSolarTermIndex(jdFromDate(25, 1, yy), tz);
  for (let d = jdFromDate(26, 1, yy); d <= jdFromDate(15, 2, yy); d++) {
    const idx = getSolarTermIndex(d, tz);
    if (idx !== prev && idx === 21) return d - 1;
    prev = idx;
  }
  return jdFromDate(4, 2, yy);
}
// Năm Tứ Trụ: đổi ở Lập Xuân, KHÔNG đổi ở Tết
function getTuTruYear(dd, mm, yy, tz = TIMEZONE) {
  return jdFromDate(dd, mm, yy) >= getLapXuanJd(yy, tz) ? yy : yy - 1;
}
// Tiết khí "của ngày": ngày giao Tiết tính vào Tiết mới (lấy vị trí Mặt Trời cuối ngày) — khớp bảng tiết khí và quy tắc trùng Trực
function getDayTermIndex(jd, tz = TIMEZONE) {
  return getSolarTermIndex(jd + 1, tz);
}
// Chi của tháng Tiết (Dần = 2 bắt đầu từ Lập Xuân)
function getMonthChiByTerm(termIdx) {
  return (Math.floor((termIdx - 21 + 24) % 24 / 2) + 2) % 12;
}
// Đủ 4 trụ cho 1 ngày dương lịch (giờ: chỉ số Chi giờ, mặc định Tý)
function getTuTru(dd, mm, yy, hourChiIdx = 0, tz = TIMEZONE) {
  const jd = jdFromDate(dd, mm, yy);
  const ttYear = getTuTruYear(dd, mm, yy, tz);
  const yearCanIdx = (ttYear + 6) % 10,
    yearChiIdx = (ttYear + 8) % 12;
  const termIdx = getDayTermIndex(jd, tz);
  const month = getThangTru(termIdx, yearCanIdx);
  const day = getDayCanChi(jd);
  const hour = getHourCanChi(day.canIdx, hourChiIdx);
  return {
    tuTruYear: ttYear,
    year: {
      can: CAN[yearCanIdx],
      chi: CHI[yearChiIdx],
      text: `${CAN[yearCanIdx]} ${CHI[yearChiIdx]}`
    },
    month,
    monthChiIdx: getMonthChiByTerm(termIdx),
    day,
    hour
  };
}
// Trực theo tháng Tiết (Kiến ở ngày cùng Chi với tháng). Ngày giao Tiết tự lặp Trực (trùng Trực) theo đúng quy tắc
function getTrucTheoTiet(dd, mm, yy, tz = TIMEZONE) {
  const jd = jdFromDate(dd, mm, yy);
  const monthChi = getMonthChiByTerm(getDayTermIndex(jd, tz));
  const dayChi = getDayCanChi(jd).chiIdx;
  return TRUC[(dayChi - monthChi + 12) % 12];
}
// Số ngày (29/30) của 1 tháng âm lịch; trả 0 nếu tháng nhuận đó không tồn tại
function lunarMonthLength(lunarMonth, lunarYear, lunarLeap, tz = TIMEZONE) {
  const s = lunar2solar(1, lunarMonth, lunarYear, lunarLeap ? 1 : 0, tz);
  if (!s) return 0;
  const d = jdToDate(jdFromDate(s.day, s.month, s.year) + 29);
  return solar2lunar(d.day, d.month, d.year).day === 30 ? 30 : 29;
}

// ===================== VIETNAMESE FESTIVALS =====================
const FESTIVALS = {
  "1-1": "🎊 Tết Nguyên Đán",
  "1-2": "🎊 Mồng 2 Tết",
  "1-3": "🎊 Mồng 3 Tết",
  "10-1": "💰 Vía Thần Tài",
  "15-1": "🏮 Tết Nguyên Tiêu",
  "3-3": "🌸 Tết Hàn Thực",
  "10-3": "🙏 Giỗ Tổ Hùng Vương",
  "15-3": "🌕 Rằm tháng 3",
  "15-4": "☸️ Phật Đản",
  "5-5": "🌿 Tết Đoan Ngọ",
  "15-5": "🌕 Rằm tháng 5",
  "15-6": "🌕 Rằm tháng 6",
  "7-7": "🌉 Thất Tịch",
  "15-7": "🕯️ Lễ Vu Lan",
  "15-8": "🥮 Tết Trung Thu",
  "9-9": "🍂 Tết Trùng Cửu",
  "15-10": "🌕 Rằm tháng 10",
  "23-12": "🎏 Tiễn Táo Quân"
};
// jd (tuỳ chọn) để nhận biết ngày cuối tháng Chạp — tháng Chạp có thể chỉ 29 ngày nên không gắn cứng "30-12"
function getFestival(lunarDay, lunarMonth, lunarLeap, jd) {
  if (lunarLeap) return null;
  const f = FESTIVALS[`${lunarDay}-${lunarMonth}`];
  if (f) return f;
  if (lunarMonth === 12 && lunarDay >= 29 && jd != null) {
    const d = jdToDate(jd + 1);
    const next = solar2lunar(d.day, d.month, d.year);
    if (next.day === 1 && next.month === 1 && !next.leap) return "🎆 Tất Niên · Giao thừa";
  }
  return null;
}

// ===================== SOLAR HOLIDAYS =====================
const SOLAR_HOLIDAYS = {
  "1-1": "Tết Dương lịch",
  "3-2": "🚩 Thành lập Đảng CSVN",
  "14-2": "💘 Lễ Valentine",
  "27-2": "⚕️ Ngày Thầy thuốc VN",
  "8-3": "🌷 Quốc tế Phụ nữ",
  "26-3": "🎌 Thành lập Đoàn TNCS HCM",
  "30-4": "Giải phóng miền Nam",
  "1-5": "Quốc tế Lao động",
  "19-5": "🇻🇳 Sinh nhật Bác Hồ",
  "1-6": "🎈 Quốc tế Thiếu nhi",
  "21-6": "📰 Ngày Báo chí CM VN",
  "28-6": "🏠 Ngày Gia đình VN",
  "27-7": "🕯️ Ngày Thương binh Liệt sĩ",
  "19-8": "🚩 CM Tháng Tám thành công",
  "2-9": "Quốc khánh",
  "23-9": "🚩 Ngày Nam Bộ kháng chiến",
  "10-10": "🏙️ Giải phóng Thủ đô",
  "13-10": "💼 Ngày Doanh nhân VN",
  "20-10": "🌷 Phụ nữ Việt Nam",
  "9-11": "⚖️ Ngày Pháp luật VN",
  "20-11": "Ngày Nhà giáo",
  "23-11": "🏛️ Ngày Di sản văn hoá VN",
  "19-12": "🚩 Ngày Toàn quốc kháng chiến",
  "22-12": "Ngày thành lập QĐND",
  "24-12": "🎄 Đêm Giáng sinh",
  "25-12": "🎄 Giáng sinh"
};


// ===================== HELPERS =====================
const MONTHS_VI = ["Tháng Giêng", "Tháng Hai", "Tháng Ba", "Tháng Tư", "Tháng Năm", "Tháng Sáu", "Tháng Bảy", "Tháng Tám", "Tháng Chín", "Tháng Mười", "Tháng Mười Một", "Tháng Chạp"];
const DAYS_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}
function buildCalendarGrid(year, month) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = getDaysInMonth(year, month);
  const grid = [];
  let day = 1 - firstDay;
  for (let row = 0; row < 6; row++) {
    const week = [];
    for (let col = 0; col < 7; col++, day++) {
      if (day < 1 || day > daysInMonth) {
        week.push(null);
      } else {
        const lunar = solar2lunar(day, month + 1, year);
        week.push({
          solar: day,
          lunar,
          jd: jdFromDate(day, month + 1, year)
        });
      }
    }
    if (week.some((c, i) => i < 7 && c !== null)) grid.push(week.slice(0, 7));
  }
  return grid;
}
function fmtDate(jd) {
  const d = jdToDate(jd);
  return `${d.day}/${d.month}/${d.year}`;
}


export { TIMEZONE, jdFromDate, jdToDate, newMoon, sunLongitude, solar2lunar, lunar2solar, getLeapMonthOfYear, getYearCanChi, CAN, CHI, ANIMAL, getAnimal, getDayCanChi, getHourCanChi, TRUC, getTruc, TRUC_INFO, TRUC_RATING_COLOR, getBadDayWarning, GIO_RANGE, getGioHoangDao, SOLAR_TERMS, getSolarTermIndex, getDayTermIndex, getTietKhiInfo, getYearTietKhi, SEASON_GROUPS, getSunLongitudeDeg, orbitPoint, describeArc, getThangTru, getLapXuanJd, getTuTruYear, getMonthChiByTerm, getTuTru, getTrucTheoTiet, lunarMonthLength, FESTIVALS, getFestival, SOLAR_HOLIDAYS, MONTHS_VI, DAYS_VI, getDaysInMonth, buildCalendarGrid, fmtDate };
