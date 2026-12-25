/* Start and result curtains, the rules and settings windows, and floating damage numbers. */
import { LINE, LOGO } from '../icons.js';
import { LINEUPS } from '../rules/lineups.js';

const $ = id => document.getElementById(id);

function curtain(html, actions) {
  const el = $('curtain');
  el.innerHTML = html + '<div></div>';
  el.lastChild.append(...actions.map(([text, run], i) => {
    const b = document.createElement('button');
    b.className = i ? 'plain' : 'solid';
    b.textContent = text;
    b.onclick = run;
    return b;
  }));
  el.hidden = false;
  el.querySelector('button')?.focus({ preventScroll: true });
}
export const closeCurtain = () => { $('curtain').hidden = true; };
export const showLoading = () => curtain(`${LOGO}<h2>Đang dựng sân khấu…</h2>`, []);

export const showStart = (play, rules) => curtain(
  `${LOGO}<h2>Kẻ Trôi Thời Gian</h2><p>Bạn vừa rơi xuống giữa trận đánh của người khác. Hãy đọc ý định của trùm, phá khiên đúng lúc và sống sót.</p>`,
  [['Rơi vào trận', play], ['Luật chơi', rules]]);

export const showResult = ({ won, turns, best }, again) => curtain(
  won ? `<h2>Thắng trận!</h2><p>Hạ trùm sau ${turns} lượt. Đòn mạnh nhất gây ${best} sát thương.</p>`
    : `<h2>Cả đội đã gục</h2><p>Trụ được ${turns} lượt. Thử giữ năng lượng để phá khiên ngay trước khi trùm ra đòn, và Đỡ khi nước đã lên hai nấc.</p>`,
  [[won ? 'Rơi vào trận khác' : 'Rơi lại lần nữa', again]]);

export function setupRules() {
  $('rules').innerHTML = `<h2>Luật chơi</h2>
    <p>Đội bốn người đấu với trùm. Hàng chân dung cho biết ai đi trước. Bấm một lệnh để xem trước kết quả, bấm lần nữa để thực hiện. Có thể dùng phím 1 đến 4, và phím M để tắt tiếng. Bấm vào một nhân vật hoặc chân dung để xem hồ sơ.</p>
    <h3>Chiêu thức</h3>
    <dl><dt>Chiêu 1</dt><dd>Đòn thường, thêm 1 năng lượng (NL).</dd><dt>Chiêu 2</dt><dd>Tốn 1 năng lượng. Trúng điểm yếu thì mạnh hơn và làm mất một khiên.</dd><dt>Đỡ</dt><dd>Giảm nửa đòn kế của trùm, hồi 12 máu, và lượt sau tới sớm hơn.</dd><dt>★ Tuyệt kỹ</dt><dd>Cần đủ 100% nộ. Đánh và chịu đòn đều làm tăng nộ.</dd></dl>
    <h3>Phá khiên</h3><p>Trùm luôn báo trước đòn kế và số lượt còn lại. Phá hết khiên thì đòn đó bị huỷ, trùm choáng hai lượt của đội, và mọi đòn đánh vào nó thành chí mạng gấp đôi.</p>
    <h3>Nước dâng</h3><p>Mỗi đòn của trùm làm nước lên một nấc. Đủ ba nấc, sóng quét mạnh cả đội. Phá khiên làm nước rút một nấc.</p>
    <h3>Thế trận</h3><dl>${Object.values(LINEUPS).map(l => `<dt>${l.name}</dt><dd>${l.text}</dd>`).join('')}</dl>
    <button class="solid">Đã hiểu</button>`;
  $('rules').querySelector('button').onclick = () => $('rules').close();
}

/** Calls change(settings) after every edit. Returns a function that flips the mute button. */
export function setupSettings(settings, change) {
  const el = $('settings'), mute = $('toggle-mute');
  el.innerHTML = `<h2>Cài đặt</h2>
    <label>Nhạc<input type="range" name="music" min="0" max="1" step="0.05"></label>
    <label>Hiệu ứng<input type="range" name="effects" min="0" max="1" step="0.05"></label>
    <label>Tắt tiếng<input type="checkbox" name="muted"></label>
    <label>Nhanh gấp đôi<input type="checkbox" name="fast"></label>
    <button class="solid">Xong</button>`;
  const paint = () => {
    for (const i of el.querySelectorAll('input')) if (i.type === 'range') i.value = settings[i.name]; else i.checked = settings[i.name];
    mute.innerHTML = LINE[settings.muted ? 'muted' : 'sound'];
    mute.setAttribute('aria-pressed', settings.muted);
  };
  el.oninput = e => { settings[e.target.name] = e.target.type === 'range' ? +e.target.value : e.target.checked; paint(); change(settings); };
  const flip = () => { settings.muted = !settings.muted; paint(); change(settings); };
  mute.onclick = flip;
  el.querySelector('button').onclick = () => el.close();
  paint();
  return flip;
}

/** The battle log beside the moves, newest line first. */
export function paintLog(el, lines) {
  el.querySelector('span').textContent = lines.length || '';
  el.querySelector('ol').innerHTML = lines.map(l => `<li class="${l.side}">${l.parts.map(p => (p.kind ? `<span class="${p.kind}">${p.text}</span>` : p.text)).join('')}</li>`).reverse().join('') || '<li class="empty">Chưa ai ra đòn.</li>';
  el.querySelector('ol').scrollTop = 0;
}

/** A damage number at a stage position. `label` makes it a large, tilted one. */
export function popNumber(text, [x, y], cls = '', label = '') {
  const el = document.createElement('div'), box = $('numbers'), edge = label ? 100 : 30;
  el.className = `num ${cls}${label ? ' big' : ''}`;
  if (label) { const s = document.createElement('small'); s.textContent = label; el.append(s); }
  const n = document.createElement('span');
  n.textContent = text;
  el.append(n);
  el.style.left = Math.min(box.clientWidth - edge, Math.max(edge, x)) + 'px';
  el.style.top = Math.max(label ? 70 : 24, y) + 'px';
  box.append(el);
  setTimeout(() => el.remove(), 1400);
  return n;
}
