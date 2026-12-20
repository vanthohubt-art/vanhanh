// Ô ngày / giờ gõ kiểu Việt trên MÁY TÍNH (20/12/2026 — chị Trang "không sửa được ngày giờ trên máy tính").
// Chrome trên Windows tiếng Anh vẽ <input type=date> theo THÁNG/ngày/năm (12/20/2026) và <input type=time> có AM/PM,
// nên gõ "20/12" hay "16:00" theo thói quen thì ô không nhận. Điện thoại có bảng chọn riêng ⇒ không bị, giữ nguyên.
// Cách vá: trên máy có chuột, đổi ô sang chữ dd/mm/yyyy và hh:mm (24 giờ). Thuộc tính .value của ô VẪN trả/nhận
// dạng máy (2026-12-20, 16:00) nên mọi đoạn mã cũ đọc/ghi .value không phải sửa. Nút 📅 cạnh ô ngày mở lịch chọn như cũ.
const GOC = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
const hai = (n) => String(n).padStart(2, '0');

export function docNgay(s) {
  s = String(s || '').trim();
  if (!s) return '';
  let d, m, y;
  let k = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (k) [, y, m, d] = k;
  else if ((k = s.match(/^(\d{1,2})[/.\-\s]+(\d{1,2})(?:[/.\-\s]+(\d{2}|\d{4}))?$/))) [, d, m, y] = k;
  else if ((k = s.match(/^(\d{2})(\d{2})(\d{4}|\d{2})?$/))) [, d, m, y] = k;
  else return null;
  if (!y) y = String(new Date().getFullYear());
  if (y.length === 2) y = '20' + y;
  const iso = `${y}-${hai(m)}-${hai(d)}`;
  const t = new Date(iso + 'T12:00:00Z');
  return isNaN(t) || t.toISOString().slice(0, 10) !== iso ? null : iso;
}

export function docGio(s) {
  s = String(s || '').trim().toLowerCase();
  if (!s) return '';
  let buoi = '';
  const b = s.match(/\s*(am|pm|sáng|chiều|tối)$/);
  if (b) { buoi = b[1]; s = s.slice(0, b.index).trim(); }
  let h, p = 0, k;
  if ((k = s.match(/^(\d{1,2})\s*[:h.]\s*(\d{1,2})?$/))) { h = Number(k[1]); p = Number(k[2] || 0); }
  else if ((k = s.match(/^(\d{3,4})$/))) { h = Number(k[1].slice(0, -2)); p = Number(k[1].slice(-2)); }
  else if ((k = s.match(/^(\d{1,2})$/))) h = Number(k[1]);
  else return null;
  if ((buoi === 'pm' || buoi === 'chiều' || buoi === 'tối') && h < 12) h += 12;
  if (buoi === 'am' && h === 12) h = 0;
  return h > 23 || p > 59 ? null : `${hai(h)}:${hai(p)}`;
}

const hienNgay = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}` : v || '');
const hienGio = (v) => (/^\d{2}:\d{2}/.test(v || '') ? v.slice(0, 5) : v || '');

function doiO(el) {
  if (el.dataset.oViet) return;
  const kieu = el.type;   // 'date' | 'time'
  if (el.closest('.ngay-chon') || getComputedStyle(el).opacity === '0') return;   // ô chỉ dùng để mở lịch (trang Lịch)
  el.dataset.oViet = kieu;
  const dau = GOC.get.call(el), doc = kieu === 'date' ? docNgay : docGio, hien = kieu === 'date' ? hienNgay : hienGio;
  const chon = kieu === 'date' && el.min ? el.min : '', toi = kieu === 'date' && el.max ? el.max : '';
  el.type = 'text';
  el.inputMode = 'numeric';
  el.autocomplete = 'off';
  if (!el.placeholder) el.placeholder = kieu === 'date' ? 'dd/mm/yyyy' : 'hh:mm (vd 16:00)';
  Object.defineProperty(el, 'value', {
    configurable: true,
    get() { const v = doc(GOC.get.call(el)); return v === null ? cuoi : v; },   // gõ dở/sai ⇒ trả giá trị đúng gần nhất, không lưu rỗng đè
    set(v) { const x = doc(String(v ?? '')); cuoi = x || ''; GOC.set.call(el, hien(cuoi)); el.style.borderColor = ''; el.title = ''; },
  });
  let cuoi = dau || '';
  GOC.set.call(el, hien(cuoi));
  const soat = () => {
    const tho = GOC.get.call(el), v = doc(tho);
    if (v === null) {   // gõ sai: trả về giá trị cũ, viền đỏ 3 giây
      GOC.set.call(el, hien(cuoi));
      el.style.borderColor = 'var(--do, #d33)'; el.title = kieu === 'date' ? 'Gõ ngày dạng 20/12/2026' : 'Gõ giờ dạng 16:00';
      setTimeout(() => { el.style.borderColor = ''; }, 3000);
    } else { cuoi = v; el.style.borderColor = ''; el.title = ''; GOC.set.call(el, hien(v)); }
  };
  el.addEventListener('blur', soat);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') soat(); });
  if (kieu !== 'date') return;
  // Nút 📅: ô date ẩn nằm dưới nút, bấm thì mở lịch của trình duyệt, chọn xong đổ về ô chữ và báo change như ô cũ.
  const bo = document.createElement('span');
  bo.style.cssText = `position:relative;display:${getComputedStyle(el).display === 'inline-block' || el.style.width === 'auto' ? 'inline-block' : 'block'}`;
  el.parentNode.insertBefore(bo, el);
  bo.appendChild(el);
  el.style.paddingRight = '38px';
  const an = document.createElement('input');
  an.type = 'date'; an.tabIndex = -1; an.setAttribute('aria-hidden', 'true');
  if (chon) an.min = chon; if (toi) an.max = toi;
  an.style.cssText = 'position:absolute;right:4px;top:50%;transform:translateY(-50%);width:30px;height:30px;opacity:0;padding:0;border:0;pointer-events:none';
  const nut = document.createElement('button');
  nut.type = 'button'; nut.textContent = '📅'; nut.title = 'Chọn trên lịch'; nut.tabIndex = -1;
  nut.style.cssText = 'position:absolute;right:4px;top:50%;transform:translateY(-50%);width:30px;height:30px;border:0;background:transparent;cursor:pointer;padding:0;font-size:16px;line-height:1';
  nut.onclick = (e) => {
    e.preventDefault(); e.stopPropagation();
    GOC.set.call(an, el.value || '');
    try { an.showPicker(); } catch { an.style.pointerEvents = 'auto'; an.focus(); an.click(); }
  };
  an.onchange = () => {
    el.value = GOC.get.call(an);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  bo.append(an, nut);
}

function quet(goc) {
  goc.querySelectorAll?.('input[type=date],input[type=time]').forEach(doiO);
}

export function batOViet() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;   // điện thoại/máy tính bảng: giữ bảng chọn gốc
  quet(document);
  new MutationObserver((ds) => ds.forEach((d) => d.addedNodes.forEach((n) => n.nodeType === 1 && (n.matches?.('input[type=date],input[type=time]') ? doiO(n) : quet(n)))))
    .observe(document.body, { childList: true, subtree: true });
}
