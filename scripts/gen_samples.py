"""
Генерация демонстрационных образцов документов для предпросмотра.
Запуск: python3 scripts/gen_samples.py
Создаёт реальные файлы в public/samples (PDF, DOCX, XLSX), которые
рендерятся клиентскими библиотеками (react-pdf, docx-preview, xlsx).
"""
import os

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

from docx import Document
from docx.shared import Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH

import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "samples")
os.makedirs(OUT, exist_ok=True)

# --- Find a Cyrillic-capable TTF font for the PDF ---
FONT_CANDIDATES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]


def register_font():
    reg = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
    bold = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
    pdfmetrics.registerFont(TTFont("DejaVu", reg))
    pdfmetrics.registerFont(TTFont("DejaVu-Bold", bold))
    return "DejaVu", "DejaVu-Bold"


def gen_pdf():
    font, font_b = register_font()
    path = os.path.join(OUT, "invoice.pdf")
    c = canvas.Canvas(path, pagesize=A4)
    w, h = A4

    def page(num):
        y = h - 25 * mm
        c.setFont(font_b, 15)
        c.drawString(20 * mm, y, "СЧЁТ № 245 от 12.06.2026")
        y -= 7 * mm
        c.setFont(font, 9)
        c.setFillColorRGB(0.4, 0.4, 0.4)
        c.drawString(20 * mm, y, "Оригинал документа · демонстрационный образец для предпросмотра")
        c.setFillColorRGB(0, 0, 0)
        c.line(20 * mm, y - 3 * mm, w - 20 * mm, y - 3 * mm)
        y -= 12 * mm

        c.setFont(font, 10)
        lines = [
            "Поставщик: ООО «КанцТорг», ИНН 7701234567, КПП 770101001",
            "Адрес: 101000, г. Москва, ул. Мясницкая, д. 24, стр. 1",
            "Покупатель: МБДОУ «Детский сад №12 «Солнышко»",
            "Основание: Договор поставки №45/2026 от 15.01.2026",
        ]
        for ln in lines:
            c.drawString(20 * mm, y, ln)
            y -= 6 * mm
        y -= 4 * mm

        # table header
        c.setFont(font_b, 9)
        cols = [20, 95, 120, 145, 170]
        c.setFillColorRGB(0.18, 0.35, 0.67)
        c.rect(20 * mm, y - 2 * mm, w - 40 * mm, 7 * mm, fill=1, stroke=0)
        c.setFillColorRGB(1, 1, 1)
        headers = ["Наименование", "Кол-во", "Цена", "Сумма"]
        xs = [22, 100, 125, 152]
        for x, hd in zip(xs, headers):
            c.drawString(x * mm, y, hd)
        c.setFillColorRGB(0, 0, 0)
        y -= 8 * mm

        c.setFont(font, 9)
        rows = [
            ("Бумага офисная А4, 500 л.", "20", "340,00", "6 800,00"),
            ("Ручка шариковая синяя", "50", "25,00", "1 250,00"),
            ("Папка-скоросшиватель", "30", "45,00", "1 350,00"),
            ("Степлер №24", "10", "180,00", "1 800,00"),
        ]
        for r in rows:
            for x, val in zip(xs, r):
                c.drawString(x * mm, y, val)
            c.line(20 * mm, y - 2 * mm, w - 20 * mm, y - 2 * mm)
            y -= 7 * mm

        y -= 4 * mm
        c.setFont(font_b, 10)
        c.drawString(120 * mm, y, "Итого:")
        c.drawString(152 * mm, y, "11 200,00 ₽")
        y -= 6 * mm
        c.drawString(120 * mm, y, "НДС 20%:")
        c.drawString(152 * mm, y, "2 240,00 ₽")
        y -= 6 * mm
        c.setFont(font_b, 11)
        c.drawString(120 * mm, y, "Всего:")
        c.drawString(152 * mm, y, "13 440,00 ₽")

        y -= 20 * mm
        c.setFont(font, 9)
        c.drawString(20 * mm, y, "Руководитель ___________________ /Иванов И.И./")
        y -= 8 * mm
        c.drawString(20 * mm, y, "Гл. бухгалтер ___________________ /Петрова А.С./")

        c.setFont(font, 8)
        c.setFillColorRGB(0.5, 0.5, 0.5)
        c.drawCentredString(w / 2, 15 * mm, f"Страница {num} из 2")
        c.setFillColorRGB(0, 0, 0)

    page(1)
    c.showPage()
    # page 2 — акт сверки
    font, font_b = "DejaVu", "DejaVu-Bold"
    y = h - 25 * mm
    c.setFont(font_b, 14)
    c.drawString(20 * mm, y, "Акт сверки взаимных расчётов")
    y -= 10 * mm
    c.setFont(font, 10)
    for ln in [
        "за период с 01.01.2026 по 12.06.2026",
        "между ООО «КанцТорг» и МБДОУ «Детский сад №12 «Солнышко»",
        "",
        "Сальдо на начало периода: 0,00 ₽",
        "Поставлено товаров на сумму: 13 440,00 ₽",
        "Оплачено: 13 440,00 ₽",
        "Сальдо на конец периода: 0,00 ₽",
        "",
        "Разногласий по расчётам не имеется.",
    ]:
        c.drawString(20 * mm, y, ln)
        y -= 7 * mm
    c.setFont(font, 8)
    c.setFillColorRGB(0.5, 0.5, 0.5)
    c.drawCentredString(w / 2, 15 * mm, "Страница 2 из 2")
    c.showPage()
    c.save()
    print("PDF:", path)


