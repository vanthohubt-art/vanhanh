// ĐÁNH GIÁ NHÂN VIÊN (070, 11/12/2026) — chấm tháng theo bộ phận, tổng hợp năm để khen thưởng. CHỈ CHỦ (máy chủ chặn bằng chi_chu_).
// #/danh-gia/<YYYY-MM> · #/danh-gia/nam-<YYYY> · #/danh-gia/cai-dat
// Số tự động lấy từ hợp đồng / ekip / khách tiềm năng / chấm công / hạn sửa 5 ngày (069); anh Thọ chỉ chấm 3 ô 1–5 cho mỗi người.

const BP = { sale: 'Sale online', chup: 'Thợ chụp', pts: 'Hậu kỳ PTS', stylist: 'Stylist & makeup' };
const LOP = { kq: 'Kết quả', cm: 'Chuyên môn', td: 'Thái độ & kỷ luật' };
const MAU = { 'A+': ['#DDF3E4', '#1B6B3A'], A: ['#E8F5EC', '#2E7D4F'], B: ['#FFF4D6', '#8A5A00'], C: ['#FFE6D5', '#A4471B'], D: ['#FDE2E2', '#B42318'] };
const NAM = { xuat_sac: ['Xuất sắc', '#1B6B3A'], tot: ['Tốt', '#2E7D4F'], dat: ['Đạt', '#8A5A00'], chua_dat: ['Chưa đạt', '#B42318'] };
const CHAM = { tay_nghe: 'Tay nghề', thai_do: 'Thái độ với khách & phối hợp', trach_nhiem: 'Trách nhiệm & nội quy' };
const MUC_CHAM = { 5: '5 · Xuất sắc, làm mẫu cho người khác', 4: '4 · Tốt, đúng chuẩn studio', 3: '3 · Đạt, còn sót vài lỗi nhỏ', 2: '2 · Dưới chuẩn, phải nhắc nhiều', 1: '1 · Không đạt' };
const LOAI_SK = { khen_khach: 'Khách khen', sang_kien: 'Sáng kiến', ho_tro: 'Hỗ trợ đồng đội', vi_pham: 'Vi phạm nội quy', nhac_nho: 'Nhắc nhở', khac: 'Khác' };
const idk = (k) => k.replace('+', 'p');   // 'A+' không dùng được trong id CSS
const so1 = (x) => (x == null ? '—' : Number(x).toLocaleString('vi-VN', { maximumFractionDigits: 1 }));
const nhanLoai = (l) => (l ? `<span class="nhan-loai" style="background:${MAU[l][0]};color:${MAU[l][1]};padding:2px 9px;border-radius:999px;font-weight:700">${l}</span>` : '<span class="mo nho">tạm tính</span>');
const doiThang = (t, n) => { const d = new Date(t + '-01T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const giaTri = (c, t) => {
  if (t.v == null) return '<span class="mo">—</span>';
  if (t.nguon === 'chu_cham') return `${t.v}/5`;
  if (t.don_vi === 'đ') return c.tien(t.v);
  return so1(t.v) + (t.don_vi === '%' ? '%' : t.don_vi ? ' ' + t.don_vi : '');
};
const mucTieu = (c, t) => {
  if (t.nguon === 'chu_cham') return '<span class="mo nho">5 = 120% · 4 = 100% · 3 = 80%</span>';
  if (t.muc == null) return '<span class="mo nho">—</span>';
  const f = (x) => (t.don_vi === 'đ' ? c.tien(x) : so1(x) + (t.don_vi === '%' ? '%' : ''));
  return `${t.chieu === 'thap' ? '≤ ' : ''}${f(t.muc)}${Number(t.san) ? ` <span class="mo nho">· sàn ${f(t.san)}</span>` : ''}`;
};

export async function trangDanhGia(c, p1) {
  if (p1 === 'cai-dat') return caiDat(c);
  if (/^nam-\d{4}$/.test(p1 || '')) return trangNam(c, Number(p1.slice(4)));
  const thang = /^\d{4}-\d{2}$/.test(p1 || '') ? p1 : c.homNay().slice(0, 7);
  return trangThang(c, thang);
}

const nav = (c, dang, thang) => `<div style="margin-bottom:12px">
  <a class="chip ${dang === 'thang' ? 'chon' : ''}" href="#/danh-gia/${thang}">Theo tháng</a>
  <a class="chip ${dang === 'nam' ? 'chon' : ''}" href="#/danh-gia/nam-${thang.slice(0, 4)}">Tổng hợp năm</a>
  <a class="chip ${dang === 'cai-dat' ? 'chon' : ''}" href="#/danh-gia/cai-dat">Chỉ tiêu & cách tính</a></div>`;

// ═════════ THÁNG ═════════
async function trangThang(c, thang) {
  const r = await c.kho.ham('crm_danh_gia_thang', { p_thang: thang + '-01', p_ai: c.toi });
  const qua = thang < c.homNay().slice(0, 7);
  const nhan = `tháng ${Number(thang.slice(5))}/${thang.slice(0, 4)}`;
  const nut = r.chot
    ? `<span class="mo nho">Đã chốt ${c.esc(r.chot_luc || '')}</span> <button class="nut phu nho" id="dg-mo">Mở chốt</button>`
    : qua ? '<button class="nut nho" id="dg-chot">Chốt tháng này</button>' : '';
  const bp = r.bo_phan || {};
  const thuong = Object.fromEntries((r.quy?.chia || []).map((x) => [x.id, x.goi_y]));
  const ds = [...r.nguoi].sort((a, b) => (Number(b.diem ?? -1) - Number(a.diem ?? -1)));
  const tenBp = (p) => p.bo_phan.map((e) => BP[e.bo_phan]).join(' · ') || '<span class="mo">không có việc ghi nhận</span>';
  const lopTxt = (p) => ['kq', 'cm', 'td'].map((k) => `${({ kq: 'KQ', cm: 'CM', td: 'TĐ' })[k]} ${p.lop?.[k] == null ? '—' : Math.round(100 * p.lop[k]) + '%'}`).join(' · ');
  c.trang.innerHTML = c.dauTrang('Nhân sự', 'Đánh giá nhân viên',
    `${nhan} · máy tính phần số từ app, anh chấm 3 ô cho mỗi người · hệ số mùa tháng này ${so1(r.he_so_mua)}${r.dang_chay ? ' · <b>tháng đang chạy, số còn đổi</b>' : ''}`,
    `<a class="nut phu nho" href="#/danh-gia/${doiThang(thang, -1)}">‹ Tháng trước</a> <a class="nut phu nho" href="#/danh-gia/${doiThang(thang, 1)}">Tháng sau ›</a> ${nut}`)
    + nav(c, 'thang', thang) + `
    <div class="so-lieu bon">${Object.keys(BP).map((k) => c.theSo('#/danh-gia/' + thang, 'sao', ['var(--vang-nhat)', '#8A5A00'], BP[k],
      bp[k] ? so1(bp[k].diem_tb) : '—', bp[k] ? `${bp[k].so_nguoi} người · ${so1(bp[k].khoi_luong)} ${k === 'sale' ? 'HĐ' : k === 'pts' ? 'điểm việc' : 'ca'}` : 'không ai')).join('')}</div>
    <div class="the"><h2>Bảng xếp hạng ${nhan}</h2>
      <div style="overflow-x:auto"><table class="bang"><thead><tr><th>#</th><th>Nhân viên</th><th>Bộ phận</th><th class="so">Điểm</th><th>Loại</th><th>3 lớp</th><th class="so">Đo được</th><th class="so">Thưởng gợi ý</th><th></th></tr></thead><tbody>
      ${ds.map((p, i) => `<tr><td>${i + 1}</td><td><b>${c.esc(p.ten)}</b>${Number(p.su_kien) ? ` <span class="mo nho">${Number(p.su_kien) > 0 ? '+' : ''}${so1(p.su_kien)} sự kiện</span>` : ''}</td>
        <td class="nho">${tenBp(p)}</td><td class="so"><b>${so1(p.diem)}</b></td><td>${nhanLoai(p.loai)}</td><td class="nho mo">${lopTxt(p)}</td>
        <td class="so nho" style="color:${Number(p.do_phu) < Number(r.cau_hinh.do_phu_toi_thieu) ? 'var(--do)' : 'inherit'}">${p.do_phu}%</td>
        <td class="so">${thuong[p.id] ? c.tien(thuong[p.id]) : '<span class="mo">—</span>'}</td>
        <td><a class="nut phu nho" href="#/danh-gia/${thang}" data-mo="${p.id}">${r.chot ? 'Xem' : 'Chấm'}</a></td></tr>`).join('') || '<tr><td colspan="9" class="trong">Tháng này chưa có ai có việc ghi nhận.</td></tr>'}
      </tbody></table></div>
      <div class="mo nho" style="margin-top:8px">Loại: A+ ≥ ${r.cau_hinh.loai_thang['A+']} · A ≥ ${r.cau_hinh.loai_thang.A} · B ≥ ${r.cau_hinh.loai_thang.B} · C ≥ ${r.cau_hinh.loai_thang.C} · dưới là D.
        "Tạm tính" = phần đo được chưa tới ${r.cau_hinh.do_phu_toi_thieu}% trọng số (thường do anh chưa chấm hoặc thiếu dữ liệu) — chưa xếp loại, chưa chia thưởng.</div></div>
    <div class="the"><h2>Quỹ thưởng tháng (gợi ý)</h2>
      <div>Doanh thu bán thêm ${nhan}: <b>${c.tien(r.quy.phat_sinh)}</b> × ${so1(r.quy.pt)}% = quỹ <b>${c.tien(r.quy.quy)}</b>
        · chia ${Object.entries(r.cau_hinh.quy_bo_phan).map(([k, v]) => `${BP[k]} ${v}%`).join(' · ')}.</div>
      <div class="mo nho" style="margin-top:6px">Phần chuẩn mỗi người = quỹ bộ phận ÷ số người; nhận ${Object.entries(r.cau_hinh.thuong_loai).map(([k, v]) => `${k} ${v}%`).join(' · ')} phần chuẩn.
        Phần không ai nhận (vì B/C/D) để lại quỹ thưởng Tết. Đây là số GỢI Ý — anh quyết.</div></div>
    <div id="dg-chi-tiet"></div>`;

  const ct = c.$('#dg-chi-tiet');
  c.trang.querySelectorAll('[data-mo]').forEach((a) => a.onclick = (e) => { e.preventDefault(); moNguoi(c, r, thang, ds.find((p) => String(p.id) === a.dataset.mo), ct); });
  if (c.$('#dg-chot')) c.$('#dg-chot').onclick = () => c.chay(async () => {
    const tam = ds.filter((p) => !p.loai).length;
    if (!confirm(`Chốt đánh giá ${nhan}?${tam ? `\n${tam} người còn "tạm tính" sẽ chốt luôn ở trạng thái đó.` : ''}\nSau khi chốt, số liệu về sau đổi cũng không làm lệch bảng này.`)) return;
    await c.kho.ham('crm_dg_chot', { p_thang: thang + '-01', p_ai: c.toi }); c.bao('Đã chốt ' + nhan); await trangThang(c, thang);
  });
  if (c.$('#dg-mo')) c.$('#dg-mo').onclick = () => c.chay(async () => {
    if (!confirm(`Mở chốt ${nhan} để sửa? Bảng sẽ tính lại theo số hiện tại.`)) return;
    await c.kho.ham('crm_dg_mo_chot', { p_thang: thang + '-01', p_ai: c.toi }); c.bao('Đã mở chốt'); await trangThang(c, thang);
  });
}

function moNguoi(c, r, thang, p, el) {
  const khoa = r.chot;
  const bang = (e) => `<div class="the"><h2>${BP[e.bo_phan]} <span class="mo nho">· ${so1(e.khoi_luong)} ${e.bo_phan === 'sale' ? 'HĐ' : e.bo_phan === 'pts' ? 'điểm việc' : 'ca'} · đo được ${e.do_phu}% trọng số</span>
      <span style="float:right">${so1(e.diem)} điểm</span></h2>
    <div style="overflow-x:auto"><table class="bang"><thead><tr><th>Lớp</th><th>Chỉ tiêu</th><th class="so">Thực tế</th><th>Mục tiêu</th><th class="so">Điểm / tối đa</th></tr></thead><tbody>
    ${e.chi_tieu.map((t) => `<tr><td class="nho mo">${LOP[t.lop]}</td><td>${c.esc(t.ten)}${t.n != null && t.nguon !== 'chu_cham' ? ` <span class="mo nho">(${t.n} mẫu)</span>` : ''}</td>
      <td class="so">${giaTri(c, t)}</td><td class="nho">${mucTieu(c, t)}</td>
      <td class="so">${t.diem != null ? `<b>${so1(t.diem)}</b>` : `<span class="mo nho">${c.esc(t.ly_do || '')}</span>`} <span class="mo nho">/ ${so1(t.trong_so)}</span></td></tr>`).join('')}
    </tbody></table></div></div>`;
  const cham = p.cham || {};
  el.innerHTML = `<div class="the" style="border-left:4px solid var(--nhan)"><h2>${c.esc(p.ten)} · ${so1(p.diem)} điểm ${nhanLoai(p.loai)}</h2>
      <div class="mo nho">Điểm = TB các bộ phận theo khối lượng việc${Number(p.su_kien) ? ` · sự kiện ${Number(p.su_kien) > 0 ? '+' : ''}${so1(p.su_kien)} (trần ±${so1(r.cau_hinh.tran_su_kien)})` : ''}${p.cc?.muon != null ? ` · chấm công: ${p.cc.muon} lần đi muộn, ${p.cc.quen_ra} lần quên ra ca` : ' · chưa có chấm công tháng này'}</div></div>
    <div class="hai-cot"><div>${p.bo_phan.map(bang).join('') || '<div class="the trong">Tháng này không có việc ghi nhận.</div>'}</div>
    <div><div class="the"><h2>Anh chấm (1–5)</h2>
      ${Object.entries(CHAM).map(([k, t]) => `<label>${t}<select id="dg-${k}" ${khoa ? 'disabled' : ''}><option value="">— chưa chấm —</option>
        ${[5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${Number(cham[k]) === n ? 'selected' : ''}>${MUC_CHAM[n]}</option>`).join('')}</select></label>`).join('')}
      <label>Nhận xét (nói với nhân viên khi gặp 1–1)<textarea id="dg-nx" rows="3" ${khoa ? 'disabled' : ''}>${c.esc(p.nhan_xet || '')}</textarea></label>
      <label>Kế hoạch 30 ngày — 2 việc phải sửa${['C', 'D'].includes(p.loai) ? ' <b style="color:var(--do)">(bắt buộc vì loại ' + p.loai + ')</b>' : ''}<textarea id="dg-kh" rows="2" ${khoa ? 'disabled' : ''}>${c.esc(p.ke_hoach || '')}</textarea></label>
      ${khoa ? '<div class="mo nho">Tháng đã chốt — mở chốt để sửa.</div>' : '<button class="nut" id="dg-luu">Lưu chấm</button>'}
      <div class="mo nho" style="margin-top:8px">Tay nghề chỉ tính ở bộ phận có ô tay nghề (chụp, PTS, stylist). Chấm sau khi xem ảnh/duyệt ca, đừng chấm theo cảm giác cuối tháng.</div></div>
    <div class="the"><h2>Sự kiện trong tháng</h2>
      ${(p.ds_su_kien || []).map((s) => `<div class="hang" style="gap:8px;margin-bottom:6px"><span class="nho">${c.ngayVN(s.ngay)}</span><b style="color:${Number(s.diem) >= 0 ? 'var(--xanh)' : 'var(--do)'}">${Number(s.diem) > 0 ? '+' : ''}${so1(s.diem)}</b>
        <span>${LOAI_SK[s.loai] || s.loai}: ${c.esc(s.ly_do)}</span>${khoa ? '' : `<a href="#/danh-gia/${thang}" class="mo nho" data-xoa="${s.id}" style="margin-left:auto">xoá</a>`}</div>`).join('') || '<div class="mo nho">Chưa có.</div>'}
      ${khoa ? '' : `<div class="hai" style="margin-top:8px"><label>Loại<select id="sk-loai">${Object.entries(LOAI_SK).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
        <label>Điểm (−10 … +10)<input id="sk-diem" inputmode="decimal" value="2"></label></div>
        <label>Ngày<input id="sk-ngay" type="date" value="${thang === c.homNay().slice(0, 7) ? c.homNay() : thang + '-28'}"></label>
        <label>Lý do (việc gì, ai chứng kiến)<input id="sk-ly-do" placeholder="Khách khen trên Google ca bé An 05/12"></label>
        <button class="nut phu" id="sk-them">Ghi sự kiện</button>
        <div class="mo nho" style="margin-top:6px">Lỗi đã phạt tiền theo nội quy thì ghi ở đây chỉ để trừ điểm — không phạt lần hai.</div>`}</div></div></div>`;
  el.scrollIntoView({ behavior: 'smooth' });
  if (khoa) return;
  c.$('#dg-luu').onclick = () => c.chay(async () => {
    const ch = Object.fromEntries(Object.keys(CHAM).map((k) => [k, c.$('#dg-' + k).value]).filter(([, v]) => v));
    await c.kho.ham('crm_dg_luu_cham', { p_thang: thang + '-01', p_ns: p.id, d: { cham: ch, nhan_xet: c.$('#dg-nx').value, ke_hoach: c.$('#dg-kh').value }, p_ai: c.toi });
    c.bao('Đã lưu chấm ' + p.ten); await trangThang(c, thang);
    const moLai = c.trang.querySelector(`[data-mo="${p.id}"]`); if (moLai) moLai.click();
  });
  c.$('#sk-them').onclick = () => c.chay(async () => {
    await c.kho.ham('crm_dg_them_su_kien', { d: { nhan_su_id: p.id, loai: c.$('#sk-loai').value, diem: String(c.$('#sk-diem').value).replace(',', '.'), ngay: c.$('#sk-ngay').value, ly_do: c.$('#sk-ly-do').value }, p_ai: c.toi });
    c.bao('Đã ghi sự kiện'); await trangThang(c, thang);
    const moLai = c.trang.querySelector(`[data-mo="${p.id}"]`); if (moLai) moLai.click();
  });
  el.querySelectorAll('[data-xoa]').forEach((a) => a.onclick = (e) => { e.preventDefault(); c.chay(async () => {
    if (!confirm('Xoá sự kiện này?')) return;
    await c.kho.ham('crm_dg_xoa_su_kien', { p_id: Number(a.dataset.xoa), p_ai: c.toi }); await trangThang(c, thang);
    const moLai = c.trang.querySelector(`[data-mo="${p.id}"]`); if (moLai) moLai.click();
  }); });
}

// ═════════ NĂM ═════════
async function trangNam(c, nam, quy = 0) {
  const r = await c.kho.ham('crm_danh_gia_nam', { p_nam: nam, p_quy: quy, p_ai: c.toi });
  const ds = (r.thang || []).map((t) => t.thang);
  const o = (x) => (x ? `<td class="so" style="background:${x.loai ? MAU[x.loai][0] : 'transparent'};color:${x.loai ? MAU[x.loai][1] : 'var(--mo)'};font-weight:${x.loai ? 700 : 400}" title="${x.loai || 'tạm tính'}${x.chot ? ' · đã chốt' : ''}">${so1(x.diem)}</td>` : '<td class="so mo">·</td>');
  const nhanNam = (l) => (l ? `<b style="color:${NAM[l][1]}">${NAM[l][0]}</b>` : '<span class="mo nho">chưa đủ 6 tháng</span>');
  const nangLuong = r.nguoi.filter((p) => p.nang_luong);
  c.trang.innerHTML = c.dauTrang('Nhân sự', `Tổng hợp đánh giá năm ${nam}`,
    `Tới ${r.den_thang.slice(5)}/${nam} · điểm năm = TB các tháng đã xếp loại (cần ≥ 6 tháng) · ô màu = loại tháng, ô trắng = tạm tính`,
    `<a class="nut phu nho" href="#/danh-gia/nam-${nam - 1}">‹ ${nam - 1}</a> <a class="nut phu nho" href="#/danh-gia/nam-${nam + 1}">${nam + 1} ›</a>`)
    + nav(c, 'nam', `${nam}-${String(new Date().getMonth() + 1).padStart(2, '0')}`) + `
    <div class="the"><h2>Từng người qua các tháng</h2><div style="overflow-x:auto"><table class="bang"><thead><tr><th>Nhân viên</th>
      ${ds.map((t) => `<th class="so"><a href="#/danh-gia/${t}">T${Number(t.slice(5))}</a></th>`).join('')}<th class="so">TB năm</th><th>Xếp loại năm</th><th class="so">Tháng A/A+</th><th class="so">Tháng C/D</th></tr></thead><tbody>
      ${r.nguoi.map((p) => `<tr><td><b>${c.esc(p.ten)}</b><br><span class="mo nho">${(p.bo_phan || []).map((b) => BP[b]).join(' · ')}</span></td>
        ${ds.map((t) => o(p.theo_thang?.[t])).join('')}<td class="so"><b>${so1(p.tb)}</b></td><td>${nhanNam(p.loai_nam)}</td>
        <td class="so">${p.so_a}</td><td class="so" style="color:${Number(p.so_cd) ? 'var(--do)' : 'inherit'}">${p.so_cd}</td></tr>`).join('') || `<tr><td colspan="${ds.length + 5}" class="trong">Chưa có dữ liệu.</td></tr>`}
    </tbody></table></div></div>
    <div class="hai-cot"><div><div class="the"><h2>Đề xuất nâng lương (quy chế 2024)</h2>
      <div class="mo nho">Quy chế: xét tháng 12, tối đa ${so1(r.cau_hinh.nang_luong_pt)}% nhân sự (năm nay ${r.quota_nang_luong} người), 3 tiêu chí 10 điểm. Máy quy đổi: TC1 ý thức & nội quy ← lớp Thái độ · TC2 chuyên môn ← lớp Chuyên môn · TC3 hài lòng khách ← sao khách chấm (cần ≥ 5 đánh giá).</div>
      <table class="bang" style="margin-top:8px"><thead><tr><th>Nhân viên</th><th class="so">TC1 /3</th><th class="so">TC2 /3</th><th class="so">TC3 /4</th><th class="so">Tổng /10</th><th>Đề xuất</th></tr></thead><tbody>
      ${r.nguoi.filter((p) => p.loai_nam).map((p) => { const t = [p.tc1, p.tc2, p.tc3]; const tong = t.every((x) => x != null) ? t.reduce((a, b) => a + Number(b), 0) : null;
        return `<tr><td>${c.esc(p.ten)}</td>${t.map((x) => `<td class="so">${x == null ? '<span class="mo nho">chưa đo</span>' : so1(x)}</td>`).join('')}
        <td class="so"><b>${tong == null ? '—' : so1(tong)}</b></td><td>${p.nang_luong ? '<b style="color:var(--xanh)">Xét nâng lương</b>' : '<span class="mo">—</span>'}</td></tr>`; }).join('') || '<tr><td colspan="6" class="trong">Chưa ai đủ 6 tháng có xếp loại.</td></tr>'}
      </tbody></table>
      <div class="mo nho" style="margin-top:6px">Điều kiện quy chế còn lại máy không biết: tổng > 5 và tăng ≥ 2 điểm so với lần nâng lương trước — anh đối chiếu sổ cũ.${nangLuong.length ? '' : ' Chưa có ai lọt nhóm đề xuất.'}</div></div></div>
    <div><div class="the"><h2>Chia thưởng Tết</h2>
      <label>Tổng quỹ thưởng Tết anh định chi<input id="dg-quy" inputmode="numeric" value="${quy ? Number(quy).toLocaleString('vi-VN') : ''}" placeholder="vd 30.000.000"></label>
      <button class="nut" id="dg-chia">Chia theo xếp loại</button>
      <div class="mo nho" style="margin:6px 0">Mỗi người nhận theo hệ số: ${Object.entries(r.cau_hinh.he_so_nam).map(([k, v]) => `${NAM[k][0]} ×${so1(v)}`).join(' · ')}, nhân số tháng làm ÷ 12 (người vào giữa năm nhận theo tỉ lệ).</div>
      ${quy ? `<table class="bang"><thead><tr><th>Nhân viên</th><th>Xếp loại</th><th class="so">Thưởng gợi ý</th></tr></thead><tbody>
        ${r.nguoi.filter((p) => p.loai_nam).map((p) => `<tr><td>${c.esc(p.ten)}</td><td>${nhanNam(p.loai_nam)}</td><td class="so"><b>${p.thuong_tet ? c.tien(p.thuong_tet) : '0đ'}</b></td></tr>`).join('')}
      </tbody></table>` : ''}</div></div></div>
    <div class="the"><h2>Bộ phận qua các tháng (điểm TB)</h2><div style="overflow-x:auto"><table class="bang"><thead><tr><th>Bộ phận</th>${ds.map((t) => `<th class="so">T${Number(t.slice(5))}</th>`).join('')}</tr></thead><tbody>
      ${Object.keys(BP).map((k) => `<tr><td>${BP[k]}</td>${ds.map((t) => { const x = r.bo_phan?.[t]?.[k]; return `<td class="so">${x ? so1(x.diem_tb) : '<span class="mo">·</span>'}</td>`; }).join('')}</tr>`).join('')}
      <tr><td class="mo">Quỹ thưởng tháng</td>${(r.thang || []).map((t) => `<td class="so mo nho">${Number(t.quy) ? c.trieu(t.quy) : '·'}</td>`).join('')}</tr>
    </tbody></table></div></div>
    <div class="the"><h2>Sổ sự kiện cả năm</h2>${(r.su_kien || []).map((s) => `<div class="nho" style="margin-bottom:4px">${c.ngayVN(s.ngay)} · <b>${c.esc(s.ten)}</b> · <b style="color:${Number(s.diem) >= 0 ? 'var(--xanh)' : 'var(--do)'}">${Number(s.diem) > 0 ? '+' : ''}${so1(s.diem)}</b> ${LOAI_SK[s.loai] || s.loai}: ${c.esc(s.ly_do)}</div>`).join('') || '<div class="mo nho">Chưa ghi sự kiện nào.</div>'}</div>`;
  c.$('#dg-chia').onclick = () => c.chay(async () => { await trangNam(c, nam, Number(String(c.$('#dg-quy').value).replace(/[^\d]/g, '')) || 0); });
}

// ═════════ CHỈ TIÊU & CÁCH TÍNH ═════════
async function caiDat(c) {
  const r = await c.kho.ham('crm_danh_gia_thang', { p_thang: c.homNay().slice(0, 7) + '-01', p_ai: c.toi });
  const hs = await c.kho.ham('crm_dg_he_so_pts', { p_ai: c.toi });
  const g = r.cau_hinh, ct = r.chi_tieu || [];
  const o = (id, v, w = 90) => `<input id="${id}" value="${v ?? ''}" inputmode="decimal" style="width:${w}px">`;
  c.trang.innerHTML = c.dauTrang('Nhân sự', 'Chỉ tiêu & cách tính đánh giá', 'Sửa ở đây là đổi cách chấm cho tháng chưa chốt. Tháng đã chốt giữ nguyên số cũ. Mọi lần lưu ghi nhật ký.')
    + nav(c, 'cai-dat', c.homNay().slice(0, 7)) + `
    ${Object.keys(BP).map((b) => { const ds = ct.filter((t) => t.bo_phan === b); const tong = ds.filter((t) => t.dang_dung).reduce((a, t) => a + Number(t.trong_so), 0);
      return `<div class="the"><h2>${BP[b]} <span class="mo nho">· tổng trọng số đang dùng ${so1(tong)}${tong !== 100 ? ' <b style="color:var(--do)">(nên = 100)</b>' : ''} · ${['kq', 'cm', 'td'].map((l) => `${LOP[l]} ${so1(ds.filter((t) => t.dang_dung && t.lop === l).reduce((a, t) => a + Number(t.trong_so), 0))}`).join(' · ')}</span></h2>
      <div style="overflow-x:auto"><table class="bang"><thead><tr><th>Dùng</th><th>Chỉ tiêu</th><th>Cách đo</th><th class="so">Trọng số</th><th>Mục tiêu</th><th class="so">Mục / sàn</th><th class="so">Mẫu tối thiểu</th><th></th></tr></thead><tbody>
      ${ds.map((t) => `<tr data-ma="${t.ma}"><td><input type="checkbox" class="ct-dung" style="width:auto" ${t.dang_dung ? 'checked' : ''}></td>
        <td><b>${c.esc(t.ten)}</b><br><span class="mo nho">${LOP[t.lop]} · ${t.nguon === 'chu_cham' ? 'anh chấm' : 'máy tính'}${t.chieu === 'thap' ? ' · thấp là tốt' : ''}</span></td>
        <td class="nho mo">${c.esc(t.cach_do)}</td><td class="so">${o('', t.trong_so, 60).replace('id=""', 'class="ct-ts"')}</td>
        <td>${t.nguon === 'chu_cham' ? '<span class="mo nho">thang 1–5</span>' : `<select class="ct-kieu"><option value="co_dinh" ${t.kieu_muc === 'co_dinh' ? 'selected' : ''}>Số cố định</option><option value="tb3" ${t.kieu_muc === 'tb3' ? 'selected' : ''}>TB 3 tháng trước ×</option></select>
          ${t.kieu_muc === 'tb3' ? `<input class="ct-hs" value="${t.he_so_tb3}" style="width:50px"> <label style="display:inline-flex;flex-direction:row;gap:4px"><input type="checkbox" class="ct-mua" style="width:auto" ${t.mua ? 'checked' : ''}> theo mùa</label>` : ''}`}</td>
        <td class="so">${t.nguon === 'chu_cham' || t.kieu_muc === 'tb3' ? '<span class="mo nho">—</span>' : `${o('', t.muc, 90).replace('id=""', 'class="ct-muc"')} / ${o('', t.san, 70).replace('id=""', 'class="ct-san"')}`}</td>
        <td class="so">${o('', t.n_toi_thieu, 50).replace('id=""', 'class="ct-n"')}</td><td><button class="nut phu nho ct-luu">Lưu</button></td></tr>`).join('')}
      </tbody></table></div></div>`; }).join('')}
    <div class="hai-cot"><div><div class="the"><h2>Quy định chung</h2>
      <label>Hạn sửa ảnh sau khi khách chọn (ngày)${o('cg-han', r.han_sua_ngay, 80)}</label>
      <label>Quỹ thưởng tháng = % doanh thu bán thêm${o('cg-quy', g.quy_thang_pt, 80)}</label>
      <div class="hai">${Object.keys(BP).map((k) => `<label>% quỹ cho ${BP[k]}${o('cg-bp-' + k, g.quy_bo_phan[k], 70)}</label>`).join('')}</div>
      <div class="hai">${Object.keys(g.thuong_loai).map((k) => `<label>Loại ${k} nhận % phần chuẩn${o('cg-tl-' + idk(k), g.thuong_loai[k], 70)}</label>`).join('')}</div>
      <div class="hai">${Object.keys(g.loai_thang).map((k) => `<label>Ngưỡng loại ${k}${o('cg-lt-' + idk(k), g.loai_thang[k], 70)}</label>`).join('')}</div>
      <div class="hai">${Object.keys(g.loai_nam).map((k) => `<label>Ngưỡng năm ${NAM[k][0]}${o('cg-ln-' + k, g.loai_nam[k], 70)}</label>`).join('')}</div>
      <div class="hai">${Object.keys(g.he_so_nam).map((k) => `<label>Hệ số thưởng Tết ${NAM[k][0]}${o('cg-hn-' + k, g.he_so_nam[k], 70)}</label>`).join('')}</div>
      <div class="hai">${Object.entries({ muon_duoi_15: 'Đi muộn < 15 phút', muon_15_30: 'Muộn 15–30 phút', muon_tu_30: 'Muộn từ 30 phút', quen_ra: 'Quên chấm ra' }).map(([k, t]) => `<label>${t} (trừ / lần)${o('cg-cc-' + k, g.cc_tru[k], 60)}</label>`).join('')}</div>
      <div class="hai"><label>Độ phủ tối thiểu để xếp loại (%)${o('cg-dp', g.do_phu_toi_thieu, 60)}</label><label>Trần điểm sự kiện / tháng${o('cg-sk', g.tran_su_kien, 60)}</label>
        <label>Tối đa % nhân sự nâng lương${o('cg-nl', g.nang_luong_pt, 60)}</label></div>
      <button class="nut" id="cg-luu">Lưu quy định chung</button></div></div>
    <div><div class="the"><h2>Hệ số độ khó hậu kỳ</h2><div class="mo nho">Sản lượng PTS = Σ ca hoàn thiện × hệ số (nhiều PTS cùng ca thì chia đều).</div>
      <div class="hai">${(hs || []).map((h) => `<label>${c.esc(h.ten)}${o('hs-' + h.hang_muc, h.he_so, 60)}</label>`).join('')}</div>
      <button class="nut phu" id="hs-luu">Lưu hệ số</button></div></div></div>`;
  const so = (v) => { let s = String(v ?? '').trim(); if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return s.replace(',', '.'); };   // 1.500.000 ⇒ 1500000 · 1.1 giữ nguyên
  c.trang.querySelectorAll('.ct-luu').forEach((b) => b.onclick = () => c.chay(async () => {
    const tr = b.closest('tr'), q = (s) => tr.querySelector(s);
    const d = { ma: tr.dataset.ma, dang_dung: q('.ct-dung').checked, trong_so: so(q('.ct-ts').value), n_toi_thieu: so(q('.ct-n').value) };
    if (q('.ct-kieu')) d.kieu_muc = q('.ct-kieu').value;
    if (q('.ct-hs')) d.he_so_tb3 = so(q('.ct-hs').value);
    if (q('.ct-mua')) d.mua = q('.ct-mua').checked;
    if (q('.ct-muc')) { d.muc = so(q('.ct-muc').value); d.san = so(q('.ct-san').value); }
    await c.kho.ham('crm_dg_luu_chi_tieu', { d, p_ai: c.toi }); c.bao('Đã lưu chỉ tiêu'); await caiDat(c);
  }));
  const nhom = (tien, keys) => Object.fromEntries(keys.map((k) => [k, Number(so(c.$(`#${tien}-${idk(k)}`).value))]));
  c.$('#cg-luu').onclick = () => c.chay(async () => {
    const bp = nhom('cg-bp', Object.keys(BP));
    if (Object.values(bp).reduce((a, b) => a + b, 0) !== 100) throw new Error('% quỹ của 4 bộ phận phải cộng đúng 100.');
    await c.kho.ham('crm_dg_luu_cau_hinh', { d: {
      han_sua_ngay: so(c.$('#cg-han').value), quy_thang_pt: so(c.$('#cg-quy').value), quy_bo_phan: bp,
      thuong_loai: nhom('cg-tl', Object.keys(g.thuong_loai)), loai_thang: nhom('cg-lt', Object.keys(g.loai_thang)),
      loai_nam: nhom('cg-ln', Object.keys(g.loai_nam)), he_so_nam: nhom('cg-hn', Object.keys(g.he_so_nam)),
      cc_tru: nhom('cg-cc', Object.keys(g.cc_tru)), do_phu_toi_thieu: so(c.$('#cg-dp').value), tran_su_kien: so(c.$('#cg-sk').value), nang_luong_pt: so(c.$('#cg-nl').value),
    }, p_ai: c.toi });
    c.bao('Đã lưu quy định chung'); await caiDat(c);
  });
  c.$('#hs-luu').onclick = () => c.chay(async () => {
    await c.kho.ham('crm_dg_luu_cau_hinh', { d: { he_so_pts: Object.fromEntries((hs || []).map((h) => [h.hang_muc, Number(so(c.$('#hs-' + h.hang_muc).value))])) }, p_ai: c.toi });
    c.bao('Đã lưu hệ số'); await caiDat(c);
  });
}
