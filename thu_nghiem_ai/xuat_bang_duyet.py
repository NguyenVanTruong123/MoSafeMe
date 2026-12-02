"""Xuất du_lieu_danh_gia/BANG_DUYET.xlsx từ các file mẫu, nhãn và kết quả chấm mới nhất.

Chạy: python thu_nghiem_ai/xuat_bang_duyet.py
"""
import glob
import json
import os

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = os.path.join(os.path.dirname(__file__), "..", "du_lieu_danh_gia")
LEVEL = {"danger": "🔴 Nguy hiểm", "caution": "🟡 Đáng ngờ", "no_signal": "⚪ Chưa thấy dấu hiệu"}
GROUP = {"lua": "Lừa đảo", "that": "Thật", "lung_chung": "Lưng chừng"}


def read_jsonl(path):
    with open(path, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


samples = []
for path in sorted(glob.glob(os.path.join(ROOT, "mau*.jsonl"))):
    samples += read_jsonl(path)
labels_path = os.path.join(ROOT, "nhan.json")
labels = json.load(open(labels_path, encoding="utf-8")) if os.path.exists(labels_path) else {}
result_files = sorted(glob.glob(os.path.join(ROOT, "ket_qua", "*.json")))
results = {r["id"]: r for r in json.load(open(result_files[-1], encoding="utf-8"))} if result_files else {}

HEAD = [
    "ID", "Nhóm", "Thể loại", "Kênh", "Kịch bản", "Nội dung", "Link / QR / trang đang xem", "Nguồn",
    "Nhãn mong đợi", "Lý do nhãn", "Kết quả MoSafeMe", "Luật khớp", "Đạt?",
    "Đồng ý nhãn?", "Nhãn đúng (nếu sửa)", "Người duyệt", "Ghi chú",
]
WIDTH = [8, 11, 14, 14, 9, 70, 30, 30, 22, 36, 26, 16, 7, 12, 22, 14, 30]
HEAD_FILL = PatternFill("solid", fgColor="A50064")
FAIL_FILL = PatternFill("solid", fgColor="FDE2E2")


def extras(s):
    parts = []
    for link in s.get("links") or []:
        parts.append(link.get("href", ""))
    if s.get("qrAccount"):
        parts.append(f"QR: BIN {s['qrAccount']['bankBin']} · TK {s['qrAccount']['accountNumber']}")
    if s.get("pageHost"):
        parts.append(f"Trang: {s['pageHost']}")
    return "\n".join(parts)


def add_sheet(wb, title, rows):
    ws = wb.create_sheet(title)
    ws.append(HEAD)
    for i, w in enumerate(WIDTH, start=1):
        ws.column_dimensions[ws.cell(1, i).column_letter].width = w
    for c in ws[1]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = HEAD_FILL
        c.alignment = Alignment(wrap_text=True, vertical="center")
    agree = DataValidation(type="list", formula1='"Đồng ý,Không đồng ý"', allow_blank=True)
    fix = DataValidation(type="list", formula1='"🔴 Nguy hiểm,🟡 Đáng ngờ,⚪ Chưa thấy dấu hiệu,Loại mẫu này"', allow_blank=True)
    ws.add_data_validation(agree)
    ws.add_data_validation(fix)
    for s in rows:
        label = {**s, **labels.get(s["id"], {})}
        res = results.get(s["id"])
        runs = res["runs"] if res else []
        got = " | ".join(LEVEL.get(r.get("level"), "Lỗi") for r in runs)
        codes = ", ".join(sorted({c for r in runs for c in r.get("codes", [])}))
        ws.append([
            s["id"], GROUP.get(s.get("nhom"), s.get("nhom")), s.get("the_loai"), s.get("kenh"), s.get("kich_ban"),
            s.get("text"), extras(s), s.get("nguon"),
            " hoặc ".join(LEVEL[l] for l in label.get("chap_nhan", [])), label.get("ly_do", ""),
            got, codes, ("Đạt" if res["pass"] else "Chưa") if res else "", "", "", "", "",
        ])
        row = ws.max_row
        agree.add(ws.cell(row, 14))
        fix.add(ws.cell(row, 15))
        for c in ws[row]:
            c.alignment = Alignment(wrap_text=True, vertical="top")
        src = s.get("nguon") or ""
        if src.startswith("http"):
            ws.cell(row, 8).hyperlink = src
            ws.cell(row, 8).font = Font(color="0563C1", underline="single")
        if res and not res["pass"]:
            for c in ws[row][:13]:
                c.fill = FAIL_FILL
    ws.freeze_panes = "B2"
    ws.auto_filter.ref = ws.dimensions


wb = Workbook()
wb.remove(wb.active)
add_sheet(wb, "Mẫu AI viết", [s for s in samples if not s["id"].startswith("R-")])
add_sheet(wb, "Bài thật (ẩn danh)", [s for s in samples if s["id"].startswith("R-")])
out = os.path.join(ROOT, "BANG_DUYET.xlsx")
wb.save(out)
print(f"{len(samples)} mẫu → {out}")
