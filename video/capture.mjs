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
  const client = await page.context().newCDPSession(page);
  const frames = [], clicks = [], visible = [];
  let start = 0;
  await page.exposeBinding(`v1click_${scene}`, (_, event) => {
    clicks.push({ scene, timestamp: (performance.now() - start) / 1000, ...event });
  });
  await page.evaluate(name => {
    window.addEventListener('click', event => {
      window[name]({ x: event.clientX, y: event.clientY });
    }, true);
  }, `v1click_${scene}`);
  client.on('Page.screencastFrame', event => {
    const file = `${String(frames.length).padStart(6, '0')}.jpg`;
    writeFileSync(resolve(folder, file), Buffer.from(event.data, 'base64'));
    frames.push({ file, timestamp: (performance.now() - start) / 1000, browserTimestamp: event.metadata.timestamp });
    void client.send('Page.screencastFrameAck', { sessionId: event.sessionId });
  });
  start = performance.now();
  await client.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 4 });
  let failure;
  try {
    await action({
      click: async locator => {
        await locator.click();
        visible.push({ timestamp: (performance.now() - start) / 1000, text: await page.locator('body').innerText() });
      },
      hold: milliseconds => page.waitForTimeout(milliseconds),
    });
  } catch (error) { failure = error; }
  await client.send('Page.stopScreencast');
  const duration = (performance.now() - start) / 1000;
  await client.detach();
  if (!frames.length) throw new Error('NO_CAPTURED_FRAMES');
  writeFileSync(resolve(folder, 'timing.json'), JSON.stringify({ scene, duration, frames }, null, 2));
  writeFileSync(resolve(folder, 'visible.json'), JSON.stringify(visible));
  const clickFile = resolve(directory, 'clicks.json');
  const existing = existsSync(clickFile) ? JSON.parse(readFileSync(clickFile, 'utf8')) : [];
  writeFileSync(clickFile, JSON.stringify([...existing, ...clicks], null, 2) + '\n');
  console.log(`${scene}: ${frames.length} real frames, ${duration.toFixed(3)} seconds, ${clicks.length} clicks`);
  if (failure) throw failure;
}
