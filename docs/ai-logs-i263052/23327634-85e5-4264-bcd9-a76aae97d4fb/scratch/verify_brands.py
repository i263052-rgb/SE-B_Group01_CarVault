import pathlib
import re
import subprocess
import tempfile

files = [
    "css/style.css",
    "js/data.js",
    "js/shared.js",
    "js/brands.js",
    "pages/brands.html",
]

for p in files:
    text = pathlib.Path(p).read_text(encoding="utf-8")
    assert "APEX" not in text and "apex" not in text, f"Unexpected APEX in {p}"
    for bad in ["jquery", "react", "vue", "angular"]:
        assert not re.search(rf"\b{bad}\b", text.lower()), f"Prohibited keyword {bad} in {p}"

with tempfile.TemporaryDirectory() as tmp:
    res = subprocess.run(
        [
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            f"--user-data-dir={tmp}",
            "--dump-dom",
            "file:///C:/Users/hp/SE-B_Group01_CarVault/pages/brands.html",
        ],
        capture_output=True,
        text=True,
        timeout=25,
    )
    dom = res.stdout
    cards = re.findall(r'<h3 class="cv-brand-name">(.*?)</h3>', dom)
    counts = re.findall(r'<p class="cv-brand-count">(.*?)</p>', dom)
    hrefs = re.findall(r'href="([^"]+)"[^>]*data-brand-id="([^"]+)"', dom)

    print("Rendered cards:", len(cards))
    for n, c in zip(cards, counts):
        print(f"  {n}: {c}")
    print("Card links:", hrefs)

    assert len(cards) == 6, f"Expected 6 cards, got {len(cards)}"
    assert counts == [
        "1 exceptional model",
        "2 exceptional models",
        "2 exceptional models",
        "1 exceptional model",
        "1 exceptional model",
        "1 exceptional model",
    ], f"Unexpected counts: {counts}"
    assert "The Finest Marques." in dom
    assert "Explore Our Brands" in dom
    assert "CAR" in dom and "VAULT" in dom
    print("ALL CHECKS PASSED!")
