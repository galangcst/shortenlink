import re
import pandas as pd

class AILayoutOptimizer:
    """
    AI-Powered Table Layout Analyzer & Auto-Formatter Engine
    Mengidentifikasi tipe data per kolom, menentukan perataan (align), 
    menghitung proporsi lebar kolom (% width), dan mempercantik tampilan PDF.
    """
    
    @staticmethod
    def classify_column(values):
        """Menganalisis sampel isi kolom untuk menentukan tipe data"""
        non_empty = [str(v).strip() for v in values if v is not None and str(v).strip() != ""]
        if not non_empty:
            return {"type": "text", "align": "left", "recommended_width_weight": 1.0}

        # Sub-check ID / Code pattern (misal: EMP-001, TRX-2026, NIM)
        id_pattern = re.compile(r'^[A-Za-z0-9\-_]{2,12}$')
        if all(id_pattern.match(v) for v in non_empty) and len(non_empty) > 0:
            avg_len = sum(len(v) for v in non_empty) / len(non_empty)
            if avg_len <= 10:
                return {"type": "id_code", "align": "center", "recommended_width_weight": 0.8}

        # Check numeric / currency / percentage
        numeric_count = 0
        currency_count = 0
        percentage_count = 0

        for v in non_empty:
            v_clean = v.replace(",", "").replace(".", "").replace(" ", "")
            if v_clean.isdigit() or (v_clean.startswith("-") and v_clean[1:].isdigit()):
                numeric_count += 1
            if "rp" in v.lower() or "idr" in v.lower() or "$" in v:
                currency_count += 1
            if "%" in v:
                percentage_count += 1

        total = len(non_empty)
        if currency_count / total > 0.5:
            return {"type": "currency", "align": "right", "recommended_width_weight": 1.2}
        if percentage_count / total > 0.5:
            return {"type": "percentage", "align": "right", "recommended_width_weight": 0.9}
        if numeric_count / total > 0.6:
            return {"type": "number", "align": "right", "recommended_width_weight": 1.0}

        # Text length check
        avg_len = sum(len(v) for v in non_empty) / total
        if avg_len > 30:
            return {"type": "long_text", "align": "left", "recommended_width_weight": 2.5}
        elif avg_len > 15:
            return {"type": "medium_text", "align": "left", "recommended_width_weight": 1.8}
        else:
            return {"type": "short_text", "align": "left", "recommended_width_weight": 1.2}

    @classmethod
    def analyze_table(cls, headers, rows):
        """
        Menganalisis seluruh tabel menggunakan AI Layout Engine
        Mengembalikan metadata perataan, bobot lebar kolom, dan saran perbaikan
        """
        col_count = len(headers)
        column_meta = []
        
        # Aggregate column values
        for col_idx in range(col_count):
            header_name = headers[col_idx]
            col_values = [row[col_idx] if col_idx < len(row) else "" for row in rows]
            
            classification = cls.classify_column(col_values)
            
            # Header name heuristics override
            h_lower = header_name.lower()
            if any(k in h_lower for k in ["no", "id", "kode", "nim", "nik", "status"]):
                classification["align"] = "center"
            elif any(k in h_lower for k in ["gaji", "harga", "total", "subtotal", "omset", "bayar", "pajak", "nominal"]):
                classification["align"] = "right"
                classification["type"] = "currency"
                
            column_meta.append({
                "index": col_idx,
                "header": header_name,
                "type": classification["type"],
                "align": classification["align"],
                "weight": classification["recommended_width_weight"]
            })

        # Calculate proportional width percentages (%)
        total_weight = sum(c["weight"] for c in column_meta)
        for c in column_meta:
            c["width_pct"] = round((c["weight"] / total_weight) * 100, 1)

        # AI Insights Summary
        right_aligned = sum(1 for c in column_meta if c["align"] == "right")
        center_aligned = sum(1 for c in column_meta if c["align"] == "center")
        left_aligned = sum(1 for c in column_meta if c["align"] == "left")
        
        insights = [
            f"AI mendeteksi {col_count} kolom data.",
            f"Perataan Otomatis: {right_aligned} Rata Kanan (Angka/Mata Uang), {center_aligned} Rata Tengah (Kode/ID), {left_aligned} Rata Kiri (Teks).",
            f"Lebar kolom telah dihitung secara proporsional berdasarkan panjang konten."
        ]

        return {
            "columns": column_meta,
            "insights": insights
        }
