// Replaces the preview records that came from IncorpX with those in data/official-listed.json.
//   node scripts/use-official.js [--write]        Without --write it only reports.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { decode, STATES } from '../public/js/cin.js';
import { isoDate } from './import-register.js';

export const OFFICIAL = 'MCA master data';
const blank = s => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return !t || /^(na|n\/a|null|not available|-)$/i.test(t) ? null : t; };
const money = s => { const n = Math.round(Number(blank(s) ?? NaN)); return n > 0 && n < 1e14 ? n : null; };
const OLD = { orissa: 'Odisha', pondicherry: 'Puducherry', chattisgarh: 'Chhattisgarh', uttaranchal: 'Uttarakhand' };
const stateOf = (s, id) => { const t = blank(s)?.toLowerCase().replace(/&/g, 'and'); return OLD[t] ?? Object.values(STATES).find(v => v.toLowerCase() === t) ?? decode(id)?.parts.find(p => p.label === 'State')?.means.replace(/ \(.*/, '') ?? null; };
function officeOf(s) {
  const t = blank(s)?.replace(/-India$/i, '').replace(/,?\s*0{6}$/, '').replace(/\s*,(?:\s*,)*\s*/g, ', ').replace(/^[ ,.-]+|[ ,-]+$/g, '');
  return t && t.length >= 12 && !/@|(?<!\d)[6-9]\d{9}(?!\d)/.test(t) ? t : null;
}

export function toRecord(row, seen) {
  const id = String(row.CIN).trim().toUpperCase(), d = decode(id), name = blank(row.CompanyName)?.toUpperCase();
  if (!d || d.wrong.length || !name) return null;
  const how = /limited by (shares|guarantee)/i.exec(row.CompanyCategory ?? '')?.[1].toLowerCase(), cls = blank(row.CompanyClass), authorised = money(row.AuthorizedCapital), paidUp = money(row.PaidupCapital), born = isoDate(row.CompanyRegistrationdate_date);
  const r = {
    id, kind: 'Company', name, status: blank(row.CompanyStatus), type: cls && `${cls[0].toUpperCase()}${cls.slice(1).toLowerCase()} company${how ? ` limited by ${how}` : ''}`, category: blank(row.CompanySubCategory),
    incorporated: born && born <= seen && born >= '1850' ? born : null, listed: /^listed$/i.test(blank(row.Listingstatus) ?? '') ? true : /^unlisted$/i.test(blank(row.Listingstatus) ?? '') ? false : null,
    registrar: blank(row.CompanyROCcode)?.replace(/^ROC[\s-]*/i, 'Registrar of Companies, ') ?? null, state: stateOf(row.CompanyStateCode, id), office: officeOf(row.Registered_Office_Address), activity: blank(row.CompanyIndustrialClassification),
    authorised, paidUp, source: OFFICIAL, seen,
  };
  return Object.fromEntries(Object.entries(r).filter(([, v]) => v != null));
}

/** New list of records, with every IncorpX one replaced by its official record or left out. */
export function replace(records, rows, seen) {
  const official = rows.map(r => toRecord(r, seen)).filter(Boolean), byId = new Map(official.map(r => [r.id, r])), byTail = new Map(official.map(r => [r.id.slice(6), r]));
  const held = new Set(records.filter(r => r.source !== 'IncorpX').map(r => r.id)), out = [], report = { replaced: 0, newNumber: [], missing: [], names: [] };
  for (const r of records) {
    if (r.source !== 'IncorpX') { out.push(r); continue; }
    const now = byId.get(r.id) ?? byTail.get(r.id.slice(6));
    if (!now || held.has(now.id)) { report.missing.push([r.id, r.name]); continue; }
    if (now.id !== r.id) report.newNumber.push([r.id, now.id, now.name]);
    if (now.name !== r.name) report.names.push([r.name, now.name]);
    held.add(now.id); report.replaced++; out.push(now);
  }
  return { records: out, report };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data'), file = process.argv.find(a => a.endsWith('.json')) ?? path.join(dir, 'official-listed.json');
  const got = JSON.parse(readFileSync(file, 'utf8')), sample = JSON.parse(readFileSync(path.join(dir, 'sample.json'), 'utf8')), { records, report } = replace(sample.records, got.rows, got.readOn);
  console.log(JSON.stringify({ official: got.rows.length, updated: got.updated, replaced: report.replaced, missing: report.missing.length, newNumber: report.newNumber.length, renamed: report.names.length, total: records.length }));
  for (const k of ['missing', 'newNumber', 'names']) console.log(k, JSON.stringify(report[k].slice(0, 40)));
  if (process.argv.includes('--write')) {
    const { records: _, ...head } = sample, out = path.join(dir, 'sample.json');
    writeFileSync(out + '.tmp', JSON.stringify({ ...head, asOf: got.readOn }, null, 1).slice(0, -2) + ',\n "records": [\n  ' + records.map(r => JSON.stringify(r)).join(',\n  ') + '\n ]\n}\n'); renameSync(out + '.tmp', out); console.log('Written.');
  }
}
