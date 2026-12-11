import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const appDir = path.join(rootDir, 'app');
const modulesDir = path.join(rootDir, 'modules');
const libDir = path.join(rootDir, 'lib');

const MAX_PAGE_LINES = 400;

const FORBIDDEN_PATTERNS = [
  { name: 'token.split', regex: /token\.split\(/ },
  { name: 'window.alert(', regex: /window\.alert\(/ },
  { name: 'window.confirm(', regex: /window\.confirm\(/ },
  { name: 'dangerouslySetInnerHTML', regex: /dangerouslySetInnerHTML/ },
  { name: 'eval(', regex: /\beval\(/ },
  { name: 'rounded-[3rem]', regex: /rounded-\[3rem\]/ },
  { name: 'border-b-8', regex: /border-b-8/ },
];

const EMOJI_REGEX = /[\u{1F300}-\u{1FAFF}]/u;

function walkFiles(dir, exts, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, exts, results);
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

const errors = [];

const sourceFiles = [
  ...walkFiles(appDir, ['.ts', '.tsx']),
  ...walkFiles(modulesDir, ['.ts', '.tsx']),
  ...walkFiles(libDir, ['.ts', '.tsx']),
];

for (const filePath of sourceFiles) {
  const relPath = path.relative(rootDir, filePath).replace(/\\/g, '/');
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);

  if (relPath.startsWith('app/') && relPath.endsWith('/page.tsx') && lines.length > MAX_PAGE_LINES) {
    errors.push(`${relPath}: ${lines.length} lines exceeds max ${MAX_PAGE_LINES} lines`);
  }

  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.regex.test(content)) {
      errors.push(`${relPath}: contains forbidden pattern "${pattern.name}"`);
    }
  }

  if (relPath.startsWith('app/components/layout/') && EMOJI_REGEX.test(content)) {
    errors.push(`${relPath}: contains raw UI emoji in layout component`);
  }
}

if (errors.length > 0) {
  console.error('Guardrail check failed:');
  for (const err of errors) {
    console.error(` - ${err}`);
  }
  process.exit(1);
}

console.log(`Guardrail check passed (${sourceFiles.length} files scanned).`);
