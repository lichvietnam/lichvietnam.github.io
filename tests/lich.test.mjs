// Kiểm thử thuật toán lịch. Chạy: node tests/lich.test.mjs
import * as L from "../src/lich.js";
let fail = 0, pass = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : (fail++, console.log("✗", name, "\n   nhận:", JSON.stringify(got), "\n   cần: ", JSON.stringify(want)));
};

// 1. Đổi Dương → Âm → Dương khớp từng ngày 1800–2200
let rt = 0;
for (let jd = L.jdFromDate(1, 1, 1800); jd <= L.jdFromDate(31, 12, 2199); jd++) {
  const d = L.jdToDate(jd), l = L.solar2lunar(d.day, d.month, d.year);
  const s = L.lunar2solar(l.day, l.month, l.year, l.leap, 7);
  if (!s || s.day !== d.day || s.month !== d.month || s.year !== d.year) rt++;
}
eq("đổi qua lại 1800–2199 không lệch ngày nào", rt, 0);

// 2. Mùng 1 Tết (nguồn: lịch Việt Nam đã công bố)
const TET = { 1985: [21, 1], 2007: [17, 2], 2020: [25, 1], 2023: [22, 1], 2024: [10, 2], 2025: [29, 1], 2026: [17, 2], 2027: [6, 2], 2030: [2, 2] } // 2030: VN 2/2 (UTC+7), Trung Quốc 3/2;
for (const [y, [d, m]] of Object.entries(TET)) {
  const s = L.lunar2solar(1, 1, +y, 0, 7);
  eq(`Tết ${y}`, [s.day, s.month], [d, m]);
}
// 3. Tháng nhuận
eq("nhuận 2023", L.getLeapMonthOfYear(2023, 7), 2);
eq("nhuận 2025", L.getLeapMonthOfYear(2025, 7), 6);
eq("nhuận 2028", L.getLeapMonthOfYear(2028, 7), 5);
eq("nhuận 2033 (tháng 11)", L.getLeapMonthOfYear(2033, 7), 11);
eq("2026 không nhuận", L.getLeapMonthOfYear(2026, 7), 0);

// 4. Lập Xuân & Tứ Trụ
eq("Lập Xuân 2026", L.fmtDate(L.getLapXuanJd(2026)), "4/2/2026");
const tt = (d, m, y) => { const t = L.getTuTru(d, m, y); return [t.year.text, t.month.text, t.day.text]; };
eq("3/2/2026 (trước Lập Xuân)", tt(3, 2, 2026).slice(0, 2), ["Ất Tỵ", "Kỷ Sửu"]);
eq("10/2/2026 (sau Lập Xuân, trước Tết)", tt(10, 2, 2026).slice(0, 2), ["Bính Ngọ", "Canh Dần"]);
eq("5/2/2027 (sau Lập Xuân, trước Tết)", tt(5, 2, 2027).slice(0, 2), ["Đinh Mùi", "Nhâm Dần"]);
eq("1/1/2000 Tứ Trụ (trước Lập Xuân → vẫn năm Kỷ Mão)", tt(1, 1, 2000), ["Kỷ Mão", "Bính Tý", "Mậu Ngọ"]);
eq("4/2/2024 Tứ Trụ (ngày Lập Xuân)", tt(4, 2, 2024), ["Giáp Thìn", "Bính Dần", "Mậu Tuất"]);

// 5. Trực theo Tiết
eq("Trực 4/2/2026 (ngày Lập Xuân)", L.getTrucTheoTiet(4, 2, 2026), "Nguy");
eq("Trực 10/2/2026", L.getTrucTheoTiet(10, 2, 2026), "Trừ");
// Ngày Kiến = ngày có Chi trùng Chi tháng
let kien = 0;
for (let jd = L.jdFromDate(1, 1, 2026); jd <= L.jdFromDate(31, 12, 2026); jd++) {
  const d = L.jdToDate(jd), tr = L.getTrucTheoTiet(d.day, d.month, d.year);
  const mChi = L.getMonthChiByTerm(L.getDayTermIndex(jd, 7));
  if ((tr === "Kiến") !== (L.getDayCanChi(jd).chiIdx === mChi)) kien++;
}
eq("Kiến luôn rơi vào ngày cùng Chi tháng (2026)", kien, 0);

// 6. Độ dài tháng âm & Tất niên
eq("tháng Chạp Ất Tỵ (2025) có 29 ngày", L.lunarMonthLength(12, 2025, 0), 29);
eq("tháng nhuận 6/2025 tồn tại", L.lunarMonthLength(6, 2025, 1) > 0, true);
eq("không có tháng nhuận 3/2025", L.lunarMonthLength(3, 2025, 1), 0);
eq("Giao thừa 16/2/2026 (29 tháng Chạp)", L.getFestival(29, 12, 0, L.jdFromDate(16, 2, 2026)), "🎆 Tất Niên · Giao thừa");
eq("28 tháng Chạp không phải Giao thừa", L.getFestival(28, 12, 0, L.jdFromDate(15, 2, 2026)), null);
let gt = 0;
for (let y = 1900; y <= 2100; y++) {
  const t = L.lunar2solar(1, 1, y + 1, 0, 7), jd = L.jdFromDate(t.day, t.month, t.year) - 1;
  const d = L.jdToDate(jd), l = L.solar2lunar(d.day, d.month, d.year);
  if (L.getFestival(l.day, l.month, l.leap, jd) !== "🎆 Tất Niên · Giao thừa") gt++;
}
eq("năm nào cũng có Giao thừa (1900–2100)", gt, 0);

// 7. Can Chi ngày, giờ hoàng đạo
eq("Can Chi ngày 1/1/2000", L.getDayCanChi(L.jdFromDate(1, 1, 2000)).text, "Mậu Ngọ");
eq("trùng Trực: 3/2 và 4/2/2026 cùng Trực", L.getTrucTheoTiet(3, 2, 2026), L.getTrucTheoTiet(4, 2, 2026));
eq("Tứ Trụ ngày Lập Xuân 4/2/2026 đã sang năm mới", tt(4, 2, 2026).slice(0, 2), ["Bính Ngọ", "Canh Dần"]);
eq("Giờ Tý ngày Giáp", L.getHourCanChi(0, 0).text, "Giáp Tý");

console.log(`\n${fail ? "❌" : "✅"} ${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
