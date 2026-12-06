const budgetPattern = /(under|below|less than|up to|at most|within|max(?:imum)?|over|above)\s+(?:₱\s*|php\s*)?(\d+(?:,\d{3})*(?:\.\d{1,2})?)/gi;
const capacityPattern = /\b(\d+(?:\.\d+)?)\s*(?:lit(?:er|re)s?|l)\b/gi;
const dimensionsPattern = /\b(\d+)\s*[×x]\s*(\d+)\s*cm\b/gi;
const stopWords = new Set('a an and are available browse buy can essentials find for i in is looking local me need near please show some the to want with'.split(' '));

export function searchTerms(input: string) {
  return (input.toLowerCase().match(/[a-z0-9]+/g) ?? []).map((word) =>
    word.length > 3 && word.endsWith('s') && !stopWords.has(word) ? word.slice(0, -1) : word,
  );
}

export function parseCentavos(input: string) {
  const text = input.trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ''] = text.replaceAll(',', '').split('.');
  const pesos = Number(whole);
  return pesos > 999999999 ? null : pesos * 100 + Number(fraction.padEnd(2, '0'));
}

export function parseQuery(query: string) {
  const [budget] = query.toLowerCase().matchAll(budgetPattern);
  const [capacity] = query.matchAll(capacityPattern);
  const [dimensions] = query.matchAll(dimensionsPattern);
  const terms = searchTerms(query.replaceAll(budgetPattern, '').replaceAll(capacityPattern, '')
    .replaceAll(dimensionsPattern, '')).filter((word) => !stopWords.has(word));

  return {
    terms,
    accepts(price: number | null, description: string) {
      if (!terms.length && !budget && !capacity && !dimensions) return false;
      if (budget) {
        const amount = parseCentavos(budget[2]);
        if (amount === null || price === null) return false;
        if (['over', 'above'].includes(budget[1])) {
          if (price <= amount) return false;
        } else if (['up to', 'at most', 'within', 'max', 'maximum'].includes(budget[1])) {
          if (price > amount) return false;
        } else if (price >= amount) return false;
      }
      if (capacity && ![...description.matchAll(capacityPattern)].some(([, value]) => +value === +capacity[1])) return false;
      return !dimensions || [...description.matchAll(dimensionsPattern)].some(([, width, height]) =>
        (width === dimensions[1] && height === dimensions[2]) ||
        (height === dimensions[1] && width === dimensions[2]),
      );
    },
  };
}
