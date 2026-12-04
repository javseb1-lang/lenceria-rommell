"""Construye únicamente los archivos de la tienda y del panel para Pages."""
from pathlib import Path
import json
import shutil
root = Path(__file__).resolve().parents[1]
out = root / "salida-rommell"
out.mkdir(exist_ok=True)
shutil.copytree(root/"dist", out/"dist", dirs_exist_ok=True)
catalogue = out/"dist/catalog-data.js"
prefix = "window.ROMMELL_CATALOG = "
source = catalogue.read_text(encoding="utf-8-sig").strip()
if not source.startswith(prefix):
    raise ValueError("Revisa el formato de dist/catalog-data.js")
model = json.loads(source[len(prefix):].removesuffix(";"))
if model.get("version") != 1 or not model.get("products"):
    raise ValueError("Falta el catálogo publicado")
(out/"semilla.json").write_text(json.dumps(model,ensure_ascii=True),encoding="utf8")
catalogue.unlink()
for name in ("admin.html","admin.css","admin.js"):
    shutil.copyfile(root/name,out/name)
shutil.copyfile(root/"nube/worker.mjs",out/"_worker.js")
(out/"_routes.json").write_text(json.dumps({"version":1,"include":["/*"],"exclude":["/dist/assets/*","/dist/*.css"]}))
