import os
import io
import datetime
import pandas as pd
import openpyxl
from jinja2 import Environment, FileSystemLoader

# PDF Conversion Backends
HAS_WEASYPRINT = False
try:
    import weasyprint
    HAS_WEASYPRINT = True
except Exception:
    HAS_WEASYPRINT = False

from xhtml2pdf import pisa

TEMPLATES_DIR = os.path.join(os.path.dirname(__file__), "templates")
jinja_env = Environment(loader=FileSystemLoader(TEMPLATES_DIR))

class ExcelEngineError(Exception):
    """Custom exception for Excel processing errors"""
    pass

def process_excel(file_input, sheet_name=0):
    """
    Fase 2: Mesin Ekstraksi & Logika Cerdas
    - membaca Excel via Pandas & openpyxl
    - unmerge sel gabungan & pembersihan otomatis (menghapus baris/kolom NaN)
    - menentukan orientasi Portrait (<=6 kolom) vs Landscape (>6 kolom)
    - merender ukuran font dinamis & penanganan edge cases
    """
    try:
        # Step 1: Load openpyxl to handle merged cells gracefully if file path is provided
        if isinstance(file_input, (str, bytes, io.BytesIO)):
            if isinstance(file_input, bytes):
                wb = openpyxl.load_workbook(io.BytesIO(file_input), data_only=True)
            elif isinstance(file_input, io.BytesIO):
                wb = openpyxl.load_workbook(file_input, data_only=True)
            else:
                wb = openpyxl.load_workbook(file_input, data_only=True)
                
            # Pick target sheet
            if isinstance(sheet_name, int):
                target_sheet_name = wb.sheetnames[sheet_name] if sheet_name < len(wb.sheetnames) else wb.sheetnames[0]
            else:
                target_sheet_name = sheet_name if sheet_name in wb.sheetnames else wb.sheetnames[0]
                
            ws = wb[target_sheet_name]
            
            # Unmerge cells and fill values to prevent NaN displacement
            for rng in list(ws.merged_cells.ranges):
                top_left_val = ws.cell(row=rng.min_row, column=rng.min_col).value
                ws.unmerge_cells(range_string=str(rng))
                for r in range(rng.min_row, rng.max_row + 1):
                    for c in range(rng.min_col, rng.max_col + 1):
                        ws.cell(row=r, column=c, value=top_left_val)
                        
            # Save updated workbook into memory buffer for pandas
            buffer = io.BytesIO()
            wb.save(buffer)
            buffer.seek(0)
            df_raw = pd.read_excel(buffer, sheet_name=target_sheet_name, header=None)
        else:
            df_raw = pd.read_excel(file_input, sheet_name=0, header=None)

    except Exception as e:
        raise ExcelEngineError(f"Gagal membaca file Excel: {str(e)}")

    if df_raw.empty:
        raise ExcelEngineError("File Excel tidak berisi data (kosong).")

    # Step 2: Auto-Cleaning (Menghapus baris/kolom yang sepenuhnya kosong / NaN)
    # Hapus baris sepenuhnya kosong
    df_clean = df_raw.dropna(how='all', axis=0)
    # Hapus kolom sepenuhnya kosong
    df_clean = df_clean.dropna(how='all', axis=1)

    if df_clean.empty:
        raise ExcelEngineError("File Excel tidak memiliki data yang valid setelah pembersihan baris/kolom kosong.")

    # Trim leading/trailing blank rows & cols
    df_clean = df_clean.reset_index(drop=True)

    # Header Detection
    # Jika baris pertama berisi sebagian besar string/teks, gunakan sebagai header
    first_row = df_clean.iloc[0]
    headers = [str(val).strip() if pd.notna(val) else f"Kolom {i+1}" for i, val in enumerate(first_row)]
    data_rows = df_clean.iloc[1:].values.tolist()

    # Sanitasi data rows (convert NaN -> "")
    sanitized_rows = []
    for row in data_rows:
        new_row = []
        for cell in row:
            if pd.isna(cell) or cell is None or str(cell).strip().lower() in ["nan", "none"]:
                new_row.append("")
            elif isinstance(cell, float):
                # Format float jika angka bulat
                new_row.append(int(cell) if cell.is_integer() else round(cell, 4))
            else:
                new_row.append(str(cell).strip())
        sanitized_rows.append(new_row)

    num_cols = len(headers)
    num_rows = len(sanitized_rows)

    # Step 3: Logika Penentu Orientasi Kertas & Dynamic Styling
    # Jika kolom <= 6 -> Portrait, Jika kolom > 6 -> Landscape
    if num_cols <= 6:
        orientation = "portrait"
        font_size = "10pt"
        cell_padding = "6px 8px"
        page_margin = "1.5cm"
    elif num_cols <= 12:
        orientation = "landscape"
        font_size = "8.5pt"
        cell_padding = "5px 6px"
        page_margin = "1.0cm"
    elif num_cols <= 20:
        orientation = "landscape"
        font_size = "7pt"
        cell_padding = "4px 4px"
        page_margin = "0.8cm"
    else:
        orientation = "landscape"
        font_size = "6pt"
        cell_padding = "3px 3px"
        page_margin = "0.5cm"

    warning_msg = None
    if num_cols > 30:
        warning_msg = f"Tabel memiliki {num_cols} kolom. Ukuran teks telah dikecilkan secara otomatis agar muat pada dokumen PDF."

    return {
        "headers": headers,
        "rows": sanitized_rows,
        "num_cols": num_cols,
        "num_rows": num_rows,
        "orientation": orientation,
        "font_size": font_size,
        "cell_padding": cell_padding,
        "page_margin": page_margin,
        "warning_msg": warning_msg,
        "sheet_name": target_sheet_name
    }

def convert_excel_to_pdf(excel_input, output_pdf_path=None, title="Dokumen Hasil Konversi Excel"):
    """
    Fase 3: Templating CSS & Konversi PDF
    - Menggabungkan data teratur ke HTML Jinja2 Template
    - Menghasilkan PDF rapi standar dengan engine WeasyPrint / xhtml2pdf fallback
    """
    data = process_excel(excel_input)
    
    template = jinja_env.get_template("pdf_template.html")
    rendered_html = template.render(
        title=title,
        sheet_name=data["sheet_name"],
        headers=data["headers"],
        rows=data["rows"],
        num_cols=data["num_cols"],
        num_rows=data["num_rows"],
        orientation=data["orientation"],
        font_size=data["font_size"],
        cell_padding=data["cell_padding"],
        page_margin=data["page_margin"],
        warning_msg=data["warning_msg"],
        current_time=datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )

    pdf_bytes = io.BytesIO()
    
    # Try WeasyPrint if available
    pdf_generated = False
    if HAS_WEASYPRINT:
        try:
            weasyprint.HTML(string=rendered_html).write_pdf(pdf_bytes)
            pdf_generated = True
        except Exception as wp_err:
            pdf_generated = False
            
    # Fallback to xhtml2pdf (pisa) which works anywhere seamlessly
    if not pdf_generated:
        pisa_status = pisa.CreatePDF(io.StringIO(rendered_html), dest=pdf_bytes)
        if pisa_status.err:
            raise ExcelEngineError("Gagal membuat PDF dari HTML template.")

    pdf_bytes.seek(0)
    final_pdf = pdf_bytes.getvalue()

    if output_pdf_path:
        with open(output_pdf_path, "wb") as f:
            f.write(final_pdf)

    return final_pdf
