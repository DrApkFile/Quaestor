export function sourceTime(time, sourceDuration, targetDuration, tail = 4, head = 2) {
  if (sourceDuration <= targetDuration) return time * targetDuration / sourceDuration;
  if (time <= head) return time;
  if (time >= sourceDuration - tail) return targetDuration - (sourceDuration - time);
  return head + (time - head) * (targetDuration - head - tail) / (sourceDuration - head - tail);
}
export function retiming(sourceDuration, targetDuration, tail = 4, head = 2) {
  return sourceDuration <= targetDuration ? [[0, sourceDuration, 0, targetDuration]] : [[0, head, 0, head], [head, sourceDuration - tail, head, targetDuration - tail], [sourceDuration - tail, sourceDuration, targetDuration - tail, targetDuration]];
}
export const tailFor = id => ({ auditor: 9, attacks: 7, activation: 6, deposit: 5 })[id] ?? 4;
export function partsFor(source, duration, id) {
  let start = 0;
  return (source.parts ?? [{ scene: source.scenes[0], in: 0, out: source.duration, target: duration }]).map(part => {
    const value = { ...part, start, head: part.head ?? 2, tail: part.tail ?? tailFor(id) };
    if (part.target <= value.head + value.tail) throw new Error('RESULT_HOLD_EXCEEDS_SCENE');
    start += part.target;
    return value;
  });
}
export function clickTime(click, parts) {
  const part = parts.find(p => p.scene === click.scene && click.timestamp >= p.in && click.timestamp <= p.out);
  return part ? part.start + sourceTime(click.timestamp - part.in, part.out - part.in, part.target, part.tail, part.head) : undefined;
}
export function frameSpans(timing, part) {
  const frames = timing.frames;
  const values = [];
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i], next = frames[i + 1];
    const begin = Math.max(part.in, i === 0 ? part.in : frame.timestamp);
    const end = Math.min(part.out, next?.timestamp ?? timing.duration);
    if (end <= begin || (frame.timestamp > part.out)) continue;
    const duration = sourceTime(end - part.in, part.out - part.in, part.target, part.tail, part.head) - sourceTime(begin - part.in, part.out - part.in, part.target, part.tail, part.head);
    if (duration > 0) values.push({ file: frame.file, duration });
  }
  return values;
}
export function sampledSpans(spans, fps=30) {
  const total=spans.reduce((sum,span)=>sum+span.duration,0);
  const count=Math.round(total*fps);
  if(spans.length<=count)return spans;
  const result=[];let index=0,end=spans[0].duration;
  for(let frame=0;frame<count;frame++){
    const time=frame*total/count;
    while(index<spans.length-1&&end<=time){index++;end+=spans[index].duration;}
    const current=spans[index],last=result.at(-1);
    if(last?.file===current.file)last.duration+=total/count;
    else result.push({file:current.file,duration:total/count});
  }
  return result;
}