def gen_docx():
    path = os.path.join(OUT, "act.docx")
    doc = Document()

    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = title.add_run("АКТ № 118")
    run.bold = True
    run.font.size = Pt(16)

    sub = doc.add_paragraph()
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r2 = sub.add_run("сдачи-приёмки выполненных работ (оказанных услуг)")
    r2.font.size = Pt(11)
    r2.font.color.rgb = RGBColor(0x66, 0x66, 0x66)

    doc.add_paragraph("г. Москва                                                          10 июня 2026 г.")
    doc.add_paragraph()

    p = doc.add_paragraph()
    p.add_run("Исполнитель: ").bold = True
    p.add_run("ООО «СервисПро», ИНН 7705556677, в лице директора Сидорова П.К.")

    p = doc.add_paragraph()
    p.add_run("Заказчик: ").bold = True
    p.add_run("МКУ «Централизованная бухгалтерия», в лице гл. бухгалтера Петровой А.С.")

    doc.add_paragraph(
        "Настоящий акт составлен о том, что Исполнитель выполнил, а Заказчик принял "
        "следующие работы (услуги):"
    )

    table = doc.add_table(rows=1, cols=4)
    table.style = "Light Grid Accent 1"
    hdr = table.rows[0].cells
    for i, t in enumerate(["№", "Наименование работ", "Ед.", "Сумма, ₽"]):
        hdr[i].paragraphs[0].add_run(t).bold = True

    for row in [
        ("1", "Сопровождение бухгалтерского ПО", "мес.", "18 000,00"),
        ("2", "Обновление справочников КОСГУ/КБК", "усл.", "4 500,00"),
        ("3", "Консультации по 152-ФЗ", "час", "6 000,00"),
    ]:
        cells = table.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = v

    doc.add_paragraph()
    total = doc.add_paragraph()
    total.add_run("Итого к оплате: 28 500,00 ₽ (НДС не облагается)").bold = True

    doc.add_paragraph(
        "Работы выполнены в полном объёме и в установленный срок. "
        "Стороны претензий друг к другу не имеют."
    )
    doc.add_paragraph()
    doc.add_paragraph("Исполнитель: _______________ /Сидоров П.К./")
    doc.add_paragraph("Заказчик: _______________ /Петрова А.С./")

    doc.save(path)
    print("DOCX:", path)


