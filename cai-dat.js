// Trang CÀI ĐẶT (06/12/2026, 064-cai-dat.sql) — anh Thọ tự sửa danh mục, không cần trợ lý:
// nhân sự · gói & giá · tỉ lệ hoa hồng · giá in & phụ thu · việc làm ngoài app (tài khoản đăng nhập, sao lưu).
// Chỉ chủ: máy chủ chặn ở mọi hàm (chi_chu_), menu chỉ hiện cho chủ. Mọi lần lưu ghi nhật ký (ai, lúc nào, cũ → mới).

const VAI = { chu: 'Chủ', sale_online: 'Sale online', sale_offline: 'Sale tại studio', chup: 'Chụp', pts: 'PTS', stylist: 'Stylist', makeup: 'Makeup' };
const VAI_HH = { sale_online: 'Sale online · % giá gói', sale_offline: 'Sale tại studio · % phát sinh', chup: 'Chụp · % tổng hoá đơn', pts: 'PTS · % tổng hoá đơn', stylist: 'Stylist · % tổng hoá đơn', gioi_thieu: 'Giới thiệu khách · % giá gói' };
const TEN_VAI = { ...VAI, gioi_thieu: 'Giới thiệu khách' };   // vai trong ekip ca, không phải vai nhân sự
const TAB = [['nhan-su', 'Nhân sự'], ['goi', 'Gói & giá'], ['hoa-hong', 'Hoa hồng'], ['gia-in', 'Giá in & phụ thu'], ['ngoai-app', 'Việc ngoài app']];
const so = (v) => String(v ?? '').replace(/[^\d]/g, '');   // "1.299.000" ⇒ "1299000"
const dong = (v) => (v == null || v === '' ? '' : Number(v).toLocaleString('vi-VN'));
const pt = (v) => (Number(v) * 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const hop = (id, nhan, co) => `<label style="flex-direction:row;display:flex;gap:8px;align-items:center"><input id="${id}" type="checkbox" style="width:auto" ${co ? 'checked' : ''}> ${nhan}</label>`;

export async function trangCaiDat(c, tab) {
  tab = TAB.some(([k]) => k === tab) ? tab : 'nhan-su';
  const d = await c.kho.ham('crm_cai_dat', { p_ai: c.toi });
  const nav = `<div style="margin-bottom:12px">${TAB.map(([k, t]) => `<a class="chip ${k === tab ? 'chon' : ''}" href="#/cai-dat/${k}">${t}</a>`).join('')}</div>`;
  const lai = async () => { await c.lamMoiDM(); await trangCaiDat(c, tab); };
  const than = { 'nhan-su': nhanSu, goi: goi, 'hoa-hong': hoaHong, 'gia-in': giaIn, 'ngoai-app': ngoaiApp }[tab];
  c.trang.innerHTML = c.dauTrang('Quản trị', 'Cài đặt', 'Sửa danh mục của CRM. Chỉ anh Thọ thấy trang này; mọi lần lưu đều ghi nhật ký.') + nav + '<div id="cd-than"></div>';
  than(c, d, c.$('#cd-than'), lai);
}

// ═════════ NHÂN SỰ ═════════
function nhanSu(c, d, el, lai) {
  const ve = (n) => {
    const moi = !n.id;
    el.innerHTML = `<div class="hai-cot"><div><div class="the" id="ns-form"><h2>${moi ? 'Thêm nhân viên' : 'Sửa: ' + c.esc(n.ten)}</h2>
      <div class="hai"><label>Mã (viết liền, không dấu)<input id="ns-ma" value="${c.esc(n.ma || '')}" ${moi ? '' : 'disabled'} placeholder="LINH"></label>
        <label>Tên hiển thị<input id="ns-ten" value="${c.esc(n.ten || '')}"></label></div>
      <label>Email đăng nhập app<input id="ns-email" type="email" value="${c.esc(n.email || '')}" placeholder="ten@homestudio247.com"></label>
      <div class="mo nho" style="margin:4px 0 8px">Email phải trùng tài khoản đã tạo trong Supabase (xem tab "Việc ngoài app").</div>
      <div class="mo nho">Vai (bấm để bật/tắt)</div>
      <div id="ns-vai" style="margin:6px 0">${Object.entries(VAI).map(([k, t]) => `<span class="chip ${n.vai?.includes(k) ? 'chon' : ''}" data-vai="${k}">${t}</span>`).join('')}</div>
      <div class="hai"><label>Lương cứng / tháng<input id="ns-lc" inputmode="numeric" value="${dong(n.luong_cung)}"></label>
        <label>Tăng ca trong giờ (đ/giờ)<input id="ns-tct" inputmode="numeric" value="${dong(n.don_gia_tc_trong)}"></label>
        <label>Tăng ca ngoài giờ (đ/giờ)<input id="ns-tcn" inputmode="numeric" value="${dong(n.don_gia_tc_ngoai)}"></label>
        <label>Makeup người lớn (đ/lượt)<input id="ns-ml" inputmode="numeric" value="${dong(n.gia_make_lon)}"></label>
        <label>Makeup trẻ em (đ/lượt)<input id="ns-mb" inputmode="numeric" value="${dong(n.gia_make_be)}"></label></div>
      <div style="margin-top:8px;display:grid;gap:6px">
        ${hop('ns-dl', 'Đang làm (bỏ tick = nghỉ việc, ẩn khỏi danh sách chọn)', n.dang_lam ?? true)}
        ${hop('ns-hh', 'Nhận hoa hồng', n.nhan_hoa_hong ?? true)}
        ${hop('ns-bl', 'Có dòng trong bảng lương', n.co_bang_luong ?? true)}
        ${hop('ns-kcc', 'Không cần chấm công', n.khong_cham_cong ?? false)}</div>
      <div class="hang-nut" style="margin-top:10px"><button class="nut" id="ns-luu">${moi ? 'Thêm nhân viên' : 'Lưu'}</button>${moi ? '' : ' <button class="nut phu" id="ns-huy">Thêm người mới</button>'}</div></div></div>
      <div><div class="the cuon-ngang"><h2>Danh sách (${d.nhan_su.length})</h2><table>
        <tr><th>Tên</th><th>Vai</th><th class="so">Lương cứng</th><th>Đăng nhập</th></tr>
        ${d.nhan_su.map((x) => `<tr style="${x.dang_lam ? '' : 'opacity:.5'}"><td><a href="#" data-ns="${x.id}"><b>${c.esc(x.ten)}</b></a> <span class="mo nho">${x.ma}</span>${x.dang_lam ? '' : ' <span class="nhan">nghỉ</span>'}</td>
          <td class="nho">${(x.vai || []).map((v) => VAI[v] || v).join(', ')}</td><td class="so">${dong(x.luong_cung)}</td><td class="nho">${x.email ? c.esc(x.email) : '<span class="mo">chưa gắn</span>'}</td></tr>`).join('')}
      </table></div></div></div>`;
    el.querySelectorAll('#ns-vai [data-vai]').forEach((s) => (s.onclick = () => s.classList.toggle('chon')));
    el.querySelectorAll('[data-ns]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); ve(d.nhan_su.find((x) => x.id === Number(a.dataset.ns))); window.scrollTo(0, 0); }));
    if (c.$('#ns-huy')) c.$('#ns-huy').onclick = () => ve({});
    c.$('#ns-luu').onclick = () => c.chay(async () => {
      const x = { id: n.id || null, ma: moi ? c.$('#ns-ma').value : n.ma, ten: c.$('#ns-ten').value, email: c.$('#ns-email').value,
        vai: [...el.querySelectorAll('#ns-vai .chon')].map((s) => s.dataset.vai),
        luong_cung: so(c.$('#ns-lc').value), don_gia_tc_trong: so(c.$('#ns-tct').value), don_gia_tc_ngoai: so(c.$('#ns-tcn').value),
        gia_make_lon: so(c.$('#ns-ml').value), gia_make_be: so(c.$('#ns-mb').value),
        dang_lam: c.$('#ns-dl').checked, nhan_hoa_hong: c.$('#ns-hh').checked, co_bang_luong: c.$('#ns-bl').checked, khong_cham_cong: c.$('#ns-kcc').checked };
      await c.kho.ham('crm_luu_nhan_su', { d: x, p_ai: c.toi }); c.bao(moi ? 'Đã thêm ' + x.ten : 'Đã lưu ' + x.ten); await lai();
    });
  };
  ve({});
}

// ═════════ GÓI & GIÁ ═════════
function goi(c, d, el, lai) {
  const tenHm = Object.fromEntries(d.hang_muc.map((h) => [h.ma, h.ten]));
  const ve = (g, loc) => {
    const moi = !g.ma;
    const ds = d.goi.filter((x) => !loc || x.hang_muc === loc);
    el.innerHTML = `<div class="hai-cot"><div><div class="the"><h2>${moi ? 'Thêm gói' : 'Sửa gói: ' + c.esc(g.ten)}</h2>
      <div class="hai"><label>Mã gói (viết liền, không dấu)<input id="g-ma" value="${c.esc(g.ma || '')}" ${moi ? '' : 'disabled'} placeholder="BABY3"></label>
        <label>Hạng mục<select id="g-hm">${d.hang_muc.map((h) => `<option value="${h.ma}" ${h.ma === (g.hang_muc || loc) ? 'selected' : ''}>${c.esc(h.ten)}</option>`).join('')}</select></label></div>
      <label>Tên gói (khách thấy trên hợp đồng)<input id="g-ten" value="${c.esc(g.ten || '')}"></label>
      <div class="hai"><label>Giá niêm yết<input id="g-ny" inputmode="numeric" value="${dong(g.gia_niem_yet)}" placeholder="để trống = bằng giá bán"></label>
        <label>Giá bán<input id="g-gb" inputmode="numeric" value="${dong(g.gia_ban)}"></label>
        <label>Số ảnh sửa<input id="g-sa" inputmode="numeric" value="${g.so_anh_sua ?? ''}"></label>
        <label>Bối cảnh<input id="g-bc" value="${c.esc(g.so_boi_canh || '')}" placeholder="vd 2 bối cảnh"></label>
        <label>Ảnh in tặng — cỡ<input id="g-qco" value="${c.esc(g.qua_in_co || '')}" placeholder="vd 30x45"></label>
        <label>Ảnh in tặng — chất liệu<input id="g-qcl" value="${c.esc(g.qua_in_cl || '')}" placeholder="vd Gỗ"></label></div>
      <label>Quà khi check-in<input id="g-ci" value="${c.esc(g.qua_checkin || '')}" placeholder="vd 15x21 Gỗ"></label>
      <label>Gói gồm (mỗi ý một câu, kết bằng dấu chấm — in lên hợp đồng)<textarea id="g-nd" rows="4">${c.esc(g.noi_dung || '')}</textarea></label>
      <div style="margin-top:8px">${hop('g-db', 'Đang bán (bỏ tick = ngừng bán; hợp đồng cũ vẫn giữ gói)', g.dang_ban ?? true)}</div>
      <div class="hang-nut" style="margin-top:10px"><button class="nut" id="g-luu">${moi ? 'Thêm gói' : 'Lưu'}</button>${moi ? '' : ' <button class="nut phu" id="g-moi">Thêm gói mới</button> <button class="nut phu" id="g-chep">Chép thành gói mới</button>'}</div></div></div>
      <div><div class="the cuon-ngang"><h2>Gói (${ds.length})</h2>
        <div style="margin-bottom:8px"><span class="chip ${!loc ? 'chon' : ''}" data-loc="">Tất cả</span>${d.hang_muc.map((h) => `<span class="chip ${loc === h.ma ? 'chon' : ''}" data-loc="${h.ma}">${c.esc(h.ten)}</span>`).join('')}</div>
        <table><tr><th>Gói</th><th>Hạng mục</th><th class="so">Giá bán</th></tr>
        ${ds.map((x) => `<tr style="${x.dang_ban ? '' : 'opacity:.5'}"><td><a href="#" data-g="${x.ma}"><b>${c.esc(x.ten)}</b></a> <span class="mo nho">${x.ma}</span>${x.dang_ban ? '' : ' <span class="nhan">ngừng</span>'}</td>
          <td class="nho">${c.esc(tenHm[x.hang_muc] || x.hang_muc)}</td><td class="so">${dong(x.gia_ban)}${Number(x.gia_niem_yet) > Number(x.gia_ban) ? `<div class="mo nho"><s>${dong(x.gia_niem_yet)}</s></div>` : ''}</td></tr>`).join('')}
        </table></div></div></div>`;
    el.querySelectorAll('[data-loc]').forEach((s) => (s.onclick = () => ve(g, s.dataset.loc)));
    el.querySelectorAll('[data-g]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); ve(d.goi.find((x) => x.ma === a.dataset.g), loc); window.scrollTo(0, 0); }));
    if (c.$('#g-moi')) c.$('#g-moi').onclick = () => ve({}, loc);
    if (c.$('#g-chep')) c.$('#g-chep').onclick = () => { ve({ ...g, ma: '', ten: g.ten + ' (bản mới)' }, loc); c.bao('Đã chép — đặt mã và tên mới rồi bấm Thêm gói'); };
    c.$('#g-luu').onclick = () => c.chay(async () => {
      const x = { moi, ma: moi ? c.$('#g-ma').value : g.ma, ten: c.$('#g-ten').value, hang_muc: c.$('#g-hm').value,
        gia_niem_yet: so(c.$('#g-ny').value), gia_ban: so(c.$('#g-gb').value), so_anh_sua: so(c.$('#g-sa').value), so_boi_canh: c.$('#g-bc').value,
        qua_in_co: c.$('#g-qco').value, qua_in_cl: c.$('#g-qcl').value, qua_checkin: c.$('#g-ci').value, noi_dung: c.$('#g-nd').value, dang_ban: c.$('#g-db').checked };
      if (!moi && Number(x.gia_ban) !== Number(g.gia_ban) && !confirm(`Đổi giá ${g.ten}: ${dong(g.gia_ban)} → ${dong(x.gia_ban)}?\nHợp đồng đã lên giữ nguyên giá cũ; chỉ hợp đồng mới dùng giá này.\nNhớ sửa cả bảng giá trên website homestudio247.com.`)) return;
      await c.kho.ham('crm_luu_goi', { d: x, p_ai: c.toi }); c.bao(moi ? 'Đã thêm gói' : 'Đã lưu gói'); await lai();
    });
  };
  ve({}, '');
}

// ═════════ HOA HỒNG ═════════
function hoaHong(c, d, el, lai) {
  const dangLam = d.nhan_su.filter((n) => n.dang_lam);
  el.innerHTML = `<div class="hai-cot"><div><div class="the"><h2>Tỉ lệ chung theo vai</h2>
      <table><tr><th>Vai</th><th class="so">%</th><th>Nhiều người cùng vai</th><th></th></tr>
      ${d.ti_le.map((t) => `<tr><td>${VAI_HH[t.vai] || t.vai}</td><td class="so"><input data-tl="${t.vai}" value="${pt(t.ti_le)}" inputmode="decimal" style="width:70px;text-align:right"></td>
        <td>${hop('cd-' + t.vai, 'chia đều', t.chia_deu)}</td><td><button class="nut nho" data-luu-tl="${t.vai}">Lưu</button></td></tr>`).join('')}</table>
      <div class="mo nho" style="margin-top:8px">"Chia đều": ca có N người cùng vai thì mỗi người nhận 1/N. Bỏ tick: mỗi người nhận đủ. Đổi tỉ lệ áp cho cả các tháng chưa chốt bảng lương — tháng đã chốt giữ số cũ.</div></div></div>
    <div><div class="the"><h2>Tỉ lệ riêng từng người</h2>
      ${d.ti_le_rieng.length ? `<table>${d.ti_le_rieng.map((r) => `<tr><td><b>${c.esc(r.ten)}</b></td><td>${TEN_VAI[r.vai] || r.vai}</td><td class="so">${pt(r.ti_le)}%</td><td><a href="#" data-bo-r="${r.nhan_su_id}" data-vai="${r.vai}">bỏ</a></td></tr>`).join('')}</table>` : '<div class="mo">Chưa có ai có tỉ lệ riêng.</div>'}
      <div class="hai" style="margin-top:10px"><label>Người<select id="r-ns">${dangLam.map((n) => `<option value="${n.id}">${c.esc(n.ten)}</option>`).join('')}</select></label>
        <label>Vai<select id="r-vai">${d.ti_le.map((t) => `<option value="${t.vai}">${TEN_VAI[t.vai] || t.vai}</option>`).join('')}</select></label>
        <label>%<input id="r-tl" inputmode="decimal" placeholder="2,5"></label></div>
      <div class="hang-nut" style="margin-top:8px"><button class="nut nho" id="r-luu">Đặt tỉ lệ riêng</button></div>
      <div class="mo nho" style="margin-top:6px">Tỉ lệ riêng thay tỉ lệ chung cho đúng người + vai đó (vd Mai stylist 2,5%).</div></div></div></div>`;
  el.querySelectorAll('[data-luu-tl]').forEach((b) => (b.onclick = () => c.chay(async () => {
    const v = b.dataset.luuTl;
    await c.kho.ham('crm_luu_ti_le', { d: { vai: v, ti_le: el.querySelector(`[data-tl="${v}"]`).value, chia_deu: c.$('#cd-' + v).checked }, p_ai: c.toi });
    c.bao('Đã lưu tỉ lệ ' + (TEN_VAI[v] || v)); await lai();
  })));
  el.querySelectorAll('[data-bo-r]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); if (confirm('Bỏ tỉ lệ riêng? Người này sẽ ăn tỉ lệ chung của vai.')) c.chay(async () => {
    await c.kho.ham('crm_luu_ti_le', { d: { vai: a.dataset.vai, nhan_su_id: a.dataset.boR, ti_le: '' }, p_ai: c.toi }); c.bao('Đã bỏ'); await lai(); }); }));
  c.$('#r-luu').onclick = () => c.chay(async () => {
    await c.kho.ham('crm_luu_ti_le', { d: { vai: c.$('#r-vai').value, nhan_su_id: c.$('#r-ns').value, ti_le: c.$('#r-tl').value }, p_ai: c.toi }); c.bao('Đã đặt tỉ lệ riêng'); await lai();
  });
}

