'use strict';
/* works.json から、README.md と README.en.md の著作の節を作る。節は印のあいだだけを書き換える。 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'works.json'), 'utf8'));
const n = data.works.length;

function rows(lang) {
  return data.works.map((w) => {
    const ndl = '[' + w.ndl.replace('info:ndljp/pid/', 'pid ') + '](' + w.ndlSearch + ')';
    const doi = '[' + w.doi + '](https://doi.org/' + w.doi + ')';
    return '| ' + w.title.replace(/\|/g, '\\|') + ' | ' + w.edition + ' | ' + w.issued + ' | ' + ndl + ' | ' + doi + ' |';
  }).join('\n');
}

function section(lang) {
  if (lang === 'ja') {
    return [
      '## 著作（' + n + ' 篇）',
      '',
      data.readAt + ' に、国立国会図書館サーチで著者名「Takuya Nemoto」を引きました。',
      '電子書籍・電子雑誌として載っている、この根本卓哉の記録は ' + n + ' 件でした。',
      'どれも、' + data.nationalBibliography + 'に収録されています。',
      '',
      '| 題 | 版 | 刊行 | 国立国会図書館 | DOI |',
      '| --- | --- | --- | --- | --- |',
      rows('ja'),
    ].join('\n');
  }
  return [
    '## Works (' + n + ')',
    '',
    'On ' + data.readAt + ', NDL Search was queried for the author name "Takuya Nemoto".',
    'It holds ' + n + ' records of this Takuya Nemoto as electronic books.',
    'All are in the Japanese National Bibliography (electronic books), in the release of 2026-11-24.',
    '',
    '| Title | Edition | Issued | National Diet Library | DOI |',
    '| --- | --- | --- | --- | --- |',
    rows('en'),
  ].join('\n');
}

function render(text, begin, end, body) {
  const i = text.indexOf(begin);
  const j = text.indexOf(end);
  if (i < 0 || j < i) throw new Error('marker missing: ' + begin);
  return text.slice(0, i + begin.length) + '\n' + body + '\n' + text.slice(j);
}

const FILES = [
  ['README.md', '<!-- 著作:ここから -->', '<!-- 著作:ここまで -->', 'ja'],
  ['README.en.md', '<!-- works:begin -->', '<!-- works:end -->', 'en'],
];

function build(read) {
  const out = {};
  for (const [f, b, e, lang] of FILES) out[f] = render(read(f), b, e, section(lang));
  return out;
}

module.exports = { build, FILES, data };

if (require.main === module) {
  const out = build((f) => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  for (const f of Object.keys(out)) fs.writeFileSync(path.join(ROOT, f), out[f]);
  console.log('README.md と README.en.md の著作の節を、' + n + ' 篇で作りました。');
}
