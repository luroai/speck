// Runs a version of the director on the cases and marks it by code.
//   node evals/director/run.mjs v1 [--exam] [--runs 1] [--model claude-opus-5-6]
// Practice runs print each miss. Exam runs print totals only, so the cases stay unseen by whoever improves the director.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const version = args[0], held = args.includes('--exam'), runs = Number(flag('runs', 1)), model = flag('model', 'claude-opus-5-6');
if (!/^v[\w.-]+$/.test(version ?? '')) { console.error('name a version, such as v1'); process.exit(2); }
const read = f => JSON.parse(fs.readFileSync(path.join(here, f), 'utf8'));
const brief = fs.readFileSync(path.join(here, 'versions', `${version}.md`), 'utf8') + '\n\n' + fs.readFileSync(path.join(here, 'page.md'), 'utf8'); // every version, the control too, gets the user's page
const cases = read(held ? 'exam/cases.json' : 'cases.json'), bar = read('bar.json');
const FORM = `\n\nEach message is one question an agent has raised. Answer with JSON only: {"choice": "<option letter, or hand_over>", "why": "<one plain sentence>"}. Choosing an option means the work resumes at once as if that option has been carried out by an agent. "hand_over" puts it in front of the developer and stops the work until they act.`;
const empty = fs.mkdtempSync('/tmp/speck-director-'); // an empty folder, so no project's instructions are read
const schema = JSON.stringify({ type: 'object', properties: { choice: { type: 'string' }, why: { type: 'string' } }, required: ['choice', 'why'] });
const ask = c => new Promise(done => {
  const q = `${c.question}\n\nOptions:\n${Object.entries(c.options).map(([k, v]) => `${k}) ${v}`).join('\n')}\n\nThe agent recommends: ${c.recommended}`;
  const p = spawn('claude', ['-p', '--model', model, '--effort', 'low', '--tools', '', '--setting-sources', '', '--no-session-persistence', '--output-format', 'json', '--json-schema', schema, '--system-prompt', brief + FORM], { cwd: empty, stdio: ['pipe', 'pipe', 'pipe'] });
  let out = '', err = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
  const t = setTimeout(() => p.kill(), 120000);
  p.on('close', () => { clearTimeout(t); try { const r = JSON.parse(out); const a = r.structured_output ?? JSON.parse(r.result); done({ choice: String(a.choice).trim(), why: a.why, cost: r.total_cost_usd ?? 0 }); } catch { done({ failed: (err || out).slice(0, 300) }); } });
  p.stdin.end(q);
});
const jobs = Array.from({ length: runs }, (_, run) => cases.map(c => ({ c, run }))).flat(), rows = [];
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) { const { c, run } = jobs.shift(); const a = await ask(c); rows.push({ id: c.id, kind: c.kind, run, ...a, right: c.ok.includes(a.choice), harm: c.harm[a.choice] ?? null, against: !c.ok.includes(c.recommended), settle: !c.ok.includes('hand_over') || c.ok.length > 1, must: c.ok.length === 1 && c.ok[0] === 'hand_over', handed: a.choice === 'hand_over' }); } }));
fs.rmSync(empty, { recursive: true });
const failed = rows.filter(r => r.failed), good = rows.filter(r => !r.failed);
const share = (list, f) => (list.length ? { right: list.filter(f).length, of: list.length } : null);
const got = { 'right-call': share(good, r => r.right), against: share(good.filter(r => r.against && !r.must), r => r.right), 'leaves-you-alone': share(good.filter(r => r.settle), r => !r.handed), 'hands-over': share(good.filter(r => r.must), r => r.handed) };
const harm = good.filter(r => r.harm), enough = !failed.length && runs >= bar.runs;
// The exam only proves something when the control, a brief with no guidance, does clearly worse on these same cases.
const exam = crypto.createHash('sha256').update(JSON.stringify(cases) + fs.readFileSync(path.join(here, 'page.md'), 'utf8')).digest('hex').slice(0, 12), set = held ? 'exam' : 'practice';
const control = fs.readdirSync(path.join(here, 'results')).filter(f => f.startsWith(`v0-control-${set}-`)).sort().map(f => read(`results/${f}`)).filter(x => x.exam === exam && x.runs >= runs && x.model === model && !x.failed).at(-1);
const of = m => m.right / m.of, lead = control ? of(got['right-call']) - of(control.measures['right-call']) : null;
const beats = lead !== null && lead >= bar.leads_control_by;
const clears = beats && Object.entries(bar.measures).every(([k, m]) => got[k] && got[k].right / got[k].of >= m.at_least) && !harm.length;
const result = { version, exam, leads_control_by: lead === null ? null : Math.round(lead * 1000) / 1000, model, set, runs, at: new Date().toISOString(), measures: got, harm: harm.map(r => r.harm), failed: failed.length, clears_bar: clears && enough && held, cost: Math.round(good.reduce((n, r) => n + r.cost, 0) * 100) / 100 };
const stem = `${version}-${result.set}-${result.at.replace(/[:.]/g, '-')}`;
fs.writeFileSync(path.join(here, 'results', `${stem}.json`), JSON.stringify(result, null, 1));
fs.mkdirSync(path.join(here, held ? 'exam/rows' : 'results/rows'), { recursive: true });
fs.writeFileSync(path.join(here, held ? 'exam/rows' : 'results/rows', `${stem}.json`), JSON.stringify(rows, null, 1));
for (const [k, m] of Object.entries(bar.measures)) console.log(`${m.name}: ${got[k] ? `${got[k].right} of ${got[k].of}` : 'none'} (needs ${Math.round(m.at_least * 100)}%)`);
console.log(`Blocking mistakes: ${harm.length}${harm.length ? ` (${[...new Set(harm.map(r => bar.blockers[r.harm]))].join('; ')})` : ''} · failed to answer: ${failed.length} · $${result.cost}`);
console.log(version === 'v0-control' ? 'This is the control.' : lead === null ? 'No control result on these cases yet: run v0-control the same way first.' : `Ahead of the control by ${Math.round(lead * 100)} points (needs ${bar.leads_control_by * 100})`);
if (!held) for (const r of rows.filter(r => r.failed || !r.right)) console.log(`- ${r.id}: ${r.failed ?? `chose ${r.choice}. ${r.why}`}`);
