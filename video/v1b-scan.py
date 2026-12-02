import pathlib,json,subprocess,hashlib,re,sys,os,multiprocessing
from concurrent.futures import ProcessPoolExecutor,as_completed
root=pathlib.Path(__file__).resolve().parent.parent
normalize=lambda x:re.sub('[^a-z0-9]','',x.lower())

def initialize():
    global engine,secrets,np,Image
    import numpy as np
    from PIL import Image
    from rapidocr_onnxruntime import RapidOCR
    sys.path.insert(0,str(root/'scripts'))
    from m8_scan_values import local_secrets
    secrets=[normalize(s) for s in local_secrets(root) if len(normalize(s))>20]
    engine=RapidOCR(intra_op_num_threads=1,inter_op_num_threads=1)

def inspect_frame(path):
    texts,_=engine(np.array(Image.open(path).convert('RGB')))
    value=normalize('\n'.join(t[1] for t in texts or []))
    return {'ocrFragments':len(texts or []),'secretMatches':sum(s in value for s in secrets)}

def main():
    video=root/'video/out/quaestor-screen.mp4'
    if not video.exists():raise SystemExit('FINAL_VIDEO_REQUIRED')
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(video)]))
    stream=next(s for s in info['streams'] if s['codec_type']=='video')
    if stream['width']!=1920 or stream['height']!=1080 or stream['r_frame_rate']!='30/1' or int(stream['nb_frames'])!=4200 or float(info['format']['duration'])!=140:raise SystemExit('FINAL_SETTINGS_MISMATCH')
    folder=root/'video/out/scan';folder.mkdir(exist_ok=True)
    for old in folder.glob('*.png'):old.unlink()
    subprocess.run(['ffmpeg','-y','-i',str(video),'-vf','fps=1',str(folder/'%04d.png')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    files=sorted(folder.glob('*.png'));groups={}
    for path in files:groups.setdefault(hashlib.sha256(path.read_bytes()).hexdigest(),[]).append(path)
    print(f'V1B_VIDEO_SCAN samples={len(files)} unique={len(groups)} workers=3',flush=True)
    results=[];completed=0
    with ProcessPoolExecutor(max_workers=3,initializer=initialize,mp_context=multiprocessing.get_context('spawn')) as pool:
        jobs={pool.submit(inspect_frame,str(paths[0])):paths for paths in groups.values()}
        for job in as_completed(jobs):
            paths=jobs[job];result=job.result();completed+=1
            results.extend({'frame':path.name,'ocrSource':paths[0].name,**result} for path in paths)
            print(f'V1B_VIDEO_SCAN completed={completed}/{len(groups)} covered={len(results)}/{len(files)}',flush=True)
    results.sort(key=lambda result:result['frame'])
    report={'command':'pnpm evidence --v1b-video-secret-scan','videoSha256':hashlib.sha256(video.read_bytes()).hexdigest(),'technical':{'width':1920,'height':1080,'fps':30,'encodedFrames':4200,'durationSeconds':140},'status':'PASSED' if len(results)==140 and all(r['secretMatches']==0 for r in results) else 'FAILED','sampleIntervalSeconds':1,'uniqueFrames':len(groups),'workers':3,'frames':results,'limits':'Known local secrets only; OCR can miss glyphs; sampled at one frame per second, not every encoded frame. OCR results are reused only for byte-identical PNG samples.'}
    (root/'evidence/v1b-video-secret-scan.json').write_text(json.dumps(report,indent=2)+'\n')
    print('V1B_VIDEO_SCAN '+report['status']+' samples='+str(len(results)),flush=True)
    if report['status']!='PASSED':raise SystemExit(1)

if __name__=='__main__':
    os.environ['OMP_NUM_THREADS']='1';os.environ['OPENBLAS_NUM_THREADS']='1'
    main()
