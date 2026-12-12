export type Row = Record<string, unknown>;
export type WorkspaceValue = Row | unknown[];

export function decodeRecord(key: string, data: Row): WorkspaceValue {
  if (key === 'template') return Array.isArray(data.groups) ? data.groups : [];
  if (key.startsWith('day~')) return { states: {}, ...data };
  return data;
}

export function recordPatch(
  key: string,
  value: WorkspaceValue,
  previous: WorkspaceValue | undefined,
  removedField: () => unknown,
): Row {
  if (key === 'template') return { groups: value };
  const fields = value as Row;
  const previousFields = previous as Row | undefined;
  const patch: Row = {};

  for (const [name, next] of Object.entries(fields)) {
    const before = previousFields?.[name];
    if (JSON.stringify(before) === JSON.stringify(next)) continue;
    if (name !== 'states') {
      patch[name] = next;
      continue;
    }
    const old = (before || {}) as Row;
    const states = next as Row;
    const changes: Row = {};
    for (const id of new Set([...Object.keys(old), ...Object.keys(states)])) {
      if (old[id] !== states[id]) changes[id] = id in states ? states[id] : removedField();
    }
    if (Object.keys(changes).length) patch.states = changes;
  }
  return patch;
}
