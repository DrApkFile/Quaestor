import hashlib,json,pathlib,re,subprocess,sys,os
from concurrent.futures import ProcessPoolExecutor
import multiprocessing

root=pathlib.Path(__file__).resolve().parent.parent
normalize=lambda s:re.sub('[^a-z0-9]','',s.lower())

def inspect(path):
    from v1b_scan import inspect_frame
    return {'file':str(pathlib.Path(path).relative_to(root)),**inspect_frame(path)}

def initialize(values):
    import importlib.util
    spec=importlib.util.spec_from_file_location('v1b_scan',root/'video/v1b-scan.py')
    module=importlib.util.module_from_spec(spec)
    sys.modules['v1b_scan']=module
    spec.loader.exec_module(module)
    module.initialize(values)

def run(args):
    return subprocess.check_output(args,stderr=subprocess.DEVNULL)

def video_hash(path):
    return run(['ffmpeg','-v','error','-i',str(path),'-map','0:v:0','-c','copy','-f','hash','-hash','sha256','-']).decode().strip().split('=')[1]

def main():
    sys.path.insert(0,str(root/'scripts'))
    from m8_scan_values import local_secrets
    values=sorted(set(normalize(s) for s in local_secrets(root) if len(normalize(s))>20))
    video=root/'video/out/quaestor-final.mp4'
    old=root/'video/out/quaestor-screen-fixed.mp4'
    prior=json.loads((root/'evidence/v1b-video-secret-scan.json').read_text())
    if prior['status']!='PASSED' or hashlib.sha256(old.read_bytes()).hexdigest()!=prior['videoSha256']:raise SystemExit('VERIFIED_SCREEN_SOURCE_REQUIRED')
    if video_hash(old)!=video_hash(root/'video/out/joined.mp4'):raise SystemExit('SCREEN_VIDEO_STREAM_CHANGED')
    info=json.loads(run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(video)]))
    stream=next(s for s in info['streams'] if s['codec_type']=='video')
    if (stream['width'],stream['height'],stream['r_frame_rate'],int(stream['nb_frames']),float(info['format']['duration']))!=(1920,1080,'30/1',4200,140):raise SystemExit('FINAL_SETTINGS_MISMATCH')
    folder=root/'video/out/narrated/scan'
    folder.mkdir(exist_ok=True)
    for path in folder.glob('*.jpg'):path.unlink()
    run(['ffmpeg','-y','-i',str(video),'-vf','fps=1,crop=272:358:1606:174','-q:v','2',str(folder/'presenter-%03d.jpg')])
    alignment=json.loads((root/'video/out/narrated/alignment.json').read_text())
    for section in alignment['sections']:
        time=section['outputStart']+(section['outputEnd']-section['outputStart'])*.65
        run(['ffmpeg','-y','-ss',str(time),'-i',str(video),'-frames:v','1','-q:v','2',str(folder/f'full-{section["id"]}.jpg')])
    texts=['video/narration.json','docs/VIDEO_SCRIPT.md','video/out/narrated/subtitles.srt']
    text_results=[{'file':p,'secretMatches':sum(v in normalize((root/p).read_text()) for v in values)} for p in texts]
    files=sorted(folder.glob('*.jpg'))
    results=[]
    with ProcessPoolExecutor(max_workers=2,initializer=initialize,initargs=(values,),mp_context=multiprocessing.get_context('spawn')) as pool:
        for i,result in enumerate(pool.map(inspect,map(str,files))):
            results.append(result)
            if i%20==0:print(f'NARRATED_SCAN {i+1}/{len(files)}',flush=True)
    passed=len(files)==149 and all(r['secretMatches']==0 for r in results+text_results)
    report={'command':'pnpm evidence --v1b-narrated-video','status':'PASSED' if passed else 'FAILED','videoSha256':hashlib.sha256(video.read_bytes()).hexdigest(),'technical':{'width':1920,'height':1080,'fps':30,'frames':4200,'seconds':140},'baseScreenScan':'evidence/v1b-video-secret-scan.json','baseScreenVideoStreamSha256':video_hash(old),'presenterSamples':140,'fullSceneSamples':9,'textFiles':text_results,'frames':results,'limits':'Scoped known-secret scan: presenter region every second, one complete encoded frame per scene, exact subtitle text, and prior passed screen-source scan. No full-frame 1 Hz rescan of the new composite; OCR can miss glyphs and unknown secrets are outside scope. Screen stream verified identical to the previously scanned source before retiming and re-encoding.'}
    (root/'evidence/v1b-narrated-video-secret-scan.json').write_text(json.dumps(report,indent=2)+'\n')
    print(f'NARRATED_SCAN {report["status"]} presenter=140 full-scenes=9',flush=True)
    if not passed:raise SystemExit(1)

if __name__=='__main__':
    os.environ['OMP_NUM_THREADS']='1'
    os.environ['OPENBLAS_NUM_THREADS']='1'
    main()
