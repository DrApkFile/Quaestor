import pathlib,json,subprocess,hashlib,re
import numpy as np
from PIL import Image
from rapidocr_onnxruntime import RapidOCR
import sys
root=pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0,str(root/'scripts'))
from m8_scan_values import local_secrets
video=root/'video/out/quaestor-screen.mp4'
if not video.exists(): raise SystemExit('FINAL_VIDEO_REQUIRED')
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(video)]))
stream=next(s for s in info['streams'] if s['codec_type']=='video')
if stream['width']!=1920 or stream['height']!=1080 or stream['r_frame_rate']!='30/1' or int(stream['nb_frames'])!=4200 or float(info['format']['duration'])!=140: raise SystemExit('FINAL_SETTINGS_MISMATCH')
normalize=lambda x:re.sub('[^a-z0-9]','',x.lower())
secrets=[normalize(s) for s in local_secrets(root) if len(normalize(s))>20]
engine=RapidOCR(intra_op_num_threads=1,inter_op_num_threads=1)
folder=root/'video/out/scan';folder.mkdir(exist_ok=True)
for old in folder.glob('*.png'): old.unlink()
subprocess.run(['ffmpeg','-y','-i',str(video),'-vf','fps=1',str(folder/'%04d.png')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
results=[]
for image in sorted(folder.glob('*.png')):
 texts,_=engine(np.array(Image.open(image).convert('RGB')))
 value=normalize('\n'.join(t[1] for t in texts or []))
 results.append({'frame':image.name,'ocrFragments':len(texts or []),'secretMatches':sum(s in value for s in secrets)})
report={'command':'pnpm evidence --v1b-video-secret-scan','videoSha256':hashlib.sha256(video.read_bytes()).hexdigest(),'technical':{'width':1920,'height':1080,'fps':30,'encodedFrames':4200,'durationSeconds':140},'status':'PASSED' if len(results)==140 and all(r['secretMatches']==0 for r in results) else 'FAILED','sampleIntervalSeconds':1,'frames':results,'limits':'Known local secrets only; OCR can miss glyphs; sampled at one frame per second, not every encoded frame.'}
(root/'evidence/v1b-video-secret-scan.json').write_text(json.dumps(report,indent=2)+'\n')
print('V1B_VIDEO_SCAN '+report['status']+' samples='+str(len(results)))
if report['status']!='PASSED':raise SystemExit(1)
