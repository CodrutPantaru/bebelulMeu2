import type { StorageService } from './storage.service';

export type Backup = ReturnType<StorageService['exportAllDataForDrive']>;

function check(valid: unknown): asserts valid {
  if (!valid) throw new Error('INVALID_DRIVE_BACKUP');
}

function hasId(id: unknown): id is string {
  return typeof id === 'string' && id.trim().length > 0;
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function revision(row: object): number {
  const values = row as Record<string, unknown>;
  for (const key of ['updatedAt', 'lastModified', 'createdAt', 'timestamp', 'date']) {
    const value = values[key];
    const time = value instanceof Date ? value.getTime() : Date.parse(String(value ?? ''));
    if (Number.isFinite(time)) return time;
  }
  return 0;
}

// Keep local rows on ties, including records that have no modification timestamp.
// Preserve order and references for untouched data, including older local duplicates.
function merge<T extends object>(
  local: T[], incoming: T[] | undefined,
  key: (row: T) => string, include: (row: T) => boolean = () => true,
  resolve: (current: T, incoming: T) => T = (a, b) => revision(b) > revision(a) ? b : a,
): T[] {
  if (incoming === undefined) return local;
  check(Array.isArray(incoming));
  const index = new Map(local.map((row, i) => [key(row), i]));
  let result = local;
  for (const row of incoming) {
    check(record(row));
    if (!include(row)) continue;
    const id = key(row);
    check(hasId(id));
    const i = index.get(id);
    let value: T = row;
    if (i !== undefined) {
      const current = result[i];
      // Never reassign a local record to a different child on an ID collision.
      if ('childId' in row && 'childId' in current) check(current.childId === row['childId']);
      value = resolve(current, row);
      if (current === value) continue;
    }
    if (result === local) result = [...local];
    index.set(id, i ?? result.length);
    result[i ?? result.length] = value;
  }
  return result;
}

function byId(row: { id: string }): string {
  return row.id;
}

/** Build the complete change set before mutating services or writing to local storage. */
export function prepareDriveRestore(local: Backup, input: unknown, selection?: string[]): Backup {
  check(record(input) && Array.isArray(input['children']));
  const data = input as Partial<Backup>;
  const profiles = data.children!;
  check(profiles.every(child => record(child) && hasId(child.id)));
  const ids = new Set(profiles.map(child => child.id));
  const selected = new Set(selection ?? ids);
  check(ids.size === profiles.length && selected.size && [...selected].every(id => ids.has(id)));

  const children = merge(local.children, profiles, byId, child => {
    if (!selected.has(child.id)) return false;
    check(hasId(child.name) && Number.isFinite(Date.parse(child.birthDate)));
    return true;
  });
  const activeChildId = children.some(child => child.id === local.activeChildId)
    ? local.activeChildId
    : data.activeChildId && selected.has(data.activeChildId) ? data.activeChildId : children[0].id;

  function forChild(row: { childId: string }): boolean {
    check(hasId(row.childId));
    return selected.has(row.childId);
  }
  function history<T extends { id: string; childId: string }>(current: T[], rows?: T[]): T[] {
    return merge(current, rows, byId, forChild);
  }

  let vaccineDoneMap = local.vaccineDoneMap;
  if (data.vaccineDoneMap !== undefined) {
    check(record(data.vaccineDoneMap));
    for (const id of selected) {
      if (!Object.hasOwn(data.vaccineDoneMap, id)) continue;
      const rows = data.vaccineDoneMap[id];
      check(Array.isArray(rows));
      const normalized = rows.map(row =>
        typeof row === 'string' ? { vaccineId: row, dateAdministered: null } : row,
      );
      const previous = local.vaccineDoneMap[id] ?? [];
      const vaccines = merge(previous, normalized, row => row.vaccineId, undefined,
        (a, b) => !a.dateAdministered && b.dateAdministered ? b : a);
      if (vaccines !== previous) vaccineDoneMap = { ...vaccineDoneMap, [id]: vaccines };
    }
  }

  // Stock is shared. Update assignments only for selected children.
  function stock<T extends { id: string; usedBy?: string[] }>(current: T[], rows?: T[]): T[] {
    if (rows === undefined) return current;
    check(Array.isArray(rows));
    const existing = new Map(current.map(row => [row.id, row]));
    const items = rows.map(row => {
      check(record(row) && hasId(row.id));
      check(row.usedBy == null || (Array.isArray(row.usedBy) && row.usedBy.every(hasId)));
      const others = (existing.get(row.id)?.usedBy ?? []).filter(id => !selected.has(id));
      return { ...row, usedBy: [...others, ...(row.usedBy ?? []).filter(id => selected.has(id))] };
    });
    return merge<T>(current, items, byId, undefined, (a, b) => {
      if (revision(b) > revision(a)) return b;
      // The same backup can be restored one child at a time. Recover missing
      // assignments even if this lot was already restored with another child.
      const assigned = new Set(a.usedBy ?? []);
      for (const id of b.usedBy ?? []) assigned.add(id);
      return assigned.size === (a.usedBy?.length ?? 0) ? a : { ...a, usedBy: [...assigned] };
    });
  }
  if (data.diapers !== undefined) check(Array.isArray(data.diapers));
  const diapers = data.diapers?.filter(row => {
    check(record(row));
    return row.childId === 'global' || forChild(row);
  });

  const care = data.parentCare;
  if (care !== undefined) check(record(care));
  const parentCare = care ? {
    pumping: history(local.parentCare.pumping, care.pumping),
    milk: history(local.parentCare.milk, care.milk),
    episodes: history(local.parentCare.episodes, care.episodes),
    symptoms: history(local.parentCare.symptoms, care.symptoms),
    mother: merge(local.parentCare.mother, care.mother, byId),
  } : local.parentCare;
  const familyMembers = merge(local.familyMembers, data.familyMembers, byId);
  const activeCaregiverId = local.activeCaregiverId ??
    familyMembers.find(member => member.id === data.activeCaregiverId)?.id ?? null;

  return {
    ...local, children, activeChildId, vaccineDoneMap, familyMembers, activeCaregiverId, parentCare,
    measurements: history(local.measurements, data.measurements),
    medicines: merge(local.medicines, data.medicines, byId),
    treatments: history(local.treatments, data.treatments),
    treatmentDoses: history(local.treatmentDoses, data.treatmentDoses),
    diapers: stock(local.diapers, diapers),
    diaperChanges: history(local.diaperChanges, data.diaperChanges),
    foods: history(local.foods, data.foods),
    childDiversificare: merge(local.childDiversificare, data.childDiversificare, row => row.childId, forChild),
    childTeeth: merge(local.childTeeth, data.childTeeth,
      row => row.toothId ? JSON.stringify([row.childId, row.toothId]) : row.id, forChild),
    feedings: history(local.feedings, data.feedings),
    formulas: stock(local.formulas, data.formulas),
    sleeps: history(local.sleeps, data.sleeps),
    temperatures: history(local.temperatures, data.temperatures),
    developments: merge(local.developments, data.developments,
      row => row.milestoneId ? JSON.stringify([row.childId, row.milestoneId]) : row.id, forChild),
    shiftHandoffs: history(local.shiftHandoffs, data.shiftHandoffs),
    pediatricVisits: history(local.pediatricVisits, data.pediatricVisits),
  };
}
