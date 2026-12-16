# Puppet lab server (ours). Serves the game folder read-only on http://localhost:8766 (the lab: /puppetlab/,
# the real game with grey Hsina: /puppetlab/play.html), shows saved clips and strips under /backups/, and saves
# POSTed files ONLY into ~/IPTVORE/backups/ragebait-arena/ (clips/, puppet-hsina/strips/, puppet-hsina/trace/, frames-hsina/),
# outside the repo. Run from the game folder: python3 puppetlab/serve.py   (Ctrl+C stops it)
import http.server, os, re, functools, posixpath, urllib.parse

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACK = os.path.expanduser('~/IPTVORE/backups/ragebait-arena')
DEST = {'clips': os.path.join(BACK, 'clips'), 'strips': os.path.join(BACK, 'puppet-hsina', 'strips'),
        'trace': os.path.join(BACK, 'puppet-hsina', 'trace'), 'frames': os.path.join(BACK, 'frames-hsina')}


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def translate_path(self, path):
        clean = posixpath.normpath(urllib.parse.unquote(path.split('?', 1)[0].split('#', 1)[0]))
        if clean.startswith('/backups/'):
            rel = clean[len('/backups/'):]
            if rel.startswith('..') or '/../' in clean:
                return os.path.join(BACK, '__nope__')
            return os.path.join(BACK, *rel.split('/'))
        return super().translate_path(path)

    def do_POST(self):
        m = re.match(r'^/save/(clips|strips|trace|frames)/([A-Za-z0-9_.-]+\.(png|webm|json))$', self.path)
        if not m:
            self.send_error(403)
            return
        data = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        os.makedirs(DEST[m.group(1)], exist_ok=True)
        with open(os.path.join(DEST[m.group(1)], m.group(2)), 'wb') as fh:
            fh.write(data)
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'ok')

    def log_message(self, *args):
        pass


print('Puppet lab: http://localhost:8766/puppetlab/   (play: /puppetlab/play.html)')
http.server.ThreadingHTTPServer(('127.0.0.1', 8766), functools.partial(Handler, directory=REPO)).serve_forever()
