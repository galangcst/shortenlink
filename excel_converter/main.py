import os
from fastapi import FastAPI, UploadFile, File, HTTPException, Response
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from engine import convert_excel_to_pdf, ExcelEngineError

app = FastAPI(
    title="Smart Excel to PDF Converter API",
    description="Aplikasi konversi Excel ke PDF dengan pembersihan otomatis, orientasi dinamis, dan tata letak baku.",
    version="1.0.0"
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(__file__)
STATIC_DIR = os.path.join(BASE_DIR, "static")

# Serve static assets
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

@app.get("/", response_class=HTMLResponse)
async def get_index():
    index_path = os.path.join(STATIC_DIR, "index.html")
    if os.path.exists(index_path):
        with open(index_path, "r", encoding="utf-8") as f:
            return f.read()
    return "<h1>Excel to PDF Converter API Running</h1>"

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "Excel-to-PDF Converter Engine"}

@app.post("/api/convert")
async def convert_excel_endpoint(file: UploadFile = File(...)):
    """
    Fase 4 & 5: Endpoint unggah dan konversi file .xlsx
    - Memvalidasi ekstensi file (.xlsx)
    - Memproses ekstraksi, auto-cleaning, orientasi, dan pembuat PDF
    - Mengembalikan file PDF sebagai attachment
    """
    filename = file.filename or "uploaded.xlsx"
    ext = filename.split(".")[-1].lower() if "." in filename else ""
    
    # Phase 5: Uji Format File Salah
    if ext != "xlsx":
        raise HTTPException(
            status_code=400,
            detail="Sistem saat ini hanya menerima file .xlsx"
        )

    try:
        contents = await file.read()
        if not contents or len(contents) == 0:
            raise HTTPException(status_code=400, detail="File Excel yang diunggah kosong (0 bytes).")

        # Generate PDF bytes in memory
        pdf_bytes = convert_excel_to_pdf(contents, title=f"Dokumen: {filename}")
        
        output_filename = filename.rsplit(".", 1)[0] + "_rapi.pdf"
        
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{output_filename}"',
                "Access-Control-Expose-Headers": "Content-Disposition"
            }
        )

    except ExcelEngineError as err:
        raise HTTPException(status_code=400, detail=str(err))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Terjadi kesalahan internal: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