// ═════════ GIÁ IN & PHỤ THU ═════════
function giaIn(c, d, el, lai) {
  const cl = d.chat_lieu;
  const co = [...new Set(d.gia_in.map((g) => g.co))];
  const gia = Object.fromEntries(d.gia_in.map((g) => [g.co + '|' + g.chat_lieu, g.gia]));
  el.innerHTML = `<div class="the cuon-ngang"><h2>Bảng giá in</h2>
      <div class="mo nho" style="margin-bottom:8px">Sửa ô rồi bấm ra ngoài là lưu. Xoá trắng ô = bỏ cỡ đó với chất liệu đó. Chất liệu có dấu * không hiện ở trang Bán thêm.</div>
      <table style="min-width:${120 + cl.length * 110}px"><tr><th>Cỡ</th>${cl.map((x) => `<th class="so">${c.esc(x.ten)}${x.ban_them ? '' : ' *'}</th>`).join('')}</tr>
      ${co.map((k) => `<tr><td><b>${k}</b></td>${cl.map((x) => `<td class="so"><input data-gi="${k}|${x.ma}" value="${dong(gia[k + '|' + x.ma])}" inputmode="numeric" style="width:95px;text-align:right"></td>`).join('')}</tr>`).join('')}</table>
      <div class="hai" style="margin-top:10px"><label>Cỡ mới<input id="gi-co" placeholder="50x75"></label><label>Chất liệu<select id="gi-cl">${cl.map((x) => `<option value="${x.ma}">${c.esc(x.ten)}</option>`).join('')}</select></label>
        <label>Giá<input id="gi-gia" inputmode="numeric"></label></div>
      <div class="hang-nut" style="margin-top:8px"><button class="nut nho" id="gi-them">Thêm ô giá</button></div></div>
    <div class="the cuon-ngang"><h2>Phụ thu</h2><table><tr><th>Mã</th><th>Tên</th><th class="so">Giá từ</th><th class="so">Đến (trống = cố định)</th><th>Đơn vị</th><th></th></tr>
      ${[...d.phu_thu, {}].map((p) => `<tr data-pt="${p.ma || ''}"><td>${p.ma ? `<b>${p.ma}</b>` : '<input data-f="ma" placeholder="MA_MOI" style="width:100px">'}</td>
        <td><input data-f="ten" value="${c.esc(p.ten || '')}"></td><td class="so"><input data-f="gia_tu" value="${dong(p.gia_tu)}" inputmode="numeric" style="width:95px;text-align:right"></td>
        <td class="so"><input data-f="gia_den" value="${dong(p.gia_den)}" inputmode="numeric" style="width:95px;text-align:right"></td><td><input data-f="don_vi" value="${c.esc(p.don_vi || 'lần')}" style="width:70px"></td>
        <td style="white-space:nowrap"><button class="nut nho" data-pt-luu>${p.ma ? 'Lưu' : 'Thêm'}</button>${p.ma ? ' <a href="#" data-pt-bo>bỏ</a>' : ''}</td></tr>`).join('')}</table></div>`;
  el.querySelectorAll('[data-gi]').forEach((i) => (i.onchange = () => c.chay(async () => {
    const [k, m] = i.dataset.gi.split('|');
    await c.kho.ham('crm_luu_gia_in', { d: { co: k, chat_lieu: m, gia: so(i.value) }, p_ai: c.toi }); c.bao(so(i.value) ? `Đã lưu ${k} = ${dong(so(i.value))}` : `Đã bỏ ${k}`);
    await c.lamMoiDM();
  })));
  c.$('#gi-them').onclick = () => c.chay(async () => {
    await c.kho.ham('crm_luu_gia_in', { d: { co: c.$('#gi-co').value, chat_lieu: c.$('#gi-cl').value, gia: so(c.$('#gi-gia').value) }, p_ai: c.toi }); c.bao('Đã thêm ô giá'); await lai();
  });
  el.querySelectorAll('[data-pt]').forEach((r) => {
    const f = (k) => r.querySelector(`[data-f="${k}"]`)?.value ?? '';
    r.querySelector('[data-pt-luu]').onclick = () => c.chay(async () => {
      await c.kho.ham('crm_luu_phu_thu', { d: { ma: r.dataset.pt || f('ma'), ten: f('ten'), gia_tu: so(f('gia_tu')), gia_den: so(f('gia_den')), don_vi: f('don_vi') }, p_ai: c.toi });
      c.bao('Đã lưu phụ thu'); await lai();
    });
    const bo = r.querySelector('[data-pt-bo]');
    if (bo) bo.onclick = (e) => { e.preventDefault(); if (confirm('Bỏ phụ thu ' + r.dataset.pt + '?')) c.chay(async () => { await c.kho.ham('crm_luu_phu_thu', { d: { ma: r.dataset.pt, xoa: true }, p_ai: c.toi }); c.bao('Đã bỏ'); await lai(); }); };
  });
}

