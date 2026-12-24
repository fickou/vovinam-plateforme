/** CSV lisible par Excel. Les cellules venant du public ne doivent pas devenir des formules. */
export const toCsv = (rows: (string | number)[][]) =>
  rows.map((row) => row.map((cell) => {
    const text = typeof cell === 'string' && /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : String(cell);
    return `"${text.replace(/"/g, '""')}"`;
  }).join(';')).join('\r\n');

export function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([`\ufeff${content}`], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
