import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const sourceRoot = path.resolve(process.cwd(), 'src');
const layers = ['domain', 'application', 'infrastructure', 'presentation'];
const forbidden = {
  domain: ['application', 'infrastructure', 'presentation', 'composition', 'app'],
  application: ['infrastructure', 'presentation', 'composition', 'app'],
  infrastructure: ['presentation', 'composition', 'app'],
  presentation: ['domain', 'infrastructure', 'composition', 'app'],
};

function sourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(target);
    return /\.(ts|tsx)$/.test(entry.name) ? [target] : [];
  });
}

const violations = [];
for (const layer of layers) {
  const directory = path.join(sourceRoot, layer);
  if (!fs.existsSync(directory)) continue;
  for (const file of sourceFiles(directory)) {
    const content = fs.readFileSync(file, 'utf8');
    const importPattern = /(?:from\s+|import\s*\()(['"])([^'"]+)\1/g;
    let match;
    while ((match = importPattern.exec(content))) {
      const specifier = match[2];
      let importedLayer = null;
      if (specifier.startsWith('@/')) {
        importedLayer = specifier.split('/')[1];
      } else if (specifier.startsWith('.')) {
        const resolved = path.resolve(path.dirname(file), specifier);
        const relative = path.relative(sourceRoot, resolved);
        if (!relative.startsWith('..')) importedLayer = relative.split(path.sep)[0];
      }
      if (forbidden[layer].includes(importedLayer)) {
        violations.push(`${path.relative(process.cwd(), file)}: ${layer} không được phụ thuộc ${importedLayer} (${specifier})`);
      }
    }
  }
}

if (violations.length) {
  console.error('Phát hiện vi phạm Clean Architecture:\n' + violations.map((item) => `- ${item}`).join('\n'));
  process.exit(1);
}

console.log('Clean Architecture: các dependency giữa layer đều hợp lệ.');