// ═════════ VIỆC NGOÀI APP ═════════
function ngoaiApp(c, d, el) {
  el.innerHTML = `<div class="hai-cot"><div>
    <div class="the"><h2>Cấp tài khoản cho nhân viên mới</h2><ol style="padding-left:18px;line-height:1.7">
      <li>Tab <b>Nhân sự</b>: thêm người, chọn vai, điền email.</li>
      <li>Mở <a href="https://supabase.com/dashboard/project/nqmvkurjggoaqiyaapes/auth/users" target="_blank" rel="noopener">Supabase → Authentication → Users</a> (tài khoản Supabase của anh).</li>
      <li>Bấm <b>Add user → Create new user</b>, gõ đúng email đó + mật khẩu tạm, tick <b>Auto Confirm User</b>.</li>
      <li>Gửi email + mật khẩu tạm cho nhân viên. Họ vào app → menu <b>Đổi mật khẩu</b>.</li></ol>
      <div class="mo nho">Quên mật khẩu: cùng trang Users → bấm vào người đó → <b>Reset password</b> hoặc xoá rồi tạo lại cùng email (dữ liệu trong CRM không mất vì gắn theo email).<br>
      Người nghỉ việc: bỏ tick "Đang làm" ở tab Nhân sự <b>và</b> xoá tài khoản ở trang Users để họ không đăng nhập được nữa.</div></div>
    <div class="the"><h2>Sao lưu dữ liệu</h2>
      <div class="mo">Gói Supabase miễn phí <b>không có bản sao lưu tải về được</b>. Đầu mỗi tháng bấm nút dưới, cất tệp vào Google Drive hoặc ổ khác.</div>
      <div class="hang-nut" style="margin-top:8px"><button class="nut" id="sl-tai">Tải bản sao lưu</button></div>
      <div class="mo nho" id="sl-tt" style="margin-top:6px">Tệp JSON chứa mọi bảng (khách, hợp đồng, thu chi, lương, chấm công…), trừ ảnh selfie và khoá bí mật. Chứa số điện thoại khách và lương — cất nơi riêng tư, đừng gửi lên nhóm chat.</div></div></div>
    <div><div class="the"><h2>Tài khoản giữ CRM chạy</h2><table>
      <tr><td><b>Supabase</b></td><td class="nho">Cơ sở dữ liệu + đăng nhập + nhắc lịch. Gói Free: 500 MB. <b>Dự án tự tạm dừng nếu 7 ngày không ai mở app</b> — nghỉ Tết dài thì vào Supabase bấm Restore.</td></tr>
      <tr><td><b>GitHub</b></td><td class="nho">Kho vanthohubt-art/vanhanh chứa giao diện app, tự đưa lên mạng (GitHub Pages). Không chứa dữ liệu khách.</td></tr>
      <tr><td><b>GoDaddy</b></td><td class="nho">Tên miền homestudio247.com, mua 07/11/2026 — <b>gia hạn trước 07/11 hằng năm</b>, quá hạn là cả app lẫn website tắt.</td></tr>
      <tr><td><b>Google</b> (vanthohubt@)</td><td class="nho">Album chọn ảnh + lịch trống trên website (Apps Script).</td></tr></table>
      <div class="mo nho" style="margin-top:8px">Sổ tay đầy đủ (cả cách nhờ một lập trình viên khác sửa app): <b>crm/SO-TAY-TU-VAN-HANH.md</b> trên máy cây.</div></div></div></div>`;
  c.$('#sl-tai').onclick = () => c.chay(async () => {
    c.$('#sl-tt').textContent = 'Đang gom dữ liệu…';
    const kq = await c.kho.ham('crm_sao_luu', { p_ai: c.toi });
    const tep = new Blob([JSON.stringify(kq)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(tep), download: `sao-luu-crm-${c.homNay()}.json` });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    const dem = Object.entries(kq.bang).map(([k, v]) => [k, v.length]);
    c.$('#sl-tt').innerHTML = `Đã tải <b>sao-luu-crm-${c.homNay()}.json</b> (${(tep.size / 1048576).toFixed(1)} MB · ${dem.length} bảng · ${(kq.bang.hop_dong || []).length} hợp đồng · ${(kq.bang.khach_hang || []).length} khách).`;
  });
}
