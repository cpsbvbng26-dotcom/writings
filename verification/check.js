'use strict';
/* writings の検査。依存は Node.js だけ。
 * 一。README（日英）の著作の節が、works.json から組んだものと一字一句同じ。
 * 二。著作は国立国会図書館の全国書誌（電子書籍編）に載ったものだけで、識別子の形がそろっている。
 * 三。兄弟の cpsbvbng26-dotcom があれば、catalog.json の同じ作品と DOI が同じ。
 * 四。名乗り「著述家」と、言語モデルの利用の開示と、ライセンスの文がある。
 * 五。壊して確かめる：どれを崩しても落ちる。 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { build } = require(path.join(ROOT, 'build.js'));

let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  通る ' + name); } else { fail++; console.log('  落ちる ' + name + (detail ? '：' + detail : '')); }
}
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

function problems(x) {
  const bad = [];
  const out = build((f) => x.files[f]);
  for (const f of Object.keys(out)) if (out[f] !== x.files[f]) bad.push(f + ' の著作の節が works.json から組んだものと違う');
  const ws = x.data.works;
  if (!Array.isArray(ws) || ws.length === 0) bad.push('著作が無い');
  for (const w of ws || []) {
    if (!/^info:ndljp\/pid\/\d+$/.test(w.ndl || '')) bad.push('国立国会図書館の識別子の形が違う：' + w.catalogId);
    const pid = (w.ndl || '').replace('info:ndljp/pid/', '');
    if (w.ndlSearch !== 'https://ndlsearch.ndl.go.jp/books/R100000039-I' + pid) bad.push('国立国会図書館サーチの所在が識別子と合わない：' + w.catalogId);
    if (!/^10\.\d{4,9}\/\S+$/.test(w.doi || '')) bad.push('DOI の形が違う：' + w.catalogId);
    if (x.catalog) {
      const c = x.catalog.works.find((k) => k.id === w.catalogId);
      if (!c) bad.push('catalog.json に無い作品：' + w.catalogId);
      else if (c.doi !== w.doi) bad.push('catalog.json と DOI が違う：' + w.catalogId);
    }
  }
  if (!/全国書誌（電子書籍編）/.test(x.data.nationalBibliography || '')) bad.push('全国書誌（電子書籍編）を根拠にしていない');
  const ja = x.files['README.md'], en = x.files['README.en.md'];
  if (!ja.includes('\n根本卓哉は、著述家です。\n')) bad.push('README に名乗りが無い');
  if (!en.includes('\nTakuya Nemoto is a writer.\n')) bad.push('README.en に名乗りが無い');
  if (!ja.includes('ここに挙げる著作は、国立国会図書館の全国書誌（電子書籍編）に載ったものだけです。')) bad.push('README に根拠の限りが無い');
  if (!en.includes('The works listed here are only those in the Japanese National Bibliography (electronic books)')) bad.push('README.en に根拠の限りが無い');
  if (!ja.includes('言語モデルは著者ではありません。') || !en.includes('The language model is not an author.')) bad.push('言語モデルの開示が無い');
  if (!ja.includes('CC BY 4.0') || !ja.includes('MIT') || !en.includes('CC BY 4.0') || !en.includes('MIT')) bad.push('ライセンスの文が無い');
  if (!ja.includes('ORCID [0009-0000-1406-0547]') || !en.includes('ORCID [0009-0000-1406-0547]')) bad.push('同姓同名と分ける文が無い');
  return bad;
}

const files = { 'README.md': read('README.md'), 'README.en.md': read('README.en.md') };
const data = JSON.parse(read('works.json'));
const catPath = path.join(ROOT, '..', 'cpsbvbng26-dotcom', 'catalog.json');
const catalog = fs.existsSync(catPath) ? JSON.parse(fs.readFileSync(catPath, 'utf8')) : null;
const real = { files, data, catalog };

console.log('\n一〜四. 著作目録');
const now = problems(real);
ok('README（日英）の著作の節・根拠・識別子・名乗り・開示・ライセンスがそろう（' + data.works.length + ' 篇' + (catalog ? '、catalog.json と突き合わせた' : '、catalog.json は無いので突き合わせていない') + '）', now.length === 0, now.join(' / '));

console.log('\n五. 壊して確かめる');
const clone = () => JSON.parse(JSON.stringify(real));
const B = [
  ['表の一行を手で直す', (() => { const x = clone(); x.files['README.md'] = x.files['README.md'].replace('Revised version', 'Revised'); return x; })()],
  ['篇数を手で直す', (() => { const x = clone(); x.files['README.en.md'] = x.files['README.en.md'].replace('## Works (' + data.works.length + ')', '## Works (' + (data.works.length + 1) + ')'); return x; })()],
  ['全国書誌にない著作を足す', (() => { const x = clone(); x.data.works.push({ catalogId: 'x', title: 'x', edition: 'x', issued: '2026', publisher: 'x', ndl: 'ndl:none', ndlSearch: 'https://example.org/', doi: '10.1/x' }); return x; })()],
  ['DOI を取り違える', (() => { const x = clone(); x.data.works[0].doi = x.data.works[1].doi; return x; })()],
  ['名乗りを外す', (() => { const x = clone(); x.files['README.md'] = x.files['README.md'].replace('根本卓哉は、著述家です。', '根本卓哉です。'); return x; })()],
  ['言語モデルを著者にする', (() => { const x = clone(); x.files['README.en.md'] = x.files['README.en.md'].replace('The language model is not an author.', 'The language model is a co-author.'); return x; })()],
];
const missed = B.filter(([, x]) => problems(x).length === 0).map(([n]) => n);
const needCatalog = catalog ? [] : ['DOI を取り違える'];
ok('どれを崩しても落ちる（' + (B.length - missed.length) + ' / ' + B.length + '）', missed.filter((m) => !needCatalog.includes(m)).length === 0, missed.join(' / '));

console.log('\n' + '-'.repeat(40));
console.log(fail === 0 ? pass + ' 件すべて通りました。' : (pass + fail) + ' 件のうち ' + fail + ' 件が通りませんでした。');
process.exit(fail === 0 ? 0 : 1);
