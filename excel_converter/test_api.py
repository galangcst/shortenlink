import os
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "Excel-to-PDF Converter Engine"}
    print("[PASS] API Health Check")

def test_convert_valid_excel():
    dataset_path = os.path.join(os.path.dirname(__file__), "datasets", "01_neat_clean.xlsx")
    with open(dataset_path, "rb") as f:
        response = client.post("/api/convert", files={"file": ("01_neat_clean.xlsx", f, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")})
    
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert len(response.content) > 1000
    print(f"[PASS] API Convert Valid Excel (.xlsx -> PDF, size: {len(response.content)} bytes)")

def test_convert_wide_excel():
    dataset_path = os.path.join(os.path.dirname(__file__), "datasets", "03_very_wide_table.xlsx")
    with open(dataset_path, "rb") as f:
        response = client.post("/api/convert", files={"file": ("03_very_wide_table.xlsx", f, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")})
    
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    print(f"[PASS] API Convert Wide Excel (Landscape PDF, size: {len(response.content)} bytes)")

def test_invalid_file_format():
    dummy_content = b"Nama,Jabatan\nBudi,Manager"
    response = client.post("/api/convert", files={"file": ("data.csv", dummy_content, "text/csv")})
    assert response.status_code == 400
    json_resp = response.json()
    assert "detail" in json_resp
    assert "sistem saat ini hanya menerima file .xlsx" in json_resp["detail"].lower()
    print(f"[PASS] API Reject Invalid Format (.csv -> HTTP 400 Bad Request)")

if __name__ == "__main__":
    test_health_check()
    test_convert_valid_excel()
    test_convert_wide_excel()
    test_invalid_file_format()
    print("\n[ALL API TESTS PASSED SUCCESSFULLY!]")
