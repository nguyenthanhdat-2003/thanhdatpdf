const DEFAULTS = {
  number: '0016', issued: '2026-02-21', due: '2026-03-23',
  brandName: 'Windy Agency', currency: '$', logo: 'windyAgency.jpg',
  fromLines: 'Windy Agency\nFabio Romano\n40 Dong Me, Nam Tu Liem District, Hanoi City\n03000\nVietnam',
  fromContact: 'hinh99fpt@gmail.com\nhttps://t.me/skyagencyofficial',
  toLines: 'Reacheffect LTD\nWeinberg 3 St Kfar Sava 4465324\n515489573 Israel\nIsrael',
  toContact: 'fghdfghdf@hotmail.com',
  items: [{ name: 'Meta Ad Payments', desc: 'Trc20\nTNBvw45NSKJKBDhL2GHc2CGMtVtX8hpVU8', qty: 1, price: 1000, tax: '' }],
};
const KEY = 'invoice-editor-v2';
const $ = (s) => document.querySelector(s);
const form = $('#editor');

let state;
try { state = JSON.parse(localStorage.getItem(KEY)) || structuredClone(DEFAULTS); }
catch { state = structuredClone(DEFAULTS); }

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lines = (s) => esc(s).split('\n').map((l) => `<div>${l || '&nbsp;'}</div>`).join('');
const num = (v) => (Number.isFinite(+v) ? +v : 0);
const money = (v) => `${esc(state.currency)} ${num(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function totals() {
  let sub = 0, tax = 0;
  for (const it of state.items) {
    const line = num(it.qty) * num(it.price);
    sub += line; tax += line * num(it.tax) / 100;
  }
  return { sub, tax, total: sub + tax };
}

function render() {
  const t = totals();
  const rows = state.items.map((it) => {
    const line = num(it.qty) * num(it.price);
    return `<tr>
      <td><strong>${esc(it.name)}</strong><div class="desc">${lines(it.desc)}</div></td>
      <td class="r">${esc(it.qty)}</td>
      <td class="r">${money(it.price)}</td>
      <td>${num(it.tax) ? esc(it.tax) + '%' : ''}</td>
      <td class="r">${money(line * (1 + num(it.tax) / 100))}</td></tr>`;
  }).join('');

  $('#invoice').innerHTML = `
    <div class="inv-head">
      <div class="inv-brand">${state.logo ? `<img src="${esc(state.logo)}" alt="">` : ''}<span>${esc(state.brandName)}</span></div>
      <div class="inv-title"><h1>Invoice: ${esc(state.number)}</h1>
        <div>Issued on: ${esc(state.issued)}</div><div>Due by: ${esc(state.due)}</div></div>
    </div>
    <div class="inv-parties">
      <div><h3>From</h3>${lines(state.fromLines)}<div class="contact">${lines(state.fromContact)}</div></div>
      <div><h3>To</h3>${lines(state.toLines)}<div class="contact">${lines(state.toContact)}</div></div>
    </div>
    <table class="inv-table">
      <thead><tr><th>Product</th><th class="r">Quantity</th><th class="r">Unit Price</th><th>Tax</th><th class="r">Total</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="inv-summary">
      <div class="sum-head"><svg viewBox="0 0 40 30" aria-hidden="true"><path d="M2 2v26h36" fill="none" stroke="currentColor" stroke-width="2.5"/><rect x="9" y="16" width="4" height="9"/><rect x="16" y="10" width="4" height="15"/><rect x="23" y="13" width="4" height="12"/><rect x="30" y="6" width="4" height="19"/></svg>Invoice Summary</div>
      <div class="sum-row"><span>Subtotal</span><span>${money(t.sub)}</span></div>
      <div class="sum-row"><span>Tax</span><span>${money(t.tax)}</span></div>
      <div class="sum-row"><span>Total</span><span>${money(t.total)}</span></div>
    </div>
    <div class="inv-page">1 / 1</div>`;

  $('#grand').textContent = `Tổng ${money(t.total)}`;
  $('#logoThumb').src = state.logo || '';
  $('#logoThumb').hidden = !state.logo;
  document.title = `Invoice-${state.number}`; // default file name in "Save as PDF"
  fit();
}

function buildItems() {
  const box = $('#items');
  box.innerHTML = '';
  state.items.forEach((it, i) => {
    const node = $('#itemTpl').content.cloneNode(true);
    node.querySelectorAll('[data-k]').forEach((el) => { el.value = it[el.dataset.k] ?? ''; el.dataset.i = i; });
    node.querySelector('.remove').onclick = () => { state.items.splice(i, 1); buildItems(); render(); save(); };
    box.append(node);
  });
}

function fillForm() {
  for (const el of form.elements) if (el.name && el.name in state) el.value = state[el.name];
  buildItems();
}

form.addEventListener('input', (e) => {
  const el = e.target;
  if (el.name in state) state[el.name] = el.value;
  else if (el.dataset.k) state.items[el.dataset.i][el.dataset.k] = el.value;
  else return;
  render(); save();
});

$('#addItem').onclick = () => { state.items.push({ name: '', desc: '', qty: 1, price: 0, tax: '' }); buildItems(); render(); save(); };

$('#logoFile').onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => { state.logo = r.result; render(); save(); };
  r.readAsDataURL(f);
};
$('#logoRemove').onclick = () => { state.logo = ''; render(); save(); };

$('#reset').onclick = () => {
  if (!confirm('Thay toàn bộ nội dung đang sửa bằng bản gốc từ 22.pdf?')) return;
  state = structuredClone(DEFAULTS); fillForm(); render(); save();
};

// Browser "Save as PDF" — print CSS hides everything except the invoice.
$('#export').onclick = () => window.print();

// Scale the fixed A4 sheet to fit the preview column.
function fit() {
  const wrap = $('#paperWrap'), inv = $('#invoice');
  const s = Math.min(1, wrap.clientWidth / inv.offsetWidth);
  inv.style.transform = `scale(${s})`;
  wrap.style.height = `${inv.offsetHeight * s}px`;
}
addEventListener('resize', fit);

fillForm();
render();
