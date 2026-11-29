import concurrent.futures
import hashlib
import json
from pathlib import Path
import subprocess
from urllib.parse import quote

def restore(item):
    name, digest = item
    path = Path('public', name)
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        url = 'https://firefly-isle-zyy-1108.zhouyiying713.chatgpt.site/' + quote(name)
        subprocess.run(['curl', '-fsSL', '--retry', '3', '--max-time', '90', '-o', str(path), url], check=True)
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(name)

assets = json.loads(Path('.github/static-assets.json').read_text())
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    list(pool.map(restore, assets.items()))
