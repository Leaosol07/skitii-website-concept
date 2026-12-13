"""Tiny local endpoint the ElevenLabs page can POST the generated audio to."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

OUT = Path(r"D:\Skiti\Creative Works\Skitii_Shorts_Anxiety\audio\vo_elevenlabs_full.mp3")


class H(BaseHTTPRequestHandler):
    def cors(self):
        self.send_header("Access-Control-Allow-Origin", "https://elevenlabs.io")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.end_headers()

    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        data = self.rfile.read(n)
        OUT.write_bytes(data)
        self.send_response(200)
        self.cors()
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, *a):
        pass


HTTPServer(("127.0.0.1", 8124), H).serve_forever()
