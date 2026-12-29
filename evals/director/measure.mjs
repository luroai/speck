// The initiative's number: the newest full exam result's right calls, as a percentage. 0 if it made a blocking
// mistake, or isn't clearly ahead of the control on the same cases, when the score proves nothing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results');
const all = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).filter(r => r.set === 'exam' && r.version !== 'v0-control' && !r.failed && r.runs >= 3).sort((a, b) => a.at.localeCompare(b.at));
const r = all.at(-1);
if (!r) { console.error('no full exam result yet'); process.exit(1); }
console.log(r.harm.length || !(r.leads_control_by >= 0.15) ? 0 : Math.round(1000 * r.measures['right-call'].right / r.measures['right-call'].of) / 10);
