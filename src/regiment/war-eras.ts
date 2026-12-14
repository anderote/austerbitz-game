// Periods are keyed by posting, so adding a campaign needn't change
// the periods of earlier campaigns or the numbers in a saved journal.
export const eras = [
  {
    key: 'republic',
    label: 'Early Republic',
    short: 'Republic',
    dates: '1792–1801',
    sign: 'flag',
    roman: 'I',
    from: 'north',
  },
  {
    key: 'empire',
    label: 'Empire',
    short: 'Empire',
    dates: '1805–11',
    sign: 'shako',
    roman: 'II',
    from: 'danube',
  },
  {
    key: 'late',
    label: 'Late Empire',
    short: 'Late Empire',
    dates: '1812–14',
    sign: 'wagon',
    roman: 'III',
    from: 'castile',
  },
  {
    key: 'hundred',
    label: 'Hundred Days',
    short: '100 Days',
    dates: '1815',
    sign: 'award',
    roman: 'IV',
    from: 'belgium',
  },
] as const;

type Posting = { key: string; index: number; fields: { id: number }[] };
export function volumes<T extends Posting>(list: T[]) {
  return eras.map((era, i) => {
    const start = list.findIndex((c) => c.key === era.from);
    const end = i + 1 === eras.length ? list.length : list.findIndex((c) => c.key === eras[i + 1].from);
    const campaigns = list.slice(start, end);
    const first = campaigns[0].fields[0].id + 1;
    const last = campaigns.at(-1)!.fields.at(-1)!.id + 1;
    return { ...era, campaigns, first, last };
  });
}
export function currentVolume<T extends Posting>(list: T[], day: number) {
  const groups = volumes(list);
  return groups.find((v) => day >= v.first && day <= v.last) ?? groups.at(-1)!;
}
