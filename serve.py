"""Preview only the web app and its assets, without exposing repository files."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ENTRY = Path(__file__).resolve().parent / "Proposal/roadmap.html"
PORT = 8080


class Preview(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        rel = unquote(urlsplit(path).path).lstrip("/")
        if not rel or rel == ENTRY.name:
            return str(ENTRY)
        if ENTRY.parent.name == "Proposal" and rel.startswith(("sources/", "data/")):
            file = (ENTRY.parent / rel).resolve()
            if ENTRY.parent in file.parents and file.is_file():
                return str(file)
        return str(ENTRY.parent / ".missing")


if __name__ == "__main__":
    print(f"http://localhost:{PORT}/", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), Preview).serve_forever()
