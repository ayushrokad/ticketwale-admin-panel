export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
  metadataRows: Array<[string, string]> = []
): void {
  const sanitizeCell = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? '—' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const lines: string[] = [];
  for (const [metaKey, metaVal] of metadataRows) {
    lines.push([sanitizeCell(metaKey), sanitizeCell(metaVal)].join(','));
  }
  if (metadataRows.length > 0) lines.push('');
  lines.push(headers.map(sanitizeCell).join(','));
  for (const row of rows) {
    lines.push(row.map(sanitizeCell).join(','));
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
