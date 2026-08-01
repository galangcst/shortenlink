import os
import pandas as pd
import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill, Border, Side

DATASET_DIR = os.path.join(os.path.dirname(__file__), "datasets")
os.makedirs(DATASET_DIR, exist_ok=True)

def generate_file_1_neat():
    """File 1: File sangat rapi (5 kolom data teratur)"""
    data = {
        "ID Pegawai": ["EMP-001", "EMP-002", "EMP-003", "EMP-004", "EMP-005"],
        "Nama Lengkap": ["Budi Santoso", "Siti Aminah", "Ahmad Rizky", "Dewi Lestari", "Eko Prasetyo"],
        "Jabatan": ["Software Engineer", "Product Manager", "UI/UX Designer", "HR Specialist", "Accountant"],
        "Departemen": ["Teknologi", "Produk", "Desain", "SDM", "Keuangan"],
        "Gaji (IDR)": [12500000, 18000000, 11000000, 9500000, 10500000]
    }
    df = pd.DataFrame(data)
    filepath = os.path.join(DATASET_DIR, "01_neat_clean.xlsx")
    df.to_excel(filepath, index=False)
    print(f"[+] Created: {filepath}")

def generate_file_2_messy():
    """File 2: Margin berantakan & banyak baris/kolom kosong di tengah"""
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Data Berantakan"
    
    # Isi data acak dengan baris dan kolom kosong di sekeliling dan di tengah
    headers = ["No", "NIM", "Nama Mahasiswa", "Jurusan", "IPK"]
    row_offset = 5
    col_offset = 3
    
    # Header di row 5, col 3
    for col_idx, h in enumerate(headers, start=col_offset):
        ws.cell(row=row_offset, column=col_idx, value=h)
        
    students = [
        [1, "220101", "Andi Wijaya", "Informatika", 3.85],
        [2, "220102", "Rina Permata", "Sistem Informasi", 3.70],
        None, # Baris kosong di tengah!
        [3, "220103", "Fajar Nugraha", "Teknik Elektro", 3.45],
        None, # Baris kosong di tengah!
        [4, "220104", "Maya Indah", "Informatika", 3.92]
    ]
    
    current_row = row_offset + 1
    for item in students:
        if item is None:
            current_row += 1
            continue
        for col_idx, val in enumerate(item, start=col_offset):
            ws.cell(row=current_row, column=col_idx, value=val)
        current_row += 1
        
    filepath = os.path.join(DATASET_DIR, "02_messy_margins_empty_rows.xlsx")
    wb.save(filepath)
    print(f"[+] Created: {filepath}")

def generate_file_3_wide():
    """File 3: Kolom sangat banyak (15 kolom) -> Menguji mode Landscape & Font Dinamis"""
    data = {
        "ID Transaksi": [f"TRX-2026-{i:03d}" for i in range(1, 8)],
        "Kode Produk": [f"PRD-{100+i}" for i in range(1, 8)],
        "Nama Barang": ["Laptop Asus", "Mouse Wireless", "Keyboard Mech", "Monitor 24 inch", "Webcam HD", "Headset Gaming", "Desk Pad XL"],
        "Kategori": ["Elektronik", "Aksesori", "Aksesori", "Elektronik", "Aksesori", "Aksesori", "Perlengkapan"],
        "Jumlah": [2, 10, 5, 3, 4, 6, 8],
        "Harga Satuan": [12000000, 250000, 750000, 2100000, 450000, 600000, 150000],
        "Subtotal": [24000000, 2500000, 3750000, 6300000, 1800000, 3600000, 1200000],
        "Diskon (%)": [5, 10, 5, 0, 10, 15, 5],
        "Pajak (PPN 11%)": [2400000, 250000, 375000, 630000, 180000, 360000, 120000],
        "Total Netto": [25200000, 2500000, 3937500, 6930000, 1800000, 3420000, 1235000],
        "Metode Pembayaran": ["Transfer Bank", "QRIS", "Kartu Kredit", "Transfer Bank", "QRIS", "Transfer Bank", "Tunai"],
        "Status Pembayaran": ["LUNAS", "LUNAS", "PENDING", "LUNAS", "LUNAS", "LUNAS", "LUNAS"],
        "Petugas Kasir": ["Budi", "Siti", "Ahmad", "Budi", "Dewi", "Eko", "Siti"],
        "Cabang Toko": ["Jakarta Selatan", "Bandung", "Surabaya", "Jakarta Selatan", "Medan", "Semarang", "Bandung"],
        "Catatan Khusus": ["Garansi Resmi 2 Thn", "Bonus Battery", "RGB Backlight", "Free HDMI Cable", "Include Tripod", "Noise Cancelling", "Waterproof Material"]
    }
    df = pd.DataFrame(data)
    filepath = os.path.join(DATASET_DIR, "03_very_wide_table.xlsx")
    df.to_excel(filepath, index=False)
    print(f"[+] Created: {filepath}")

