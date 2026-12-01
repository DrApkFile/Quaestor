export function sourceTime(time, sourceDuration, targetDuration) {
  if (sourceDuration <= targetDuration) return time * targetDuration / sourceDuration;
  if (time <= 2) return time;
  if (time >= sourceDuration - 4) return targetDuration - (sourceDuration - time);
  return 2 + (time - 2) * (targetDuration - 6) / (sourceDuration - 6);
}
export function retiming(sourceDuration, targetDuration) {
  return sourceDuration <= targetDuration ? [[0, sourceDuration, 0, targetDuration]] : [[0, 2, 0, 2], [2, sourceDuration - 4, 2, targetDuration - 4], [sourceDuration - 4, sourceDuration, targetDuration - 4, targetDuration]];
}
