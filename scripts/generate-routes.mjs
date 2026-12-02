// Normalize Windows separators before Expo generates route declarations.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { getTypedRoutesDeclarationFile } = require('expo-router/build/typed-routes/generate');
const root = path.resolve('src/app');
function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? files(file) : /\.[jt]sx?$/.test(file) ? [file] : [];
  });
}
const context = Object.assign(() => ({ default: () => null }), {
  keys: () => files(root).map((file) => './' + path.relative(root, file).split(path.sep).join('/')),
});
fs.mkdirSync('.expo/types', { recursive: true });
fs.writeFileSync('.expo/types/router.d.ts', getTypedRoutesDeclarationFile(context));
