// 0784: a project's work streams, such as product code and data runs. `streams:` in speck/config.yml lists them in the
// order the board shows them, each under its id with a name and, if wanted, a colour from the panel's palette. A ticket's
// `stream:` names the one it belongs to.
import { SpeckError } from './core.mjs';

// The colours a stream can have, which the board draws with the panel's own (templates/panel-base.css), in both looks.
// Orange isn't one: it means only that something needs you.
export const STREAM_COLOURS = Object.freeze(['blue', 'green', 'yellow', 'cyan', 'purple']);
// An id starts with a letter, so ids keep the order they're listed in and can't be read as numbers.
const STREAM_ID = /^[A-Za-z][A-Za-z0-9_-]*$/;

const text = v => (['string', 'number', 'boolean'].includes(typeof v) ? String(v).trim() : '');
const isMap = v => v !== null && typeof v === 'object' && !Array.isArray(v);

// The project's streams in order: { id, name, colour } each, the name being the id when it has none and the colour ''
// when it has none or one that isn't in the palette. An id that can't be one is left out.
export function streamsOf(cfg) {
  const listed = cfg && Object.hasOwn(cfg, 'streams') && isMap(cfg.streams) ? cfg.streams : {};
  return Object.keys(listed).filter(id => STREAM_ID.test(id)).map(id => {
    const own = isMap(listed[id]) ? listed[id] : {}, get = k => (Object.hasOwn(own, k) ? text(own[k]) : '');
    return { id, name: get('name') || id, colour: STREAM_COLOURS.includes(get('colour')) ? get('colour') : '' };
  });
}

// The stream ticket `fm` names, trimmed: '' when it names none.
export const ticketStream = fm => text(fm?.stream);

// Why `id` can't be a ticket's stream, or null when it can.
export function streamProblem(id, cfg) {
  const ids = streamsOf(cfg).map(s => s.id);
  if (ids.includes(id)) return null;
  return `stream "${id}" isn't one of this project's streams in speck/config.yml${ids.length ? ` (${ids.join(', ')})` : ', which lists none'}. Use one of them, or leave it blank.`;
}
export function checkStream(id, cfg) {
  const problem = streamProblem(id, cfg);
  if (problem) throw new SpeckError(problem);
}

// The streams given to `speck new` as --stream=<id>, checked: '' when it wasn't given.
export function streamArg(args, cfg) {
  const given = args.filter(a => a === '--stream' || a.startsWith('--stream='));
  if (!given.length) return '';
  const id = given[0].slice('--stream='.length).trim();
  if (given.length > 1 || !id) throw new SpeckError('--stream must be --stream=<id>, given once, with the id of a stream in speck/config.yml. Leave it out for a ticket with no stream.');
  checkStream(id, cfg);
  return id;
}

// Ticket `fm`'s errors and warnings for the ready check: a stream the project doesn't list, or one whose entry in
// speck/config.yml has no name or a colour the panel doesn't have, which the board shows without it.
export function streamLint(fm, cfg) {
  const id = ticketStream(fm);
  if (!id) return { errors: [], warnings: [] };
  const problem = streamProblem(id, cfg);
  if (problem) return { errors: [problem], warnings: [] };
  const own = isMap(cfg.streams[id]) ? cfg.streams[id] : {}, colour = text(own.colour), warnings = [];
  if (!text(own.name)) warnings.push(`Stream "${id}" in speck/config.yml has no name, so the board shows its id. Add a name: line under it.`);
  if (colour && !STREAM_COLOURS.includes(colour)) warnings.push(`Stream "${id}" in speck/config.yml has the colour "${colour}", which isn't one of ${STREAM_COLOURS.join(', ')}, so the board shows it without one.`);
  return { errors: [], warnings };
}
