// Nhắc lịch trước 30 phút (04/12/2026) — Web Push: mỗi máy bấm "Bật nhắc lịch" một lần, máy chủ Supabase
// (edge function nhac-lich, pg_cron 5 phút/lần) bắn thông báo kể cả khi không mở app.
// iPhone: chỉ nhận được khi app đã "Thêm vào Màn hình chính" (iOS 16.4+) và mở từ biểu tượng đó.
import * as kho from './kho.js?v=20261206b';
import { SUPABASE_URL } from './cau-hinh.js';

const HAM = SUPABASE_URL + '/functions/v1/nhac-lich';
const laIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const daCai = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

function khoaSangByte(b64) {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}
const goiHam = (than) => fetch(HAM, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(than) }).then((r) => r.json());

// 'khong_ho_tro' · 'can_cai' (iPhone chưa thêm ra màn hình chính) · 'bi_chan' · 'tat' · 'bat'
export async function trangThai() {
  if (!kho.THAT) return 'khong_ho_tro';
  if (laIphone() && !daCai()) return 'can_cai';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'khong_ho_tro';
  if (Notification.permission === 'denied') return 'bi_chan';
  const reg = await navigator.serviceWorker.getRegistration();
  return reg && (await reg.pushManager.getSubscription()) ? 'bat' : 'tat';
}

export async function bat(toi) {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Máy chưa cho phép thông báo — vào cài đặt trình duyệt cho phép rồi bấm lại.');
  const reg = await navigator.serviceWorker.ready;
  let khoa = await kho.ham('crm_khoa_nhac', {});
  if (!khoa) khoa = (await goiHam({ khoa: true })).cong_khai;
  if (!khoa) throw new Error('Máy chủ nhắc lịch chưa sẵn sàng.');
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: khoaSangByte(khoa) }));
  const thietBi = (laIphone() ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'Máy tính') + ' · ' + (toi || '');
  await kho.ham('crm_dang_ky_nhac', { p_sub: sub.toJSON(), p_thiet_bi: thietBi, p_ai: toi });
  goiHam({ thu: sub.endpoint }).catch(() => {});   // thông báo thử để biết máy nhận được
}

export async function tat(toi) {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg && (await reg.pushManager.getSubscription());
  if (!sub) return;
  await kho.ham('crm_huy_nhac', { p_endpoint: sub.endpoint, p_ai: toi }).catch(() => {});
  await sub.unsubscribe();
}

// Nút đặt trên trang Lịch. veLai() gọi lại sau mỗi lần bấm.
export async function nut(el, c) {
  const tt = await trangThai();
  const nhan = { bat: '🔔 Nhắc lịch: đang bật', tat: '🔕 Bật nhắc lịch 30 phút', bi_chan: '🔕 Thông báo bị chặn', can_cai: '🔕 Bật nhắc lịch 30 phút', khong_ho_tro: '' }[tt];
  if (!nhan) { el.innerHTML = ''; return; }
  el.innerHTML = `<button class="nut ${tt === 'bat' ? 'phu' : ''} nho" id="nhac-nut">${nhan}</button>`;
  el.querySelector('#nhac-nut').onclick = () => c.chay(async () => {
    if (tt === 'can_cai') { c.bao('iPhone: bấm nút Chia sẻ ⬆ → "Thêm vào MH chính", mở app từ biểu tượng đó rồi bấm lại nút này.'); return; }
    if (tt === 'bi_chan') { c.bao('Thông báo đang bị chặn: vào Cài đặt trình duyệt → Thông báo → cho phép vanhanh.homestudio247.com.'); return; }
    if (tt === 'bat') { if (confirm('Tắt nhắc lịch trên máy này?')) { await tat(c.toi); c.bao('Đã tắt nhắc lịch trên máy này'); } }
    else { await bat(c.toi); c.bao('Đã bật — sẽ có một thông báo thử ngay bây giờ'); }
    nut(el, c);
  });
}
