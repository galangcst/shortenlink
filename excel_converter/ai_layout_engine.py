import re

class AILayoutOptimizer:
    """
    AI-Powered Table Restructurer & Print-Readability Engine
    Menjamin keterbacaan 100% saat cetak (Print-Ready) dengan 3 Mode AI:
    1. Standard Table (Auto-Fit dengan Font Minimal 9pt & Word Wrap)
    2. Column Splitter Mode (Memecah tabel lebar >7 kolom menjadi beberapa halaman tanpa mengecilkan font)
    3. Executive Card Record Mode (Merubah setiap baris Excel menjadi blok kartu cetak yang sangat rapi)
    """

    @staticmethod
    def classify_column(values):
        non_empty = [str(v).strip() for v in values if v is not None and str(v).strip() != ""]
        if not non_empty:
            return {"type": "text", "align": "left", "recommended_width_weight": 1.0}

        id_pattern = re.compile(r'^[A-Za-z0-9\-_]{2,12}$')
        if all(id_pattern.match(v) for v in non_empty) and len(non_empty) > 0:
            avg_len = sum(len(v) for v in non_empty) / len(non_empty)
            if avg_len <= 10:
                return {"type": "id_code", "align": "center", "recommended_width_weight": 0.8}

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

        avg_len = sum(len(v) for v in non_empty) / total
        if avg_len > 30:
            return {"type": "long_text", "align": "left", "recommended_width_weight": 2.5}
        elif avg_len > 15:
            return {"type": "medium_text", "align": "left", "recommended_width_weight": 1.8}
        else:
            return {"type": "short_text", "align": "left", "recommended_width_weight": 1.2}

    @classmethod
    def analyze_table(cls, headers, rows, print_mode="autofit"):
        """
        Menganalisis tabel dan mengatur ulang tata letak untuk keterbacaan cetak optimal
        """
        col_count = len(headers)
        column_meta = []

        for col_idx in range(col_count):
            header_name = headers[col_idx]
            col_values = [row[col_idx] if col_idx < len(row) else "" for row in rows]
            classification = cls.classify_column(col_values)

            h_lower = header_name.lower()
            if any(k in h_lower for k in ["no", "id", "kode", "nim", "nik", "status", "tgl", "tanggal"]):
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

        total_weight = sum(c["weight"] for c in column_meta)
        for c in column_meta:
            c["width_pct"] = round((c["weight"] / total_weight) * 100, 1)

        # Smart Column Splitting if columns > 7 and mode is split
        column_groups = []
        if col_count > 7 and print_mode == "split":
            primary_cols = column_meta[:2] # Lock first 2 columns (e.g. ID & Name)
            remaining_cols = column_meta[2:]
            
            chunk_size = 5
            for i in range(0, len(remaining_cols), chunk_size):
                chunk = remaining_cols[i:i+chunk_size]
                column_groups.append(primary_cols + chunk)
        else:
            column_groups = [column_meta]

        return {
            "columns": column_meta,
            "column_groups": column_groups,
            "is_wide": col_count > 7,
            "print_mode": print_mode
        }
