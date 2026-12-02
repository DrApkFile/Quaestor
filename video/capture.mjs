import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { resolve } from 'node:path';
const directory = resolve('video/capture');
export async function record(page, scene, action) {
  const folder = resolve(directory, 'frames', scene);
  if (existsSync(folder)) throw new Error('RECORDING_ALREADY_EXISTS');
  mkdirSync(folder, { recursive: true });
  const unsafe = await page.locator('input[type=password], #account-backup').evaluateAll(elements =>
    elements.some(element => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight;
    }));
  if (unsafe) throw new Error('SECRET_OR_BACKUP_PANEL_IN_VIEW');
  await page.bringToFront();
  const client = await page.context().newCDPSession(page);
  const frames = [], clicks = [], visible = [], markers = [];
  let start = 0;
  await page.exposeBinding(`v1click_${scene}`, (_, event) => {
    clicks.push({ scene, timestamp: (performance.now() - start) / 1000, ...event });
  });
  await page.addInitScript(name => {
    document.addEventListener('click', event => {
      window[name]({ x: event.clientX, y: event.clientY });
    }, true);
  }, `v1click_${scene}`);
  await page.evaluate(name => {
    window.addEventListener('click', event => {
      window[name]({ x: event.clientX, y: event.clientY });
    }, true);
  }, `v1click_${scene}`);
  let lastFrame = -1;
  const saveFrame = (bytes, browserTimestamp, kind) => {
    const timestamp = (performance.now() - start) / 1000;
    const file = `${String(frames.length).padStart(6, '0')}.jpg`;
    writeFileSync(resolve(folder, file), bytes);
    frames.push({ file, timestamp, browserTimestamp, kind });
    lastFrame = timestamp;
  };
  client.on('Page.screencastFrame', event => {
    if ((performance.now() - start) / 1000 - lastFrame >= .1) saveFrame(Buffer.from(event.data, 'base64'), event.metadata.timestamp, 'live-screencast');
    void client.send('Page.screencastFrameAck', { sessionId: event.sessionId });
  });
  const currentFrame = async () => saveFrame(await page.screenshot({ type: 'jpeg', quality: 85 }), undefined, 'live-boundary-frame');
  start = performance.now();
  await client.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  await currentFrame();
  let failure;
  try {
    await action({
      click: async locator => {
        await locator.click();
        visible.push({ timestamp: (performance.now() - start) / 1000, text: await page.locator('body').innerText() });
      },
      hold: milliseconds => page.waitForTimeout(milliseconds),
      mark: name => markers.push({ name, timestamp: (performance.now() - start) / 1000 }),
    });
  } catch (error) { failure = error; }
  await currentFrame();
  await client.send('Page.stopScreencast');
  const duration = (performance.now() - start) / 1000;
  await client.detach();
  if (!frames.length) throw new Error('NO_CAPTURED_FRAMES');
  writeFileSync(resolve(folder, 'timing.json'), JSON.stringify({ scene, duration, frames }, null, 2));
  writeFileSync(resolve(folder, 'visible.json'), JSON.stringify(visible));
  writeFileSync(resolve(folder, 'markers.json'), JSON.stringify(markers));
  const clickFile = resolve(directory, 'clicks.json');
  const existing = existsSync(clickFile) ? JSON.parse(readFileSync(clickFile, 'utf8')) : [];
  writeFileSync(clickFile, JSON.stringify([...existing, ...clicks], null, 2) + '\n');
  console.log(`${scene}: ${frames.length} real frames, ${duration.toFixed(3)} seconds, ${clicks.length} clicks`);
  if (failure) throw failure;
}
