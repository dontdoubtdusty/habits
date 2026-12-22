// CSV: saves a table as a spreadsheet file (opens in Excel, Google Sheets or Numbers).
// Shared by the Big apps (master: claude/kit/mobile/shared/csv.js in the GitHub root; copy whole, edit only the master).
//   CSV.text(head, rows)        the file's text: a header row, then one line per row
//   CSV.save(name, head, rows)  downloads it as <name>-YYYY-MM-DD.csv; returns how many rows it holds
(function () {
  // One cell: numbers as they are; text quoted when it holds a comma, quote or line break. Text that a spreadsheet
  // would run as a formula (starting with = + - @) gets a leading apostrophe, so a note like "=SUM" stays text.
  function cell(v) {
    if (v == null) return '';
    if (typeof v === 'number') return isFinite(v) ? String(Math.round(v * 1e6) / 1e6) : '';
    if (typeof v === 'boolean') return v ? 'yes' : 'no';
    let s = String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  // The whole file. Starts with a byte order mark so Excel reads accents and symbols correctly.
  const text = (head, rows) => '\ufeff' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
  // Today as YYYY-MM-DD on this device's clock
  const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) };
  function save(name, head, rows) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text(head, rows)], { type: 'text/csv;charset=utf-8' }));
    a.download = name + '-' + today() + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return rows.length;
  }
  window.CSV = { text, save, cell };
})();
