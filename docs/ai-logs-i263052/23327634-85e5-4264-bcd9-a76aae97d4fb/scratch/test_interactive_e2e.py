import base64
import functools
import hashlib
import http.server
import json
import os
import pathlib
import socket
import socketserver
import struct
import subprocess
import tempfile
import threading
import time
import urllib.request

ROOT = pathlib.Path(r"c:\Users\hp\SE-B_Group01_CarVault")
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class CDPClient:
    def __init__(self, ws_url: str):
        assert ws_url.startswith("ws://")
        rest = ws_url[5:]
        host_port, path = rest.split("/", 1)
        host, port_s = host_port.split(":")
        self.sock = socket.create_connection((host, int(port_s)), timeout=10)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            f"GET /{path} HTTP/1.1\r\n"
            f"Host: {host_port}\r\n"
            f"Upgrade: websocket\r\n"
            f"Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            f"Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self.sock.recv(4096)
        assert b"101 Switching Protocols" in buf, buf
        self.msg_id = 0

    def _send_frame(self, text: str):
        payload = text.encode("utf-8")
        mask = os.urandom(4)
        header = bytearray([0x81])
        length = len(payload)
        if length < 126:
            header.append(0x80 | length)
        elif length < 65536:
            header.append(0x80 | 126)
            header.extend(struct.pack("!H", length))
        else:
            header.append(0x80 | 127)
            header.extend(struct.pack("!Q", length))
        header.extend(mask)
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        self.sock.sendall(bytes(header) + masked)

    def _recv_exact(self, n: int) -> bytes:
        out = bytearray()
        while len(out) < n:
            chunk = self.sock.recv(n - len(out))
            if not chunk:
                raise RuntimeError("WebSocket closed")
            out.extend(chunk)
        return bytes(out)

    def _recv_frame(self) -> str:
        while True:
            b1, b2 = self._recv_exact(2)
            opcode = b1 & 0x0F
            length = b2 & 0x7F
            if length == 126:
                length = struct.unpack("!H", self._recv_exact(2))[0]
            elif length == 127:
                length = struct.unpack("!Q", self._recv_exact(8))[0]
            if b2 & 0x80:
                mask = self._recv_exact(4)
                data = bytes(b ^ mask[i % 4] for i, b in enumerate(self._recv_exact(length)))
            else:
                data = self._recv_exact(length)
            if opcode == 0x8:
                raise RuntimeError("WS closed")
            if opcode == 0x9:
                continue
            return data.decode("utf-8")

    def call(self, method: str, params=None):
        self.msg_id += 1
        cid = self.msg_id
        self._send_frame(json.dumps({"id": cid, "method": method, "params": params or {}}))
        while True:
            msg = json.loads(self._recv_frame())
            if msg.get("id") == cid:
                if "error" in msg:
                    raise RuntimeError(msg["error"])
                return msg.get("result", {})

    def eval_js(self, expr: str):
        res = self.call(
            "Runtime.evaluate",
            {"expression": f"(() => {{ {expr} }})()", "returnByValue": True, "awaitPromise": True},
        )
        if "exceptionDetails" in res:
            raise RuntimeError(res["exceptionDetails"])
        return res.get("result", {}).get("value")

    def navigate(self, url: str):
        self.call("Page.navigate", {"url": url})
        for _ in range(50):
            time.sleep(0.1)
            ready = self.eval_js("return document.readyState")
            if ready == "complete":
                time.sleep(0.15)
                return
        raise RuntimeError(f"Timeout loading {url}")

    def close(self):
        self.sock.close()