def gen_xlsx():
    path = os.path.join(OUT, "register.xlsx")
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Реестр начислений"

    header_fill = PatternFill("solid", fgColor="2E5AAC")
    header_font = Font(color="FFFFFF", bold=True, size=11)
    thin = Side(style="thin", color="D9D9D9")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    ws.merge_cells("A1:E1")
    ws["A1"] = "Реестр начислений заработной платы — июнь 2026"
    ws["A1"].font = Font(bold=True, size=13)
    ws.row_dimensions[1].height = 24

    headers = ["Таб. №", "ФИО сотрудника", "Должность", "Оклад, ₽", "К выплате, ₽"]
    ws.append([])  # row 2 spacer
    ws.append(headers)
    for col, _ in enumerate(headers, start=1):
        cell = ws.cell(row=3, column=col)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = border

    data = [
        (101, "Иванова М.П.", "Воспитатель", 45000, 39150),
        (102, "Смирнов А.В.", "Старший воспитатель", 52000, 45240),
        (103, "Кузнецова Е.А.", "Методист", 48000, 41760),
        (104, "Попов Д.С.", "Завхоз", 41000, 35670),
        (105, "Соколова Н.И.", "Бухгалтер", 55000, 47850),
    ]
    for r in data:
        ws.append(r)

    for row in ws.iter_rows(min_row=3, max_row=3 + len(data), min_col=1, max_col=5):
        for cell in row:
            cell.border = border
            if cell.column >= 4 and cell.row > 3:
                cell.number_format = "# ##0.00"
                cell.alignment = Alignment(horizontal="right")

    total_row = 3 + len(data) + 1
    ws.cell(row=total_row, column=3, value="ИТОГО:").font = Font(bold=True)
    ws.cell(row=total_row, column=4, value=sum(d[3] for d in data)).font = Font(bold=True)
    ws.cell(row=total_row, column=5, value=sum(d[4] for d in data)).font = Font(bold=True)
    ws.cell(row=total_row, column=4).number_format = "# ##0.00"
    ws.cell(row=total_row, column=5).number_format = "# ##0.00"

    widths = [10, 26, 24, 14, 16]
    for i, wdt in enumerate(widths, start=1):
        ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width = wdt

    wb.save(path)
    print("XLSX:", path)


def gen_png():
    from PIL import Image, ImageDraw, ImageFont
    path = os.path.join(OUT, "receipt.png")
    W, H = 720, 980
    img = Image.new("RGB", (W, H), "#f4f1ea")
    d = ImageDraw.Draw(img)
    try:
        f_b = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 26)
        f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)
        f_s = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 16)
    except Exception:
        f_b = f = f_s = ImageFont.load_default()
    d.rectangle([30, 30, W - 30, H - 30], outline="#cfc9bd", width=2)
    d.text((W / 2, 70), "ТОВАРНЫЙ ЧЕК", font=f_b, fill="#222", anchor="mm")
    d.text((W / 2, 105), "№ 0093 от 11.06.2026", font=f, fill="#555", anchor="mm")
    d.line([60, 135, W - 60, 135], fill="#999", width=1)
    lines = [
        "ООО «КанцТорг»",
        "ИНН 7701234567",
        "",
        "Бумага А4 500л      x2    680.00",
        "Ручка синяя         x5    125.00",
        "Папка-скоросш.      x3    135.00",
        "Степлер №24         x1    180.00",
        "----------------------------------",
        "ИТОГО:                  1 120.00",
        "НАЛИЧНЫМИ:              1 200.00",
        "СДАЧА:                     80.00",
        "",
        "Спасибо за покупку!",
    ]
    y = 165
    for ln in lines:
        d.text((70, y), ln, font=f_s, fill="#333")
        y += 30
    img.save(path, "PNG")
    print("PNG:", path)


if __name__ == "__main__":
    gen_pdf()
    gen_docx()
    gen_xlsx()
    gen_png()
    print("Done →", OUT)
