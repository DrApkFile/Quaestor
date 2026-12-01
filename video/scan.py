import hashlib
import json
import pathlib
import re
import sys
import subprocess
import numpy as np
from PIL import Image
from rapidocr_onnxruntime import RapidOCR

root = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root / 'scripts'))
from m8_scan_values import local_secrets

normalize = lambda value: re.sub(r'[^a-z0-9]', '', value.lower())
secrets = local_secrets(root)
checks = [normalize(value) for value in secrets if len(normalize(value)) > 20]
engine = RapidOCR(intra_op_num_threads=1, inter_op_num_threads=1)
results = []
for folder in sorted((root / 'video/capture/frames').iterdir()):
    frames = sorted(folder.glob('*.jpg'))
    if not frames:
        continue
    indexes = sorted(set([0, len(frames) // 4, len(frames) // 2, 3 * len(frames) // 4, len(frames) - 1]))
    for index in indexes:
        path = frames[index]
        image = Image.open(path).convert('RGB')
        texts = []
        for top in range(0, image.height, 900):
            result, _ = engine(np.array(image.crop((0, top, image.width, min(top + 1050, image.height)))))
            texts.extend(item[1] for item in result or [])
        if not texts:
            raise SystemExit('OCR_TEXT_REQUIRED: ' + str(path.relative_to(root)))
        matches = sum(secret in normalize('\n'.join(texts)) for secret in checks)
        results.append({'file': str(path.relative_to(root)), 'sha256': hashlib.sha256(path.read_bytes()).hexdigest(), 'width': image.width, 'height': image.height, 'ocrFragments': len(texts), 'secretMatches': matches})
        print('FRAME_SCAN: ' + str(path.relative_to(root)) + ' matches=' + str(matches), flush=True)
changed = subprocess.check_output(['git', 'ls-files', '-m', '-o', '--exclude-standard', '-z'], cwd=root).decode().split('\0')
repository_files = []
for name in sorted(set(filter(None, changed))):
    path = root / name
    if not path.is_file():
        continue
    data = path.read_bytes()
    matches = sum(value.encode() in data for value in secrets if len(value) > 20)
    repository_files.append({'file': name, 'sha256': hashlib.sha256(data).hexdigest(), 'secretMatches': matches})
if any(item['secretMatches'] for item in repository_files):
    raise SystemExit('REPOSITORY_SECRET_SCAN_FAILED')
report = {'repositoryFiles': repository_files, 'command': 'pnpm evidence --v1-video', 'status': 'PASSED' if results and not any(item['secretMatches'] for item in results) else 'FAILED', 'videoComplete': False, 'method': 'Existing RapidOCR 1.4.4 and scripts/m8_scan_values.py known-secret collection; first, quarter, midpoint, three-quarter and final available source frame per attempted scene.', 'images': results, 'limits': 'Partial failed captures only; no completed video or complete scene coverage. OCR can misread glyphs; this checks known local values, not unknown secrets. No final video has been scanned.'}
(root / 'evidence/v1-video-secret-scan.json').write_text(json.dumps(report, indent=2) + '\n')
if report['status'] != 'PASSED':
    raise SystemExit('SECRET_SCAN_FAILED')
