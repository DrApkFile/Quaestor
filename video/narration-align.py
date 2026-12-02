import difflib,json,re,textwrap,pathlib

folder=pathlib.Path('video/out/narrated')
script=json.loads(pathlib.Path('video/narration.json').read_text())
transcript=json.loads((folder/'transcript.json').read_text())
spoken=[w for s in transcript for w in s['words']]
normalize=lambda s:re.sub('[^a-z0-9]','',s.lower().replace('’',"'"))
words=[]
for section in script:
    section['index']=len(words)
    words.extend({'text':w,'section':section['id']} for w in section['text'].split())
matches=difflib.SequenceMatcher(None,[normalize(w['text']) for w in words],[normalize(w['word']) for w in spoken],autojunk=False)
for block in matches.get_matching_blocks():
    for offset in range(block.size):
        words[block.a+offset].update(start=spoken[block.b+offset]['start'],end=spoken[block.b+offset]['end'])
matched=sum('start' in w for w in words)
if matched/len(words)<.75:raise SystemExit('WORD_ALIGNMENT_REVIEW_REQUIRED')
for i,w in enumerate(words):
    if 'start' in w:continue
    before=next((j for j in range(i-1,-1,-1) if 'start' in words[j]),None)
    after=next((j for j in range(i+1,len(words)) if 'start' in words[j]),None)
    start=words[before]['end'] if before is not None else 0
    end=words[after]['start'] if after is not None else 133.10161
    count=(after if after is not None else len(words))-(before if before is not None else -1)-1
    w.update(start=start,end=start+max(.04,end-start)/max(1,count))
ratio=140/133.143944
boundaries=[0]
for section in script[1:]:
    index=section['index']
    boundaries.append((words[index-1]['end']+words[index]['start'])/2*ratio)
boundaries.append(140)
for i,section in enumerate(script):section.update(outputStart=boundaries[i],outputEnd=boundaries[i+1])
def clock(t,ass=False):
    n=round(t*(100 if ass else 1000))
    if ass:return f'{n//360000}:{n//6000%60:02}:{n//100%60:02}.{n%100:02}'
    return f'{n//3600000:02}:{n//60000%60:02}:{n//1000%60:02},{n%1000:03}'
captions=[]
for section in script:
    current=[]
    def emit():
        if not current:return
        text=' '.join(w['text'] for w in current)
        lines=textwrap.wrap(text,width=44,break_long_words=False,break_on_hyphens=False)
        if len(lines)>2:raise SystemExit('CAPTION_TOO_LONG')
        captions.append({'start':max(0,current[0]['start']*ratio-.04),'end':min(140,current[-1]['end']*ratio+.10),'text':'\n'.join(lines)})
        current.clear()
    for w in (w for w in words if w['section']==section['id']):
        if current and (len(' '.join(x['text'] for x in current+[w]))>82 or w['end']-current[0]['start']>4.2):emit()
        current.append(w)
        if len(' '.join(x['text'] for x in current))>=32 and w['text'].endswith(('.',',',';',':')):emit()
    emit()
for i,c in enumerate(captions):
    if i+1<len(captions):c['end']=min(c['end'],captions[i+1]['start'])
    c['end']=max(c['start']+.12,c['end'])
ass='''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Bottom,Inter Tight,44,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,600,0,0,0,100,100,0,0,1,3,1,2,240,240,58,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
for c in captions:
    text=c['text'].replace('\n',r'\N')
    ass+=f'Dialogue: 0,{clock(c["start"],True)},{clock(c["end"],True)},Bottom,,0,0,0,,{text}\n'
(folder/'subtitles.ass').write_text(ass)
(folder/'subtitles.srt').write_text('\n\n'.join(f'{i+1}\n{clock(c["start"])} --> {clock(c["end"])}\n{c["text"]}' for i,c in enumerate(captions))+'\n')
report={'sourceDuration':133.143944,'duration':140,'presenterSlowdown':ratio,'matchedWords':matched,'scriptWords':len(words),'sections':script,'captions':captions,'words':words}
(folder/'alignment.json').write_text(json.dumps(report,indent=2)+'\n')
pathlib.Path('video/narration-edit.json').write_text(json.dumps({k:report[k] for k in ('sourceDuration','duration','presenterSlowdown','sections')},indent=2)+'\n')
pathlib.Path('video/narration.ass').write_text(ass)
print(json.dumps({k:v for k,v in report.items() if k not in ('words','captions')},indent=2))
