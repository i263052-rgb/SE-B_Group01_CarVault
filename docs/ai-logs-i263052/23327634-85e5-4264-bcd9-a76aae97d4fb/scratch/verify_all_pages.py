import pathlib
import re
import subprocess
import tempfile

root = pathlib.Path(r"c:\Users\hp\SE-B_Group01_CarVault")

code_files = [
    "css/style.css",
    "css/porsche.css",
    "css/new-arrivals.css",
    "js/data.js",
    "js/shared.js",
    "js/brands.js",
    "js/porsche.js",
    "js/new-arrivals.js",
    "pages/brands.html",
    "pages/porsche.html",
    "pages/new-arrivals.html",
]

# 1. Static checks: prohibited libs, branding, and local asset existence
for rel in code_files:
    p = root / rel
    assert p.exists(), f"Missing file: {rel}"
    text = p.read_text(encoding="utf-8")
    assert "APEX" not in text and "apex" not in text, f"Unexpected APEX text in {rel}"
    for bad in ["jquery", "react", "vue", "angular"]:
        assert not re.search(rf"\b{bad}\b", text.lower()), f"Prohibited keyword {bad} in {rel}"

# Verify every ../css/, ../js/, ../assets/ reference resolves cleanly
for page_rel in ["pages/brands.html", "pages/porsche.html", "pages/new-arrivals.html", "js/porsche.js", "js/new-arrivals.js"]:
    text = (root / page_rel).read_text(encoding="utf-8")
    refs = re.findall(r'\.\./(css/[^"\']+|js/[^"\']+|assets/[^"\']+)', text)
    for ref in refs:
        target = root / ref
        assert target.exists(), f"Broken local asset reference '../{ref}' in {page_rel}"
print(f"All {len(code_files)} files and local asset references verified.")

# 2. Headless Chrome live DOM verification for all 3 pages
chrome = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

def dump_dom(rel_url: str) -> str:
    with tempfile.TemporaryDirectory() as tmp:
        res = subprocess.run(
            [
                chrome,
                "--headless=new",
                "--disable-gpu",
                "--no-sandbox",
                f"--user-data-dir={tmp}",
                "--dump-dom",
                f"file:///C:/Users/hp/SE-B_Group01_CarVault/{rel_url}",
            ],
            capture_output=True,
            text=True,
            timeout=25,
        )
        assert res.returncode == 0, f"Chrome failed on {rel_url}: {res.stderr}"
        return res.stdout

# Check Page 1: brands.html
dom1 = dump_dom("pages/brands.html")
brand_names = re.findall(r'<h3 class="cv-brand-name">(.*?)</h3>', dom1)
assert brand_names == ["Porsche", "Mercedes-Benz", "BMW", "Audi", "Lamborghini", "Range Rover"], brand_names
print("Page 1 (brands.html) DOM verified:", brand_names)

# Check Page 2: porsche.html
dom2 = dump_dom("pages/porsche.html")
pills = re.findall(r'<a class="cv-brand-pill[^"]*"[^>]*>(.*?)</a>', dom2)
slides = re.findall(r'<h3 class="cv-carousel-title">(.*?)</h3>', dom2)
dots = re.findall(r'class="cv-carousel-dot(?:\s|")', dom2)
assert len(pills) == 6, f"Expected 6 switcher pills, got {pills}"
assert len(slides) == 3, f"Expected 3 carousel cards, got {slides}"
assert len(dots) == 3, f"Expected 3 carousel dots, got {dots}"
assert "1931" in dom2 and "Germany" in dom2 and "Ask about Porsche" in dom2
print("Page 2 (porsche.html) DOM verified:", len(pills), "pills,", len(slides), "carousel slides,", len(dots), "dots.")

# Check Page 3: new-arrivals.html
dom3 = dump_dom("pages/new-arrivals.html")
arrivals = re.findall(r'<h3 class="cv-arrival-name">(.*?)</h3>', dom3)
quiz_opts = re.findall(r'<button type="button" class="cv-quiz-option"[^>]*>(.*?)</button>', dom3)
assert set(arrivals) == {"Audi RS e-tron GT", "BMW M4 Competition", "Porsche 911 GTS"}, arrivals
assert arrivals == ["Porsche 911 GTS", "Audi RS e-tron GT", "BMW M4 Competition"], arrivals
assert quiz_opts == ["Performance", "Luxury &amp; Comfort", "Electric Tech", "Space (SUV)"], quiz_opts
assert "Mercedes-AMG GT" in dom3 and "12 NOV, 2026" in dom3
assert "Question 1 of 3: What matters most?" in dom3
print("Page 3 (new-arrivals.html) DOM verified:", arrivals, "| Quiz Q1 options:", len(quiz_opts))
print("ALL 3 PAGES PASSED FULL VERIFICATION!")
