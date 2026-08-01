import os
import glob
from engine import convert_excel_to_pdf, process_excel, ExcelEngineError

DATASET_DIR = os.path.join(os.path.dirname(__file__), "datasets")
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "output_test_pdfs")
os.makedirs(OUTPUT_DIR, exist_ok=True)

def run_tests():
    excel_files = sorted(glob.glob(os.path.join(DATASET_DIR, "*.xlsx")))
    print(f"==================================================")
    print(f"MENJALANKAN UJI COBA OTOMATIS ({len(excel_files)} File Dataset)")
    print(f"==================================================")

    for idx, filepath in enumerate(excel_files, start=1):
        filename = os.path.basename(filepath)
        pdf_filename = filename.replace(".xlsx", ".pdf")
        output_pdf_path = os.path.join(OUTPUT_DIR, pdf_filename)
        
        print(f"\n[{idx}/{len(excel_files)}] Menguji File: {filename}")
        try:
            # Test Phase 2 Logika Ekstraksi
            info = process_excel(filepath)
            print(f"  -> Sheet: {info['sheet_name']}")
            print(f"  -> Total Kolom: {info['num_cols']}")
            print(f"  -> Total Baris: {info['num_rows']}")
            print(f"  -> Orientasi Terpilih: {info['orientation'].upper()}")
            print(f"  -> Font Size: {info['font_size']}")
            if info['warning_msg']:
                print(f"  -> Warning: {info['warning_msg']}")

            # Test Phase 3 Konversi PDF
            pdf_data = convert_excel_to_pdf(filepath, output_pdf_path=output_pdf_path)
            print(f"  [SUCCESS] PDF Berhasil Di-generate: {output_pdf_path} ({len(pdf_data)} bytes)")

        except ExcelEngineError as err:
            print(f"  [EXCEPTED ERROR]: {str(err)}")
        except Exception as e:
            print(f"  [FAIL ERROR]: {str(e)}")

    # Test Edge Case Phase 5: Wrong file format / corrupt file
    print(f"\n==================================================")
    print(f"UJI COBA EDGE CASE (File Format Salah)")
    print(f"==================================================")
    dummy_txt = os.path.join(OUTPUT_DIR, "wrong_format.txt")
    with open(dummy_txt, "w") as f:
        f.write("Ini bukan file Excel!")

    try:
        process_excel(dummy_txt)
        print("  [FAIL] Harusnya error untuk file non-xlsx!")
    except ExcelEngineError as err:
        print(f"  [PASS SUCCESS] Berhasil mendeteksi error format salah: {err}")

    print("\n[ALL TESTS COMPLETED]")

if __name__ == "__main__":
    run_tests()
