const bundled = import.meta.glob('../../../assets/{account,browse,products}/*', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export function asset(path: string) {
  return bundled[`../../../${path}`] ?? path;
}
