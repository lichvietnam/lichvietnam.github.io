# Tạo icon app + ảnh xem trước (OG) bằng Chrome headless. Chạy: python3 tools/make_icons.py
import pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
fs = root / "node_modules/@fontsource"
FONT = f"""
@font-face {{ font-family: 'PF'; font-weight: 900; src: url('file://{fs}/playfair-display/files/playfair-display-vietnamese-900-normal.woff2'); unicode-range: U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB; }}
@font-face {{ font-family: 'PF'; font-weight: 900; src: url('file://{fs}/playfair-display/files/playfair-display-latin-900-normal.woff2'); }}
@font-face {{ font-family: 'PF'; font-weight: 700; src: url('file://{fs}/playfair-display/files/playfair-display-vietnamese-700-normal.woff2'); unicode-range: U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB; }}
@font-face {{ font-family: 'PF'; font-weight: 700; src: url('file://{fs}/playfair-display/files/playfair-display-latin-700-normal.woff2'); }}
@font-face {{ font-family: 'EB'; font-weight: 600; src: url('file://{fs}/eb-garamond/files/eb-garamond-vietnamese-600-normal.woff2'); unicode-range: U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB; }}
@font-face {{ font-family: 'EB'; font-weight: 600; src: url('file://{fs}/eb-garamond/files/eb-garamond-latin-600-normal.woff2'); }}
@font-face {{ font-family: 'EB'; font-weight: 600; src: url('file://{fs}/eb-garamond/files/eb-garamond-latin-ext-600-normal.woff2'); unicode-range: U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF; }}
"""
MOON = '<svg viewBox="0 0 100 100" style="width:{w};height:{w}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#c8952a"/></linearGradient></defs><path d="M62 8 A44 44 0 1 0 92 66 A34 34 0 1 1 62 8 Z" fill="url(#g)"/></svg>'
def icon_html(size, safe):
    # safe: tỉ lệ vùng nội dung (maskable cần nằm gọn trong 80%)
    s = size * safe
    return f"""<html><head><style>{FONT} html,body{{margin:0}}
    .b{{width:{size}px;height:{size}px;background:radial-gradient(circle at 50% 38%,#6e1a17 0%,#3a0d0c 48%,#12060a 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;overflow:hidden}}
    .ring{{position:absolute;width:{s*0.9}px;height:{s*0.9}px;border-radius:50%;border:{max(2,size/110)}px solid rgba(232,181,69,.45)}}
    .t{{font-family:PF;font-weight:900;font-size:{s*0.34}px;line-height:1.2;padding-bottom:{s*0.02}px;background:linear-gradient(180deg,#ffe8a3,#e8b545 55%,#b07a1c);-webkit-background-clip:text;color:transparent;margin-top:{s*0.02}px}}
    .s{{font-family:EB;font-weight:600;font-size:{s*0.085}px;letter-spacing:{s*0.02}px;color:#e8b545;margin-top:{s*0.04}px}}
    </style></head><body><div class="b"><div class="ring"></div>{MOON.format(w=f'{s*0.2}px')}<div class="t">Lịch</div><div class="s">ÂM DƯƠNG</div></div></body></html>"""
OG = f"""<html><head><style>{FONT} html,body{{margin:0}}
.b{{width:1200px;height:630px;background:radial-gradient(circle at 25% 45%,#6e1a17 0%,#3a0d0c 45%,#12060a 100%);display:flex;align-items:center;gap:60px;padding:0 90px;box-sizing:border-box;color:#f5e6c8}}
.ic{{width:300px;height:300px;border-radius:64px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.6);flex:0 0 auto}}
.k{{font-family:EB;font-weight:600;letter-spacing:8px;color:#c8952a;font-size:28px}}
.h{{font-family:PF;font-weight:900;font-size:76px;line-height:1.08;margin:10px 0 22px}}
.d{{font-family:EB;font-weight:600;font-size:31px;line-height:1.5;color:rgba(245,230,200,.78)}}
.u{{font-family:EB;font-weight:600;font-size:26px;color:#e8b545;margin-top:26px}}
</style></head><body><div class="b"><div class="ic"><iframe src="icon.html" style="width:300px;height:300px;border:0"></iframe></div>
<div><div class="k">LỊCH ÂM DƯƠNG</div><div class="h">Việt Nam</div><div class="d">Ngày âm · Can Chi · Tứ Trụ<br>24 tiết khí · Giờ hoàng đạo · Đổi ngày âm ⇄ dương</div><div class="u">lichvietnam.github.io</div></div></div></body></html>"""
tmp = root / "tools/.tmp"; tmp.mkdir(exist_ok=True)
out = root / "icons"; out.mkdir(exist_ok=True)
jobs = [("icon-192.png", 192, 0.92), ("icon-512.png", 512, 0.92), ("icon-maskable-512.png", 512, 0.74), ("apple-touch-icon.png", 180, 0.86)]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--allow-file-access-from-files"])
    for name, size, safe in jobs:
        f = tmp / "i.html"; f.write_text(icon_html(size, safe), encoding="utf-8")
        pg = b.new_page(viewport={"width": size, "height": size}); pg.goto(f.as_uri()); pg.wait_for_timeout(300)
        pg.screenshot(path=str(out / name)); pg.close()
    (tmp / "icon.html").write_text(icon_html(300, 0.92), encoding="utf-8")
    f = tmp / "og.html"; f.write_text(OG, encoding="utf-8")
    pg = b.new_page(viewport={"width": 1200, "height": 630}); pg.goto(f.as_uri()); pg.wait_for_timeout(500)
    pg.screenshot(path=str(tmp / "og.png")); pg.close(); b.close()
from PIL import Image
Image.open(tmp / "og.png").convert("RGB").save(root / "og-image.jpg", quality=86, optimize=True)
import shutil; shutil.rmtree(tmp)
print("ok")
