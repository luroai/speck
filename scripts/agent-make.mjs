// 0830: which company makes the model an agent runs on, so that the second agent the project's director needs is really
// of another make: the same company's models through another tool aren't.
import { setting } from './core.mjs';
import { FOREMAN_AGENTS, foremanAgentOf } from './foreman-agent.mjs';
import { providerNamed } from './provider-review.mjs';

const NAMES = { claude: 'Claude', codex: 'Codex', cursor: 'Cursor' };
export const agentCalled = (agent, providers = []) => (Object.hasOwn(NAMES, agent) ? NAMES[agent] : providerNamed(agent, providers)?.label ?? String(agent));

// The make a model's name gives away, or null.
const MODELS = [[/claude|opus|sonnet|haiku|fable/i, 'anthropic'], [/gpt|codex|(?:^|[^a-z0-9])o\d(?![a-z0-9])/i, 'openai'], [/gemini/i, 'google'], [/grok/i, 'xai'], [/deepseek/i, 'deepseek'], [/composer/i, 'cursor']];
const makeOfModel = model => MODELS.find(([words]) => words.test(model))?.[1] ?? null;

// The make of what `agent` runs on `model` (blank: its default), or null when it can't be told, as when Cursor picks.
export function makeOf(agent, model, providers) {
  const named = typeof model === 'string' ? model.trim() : '';
  if (agent === 'claude') return 'anthropic';
  if (agent === 'codex') return 'openai';
  if (agent === 'cursor') return makeOfModel(named);
  const p = providerNamed(agent, providers);
  if (!p) return null;
  const host = (() => { try { return new URL(p.address).hostname; } catch { return ''; } })();
  return makeOfModel(named || p.defaultModel || '') ?? (/(?:^|\.)(?:anthropic|claude)\.com$/.test(host) ? 'anthropic' : /(?:^|\.)openai\.com$/.test(host) ? 'openai' : p.name);
}
export const directorMake = (cfg, providers) => makeOf(foremanAgentOf(cfg, providers), setting(cfg, 'watch_model'), providers);

// The second agent: { agent, make, cfg }, cfg being `cfg` with that agent in the watch agent's place, or { why } when
// there's none. It's the reviewer setting's agent, on its model and effort, when that's another make than the
// director's, and otherwise Codex or Claude, whichever the director isn't. `ready` lists the agents set up on this
// machine, and cant(cfg) says why one can't start.
export function secondAgent(cfg, { providers, ready, cant = () => '' }) {
  const own = foremanAgentOf(cfg, providers), mine = directorMake(cfg, providers);
  if (!mine) return { why: `speck can't tell which make of model the director runs on (${agentCalled(own, providers)} picks it), so it can't tell that a second agent is of another make` };
  const reviewer = cfg.reviewer === 'claude-subagent' ? 'claude' : cfg.reviewer;
  for (const [agent, model, effort] of [[reviewer, cfg.reviewer_model, cfg.reviewer_effort], ['codex'], ['claude']]) {
    if (!FOREMAN_AGENTS.includes(agent) && !providerNamed(agent, providers)) continue;
    const make = makeOf(agent, model, providers), on = { ...cfg, watch_agent: agent, watch_model: model ?? '', watch_effort: effort ?? '' };
    if (make && make !== mine && ready.includes(agent) && !cant(on)) return { agent, make, cfg: on };
  }
  return { why: 'no agent of another make than the director\'s is set up on this machine, to argue against shipping it first' };
}
