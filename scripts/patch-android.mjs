/*
 * Radio streams are often plain http://. Android blocks cleartext traffic by
 * default, which would make those stations silent in the packaged app.
 * This runs after `tauri android init` and is safe to run more than once.
 */
import { readFile, writeFile } from 'node:fs/promises';

const manifest = 'src-tauri/gen/android/app/src/main/AndroidManifest.xml';

let xml = await readFile(manifest, 'utf8');

if (/android:usesCleartextTraffic/.test(xml)) {
  console.log('Cleartext traffic already enabled.');
} else {
  xml = xml.replace(/<application\b/, '<application android:usesCleartextTraffic="true"');
  await writeFile(manifest, xml);
  console.log('Enabled cleartext traffic for http radio streams.');
}
