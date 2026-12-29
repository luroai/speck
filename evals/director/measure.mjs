// The initiative's number: the newest full exam result's right calls, as a percentage, when it clears the bar as
// judge.mjs has it, and 0 otherwise.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isFull, judge } from './judge.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), read = f => JSON.parse(fs.readFileSync(path.join(here, f), 'utf8'));
const bar = read('bar.json'), all = fs.readdirSync(path.join(here, 'results')).filter(f => f.endsWith('.json')).map(f => read(`results/${f}`));
const r = all.filter(x => x.version !== 'v0-control' && isFull(x, bar)).sort((a, b) => a.at.localeCompare(b.at)).at(-1);
if (!r) { console.error('no full exam result yet'); process.exit(1); }
console.log(judge(r, all, bar).clears ? Math.round(1000 * r.measures['right-call'].right / r.measures['right-call'].of) / 10 : 0);
