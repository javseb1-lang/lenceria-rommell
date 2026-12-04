"""Editor local de Lencería Rommell."""
import base64
import hmac
import hashlib
import json
import os
import sqlite3
from contextlib import closing
import tempfile
import webbrowser
from http.server import SimpleHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote, parse_qs
from datetime import datetime, timedelta, timezone, date

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / 'dist'
ORIGIN = os.environ.get('ROMMELL_ORIGIN', '').rstrip('/')
PASSWORD = os.environ.get('ROMMELL_ADMIN_PASSWORD', '')
CATALOG = Path(os.environ.get('ROMMELL_DATA_DIR', PUBLIC)).resolve() / 'catalog-data.js'
PREFIX = 'window.ROMMELL_CATALOG = '
MONTHLY_PUBLICATIONS = 500
LIMIT = 128 * 1024 * 1024


def metrics_db():
    folder = CATALOG.parent if CATALOG.parent != PUBLIC else ROOT
    db = sqlite3.connect(folder / 'rommell-reportes.sqlite3')
    db.execute("CREATE TABLE IF NOT EXISTS metric (product INTEGER, kind TEXT, hits INTEGER, PRIMARY KEY(product,kind))")
    db.execute("CREATE TABLE IF NOT EXISTS daily (day TEXT, product INTEGER, kind TEXT, hits INTEGER, PRIMARY KEY(day,product,kind))")
    db.execute("CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, value BLOB)")
    db.execute("CREATE TABLE IF NOT EXISTS production_updates (month TEXT PRIMARY KEY, used INTEGER)")
    return db


def today():
    return datetime.now(timezone(timedelta(hours=-4))).date().isoformat()


def value(db,key,default=None):
    row=db.execute("SELECT value FROM state WHERE key=?", (key,)).fetchone()
    return row[0] if row else default


def store(db,key,raw):
    db.execute("REPLACE INTO state VALUES (?,?)",(key,raw))


def flush_publication(db):
    raw=value(db,'publishing')
    if raw is None:
        return
    with tempfile.NamedTemporaryFile(dir=CATALOG.parent,delete=False) as out:
        tmp=Path(out.name)
        out.write(raw)
        out.flush()
        os.fsync(out.fileno())
    try:
        os.replace(tmp,CATALOG)
        with db:
            db.execute("DELETE FROM state WHERE key='publishing'")
    finally:
        tmp.unlink(missing_ok=True)


def snapshot(db):
    flush_publication(db)
    live=CATALOG.read_bytes()
    raw=value(db,'draft',live)
    month=today()[:7]
    used = db.execute("SELECT used FROM production_updates WHERE month=?", (month,)).fetchone()
    count = used[0] if used else 0
    pending = raw != live and decode_model(raw) != decode_model(live)
    return raw,dict(revision=hashlib.sha256(raw).hexdigest(),pending=pending, month=month, production=bool(ORIGIN), published=count, publicationLimit=MONTHLY_PUBLICATIONS, quotaReached=bool(ORIGIN and count >= MONTHLY_PUBLICATIONS))


def decode_model(raw):
    return json.loads(raw.decode('utf-8-sig').strip().removeprefix(PREFIX).rstrip(';'))


