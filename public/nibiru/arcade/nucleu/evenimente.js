const canale = new Map();
export const asculta = (nume, f) => { (canale.get(nume) ?? canale.set(nume, new Set()).get(nume)).add(f); return () => canale.get(nume).delete(f); };
export function anunta(nume, date = {}) {
  for (const f of [...canale.get(nume) ?? [], ...canale.get('*') ?? []]) try { f(date, nume); } catch (e) { console.error(nume, e); }
}
