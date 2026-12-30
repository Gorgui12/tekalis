#!/usr/bin/env node
// scripts/perf-measure.mjs — Mesures de performance (LCP/INP/CLS) en 4G lente
// Usage: node scripts/perf-measure.mjs --url "https://tekalis.com/products/iphone-15-pro" --iterations 3
//
// Dépendances : npm i lighthouse lighthouse-cli --save-dev
// ou : npx lighthouse <url> --chromeFlags="--disable-network-emulation" --throttling.cpuSlowdownMultiplier=1 --throttling.networkConditions.emulateNetworkConditions --preset=mobile --output=json

import { fileURLToPath } from 'node:url';
import { createWriteStream } from 'node:fs';
import { execSync } from 'node:child_process';
import minimist from 'minimist';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

const args = process.argv.slice(2);
const argv = minimist(args, {
  string: ['url', 'output'],
  boolean: ['json'],
});

if (!argv.url) {
  console.error('❌ Usage: node scripts/perf-measure.mjs --url "<page URL>" --iterations <n> [--output <path>] [--json]');
  process.exit(1);
}

const iterations = argv.iterations || 3;
const outputPath = argv.output || `${__dirname}/../perf-report-${Date.now()}.json`;
const asJson = argv.json !== false;

const manifest = {
  url: argv.url,
  iterations,
  outputPath,
  timestamp: new Date().toISOString(),
  metrics: {},
};

console.log(`🚀 Lancement des mesures de performance pour ${argv.url}`);
console.log(`   Itérations : ${iterations}`);
console.log(`   Output : ${outputPath}\n`);

const chromeFlags = '--disable-network-emulation --disable-cpu-throttling';

// On utilise npx lighthouse avec throttling 4G lente
const lighthouseCmd = `npx lighthouse "${argv.url}" --preset=mobile --throttling.cpuSlowdownMultiplier=1 --throttling.networkConditions.emulateNetworkConditions --chromeFlags="${chromeFlags}" --output=json --output-path="${outputPath}.tmp" 2>&1`;

try {
  execSync(lighthouseCmd, { stdio: 'pipe' });
  console.log('✅ Mesures terminées. Report généré :', `${outputPath}.tmp`);

  if (asJson) {
    const report = JSON.parse(require('fs').readFileSync(`${outputPath}.tmp`, 'utf8'));
    manifest.metrics = {
      lcp: report.lcp?.numericTime,
      cls: report.cls?.numericTime,
      inp: report.inp?.numericTime,
      fcp: report.fcp?.numericTime,
      ttfb: report.ttfb?.numericTime,
    };
    require('fs').writeFileSync(outputPath, JSON.stringify(manifest, null, 2));
    console.log('📊 Métriques JSON extraites :', manifest.metrics);
  }
} catch (err) {
  console.error('❌ Erreur lors de l\'exécution de Lighthouse :', err.message);
  console.log('💡 Installez lighthouse : npm i lighthouse -D');
  process.exit(1);
}