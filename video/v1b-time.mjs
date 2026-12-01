export function sourceTime(time, sourceDuration, targetDuration, tail = 4) {
  if (sourceDuration <= targetDuration) return time * targetDuration / sourceDuration;
  if (time <= 2) return time;
  if (time >= sourceDuration - tail) return targetDuration - (sourceDuration - time);
  return 2 + (time - 2) * (targetDuration - 2 - tail) / (sourceDuration - 2 - tail);
}
export function retiming(sourceDuration, targetDuration, tail = 4) {
  return sourceDuration <= targetDuration ? [[0, sourceDuration, 0, targetDuration]] : [[0, 2, 0, 2], [2, sourceDuration - tail, 2, targetDuration - tail], [sourceDuration - tail, sourceDuration, targetDuration - tail, targetDuration]];
}

export const tailFor = id => ({ auditor: 9, attacks: 7, activation: 6, deposit: 5 })[id] ?? 4;
