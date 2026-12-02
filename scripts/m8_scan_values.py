import base64
import json
import os
import re

def local_secrets(root):
    secrets = set()
    def collect(value):
        if isinstance(value, dict):
            for key, item in value.items():
                if isinstance(item, str) and len(item) > 20:
                    explicit = key in {'mnemonic', 'privateKey', 'secretKey', 'secret', 'password'}
                    material = key in {'key', 'epochKey'} and re.fullmatch(r'(?:0x)?[a-fA-F0-9]{64}|[A-Za-z0-9+/]{43}=', item)
                    if explicit or material:
                        secrets.add(item)
                if key == 'canaries' and isinstance(item, list):
                    secrets.update(part for part in item if isinstance(part, str))
                collect(item)
        elif isinstance(value, list):
            for item in value:
                collect(item)
    paths = []
    for folder, directories, files in os.walk(root / '.accounts'):
        directories[:] = [name for name in directories if name not in {'m8-ocr', 'tmp'}]
        paths.extend(root / folder / name for name in files if name.endswith('.json'))
    for path in paths:
        try:
            value = json.loads(path.read_text())
            if path.name == 'scan-secrets.json':
                secrets.update(value)
            collect(value)
        except (ValueError, UnicodeDecodeError):
            continue
    for value in list(secrets):
        secrets.add(value.encode().hex())
        secrets.add(base64.b64encode(value.encode()).decode())
        if value.startswith('0x'):
            try:
                raw = bytes.fromhex(value[2:])
                secrets.add(value[2:])
                secrets.add(base64.b64encode(raw).decode())
            except ValueError:
                continue
    return secrets