def generate_file_4_merged_cells():
    """File 4: Merged cells pada Judul/Header & sel NaN"""
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Laporan Penjualan"
    
    # Merge Row 1 & 2 for Title
    ws.merge_cells("A1:E1")
    ws["A1"] = "LAPORAN PENJUALAN BULANAN PT UTAMA SEJAHTERA"
    ws["A1"].alignment = Alignment(horizontal="center")
    
    ws.merge_cells("A2:E2")
    ws["A2"] = "Periode: Juli - Agustus 2026"
    ws["A2"].alignment = Alignment(horizontal="center")
    
    # Row 3 blank
    
    # Row 4 headers
    headers = ["Kode", "Nama Wilayah", "Target Penjualan", "Realisasi", "Persentase (%)"]
    for col_idx, h in enumerate(headers, start=1):
        ws.cell(row=4, column=col_idx, value=h)
        
    rows = [
        ["W-01", "DKI Jakarta", 500000000, 540000000, 108.0],
        ["W-02", "Jawa Barat", 400000000, 380000000, 95.0],
        ["W-03", "Jawa Tengah", 350000000, 360000000, 102.8],
        ["W-04", "Jawa Timur", 450000000, 470000000, 104.4]
    ]
    
    for r_idx, r_data in enumerate(rows, start=5):
        for c_idx, val in enumerate(r_data, start=1):
            ws.cell(row=r_idx, column=c_idx, value=val)
            
    filepath = os.path.join(DATASET_DIR, "04_merged_cells_and_nans.xlsx")
    wb.save(filepath)
    print(f"[+] Created: {filepath}")

def generate_file_5_multisheet():
    """File 5: Multi-sheet Excel workbook"""
    wb = openpyxl.Workbook()
    
    # Sheet 1: Penjualan Utama (Active)
    ws1 = wb.active
    ws1.title = "Penjualan Utama"
    ws1.append(["Bulan", "Omset (IDR)", "Jumlah Transaksi"])
    ws1.append(["Januari", 150000000, 320])
    ws1.append(["Februari", 175000000, 350])
    ws1.append(["Maret", 210000000, 410])
    
    # Sheet 2: Ringkasan
    ws2 = wb.create_sheet(title="Ringkasan Kinerja")
    ws2.append(["Kategori", "Nilai Rata-rata"])
    ws2.append(["Rata-rata Omset", 178333333])
    
    # Sheet 3: Catatan Internal
    ws3 = wb.create_sheet(title="Draft Catatan")
    ws3.append(["Catatan Penting"])
    ws3.append(["Draft ini belum final"])
    
    filepath = os.path.join(DATASET_DIR, "05_multi_sheet.xlsx")
    wb.save(filepath)
    print(f"[+] Created: {filepath}")

def generate_file_6_surrounding_blanks():
    """File 6: Data di tengah sheet dengan sel kosong di sekelilingnya"""
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Tabel Terisolasi"
    
    # Data dimulai di Row 7, Column D (4)
    headers = ["Item ID", "Deskripsi Inventaris", "Kuantitas", "Kondisi"]
    start_r = 7
    start_c = 4
    
    for c_idx, h in enumerate(headers, start=start_c):
        ws.cell(row=start_r, column=c_idx, value=h)
        
    data = [
        ["INV-101", "Meja Kantor Kayu Jati", 15, "Bagus"],
        ["INV-102", "Kursi Ergonomis Mesh", 25, "Bagus"],
        ["INV-103", "Proyektor Epson HD", 4, "Perlu Perbaikan"],
        ["INV-104", "Papan Tulis Whiteboard 120x240", 8, "Bagus"]
    ]
    
    for r_idx, row_vals in enumerate(data, start=start_r + 1):
        for c_idx, val in enumerate(row_vals, start=start_c):
            ws.cell(row=r_idx, column=c_idx, value=val)
            
    filepath = os.path.join(DATASET_DIR, "06_empty_space_surrounding.xlsx")
    wb.save(filepath)
    print(f"[+] Created: {filepath}")

if __name__ == "__main__":
    generate_file_1_neat()
    generate_file_2_messy()
    generate_file_3_wide()
    generate_file_4_merged_cells()
    generate_file_5_multisheet()
    generate_file_6_surrounding_blanks()
    print("All dataset files generated successfully!")