class Editor(SimpleHTTPRequestHandler):
    def send_json(self, code, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def autorizado(self):
        if not ORIGIN:
            return True
        token = base64.b64encode(('admin:' + PASSWORD).encode()).decode()
        if hmac.compare_digest(self.headers.get('Authorization', '').encode(), ('Basic ' + token).encode()):
            return True
        self.send_response(401)
        self.send_header('WWW-Authenticate', 'Basic realm="Rommell", charset="UTF-8"')
        self.end_headers()
        return False

    def do_HEAD(self):
        self.send_error(405)

    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        if path == '/':
            self.send_response(302)
            self.send_header('Location', '/dist/')
            self.end_headers()
            return
        private = path in ('/api/respaldo','/api/reportes','/api/catalogo','/admin.html','/admin.css','/admin.js')
        if private and not self.autorizado():
            return
        if path == '/api/reportes':
            try:
                with closing(metrics_db()) as db:
                    period=parse_qs(urlsplit(self.path).query).get('dias',['todos'])[0]
                    if period in ('7','30'):
                        start=(date.fromisoformat(today())-timedelta(days=int(period)-1)).isoformat()
                        rows=db.execute("SELECT product,kind,sum(hits) FROM daily WHERE day BETWEEN ? AND ? GROUP BY product,kind ORDER BY sum(hits) DESC,product",(start,today())).fetchall()
                    else:
                        rows = db.execute("SELECT product, kind, hits FROM metric ORDER BY hits DESC,product").fetchall()
                self.send_json(200, rows)
            except sqlite3.Error:
                self.send_json(503, {'error':'No se pudo leer el reporte.'})
            return
        if path in ('/api/catalogo','/api/respaldo'):
            with closing(metrics_db()) as db:
                raw,info=snapshot(db)
                model=decode_model(raw)
                if path=='/api/respaldo':
                    self.send_json(200,dict(formato='rommell-1',model=model,publicado=decode_model(CATALOG.read_bytes()),metric=db.execute("SELECT * FROM metric").fetchall(),daily=db.execute("SELECT * FROM daily").fetchall()))
                else:
                    self.send_json(200,dict(model=model,**info))
        elif path == '/dist/catalog-data.js':
            raw = CATALOG.read_bytes()
            self.send_response(200)
            self.send_header('Content-Type', 'application/javascript; charset=utf-8')
            self.send_header('Content-Length', str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
        elif private or (path.startswith('/dist/') and (ROOT / path[1:]).resolve().is_relative_to(PUBLIC)):
            super().do_GET()
        else:
            self.send_error(404)

    def list_directory(self, path):
        self.send_error(404)


    def do_POST(self):
        origin = ORIGIN or 'http://127.0.0.1:' + str(self.server.server_port)
        if self.path not in ('/api/catalogo','/api/actividad','/api/confirmar','/api/restaurar') or self.headers.get('Origin') != origin or (not ORIGIN and self.headers.get('Host') != urlsplit(origin).netloc):
            return self.send_json(403, {'error': 'Abre el panel desde su dirección local.'})
        if self.path == '/api/actividad':
            try:
                size = int(self.headers.get('Content-Length', 0))
                if not 0 < size <= 16000:
                    raise ValueError()
                payload = json.loads(self.rfile.read(size))
                kind, ids = payload['kind'], payload['ids']
                if kind not in ('favorito','consulta') or not isinstance(ids,list) or not 0 < len(ids) <= 2000:
                    raise ValueError()
                if any(type(i) is not int or not 0 <= i < 2000 for i in ids):
                    raise ValueError()
                with closing(metrics_db()) as db, db:
                    db.executemany("INSERT INTO metric VALUES (?,?,1) ON CONFLICT(product,kind) DO UPDATE SET hits=hits+1", [(i,kind) for i in set(ids)])
                    db.executemany("INSERT INTO daily VALUES (?,?,?,1) ON CONFLICT(day,product,kind) DO UPDATE SET hits=hits+1",[(today(),i,kind) for i in set(ids)])
                return self.send_json(200, {'ok':True})
            except (ValueError, TypeError, KeyError):
                return self.send_json(400, {'error':'Actividad inválida'})
            except sqlite3.Error:
                return self.send_json(503, {'error':'Actividad no disponible'})
        if not self.autorizado():
            return
        try:
            size = int(self.headers.get('Content-Length', 0))
            if not 0 < size <= (LIMIT*3 if self.path=='/api/restaurar' else LIMIT):
                return self.send_json(413, {'error': 'La publicación supera el tamaño permitido.'})
            payload = json.loads(self.rfile.read(size))
            with closing(metrics_db()) as db:
                raw,info=snapshot(db)
                if payload['revision']!=info['revision']:
                    return self.send_json(409,{'error':'Otra ventana guardó cambios. Recarga el panel.'})
                if self.path=='/api/confirmar':
                    if info['pending']:
                        if info['quotaReached']:
                            return self.send_json(409,{'error':f'Alcanzaste las {MONTHLY_PUBLICATIONS} publicaciones del mes.'})
                        with db:
                            store(db,'publishing',raw)
                            if ORIGIN:
                                db.execute("INSERT INTO production_updates VALUES (?,1) ON CONFLICT(month) DO UPDATE SET used=used+1",(info['month'],))
                        flush_publication(db)
                else:
                    model=payload['model']
                    products=model['products']
                    if model['version']!=1 or not 9<=len(products)<=2000 or any(p['id']!=i for i,p in enumerate(products)):
                        raise ValueError()
                    body=(PREFIX+json.dumps(model,ensure_ascii=True,allow_nan=False)+';\n').encode()
                    with db:
                        if self.path=='/api/restaurar':
                            backup=payload['backup']
                            if backup['formato']!='rommell-1':
                                raise ValueError()
                            for table,length in [('metric',3),('daily',4)]:
                                db.execute('DELETE FROM '+table)
                                for row in backup[table]:
                                    if len(row)!=length or row[-2] not in ('consulta','favorito') or type(row[-1])!=int or row[-1]<0 or type(row[-3])!=int or not 0<=row[-3]<2000:
                                        raise ValueError()
                                    if length==4:
                                        date.fromisoformat(row[0])
                                    db.execute('INSERT INTO '+table+' VALUES ('+','.join('?'*length)+')',row)
                        store(db,'draft',body)
                _,info=snapshot(db)
                self.send_json(200,info)
        except (ValueError, KeyError, TypeError):
            self.send_json(400, {'error': 'Revisa los datos e intenta guardar de nuevo.'})
        except (OSError,sqlite3.Error):
            self.send_json(500, {'error': 'No se pudo escribir en la carpeta de la tienda.'})


if __name__ == '__main__':
    os.chdir(ROOT)
    if ORIGIN and (not ORIGIN.startswith('https://') or not PASSWORD or 'ROMMELL_DATA_DIR' not in os.environ):
        raise SystemExit('Configura el origen HTTPS, la contraseña y un directorio persistente.')
    CATALOG.parent.mkdir(parents=True, exist_ok=True)
    if not CATALOG.exists():
        CATALOG.write_bytes((PUBLIC / 'catalog-data.js').read_bytes())
    with closing(metrics_db()) as db:
        flush_publication(db)
    port = int(os.environ.get('PORT', '5537'))
    host = '0.0.0.0' if ORIGIN else '127.0.0.1'
    with HTTPServer((host, port), Editor) as server:
        url = (ORIGIN or f'http://127.0.0.1:{port}') + '/admin.html'
        print('Panel de Rommell:', url, flush=True)
        if not ORIGIN:
            webbrowser.open(url)
        server.serve_forever()
