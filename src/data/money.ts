export function parseCentavos(input: string) {
  const text = input.trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ''] = text.replaceAll(',', '').split('.');
  const pesos = Number(whole);
  return pesos > 999999999 ? null : pesos * 100 + Number(fraction.padEnd(2, '0'));
}