def main():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()

    with tempfile.TemporaryDirectory() as tmp:
        # Pick free debug port
        s = socket.socket()
        s.bind(("127.0.0.1", 0))
        dbg_port = s.getsockname()[1]
        s.close()

        proc = subprocess.Popen(
            [
                CHROME,
                "--headless=new",
                "--disable-gpu",
                "--no-sandbox",
                f"--remote-debugging-port={dbg_port}",
                f"--user-data-dir={tmp}",
                "about:blank",
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        try:
            targets = None
            for _ in range(50):
                try:
                    with urllib.request.urlopen(f"http://127.0.0.1:{dbg_port}/json/list", timeout=1) as resp:
                        data = json.loads(resp.read().decode())
                        pages = [x for x in data if x.get("type") == "page"]
                        if pages:
                            targets = pages
                            break
                except Exception:
                    time.sleep(0.1)
            assert targets, "Could not connect to Chrome CDP"

            cdp = CDPClient(targets[0]["webSocketDebuggerUrl"])
            cdp.call("Page.enable")
            cdp.call("Runtime.enable")

            base = f"http://127.0.0.1:{port}"

            # 1. Test Page 1: Explore Our Brands
            cdp.navigate(f"{base}/pages/brands.html")
            p1 = cdp.eval_js("""
                const cards = [...document.querySelectorAll('.cv-brand-card')];
                const names = cards.map(c => c.querySelector('.cv-brand-name').textContent);
                const counts = cards.map(c => c.querySelector('.cv-brand-count').textContent);
                const navLinks = [...document.querySelectorAll('.cv-nav-link')].map(a => a.textContent.trim());
                // Simulate click tracking for Porsche without leaving yet via shared API
                const porscheCard = cards.find(c => c.getAttribute('data-brand-id') === 'porsche');
                return {
                    h1: document.querySelector('h1').textContent.trim(),
                    h2: document.querySelector('h2').textContent.trim(),
                    names, counts,
                    navCount: navLinks.length,
                    porscheHref: porscheCard.getAttribute('href')
                };
            """)
            assert p1["h1"] == "The Finest Marques."
            assert p1["h2"] == "Explore Our Brands"
            assert len(p1["names"]) == 6
            assert p1["navCount"] == 12
            assert p1["porscheHref"] == "porsche.html"
            print("PASS Page 1 (brands.html):", p1["names"], "|", p1["counts"])

            # Click Porsche link to test real navigation to Page 2
            cdp.eval_js("document.querySelector('[data-brand-id=\"porsche\"]').click();")
            time.sleep(0.4)
            cur_url = cdp.eval_js("return window.location.href;")
            assert cur_url.endswith("/pages/porsche.html"), cur_url

            # Return to brands.html briefly to verify Recently Explored banner persisted
            cdp.navigate(f"{base}/pages/brands.html")
            banner_txt = cdp.eval_js("return document.getElementById('lastExploredBanner').textContent;")
            assert "Porsche" in banner_txt, banner_txt
            print("PASS Navigation & localStorage banner:", banner_txt)

            # 2. Test Page 2: Porsche
            cdp.navigate(f"{base}/pages/porsche.html")
            imgs_p2 = cdp.eval_js("""
                return [...document.querySelectorAll('img')].map(i => ({
                    src: i.getAttribute('src'),
                    ok: i.complete && i.naturalWidth > 0,
                    alt: i.getAttribute('alt')
                }));
            """)
            assert all(x["ok"] and x["alt"] for x in imgs_p2), imgs_p2

            # Carousel next, dot click, prev
            s1 = cdp.eval_js("return document.getElementById('carouselStatusText').textContent;")
            cdp.eval_js("document.getElementById('carouselNextBtn').click();")
            s2 = cdp.eval_js("return document.getElementById('carouselStatusText').textContent;")
            cdp.eval_js("document.querySelectorAll('#porscheCarouselDots button')[2].click();")
            s3 = cdp.eval_js("return document.getElementById('carouselStatusText').textContent;")
            cdp.eval_js("document.getElementById('carouselPrevBtn').click();")
            s4 = cdp.eval_js("return document.getElementById('carouselStatusText').textContent;")
            assert "1 of 3" in s1 and "2 of 3" in s2 and "3 of 3" in s3 and "2 of 3" in s4

            # Modal View -> Save Car
            cdp.eval_js("document.querySelector('.cv-view-btn').click();")
            time.sleep(0.25)
            cdp.eval_js("document.getElementById('porscheModalSaveBtn').click();")
            saved_badge_p2 = cdp.eval_js("return document.querySelector('[data-saved-count]').textContent;")
            assert saved_badge_p2 == "1", saved_badge_p2

            # Form validation: invalid submit first
            cdp.eval_js("document.querySelector('#porscheInquiryForm button[type=\"submit\"]').click();")
            err_state = cdp.eval_js("""
                return {
                    feedback: document.getElementById('inquiryFeedback').textContent,
                    nameErr: document.getElementById('errorName').textContent,
                    emailErr: document.getElementById('errorEmail').textContent,
                    msgErr: document.getElementById('errorMessage').textContent
                };
            """)
            assert err_state["nameErr"] and err_state["emailErr"] and err_state["msgErr"], err_state

            # Valid submit
            submit_ok = cdp.eval_js("""
                const setVal = (id, v) => {
                    const el = document.getElementById(id);
                    el.value = v;
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                };
                setVal('inquiryName', 'Ayesha Khan');
                setVal('inquiryEmail', 'ayesha@example.com');
                setVal('inquiryModel', '911 Carrera GTS');
                setVal('inquiryMessage', 'Interested in PTS chalk delivery timeline.');
                document.querySelector('#porscheInquiryForm button[type="submit"]').click();
                return document.getElementById('inquiryFeedback').textContent;
            """)
            assert "Inquiry Confirmed (CV-POR-" in submit_ok, submit_ok
            print("PASS Page 2 (porsche.html): images ok =", len(imgs_p2), "| carousel + modal + form validation ok")

            # 3. Test Page 3: What's Next (New Arrivals)
            cdp.navigate(f"{base}/pages/new-arrivals.html")
            imgs_p3 = cdp.eval_js("""
                return [...document.querySelectorAll('img')].map(i => ({
                    src: i.getAttribute('src'),
                    ok: i.complete && i.naturalWidth > 0,
                    alt: i.getAttribute('alt')
                }));
            """)
            assert all(x["ok"] and x["alt"] for x in imgs_p3), imgs_p3

            # Featured Save toggle (should increment saved cars from 1 -> 2)
            cdp.eval_js("document.getElementById('featuredSaveBtn').click();")
            saved_badge_p3 = cdp.eval_js("return document.querySelector('[data-saved-count]').textContent;")
            assert saved_badge_p3 == "2", saved_badge_p3

            # Filters & Sort
            cdp.eval_js("document.querySelector('[data-filter=\"Just Arrived\"]').click();")
            just_arrived = cdp.eval_js("return [...document.querySelectorAll('.cv-arrival-name')].map(e => e.textContent);")
            assert len(just_arrived) == 2, just_arrived

            cdp.eval_js("document.querySelector('[data-filter=\"Coming Soon\"]').click();")
            coming_soon = cdp.eval_js("return [...document.querySelectorAll('.cv-arrival-name')].map(e => e.textContent);")
            assert coming_soon == ["Porsche 911 GTS"], coming_soon

            cdp.eval_js("document.querySelector('[data-filter=\"all\"]').click();")
            cdp.eval_js("""
                const sel = document.getElementById('arrivalSortSelect');
                sel.value = 'price-asc';
                sel.dispatchEvent(new Event('change', { bubbles: true }));
            """)
            sorted_asc = cdp.eval_js("return [...document.querySelectorAll('.cv-arrival-name')].map(e => e.textContent);")
            assert sorted_asc == ["BMW M4 Competition", "Audi RS e-tron GT", "Porsche 911 GTS"], sorted_asc

            # Questionnaire: Next with empty selection -> error, then complete 3 steps -> match -> retake
            cdp.eval_js("document.getElementById('quizNextBtn').click();")
            q_err = cdp.eval_js("return document.querySelector('.cv-quiz-error').textContent;")
            assert "Please select an option" in q_err

            # Q1 -> Electric Tech, Q2 -> Silent City Commuting, Q3 -> 800V Instant Torque
            cdp.eval_js("document.querySelectorAll('.cv-quiz-option')[2].click(); document.getElementById('quizNextBtn').click();")
            cdp.eval_js("document.querySelectorAll('.cv-quiz-option')[2].click(); document.getElementById('quizNextBtn').click();")
            cdp.eval_js("document.querySelectorAll('.cv-quiz-option')[2].click(); document.getElementById('quizNextBtn').click();")
            match_res = cdp.eval_js("return document.querySelector('#quizContainer h3').textContent;")
            assert match_res == "Audi RS e-tron GT", match_res

            # Retake resets back to Question 1 of 3
            cdp.eval_js("document.querySelector('#quizContainer .cv-btn-outline').click();")
            q1_again = cdp.eval_js("return document.querySelector('.cv-quiz-question').textContent;")
            assert "Question 1 of 3" in q1_again

            print("PASS Page 3 (new-arrivals.html): images ok =", len(imgs_p3), "| filters, sort, save & 3-step quiz ok")
            print("ALL INTERACTIVE END-TO-END CHECKS PASSED!")
            cdp.close()
        finally:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except Exception:
                proc.kill()
            httpd.shutdown()
            httpd.server_close()


if __name__ == "__main__":
    main()
