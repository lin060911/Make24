/* =============================================================
 * 算 24 点 · 经典牌面宫廷人物（英式原班十二人）
 * 英式原班十二人的宫廷牌上半幅与辅助函数（主站经典牌面内部使用）。
 * 暴露 window.CourtArt24.svg(suitKey, rank) → HTML 片段（<span><svg></svg></span>）
 * ============================================================= */
(function () {
'use strict';

var INK = '#19191b', PAPER = '#fdfbf5', RED = '#cf1f27', BLK = '#18181a', PANEL_BG = '#f9f5e7';
var LIPS = '#c61d26';

/* ---------- 花色小点阵星（牌背与亚历山大胸前共用） ---------- */
function starPoints(cx, cy, n, r1, r2){
  var pts = [];
  for(var i = 0; i < n * 2; i++){
    var r = (i % 2 === 0) ? r1 : r2;
    var a = Math.PI * i / n - Math.PI / 2;
    pts.push((cx + Math.cos(a) * r).toFixed(1) + ',' + (cy + Math.sin(a) * r).toFixed(1));
  }
  return pts.join(' ');
}

/* ================= 宫廷牌：英式原班十二人物（每人上半幅，旋转 180° 拼成双头） ================= */
var YEL = '#f2c13b', BLU = '#1f55a3', BRN = '#7d4a1e', GRN = '#2f7a3d', VEIL = '#efe4c6';

function archBg(bg, trim){
  return '<path d="M54 175 L54 102 Q125 44 196 102 L196 175 Z" fill="'+bg+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M61 175 L61 106 Q125 53 189 106 L189 175" fill="none" stroke="'+trim+'" stroke-width="2.4" opacity=".9"/>';
}
/* 关于 x=125 左右镜像：原图形 + 翻转副本 */
function sym(markup){ return markup + '<g transform="translate(250 0) scale(-1 1)">' + markup + '</g>'; }
function handStd(cx, cy, r){
  r = r || 7.5;
  return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<path d="M'+(cx - r * 0.62).toFixed(1)+' '+(cy - 2)+' h'+(r * 1.24).toFixed(1)+' M'+(cx - r * 0.62).toFixed(1)+' '+(cy + 2)+' h'+(r * 1.24).toFixed(1)+'" stroke="'+INK+'" stroke-width="1.3" stroke-linecap="round"/>';
}
function cuff(ax, ay, rot, fill){
  return '<ellipse cx="'+ax+'" cy="'+ay+'" rx="11" ry="5.5"' + (rot ? ' transform="rotate('+rot+' '+ax+' '+ay+')"' : '') + ' fill="'+fill+'" stroke="'+INK+'" stroke-width="2"/>';
}
function swordRight(grip, guard, tassel){
  return '<path d="M187 56 L192 42 L197 56 L195.5 115 L188.5 115 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<line x1="192" y1="58" x2="192" y2="111" stroke="'+INK+'" stroke-width="1.2"/>' +
    '<rect x="177" y="113" width="30" height="7" rx="3.5" fill="'+guard+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<rect x="188.5" y="120" width="7" height="15" fill="'+grip+'" stroke="'+INK+'" stroke-width="2"/>' +
    (tassel ? '<path d="M192 135 q5 5 1 11 M192 135 q-4 5 0 10" stroke="'+tassel+'" stroke-width="2" fill="none" stroke-linecap="round"/>' : '') +
    handStd(192, 131, 8.5);
}
/* 握拳/托球用的手：圆掌加两道指线，方向可转 */
function kCrown(y0){
  return '<path d="M106 '+(y0+1)+' C106 '+(y0-11)+' 144 '+(y0-11)+' 144 '+(y0+1)+' Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<path d="M100 '+(y0+10)+' L95 '+(y0-7)+' L105 '+(y0-1)+' L110 '+(y0-11)+' L118 '+(y0-2)+' L125 '+(y0-13)+' L132 '+(y0-2)+' L140 '+(y0-11)+' L145 '+(y0-1)+' L155 '+(y0-7)+' L150 '+(y0+10)+' Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<rect x="100" y="'+y0+'" width="50" height="11" rx="2.5" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    '<circle cx="109" cy="'+(y0+5.6)+'" r="2.3" fill="'+RED+'"/><rect x="121.5" y="'+(y0+3)+'" width="7" height="5.2" rx="1" fill="'+BLU+'"/><circle cx="141" cy="'+(y0+5.6)+'" r="2.3" fill="'+RED+'"/>' +
    '<line x1="102" y1="'+(y0+9.4)+'" x2="148" y2="'+(y0+9.4)+'" stroke="'+INK+'" stroke-width="1" opacity=".45"/>';
}
function qCrown(y0){
  return '<path d="M103 '+(y0+10)+' L100 '+(y0-4)+' L111 '+(y0+3)+' L125 '+(y0-9)+' L139 '+(y0+3)+' L150 '+(y0-4)+' L147 '+(y0+10)+' Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<rect x="102" y="'+y0+'" width="46" height="10" rx="2.5" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    '<circle cx="100" cy="'+(y0-5)+'" r="2.3" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.2"/><circle cx="125" cy="'+(y0-10.5)+'" r="2.5" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.2"/><circle cx="150" cy="'+(y0-5)+'" r="2.3" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.2"/>' +
    '<circle cx="111" cy="'+(y0+5)+'" r="2.1" fill="'+RED+'"/><path d="M125 '+(y0+2.2)+' l3.2 3 -3.2 3 -3.2 -3 Z" fill="'+BLU+'"/><circle cx="139" cy="'+(y0+5)+'" r="2.1" fill="'+RED+'"/>';
}
/* 鸢尾花（fleur-de-lis），中心坐标 (x,y)，高约 25 × s */
function fleur(x, y, s, fill, line){
  var ln = line || INK;
  return '<g transform="translate('+x+' '+y+') scale('+s+')">' +
    '<path d="M0 -12 C4.6 -7 5 -1 0 4.4 C-5 -1 -4.6 -7 0 -12 Z" fill="'+fill+'" stroke="'+ln+'" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M-1 3.4 C-3 -2 -7 -5 -10 -2.6 C-11.5 -1 -10 1.6 -8.4 1 C-8 -.6 -6.6 -.8 -5.6 1 C-4.6 2.6 -3.4 3.6 -1 4.4 Z" fill="'+fill+'" stroke="'+ln+'" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M1 3.4 C3 -2 7 -5 10 -2.6 C11.5 -1 10 1.6 8.4 1 C8 -.6 6.6 -.8 5.6 1 C4.6 2.6 3.4 3.6 1 4.4 Z" fill="'+fill+'" stroke="'+ln+'" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<rect x="-5" y="4" width="10" height="2.8" rx="1.2" fill="'+fill+'" stroke="'+ln+'" stroke-width="1.3"/>' +
    '<path d="M0 6.8 C2.2 8 3.2 10.4 2.8 13 C1.4 11.2 0.4 10.2 0 10.2 C-0.4 10.2 -1.4 11.2 -2.8 13 C-3.2 10.4 -2.2 8 0 6.8 Z" fill="'+fill+'" stroke="'+ln+'" stroke-width="1.3" stroke-linejoin="round"/>' +
    '</g>';
}
/* 张开的掌（五指并拢向上），thumbLeft=true 拇指在左 */
function openHand(cx, cy, rot, fill, thumbLeft){
  fill = fill || PAPER;
  var t = '', xs = [-5.7, -1.9, 1.9, 5.7];
  for(var i = 0; i < 4; i++){
    var top = (i === 0 || i === 3) ? -8.4 : -11;
    t += '<rect x="'+(xs[i] - 1.75)+'" y="'+top+'" width="3.5" height="12" rx="1.75" fill="'+fill+'" stroke="'+INK+'" stroke-width="1.7"/>';
  }
  var tx = thumbLeft ? -9.2 : 9.2;
  t += '<ellipse cx="'+tx+'" cy="1.6" rx="2.3" ry="4.6" transform="rotate('+(thumbLeft ? -40 : 40)+' '+tx+' 1.6)" fill="'+fill+'" stroke="'+INK+'" stroke-width="1.7"/>';
  t += '<ellipse cx="0" cy="3.4" rx="7.6" ry="6.6" fill="'+fill+'" stroke="'+INK+'" stroke-width="1.9"/>';
  t += '<path d="M-3.6 2.6 Q0 4.6 3.6 2.6" fill="none" stroke="'+INK+'" stroke-width="1.1" opacity=".5"/>';
  return '<g transform="translate('+cx+' '+cy+') rotate('+(rot || 0)+')">' + t + '</g>';
}
function drop(x, y, s, fill){
  return '<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M0 -7 C2.4 -3 4.6 -.4 4.6 2.4 A4.6 4.6 0 1 1 -4.6 2.4 C-4.6 -.4 -2.4 -3 0 -7 Z" fill="'+fill+'"/></g>';
}

/* ---- K♠ 大卫王 David：金冠 · 竖琴 · 长剑 · 卷发长须 · 白鼬披肩 ---- */
function halfDavid(){
  return archBg(BLU, YEL) +
    '<g fill="'+YEL+'" opacity=".75"><circle cx="72" cy="102" r="2"/><circle cx="82" cy="88" r="1.4"/><circle cx="178" cy="100" r="1.9"/><circle cx="184" cy="116" r="1.3"/></g>' +
    '<path d="M46 175 C48 142 72 114 102 106 L148 106 C178 114 202 142 204 175 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M112 175 L114 130 Q125 124 136 130 L138 175 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M125 142 l4.6 5 -4.6 5 -4.6 -5 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.2"/><path d="M125 155 l3.3 3.6 -3.3 3.6 -3.3 -3.6 Z" fill="'+BLU+'"/>' +
    '<path d="M58 170 Q125 176 192 170 L192 175 L58 175 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.6"/>' +
    sym('<path d="M46 175 C48 143 66 117 94 108 L102 122 C80 130 66 149 64 175 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<g fill="'+INK+'"><path d="M76 128 l3 2.4 -2 2.6 -3 -2.4 Z"/><path d="M67 148 l2.8 2.4 -2 2.6 -2.8 -2.4 Z"/></g>') +
    sym('<path d="M110 58 C98 60 89 70 87 83 C86 92 88 98 84 104 C79 110 82 120 90 124 C96 127 103 124 106 118 C101 110 100 100 103 90 C105 81 108 73 113 66 Z" fill="'+INK+'"/>' +
        '<circle cx="86" cy="99" r="6.2" fill="'+INK+'"/><circle cx="88" cy="113" r="6.4" fill="'+INK+'"/><circle cx="97" cy="121" r="5.2" fill="'+INK+'"/>' +
        '<g fill="none" stroke="'+PAPER+'" stroke-width="1.1" opacity=".32" stroke-linecap="round"><path d="M98 76 q5 6 1 13"/><path d="M91 97 q5 5 1 10"/><path d="M94 112 q5 3 2 8"/></g>') +
    '<g fill="none" stroke="'+INK+'" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M50 154 L53 104" stroke-width="9"/><path d="M52 105 C62 99 76 104 86 115" stroke-width="9"/><path d="M86 115 L71 155" stroke-width="9"/><path d="M47 155 L72 156" stroke-width="9"/>' +
    '</g>' +
    '<g fill="none" stroke="'+YEL+'" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M50 154 L53 104" stroke-width="5"/><path d="M52 105 C62 99 76 104 86 115" stroke-width="5"/><path d="M86 115 L71 155" stroke-width="5"/><path d="M47 155 L72 156" stroke-width="5"/>' +
    '</g>' +
    '<g fill="none" stroke="'+PAPER+'" stroke-width="1.3"><path d="M59 102 V154"/><path d="M65 103.5 V154"/><path d="M71 106 V154"/><path d="M77 109.5 V141"/><path d="M83 113 V126"/></g>' +
    cuff(76, 146, -32, YEL) + handStd(65, 135, 8.5) +
    cuff(189, 146, -10, YEL) + swordRight(RED, YEL) +
    '<path d="M112 70 C116 58 120 54 125 54 C130 54 134 58 138 70 Z" fill="'+INK+'"/>' +
    '<path d="M109 78 C109 60 116 53 125 53 C134 53 141 60 141 78 C141 93 134 103 125 106 C116 103 109 93 109 78 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    '<path d="M111 72 Q118 69 123.5 72 M126.5 72 Q132 69 139 72" stroke="'+INK+'" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M125 78 L123.6 89 Q125.6 91.4 128.6 90" stroke="'+INK+'" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
    '<path d="M125 95 C120 97 114 96 111 92 C113 98.6 120 100.4 125 98 C130 100.4 137 98.6 139 92 C136 96 130 97 125 95 Z" fill="'+INK+'"/>' +
    '<path d="M108 88 C104 102 108 118 125 134 C142 118 146 102 142 88 C139 98 133 103 125 103 C117 103 111 98 108 88 Z" fill="'+INK+'"/>' +
    '<path d="M119 108 q1 6 3 11 M131 108 q-1 6 -3 11" stroke="'+PAPER+'" stroke-width="1" fill="none" opacity=".28" stroke-linecap="round"/>' +
    kCrown(55);
}

/* ---- K♥ 查理王 Charles：剑举脑后（自刎国王）· 八字须 · 尖髯 · 蓝袍金领 ---- */
function halfCharles(){
  return archBg(RED, YEL) +
    '<g fill="'+YEL+'" opacity=".7"><path d="M70 106 v9 M65.5 110.5 h9" stroke="'+YEL+'" stroke-width="2"/><path d="M182 126 v9 M177.5 130.5 h9" stroke="'+YEL+'" stroke-width="2"/><circle cx="72" cy="132" r="1.7"/><circle cx="182" cy="104" r="1.7"/></g>' +
    '<path d="M177 85 C176 59 154 41 124 42 C106 42.6 93 49 87 61" fill="none" stroke="'+INK+'" stroke-width="10" stroke-linecap="round"/>' +
    '<path d="M177 85 C176 59 154 41 124 42 C106 42.6 93 49 87 61" fill="none" stroke="'+PAPER+'" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M91.6 63.2 L82.6 58.6 L83.2 69.4 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M174 80 C172 60 152 45 124 45.4 C108 45.8 97 51 90 60" fill="none" stroke="'+INK+'" stroke-width="1" opacity=".5"/>' +
    '<path d="M46 175 C48 142 72 114 102 106 L148 106 C178 114 202 142 204 175 Z" fill="'+BLU+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M113 175 L114 126 Q125 120 136 126 L137 175 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<g fill="'+RED+'" stroke="'+INK+'" stroke-width="1.2"><circle cx="125" cy="137" r="3"/><circle cx="125" cy="149" r="3"/><circle cx="125" cy="161" r="3"/><circle cx="125" cy="171" r="2.6"/></g>' +
    '<path d="M58 170 Q125 176 192 170 L192 175 L58 175 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.6"/>' +
    sym('<path d="M103 62 C88 70 84 90 88 112 C90 120 95 127 104 129 L108 117 C103 108 102 88 108 72 Z" fill="'+INK+'"/>' +
        '<circle cx="93" cy="115" r="6" fill="'+INK+'"/><circle cx="99" cy="125" r="5.6" fill="'+INK+'"/>') +
    '<path d="M86 130 Q80 138 76 145" fill="none" stroke="'+INK+'" stroke-width="11" stroke-linecap="round"/>' +
    '<path d="M86 130 Q80 138 76 145" fill="none" stroke="'+YEL+'" stroke-width="7" stroke-linecap="round"/>' +
    cuff(77, 147, -32, YEL) + handStd(69, 137, 8) +
    '<rect x="164" y="83" width="26" height="7" rx="3.5" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<rect x="173" y="89" width="8" height="20" rx="1.5" fill="'+RED+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<circle cx="177" cy="112" r="4.6" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<path d="M168 122 Q176 116 181 108" fill="none" stroke="'+INK+'" stroke-width="11" stroke-linecap="round"/>' +
    '<path d="M168 122 Q176 116 181 108" fill="none" stroke="'+YEL+'" stroke-width="7" stroke-linecap="round"/>' +
    cuff(183, 112, 42, YEL) + handStd(177, 99, 8.5) +
    '<path d="M112 68 C115 57 120 53 125 53 C130 53 135 57 138 68 Z" fill="'+INK+'"/>' +
    '<path d="M109 76 C109 58 116 51 125 51 C134 51 141 58 141 76 C141 94 134 106 125 108 C116 106 109 94 109 76 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    '<path d="M110 74 C107 84 108 94 112 101 L116 96 C112 90 111 82 113 74 Z" fill="'+INK+'"/>' +
    '<path d="M140 74 C143 84 142 94 138 101 L134 96 C138 90 139 82 137 74 Z" fill="'+INK+'"/>' +
    '<path d="M111 71 Q117 67.5 123 70.5 M127 70.5 Q133 67.5 139 71" stroke="'+INK+'" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M125 78 L123.6 89 Q125.6 91.6 128.8 90" stroke="'+INK+'" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
    '<path d="M125 94 C121 96 116 96 112 92 C110 90 110 87 112 86 C111 89 113 92 116 93 C119 94 122 94 125 95 C128 94 131 94 134 93 C137 92 139 89 138 86 C140 87 140 90 138 92 C134 96 129 96 125 94 Z" fill="'+INK+'"/>' +
    '<path d="M116 100 C118 108 121 118 125 132 C129 118 132 108 134 100 C131 104 128 105 125 105 C122 105 119 104 116 100 Z" fill="'+INK+'"/>' +
    kCrown(60);
}

/* ---- K♣ 亚历山大大帝 Alexander：十字圣球 · 长剑 · 棕卷发 · 红斗篷 ---- */
function halfAlexander(){
  return archBg(YEL, BLU) +
    '<g fill="'+BLU+'" opacity=".55"><circle cx="72" cy="104" r="2.1"/><circle cx="82" cy="90" r="1.5"/><circle cx="178" cy="102" r="2.1"/><circle cx="184" cy="118" r="1.5"/></g>' +
    '<path d="M46 175 C48 142 72 114 102 106 L148 106 C178 114 202 142 204 175 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M110 175 L112 128 Q125 122 138 128 L140 175 Z" fill="'+BLU+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<polygon points="'+starPoints(125, 148, 8, 9.5, 4)+'" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.2"/>' +
    '<polygon points="'+starPoints(125, 166, 8, 5.4, 2.3)+'" fill="'+YEL+'" opacity=".9"/>' +
    '<path d="M58 170 Q125 176 192 170 L192 175 L58 175 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.6"/>' +
    sym('<g fill="'+BRN+'" stroke="'+INK+'" stroke-width="1.8"><circle cx="104" cy="72" r="7"/><circle cx="106" cy="60" r="7"/><circle cx="116" cy="54" r="6"/><circle cx="102" cy="84" r="6.2"/></g>') +
    '<circle cx="62" cy="127" r="13.5" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    '<path d="M48.6 127 H75.4" stroke="'+INK+'" stroke-width="1.4"/>' +
    '<circle cx="55" cy="127" r="2.2" fill="'+RED+'"/><circle cx="62" cy="127" r="2.4" fill="'+BLU+'"/><circle cx="69" cy="127" r="2.2" fill="'+RED+'"/>' +
    '<path d="M53.5 121 Q56.5 116.5 61 115.5" fill="none" stroke="'+PAPER+'" stroke-width="2" opacity=".8" stroke-linecap="round"/>' +
    '<rect x="59.5" y="101" width="5" height="14" rx="1.2" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<rect x="54" y="105" width="16" height="5" rx="1.2" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    cuff(72, 151, -30, YEL) + handStd(62, 143, 8) +
    cuff(189, 146, -10, YEL) + swordRight(RED, YEL) +
    '<path d="M107 78 C107 60 115 53 125 53 C135 53 143 60 143 78 C143 94 136 105 125 108 C114 105 107 94 107 78 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    '<path d="M109 72 L122 75.5 M128 75.5 L141 72" stroke="'+INK+'" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M125 78 L123.6 90 Q125.8 92.6 129 91" stroke="'+INK+'" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
    '<path d="M107 86 C105 98 110 110 125 114 C140 110 145 98 143 86 C140 95 134 99 125 99 C116 99 110 95 107 86 Z" fill="'+BRN+'" stroke="'+INK+'" stroke-width="1.6"/>' +
    '<g fill="'+BRN+'" stroke="'+INK+'" stroke-width="1.4"><circle cx="113" cy="106" r="3.2"/><circle cx="120" cy="110" r="3.4"/><circle cx="125" cy="112" r="3.4"/><circle cx="130" cy="110" r="3.4"/><circle cx="137" cy="106" r="3.2"/></g>' +
    '<path d="M113 95 C116 92 121 93 125 95.5 C129 93 134 92 137 95 C133 98 129 97 125 96.5 C121 97 117 98 113 95 Z" fill="'+BRN+'" stroke="'+INK+'" stroke-width="1.4"/>' +
    kCrown(55);
}

/* ---- K♦ 凯撒 Caesar：唯一侧脸国王 · 月桂冠 · 罗马战斧 · 敕令卷轴 ---- */
function halfCaesar(){
  var leaves = [[112,63,-55],[118,58,-36],[125,55,-16],[132,54,6],[139,56,24],[146,62,42],[150,70,60],[153,80,78]];
  var lw = '';
  leaves.forEach(function(p){
    lw += '<ellipse cx="'+p[0]+'" cy="'+p[1]+'" rx="6.2" ry="2.9" transform="rotate('+p[2]+' '+p[0]+' '+p[1]+')" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.3"/>';
  });
  lw += '<path d="M151 88 q6 4 5 13 M152 88 q10 2 12 11" fill="none" stroke="'+RED+'" stroke-width="2.4" stroke-linecap="round"/>';
  lw += '<circle cx="150" cy="87" r="3" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.4"/>';
  return archBg(INK, YEL) +
    '<g fill="'+YEL+'" opacity=".7"><circle cx="72" cy="102" r="2"/><circle cx="180" cy="100" r="2"/><circle cx="82" cy="88" r="1.4"/><circle cx="170" cy="88" r="1.4"/><circle cx="66" cy="120" r="1.4"/><circle cx="186" cy="120" r="1.4"/></g>' +
    '<path d="M120 98 L134 96 L139 122 L115 122 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<path d="M46 175 C48 142 72 114 102 106 L148 106 C178 114 202 142 204 175 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M104 108 C110 128 118 150 130 175 L115 175 C105 154 97 132 93 113 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M58 170 Q125 176 192 170 L192 175 L58 175 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.6"/>' +
    '<circle cx="95" cy="115" r="5.2" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8"/><circle cx="95" cy="115" r="1.8" fill="'+RED+'"/>' +
    '<rect x="189.5" y="46" width="5" height="112" fill="'+BRN+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<path d="M192 47 L192 37 L195.6 47 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M190 48 C176 50 163 58 158 70 C170 76 183 72 190 66 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M186 54 C177 56 168 61 163 68" fill="none" stroke="'+INK+'" stroke-width="1.1" opacity=".55"/>' +
    '<path d="M195 51 L206 45 L204 59 L195 61 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M131 52 C119 52 112 58 110 66 C108 70 106 74 102 82 C99 86 99 90 103 91 C103 94 103 97 105 99 C104 102 105 105 108 107 C114 110 122 110 128 108 C138 104 146 94 147 82 C148 66 142 52 131 52 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M110 71 Q117 67.5 125 70" stroke="'+INK+'" stroke-width="2.8" fill="none" stroke-linecap="round"/>' +
    '<path d="M100 89.5 q2.6 1.3 4.6 .2" stroke="'+INK+'" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
    '<path d="M104 97.6 L112 98.6" stroke="'+INK+'" stroke-width="1.7" stroke-linecap="round"/>' +
    '<path d="M136 79.4 C140 77.6 142.6 81.6 140.6 86 C139 88.6 136.6 87.8 135.6 85.8 C137.4 85 138 83 137.2 81.4 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<path d="M105 98 C104 110 112 119 124 118 C138 117 148 104 149 86 C149 81 146 79 143 81 C142 94 135 104 126 107 C118 109 110 105 105 98 Z" fill="'+INK+'"/>' +
    '<path d="M104 93.6 C108 91.6 113 93 115 95 C112 97 107 96.6 104 93.6 Z" fill="'+INK+'"/>' +
    '<path d="M112 62 C116 54 126 49 135 51 C145 53 151 62 151 76 C151 84 149 90 146 95 C147 84 145 74 139 68 C133 62 122 61 114 66 Z" fill="'+INK+'"/>' +
    '<path d="M112 64 C110 68 110 72 112 77 L116 74 C114 71 114 68 115 65 Z" fill="'+INK+'"/>' +
    lw +
    '<g transform="rotate(-12 63 141)">' +
      '<rect x="46" y="133" width="34" height="13" rx="4" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2"/>' +
      '<ellipse cx="46" cy="139.5" rx="2.6" ry="6.5" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.6"/>' +
      '<ellipse cx="80" cy="139.5" rx="2.6" ry="6.5" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.6"/>' +
      '<rect x="56" y="131" width="6" height="17" rx="1.5" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.4"/>' +
      '<path d="M59 148 q-4 6 -8 9 M61 148 q3 6 6 10" fill="none" stroke="'+RED+'" stroke-width="2.6" stroke-linecap="round"/>' +
    '</g>' +
    cuff(75, 151, -30, YEL) + handStd(63, 141, 8.5) +
    cuff(190, 144, -8, YEL) + handStd(192, 129, 8.5);
}

/* ---- Q♠ 帕拉斯 Pallas：猫头鹰 · 长矛 · 金冠 · 白袍金饰 ---- */
function halfPallas(){
  var stars = [[70,104,5.5,1.6],[84,90,3.2,1.1],[178,102,4.6,1.4],[186,122,3,1],[62,130,2.6,.9],[188,140,2.4,.9]];
  var sg = '';
  stars.forEach(function(p){ sg += '<polygon points="'+starPoints(p[0], p[1], 4, p[2], p[3])+'" fill="'+YEL+'"/>'; });
  return archBg(INK, YEL) + sg +
    '<path d="M46 175 C48 142 72 114 102 106 L148 106 C178 114 202 142 204 175 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M100 108 Q125 128 150 108 L150 118 Q125 138 100 118 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<g fill="'+INK+'" opacity=".5"><circle cx="112" cy="117" r="1.3"/><circle cx="119" cy="121" r="1.3"/><circle cx="125" cy="122.6" r="1.3"/><circle cx="131" cy="121" r="1.3"/><circle cx="138" cy="117" r="1.3"/></g>' +
    '<rect x="72" y="162" width="106" height="9" rx="4.5" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<rect x="104" y="150" width="42" height="12" fill="'+BLU+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<rect x="104" y="150" width="9" height="12" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.8"/><rect x="137" y="150" width="9" height="12" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<circle cx="96" cy="114" r="5.5" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8"/><circle cx="154" cy="114" r="5.5" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    sym('<path d="M102 62 C88 70 84 92 88 112 C90 124 97 134 106 137 L112 122 C105 112 103 90 108 72 Z" fill="'+INK+'"/>' +
        '<circle cx="93" cy="122" r="7" fill="'+INK+'"/><circle cx="101" cy="133" r="6.5" fill="'+INK+'"/>') +
    '<rect x="191.5" y="63" width="5" height="93" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<path d="M194 39 C187.5 49 187.5 57 194 63 C200.5 57 200.5 49 194 39 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M194 44 V61" stroke="'+INK+'" stroke-width="1.2"/>' +
    '<path d="M194 64 C185 66 177 66 168 71 C177 73 186 74 194 73 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    cuff(190, 143, -8, PAPER) + handStd(194, 128, 8.5) +
    cuff(75, 148, -34, PAPER) + handStd(64, 137, 8.5) +
    '<g>' +
      '<path d="M54 110 L51 101 L60 105 Z" fill="'+BRN+'" stroke="'+INK+'" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M74 110 L77 101 L68 105 Z" fill="'+BRN+'" stroke="'+INK+'" stroke-width="2" stroke-linejoin="round"/>' +
      '<ellipse cx="64" cy="118" rx="11.5" ry="13.5" fill="'+BRN+'" stroke="'+INK+'" stroke-width="2.2"/>' +
      '<ellipse cx="64" cy="124.5" rx="7" ry="6.6" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.3"/>' +
      '<g fill="none" stroke="'+INK+'" stroke-width="1.1" opacity=".6"><path d="M60 126 q2 1.6 4 0 M64 126 q2 1.6 4 0 M62 129 q2 1.4 4 0"/></g>' +
      '<path d="M53 116 C52 124 57 130 62 131 M75 116 C76 124 71 130 66 131" fill="none" stroke="'+INK+'" stroke-width="1.6"/>' +
      '<circle cx="59.4" cy="114.5" r="4.3" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8"/><circle cx="68.6" cy="114.5" r="4.3" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8"/>' +
      '<circle cx="60" cy="115" r="1.9" fill="'+INK+'"/><circle cx="68" cy="115" r="1.9" fill="'+INK+'"/>' +
      '<circle cx="59.2" cy="114.2" r=".7" fill="'+PAPER+'"/><circle cx="67.2" cy="114.2" r=".7" fill="'+PAPER+'"/>' +
      '<path d="M64 117.6 L66.8 122.4 L61.2 122.4 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M59.5 131 L58 134.4 M62 131.4 V135 M66 131.4 V135 M68.5 131 L70 134.4" fill="none" stroke="'+YEL+'" stroke-width="2.2" stroke-linecap="round"/>' +
    '</g>' +
    '<path d="M112 68 C115 57 120 54 125 54 C130 54 135 57 138 68 Z" fill="'+INK+'"/>' +
    '<path d="M109 78 C109 61 116 54 125 54 C134 54 141 61 141 78 C141 93 135 103 125 106 C115 103 109 93 109 78 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    '<path d="M111 73 Q118 70 123.5 72.5 M126.5 72.5 Q132 70 139 73" stroke="'+INK+'" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
    '<path d="M125 79 L123.8 89 Q125.8 91.2 128.6 90" stroke="'+INK+'" stroke-width="1.7" fill="none" stroke-linecap="round"/>' +
    '<path d="M119 96 Q125 93.6 131 96 Q125 100.4 119 96 Z" fill="'+LIPS+'" stroke="'+INK+'" stroke-width="1.1"/>' +
    '<circle cx="108.6" cy="91" r="2" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.1"/><circle cx="108.6" cy="96.4" r="2.6" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.2"/>' +
    '<circle cx="141.4" cy="91" r="2" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.1"/><circle cx="141.4" cy="96.4" r="2.6" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.2"/>' +
    qCrown(55);
}

/* ---- Q♥ 犹滴 Judith：珠冠垂纱 · 玫瑰 · 下垂短剑 · 红袍 ---- */
function halfJudith(){
  var petals = '', i, a;
  for(i = 0; i < 5; i++){
    a = -Math.PI / 2 + i * 2 * Math.PI / 5;
    petals += '<circle cx="' + (66 + Math.cos(a) * 4.6).toFixed(1) + '" cy="' + (116 + Math.sin(a) * 4.6).toFixed(1) + '" r="4.8" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.6"/>';
  }
  return archBg(YEL, RED) +
    '<g fill="'+RED+'" opacity=".7"><polygon points="'+starPoints(68, 104, 4, 4.6, 1.5)+'"/><polygon points="'+starPoints(182, 100, 4, 4.2, 1.4)+'"/><circle cx="80" cy="90" r="1.5"/><circle cx="178" cy="118" r="1.4"/></g>' +
    '<path d="M46 175 C48 142 72 114 102 106 L148 106 C178 114 202 142 204 175 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M110 175 L112 128 Q125 122 138 128 L140 175 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<g fill="'+YEL+'"><path d="M125 136 l3.4 3.8 -3.4 3.8 -3.4 -3.8 Z"/><path d="M125 148 l3.4 3.8 -3.4 3.8 -3.4 -3.8 Z"/><path d="M125 160 l3.2 3.6 -3.2 3.6 -3.2 -3.6 Z"/></g>' +
    '<path d="M58 170 Q125 176 192 170 L192 175 L58 175 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.6"/>' +
    sym('<path d="M104 58 C86 70 74 96 76 128 C84 138 100 140 110 134 L112 108 C106 98 106 80 112 64 Z" fill="'+VEIL+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M100 72 C88 88 82 108 86 128" fill="none" stroke="'+INK+'" stroke-width="1" opacity=".32"/>' +
        '<path d="M106 64 C102 72 102 84 107 92 L112 86 C109 80 109 72 112 66 Z" fill="'+INK+'"/>') +
    '<g transform="rotate(7 190 112)">' +
      '<path d="M185 124 L195 124 L196.6 160 L190 167 L183.4 160 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M190 126 V161" stroke="'+INK+'" stroke-width="1.1" opacity=".5"/>' +
      '<rect x="177" y="117" width="26" height="7" rx="3.5" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2"/>' +
      '<rect x="186.5" y="99" width="7" height="18" fill="'+RED+'" stroke="'+INK+'" stroke-width="2"/>' +
      '<circle cx="190" cy="97" r="4.6" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2"/>' +
    '</g>' +
    '<path d="M172 126 Q183 122 187 115" fill="none" stroke="'+INK+'" stroke-width="11" stroke-linecap="round"/>' +
    '<path d="M172 126 Q183 122 187 115" fill="none" stroke="'+RED+'" stroke-width="7" stroke-linecap="round"/>' +
    cuff(184, 116, 50, YEL) + handStd(190, 109, 8.5) +
    '<path d="M64 146 C63 138 64 130 66 122" fill="none" stroke="'+GRN+'" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M64 136 C56 133 51 135 48 140 C55 141 60 140 64 136 Z" fill="'+GRN+'" stroke="'+INK+'" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<path d="M65 131 C73 128 78 130 81 135 C74 136 69 135 65 131 Z" fill="'+GRN+'" stroke="'+INK+'" stroke-width="1.3" stroke-linejoin="round"/>' +
    petals +
    '<circle cx="66" cy="116" r="4.6" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.4"/>' +
    '<path d="M64 117.4 C62.6 114.4 68.4 112.4 68.6 115.8 C68.8 118.8 64.8 118.8 64.8 117" fill="none" stroke="'+PAPER+'" stroke-width="1.3" stroke-linecap="round"/>' +
    cuff(75, 150, -33, YEL) + handStd(65, 142, 8.5) +
    '<path d="M112 68 C115 57 120 54 125 54 C130 54 135 57 138 68 Z" fill="'+INK+'"/>' +
    '<path d="M109 78 C109 61 116 54 125 54 C134 54 141 61 141 78 C141 93 135 103 125 106 C115 103 109 93 109 78 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    '<path d="M112 72.5 Q118 69.5 123.5 72 M126.5 72 Q132 69.5 138 72.5" stroke="'+INK+'" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
    '<path d="M125 79 L123.8 89 Q125.8 91.2 128.6 90" stroke="'+INK+'" stroke-width="1.7" fill="none" stroke-linecap="round"/>' +
    '<path d="M119 96 Q125 93.4 131 96 Q125 100.6 119 96 Z" fill="'+LIPS+'" stroke="'+INK+'" stroke-width="1.1"/>' +
    qCrown(55);
}

/* ---- Q♣ 阿金 Argine：鸢尾王杖 · 白百合 · 红披风白鼬边 · 棕发辫 ---- */
function halfArgine(){
  var braid = '<g fill="'+BRN+'" stroke="'+INK+'" stroke-width="1.8">' +
    '<ellipse cx="99" cy="112" rx="5" ry="6.8" transform="rotate(18 99 112)"/>' +
    '<ellipse cx="97" cy="122" rx="5" ry="6.8" transform="rotate(-16 97 122)"/>' +
    '<ellipse cx="98" cy="132" rx="5" ry="6.8" transform="rotate(16 98 132)"/>' +
    '<ellipse cx="100" cy="141" rx="4.6" ry="6.2" transform="rotate(-14 100 141)"/>' +
    '</g>' +
    '<path d="M97 146 q5 4 9 2 l-1.4 6 q-4 2 -8 -3 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M103 151 l2 7 l3.2 -5.4 l2.8 4.8 l2.2 -5.6" fill="none" stroke="'+BRN+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
  return archBg(BLU, YEL) +
    '<g opacity=".5">' + fleur(178, 100, 1.1, YEL, YEL) + '<circle cx="82" cy="97" r="1.8" fill="'+YEL+'"/><circle cx="164" cy="86" r="1.6" fill="'+YEL+'"/></g>' +
    '<path d="M46 175 C48 142 72 114 102 106 L148 106 C178 114 202 142 204 175 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<rect x="80" y="160" width="90" height="8" rx="4" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<g>' + fleur(125, 131, .62, YEL, INK) + fleur(125, 146, .62, YEL, INK) + '</g>' +
    sym('<path d="M46 175 C48 142 68 117 96 108 L106 124 C84 132 68 150 66 175 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M96 108 L106 124 C86 132 72 150 68 175 L60 175 C63 147 78 126 98 113 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<g fill="'+INK+'"><path d="M97 121 l3 2.2 -1.6 2.6 -3 -2.2 Z"/><path d="M86 137 l2.6 2.4 -1.8 2.4 -2.6 -2.4 Z"/><path d="M75 158 l2.2 2.4 -1.8 2.2 -2.2 -2.4 Z"/></g>') +
    sym('<path d="M103 62 C90 70 86 90 90 110 C92 122 98 130 106 132 L110 116 C104 106 102 88 108 72 Z" fill="'+BRN+'" stroke="'+INK+'" stroke-width="2"/>') +
    braid +
    '<rect x="68.5" y="84" width="5" height="74" rx="2" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<rect x="65.5" y="90" width="11" height="5.5" rx="2" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.5"/>' +
    fleur(71, 74, 1.36, YEL, INK) +
    cuff(81, 145, -33, PAPER) + handStd(71, 133, 8.5) +
    '<path d="M190 134 C189 122 190 112 190 100" fill="none" stroke="'+GRN+'" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M190 128 C182 124 177 126 174 131 C181 132 186 131 190 128 Z" fill="'+GRN+'" stroke="'+INK+'" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<path d="M190 124 C198 120 203 122 206 127 C199 128 194 127 190 124 Z" fill="'+GRN+'" stroke="'+INK+'" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<path d="M190 100 C182 98 177 90 180 82 C187 85 190 92 190 100 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M190 100 C198 98 203 90 200 82 C193 85 190 92 190 100 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<g stroke="'+YEL+'" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M188 97 Q186 90 188 85"/><path d="M190 96 V82"/><path d="M192 97 Q194 90 192 85"/></g>' +
    '<g fill="'+YEL+'"><circle cx="186.6" cy="84" r="1.7"/><circle cx="190" cy="80.6" r="1.7"/><circle cx="193.4" cy="84" r="1.7"/></g>' +
    '<path d="M190 101 C183 94 183 84 190 76 C197 84 197 94 190 101 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    cuff(197, 148, -32, PAPER) + handStd(190, 134, 8.5) +
    '<path d="M112 68 C115 57 120 54 125 54 C130 54 135 57 138 68 Z" fill="'+INK+'"/>' +
    '<path d="M109 77 C109 60 116 54 125 54 C134 54 141 60 141 77 C141 93 135 103 125 105 C115 103 109 93 109 77 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    sym('<path d="M112 66 C108 70 108 78 112 85 L116 79 C114 75 114 71 117 67 Z" fill="'+BRN+'" stroke="'+INK+'" stroke-width="1.2"/>') +
    '<path d="M112 72.5 Q118 69.5 123.5 72 M126.5 72 Q132 69.5 138 72.5" stroke="'+INK+'" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
    '<path d="M125 79 L123.8 89 Q125.8 91.2 128.6 90" stroke="'+INK+'" stroke-width="1.7" fill="none" stroke-linecap="round"/>' +
    '<path d="M119 96 Q125 93.4 131 96 Q125 100.6 119 96 Z" fill="'+LIPS+'" stroke="'+INK+'" stroke-width="1.1"/>' +
    qCrown(55);
}

/* ---- Q♦ 拉结 Rachel：青花水罐 · 康乃馨 · 珠冠长卷发 · 蓝裙 ---- */
function halfRachel(){
  var cs = '', i, a;
  for(i = 0; i < 6; i++){
    a = -Math.PI / 2 + i * Math.PI / 3;
    cs += '<circle cx="' + (66 + Math.cos(a) * 4.9).toFixed(1) + '" cy="' + (116 + Math.sin(a) * 4.9).toFixed(1) + '" r="4.4" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.5"/>';
  }
  return archBg(RED, YEL) +
    '<g opacity=".75">' + drop(72, 100, 1.2, YEL) + drop(180, 104, 1.1, YEL) + '<circle cx="84" cy="88" r="1.5" fill="'+YEL+'"/><circle cx="168" cy="88" r="1.5" fill="'+YEL+'"/><circle cx="68" cy="120" r="1.5" fill="'+YEL+'"/><circle cx="184" cy="122" r="1.5" fill="'+YEL+'"/></g>' +
    '<path d="M46 175 C48 142 72 114 102 106 L148 106 C178 114 202 142 204 175 Z" fill="'+BLU+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M110 175 L112 128 Q125 122 138 128 L140 175 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<g fill="'+RED+'" stroke="'+INK+'" stroke-width="1"><path d="M125 135 l3.6 4 -3.6 4 -3.6 -4 Z"/><path d="M125 148 l3.6 4 -3.6 4 -3.6 -4 Z"/><path d="M125 161 l3.2 3.6 -3.2 3.6 -3.2 -3.6 Z"/></g>' +
    '<path d="M58 170 Q125 176 192 170 L192 175 L58 175 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.6"/>' +
    sym('<path d="M102 62 C88 70 83 92 87 112 C89 124 95 133 104 136 L110 121 C104 112 102 90 108 72 Z" fill="'+INK+'"/>' +
        '<circle cx="93" cy="122" r="6" fill="'+INK+'"/><circle cx="100" cy="132" r="5.6" fill="'+INK+'"/><circle cx="88" cy="109" r="5.6" fill="'+INK+'"/>') +
    '<path d="M64 144 C63 136 64 128 66 122" fill="none" stroke="'+GRN+'" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M64 136 C56 133 51 135 48 140 C55 141 60 140 64 136 Z" fill="'+GRN+'" stroke="'+INK+'" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<path d="M65 131 C73 128 78 130 81 135 C74 136 69 135 65 131 Z" fill="'+GRN+'" stroke="'+INK+'" stroke-width="1.3" stroke-linejoin="round"/>' +
    cs +
    '<circle cx="66" cy="116" r="4.4" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.4"/>' +
    '<path d="M62.6 116 l1.6 -2.6 l1.8 2.4 l1.8 -2.6 l1.8 2.6 l1.6 -2.2" fill="none" stroke="'+PAPER+'" stroke-width="1.2" stroke-linejoin="round"/>' +
    cuff(75, 150, -33, YEL) + handStd(65, 142, 8.5) +
    '<path d="M199 108 C208 110 208 128 200 132" fill="none" stroke="'+INK+'" stroke-width="6.4" stroke-linecap="round"/>' +
    '<path d="M199 108 C208 110 208 128 200 132" fill="none" stroke="'+BLU+'" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M180 100 L174 96 L181 105 Z" fill="'+BLU+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M177 124 C177 114 180 109 184 107 L184 100 L197 100 L197 107 C201 109 204 114 204 124 C204 135 198 142 190.5 142 C183 142 177 135 177 124 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<rect x="183" y="95" width="15" height="6.5" rx="2.4" fill="'+BLU+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<path d="M179 122 Q184 118 189 122 Q194 126 200 122" fill="none" stroke="'+BLU+'" stroke-width="1.8"/>' +
    '<path d="M179 131 Q184 135 190 131 Q196 127 202 131" fill="none" stroke="'+BLU+'" stroke-width="1.8"/>' +
    '<path d="M190.5 108 l2.8 3.2 -2.8 3.2 -2.8 -3.2 Z" fill="'+BLU+'"/>' +
    cuff(199, 153, -15, YEL) + handStd(190, 146, 8) +
    '<path d="M112 68 C115 57 120 54 125 54 C130 54 135 57 138 68 Z" fill="'+INK+'"/>' +
    '<path d="M109 77 C109 60 116 54 125 54 C134 54 141 60 141 77 C141 93 135 103 125 105 C115 103 109 93 109 77 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    sym('<path d="M113 66 C109 70 109 78 113 85 L117 79 C115 75 115 71 118 67 Z" fill="'+INK+'"/>') +
    '<path d="M112 72.5 Q118 69.5 123.5 72 M126.5 72 Q132 69.5 138 72.5" stroke="'+INK+'" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
    '<path d="M125 79 L123.8 89 Q125.8 91.2 128.6 90" stroke="'+INK+'" stroke-width="1.7" fill="none" stroke-linecap="round"/>' +
    '<path d="M119 96 Q125 93.4 131 96 Q125 100.6 119 96 Z" fill="'+LIPS+'" stroke="'+INK+'" stroke-width="1.1"/>' +
    qCrown(55);
}

/* ---- J♠ 霍吉尔 Hogier：长戟 · 羽饰软帽 · 举掌当胸 · 红袍金带 ---- */
function halfHogier(){
  var puffs = '';
  [[104,76,7],[103,65,7],[111,57,7],[121,54,6],[129,54,6],[139,57,7],[147,65,7],[146,76,7],[148,86,5.5],[102,86,5.5]].forEach(function(c){
    puffs += '<circle cx="'+c[0]+'" cy="'+c[1]+'" r="'+c[2]+'" fill="'+BRN+'" stroke="'+INK+'" stroke-width="1.8"/>';
  });
  return archBg(YEL, RED) +
    '<g fill="'+RED+'" opacity=".6"><circle cx="74" cy="100" r="2"/><circle cx="180" cy="98" r="2"/><circle cx="84" cy="88" r="1.4"/><circle cx="170" cy="88" r="1.4"/></g>' +
    '<path d="M46 175 C48 142 72 114 102 106 L148 106 C178 114 202 142 204 175 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M92 108 C104 122 124 143 148 158 L140 170 C116 152 96 128 82 114 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<circle cx="101" cy="124" r="5" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8"/><circle cx="101" cy="124" r="1.8" fill="'+INK+'"/>' +
    '<path d="M58 170 Q125 176 192 170 L192 175 L58 175 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.6"/>' +
    '<path d="M108 106 Q125 120 142 106 L146 114 Q125 130 104 114 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<rect x="189.5" y="46" width="5" height="112" fill="'+BRN+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<path d="M190 48 L190 37 L194.5 46 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M190 48 C176 49 162 56 154 67 C166 74 180 70 190 63 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M186 54 C177 56 167 61 160 67" fill="none" stroke="'+INK+'" stroke-width="1.1" opacity=".55"/>' +
    '<path d="M195 52 L205 47 L203 60 L195 62 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2" stroke-linejoin="round"/>' +
    cuff(189, 141, -8, YEL) + handStd(192, 126, 8.5) +
    cuff(75, 140, -30, YEL) + openHand(64, 126, -8, PAPER, false) +
    puffs +
    '<path d="M110 78 C110 61 117 54 125 54 C133 54 140 61 140 78 C140 93 134 102 125 105 C116 102 110 93 110 78 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    '<path d="M112 72 Q118 68.5 123.5 71.5 M126.5 71.5 Q132 68.5 138 72" stroke="'+INK+'" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M125 78 L123.8 89 Q125.8 91.2 128.6 90" stroke="'+INK+'" stroke-width="1.7" fill="none" stroke-linecap="round"/>' +
    '<path d="M116 93.5 C119 100.5 131 100.5 134 93.5 C130 96.4 120 96.4 116 93.5 Z" fill="'+LIPS+'" stroke="'+INK+'" stroke-width="1.2"/>' +
    '<path d="M100 64 C100 44 150 44 150 64 Q125 54 100 64 Z" fill="'+INK+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<path d="M99 65 Q125 53 151 65 L151 73 Q125 61 99 73 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<circle cx="125" cy="62" r="3.6" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.5"/>' +
    '<path d="M110 62 C100 48 84 38 62 38 C74 48 86 58 92 68 C98 71 106 68 110 62 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M104 61 C92 51 80 44 66 40" fill="none" stroke="'+INK+'" stroke-width="1.4"/>' +
    '<path d="M96 50 C92 46 88 44 84 42 M100 58 C94 54 88 50 82 46" stroke="'+INK+'" stroke-width="1.1" fill="none" opacity=".55"/>';
}

/* ---- J♥ 拉伊尔 Lahire：鸢尾军旗 · 金甲红袖 · 叉腰 · 白翎 ---- */
function halfLahire(){
  return archBg(BLU, YEL) +
    '<g opacity=".55">' + fleur(72, 102, 1.0, YEL, YEL) + fleur(178, 102, 1.0, YEL, YEL) + '<circle cx="84" cy="88" r="1.5" fill="'+YEL+'"/><circle cx="168" cy="88" r="1.5" fill="'+YEL+'"/></g>' +
    '<path d="M46 175 C48 142 72 114 102 106 L148 106 C178 114 202 142 204 175 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M125 116 V175" stroke="'+INK+'" stroke-width="1.4" opacity=".5"/>' +
    '<path d="M100 130 Q125 140 150 130" fill="none" stroke="'+INK+'" stroke-width="1.4" opacity=".5"/>' +
    '<path d="M88 146 Q125 158 162 146" fill="none" stroke="'+INK+'" stroke-width="1.4" opacity=".5"/>' +
    '<g fill="'+INK+'" opacity=".55"><circle cx="104" cy="120" r="1.5"/><circle cx="146" cy="120" r="1.5"/><circle cx="94" cy="138" r="1.4"/><circle cx="156" cy="138" r="1.4"/></g>' +
    '<path d="M56 164 Q125 172 194 164 L194 175 L56 175 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<path d="M104 106 Q125 124 146 106 L146 116 Q125 134 104 116 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    sym('<g transform="rotate(-18 70 126)"><ellipse cx="70" cy="126" rx="15" ry="11.5" fill="'+RED+'" stroke="'+INK+'" stroke-width="2.2"/><path d="M61 122 q9 5.4 18 3.6 M59 129 q9 5.4 20 3.6" fill="none" stroke="'+INK+'" stroke-width="1.2" opacity=".5"/></g>') +
    '<path d="M72 133 L55 151 L80 160" fill="none" stroke="'+INK+'" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M72 133 L55 151 L80 160" fill="none" stroke="'+RED+'" stroke-width="5.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    handStd(84, 159, 7.5) +
    '<rect x="196.5" y="46" width="4.6" height="112" fill="'+BRN+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<circle cx="198.8" cy="48" r="4.2" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<path d="M196 56 C182 52 166 62 148 54 L157 71 L148 88 C166 94 184 86 196 90 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M196 61 C182 57 168 66 154 60" fill="none" stroke="'+YEL+'" stroke-width="1.8" opacity=".9"/>' +
    '<path d="M196 85 C182 81 168 89 154 83" fill="none" stroke="'+YEL+'" stroke-width="1.8" opacity=".9"/>' +
    fleur(175, 71, 1.25, YEL, INK) +
    '<path d="M174 122 Q187 123 196 116" fill="none" stroke="'+INK+'" stroke-width="9.5" stroke-linecap="round"/>' +
    '<path d="M174 122 Q187 123 196 116" fill="none" stroke="'+RED+'" stroke-width="5.8" stroke-linecap="round"/>' +
    handStd(198, 115, 8) +
    sym('<path d="M105 66 C100 78 100 92 105 103 L111 97 C108 90 108 78 111 70 Z" fill="'+INK+'"/>') +
    '<path d="M111 78 C111 61 117 54 125 54 C133 54 139 61 139 78 C139 93 134 103 125 106 C116 103 111 93 111 78 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    '<path d="M112 72 L122 75.5 M128 75.5 L138 72" stroke="'+INK+'" stroke-width="2.8" stroke-linecap="round"/>' +
    '<path d="M125 78 L123.8 89 Q125.8 91.2 128.6 90" stroke="'+INK+'" stroke-width="1.7" fill="none" stroke-linecap="round"/>' +
    '<path d="M125 94 C121 96 116 95.6 113.6 92.6 C113 90.6 113.4 88.6 114.6 87.6 C114.2 90 115.6 92.4 118 93.4 C120.4 94.2 122.8 94.4 125 95 C127.2 94.4 129.6 94.2 132 93.4 C134.4 92.4 135.8 90 135.4 87.6 C136.6 88.6 137 90.6 136.4 92.6 C134 95.6 129 96 125 94 Z" fill="'+INK+'"/>' +
    '<path d="M119 100.6 Q125 103 131 100.6" fill="none" stroke="'+INK+'" stroke-width="1.9" stroke-linecap="round"/>' +
    '<path d="M118 102.6 C120 111 122.6 119 125 127 C127.4 119 130 111 132 102.6 C129 105.4 121 105.4 118 102.6 Z" fill="'+INK+'"/>' +
    '<path d="M103 66 C102 46 116 38 128 40 C142 42 148 54 147 66 Q125 56 103 66 Z" fill="'+INK+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<path d="M101 66 Q125 54 149 66 L149 74 Q125 62 101 74 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<circle cx="125" cy="64" r="3.4" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.5"/>' +
    '<path d="M104 66 C92 60 82 64 74 74 C84 77 96 74 104 72 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M100 67 C90 65 82 68 76 73" fill="none" stroke="'+INK+'" stroke-width="1.2" opacity=".6"/>';
}

/* ---- J♣ 兰斯洛特 Lancelot：侧脸 · 出鞘长剑 · 手持剑鞘 · 羽帽 ---- */
function halfLancelot(){
  return archBg(RED, YEL) +
    '<g fill="'+YEL+'" opacity=".7"><polygon points="'+starPoints(70, 102, 4, 4.6, 1.5)+'"/><polygon points="'+starPoints(180, 104, 4, 4.2, 1.4)+'"/><circle cx="82" cy="88" r="1.5"/><circle cx="170" cy="88" r="1.5"/><circle cx="66" cy="122" r="1.4"/><circle cx="186" cy="122" r="1.4"/></g>' +
    '<path d="M46 175 C48 142 72 114 102 106 L148 106 C178 114 202 142 204 175 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M150 106 C134 118 108 144 80 166 L90 175 L100 167 C124 147 148 124 162 112 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<rect x="72" y="160" width="106" height="7.5" rx="3.5" fill="'+BLU+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<path d="M108 106 Q125 120 142 106 L142 115 Q125 129 108 115 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<rect x="60" y="78" width="7.6" height="74" rx="3" fill="'+INK+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<rect x="58.6" y="76" width="10.4" height="9" rx="2" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.6"/>' +
    '<rect x="58.6" y="104" width="10.4" height="4.6" rx="1.6" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.4"/>' +
    '<rect x="58.6" y="130" width="10.4" height="4.6" rx="1.6" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.4"/>' +
    '<rect x="58.6" y="142" width="10.4" height="11" rx="3" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.6"/>' +
    cuff(74, 146, -33, YEL) + handStd(64, 134, 8.5) +
    cuff(189, 146, -10, YEL) + swordRight(RED, YEL) +
    '<path d="M122 100 L134 97 L136 118 L117 118 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<path d="M120 52 C136 52 148 64 150 82 C152 100 156 118 148 132 C144 140 134 142 126 136 L130 124 C138 128 142 120 141 104 C140 88 136 74 127 64 Z" fill="'+INK+'"/>' +
    '<circle cx="146" cy="122" r="6" fill="'+INK+'"/><circle cx="138" cy="134" r="5.6" fill="'+INK+'"/>' +
    '<path d="M130 52 C118 52 112 58 110 66 C108 70 106 74 102 82 C99 86 100 90 104 91 C104 94 104 97 106 99 C105 102 107 105 110 107 C116 109 123 109 129 106 C139 101 146 92 147 80 C148 64 141 52 130 52 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M110 71.5 Q117 68 124 70.5" stroke="'+INK+'" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
    '<path d="M104 95 Q108 94 111 96 Q108 98 104 96.6 Z" fill="'+LIPS+'" stroke="'+INK+'" stroke-width="1.1"/>' +
    '<path d="M134 78 C138 76.6 140 81 138 85.4 C136.6 87.6 134.6 86.6 134 84.6 C136 84 137 82 136 80 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<path d="M110 64 C105 68 104 78 108 86 L113 81 C110 77 110 71 114 66 Z" fill="'+INK+'"/>' +
    '<path d="M143 64 C152 48 164 38 178 36 C170 48 162 60 154 74 C150 74 146 70 143 64 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M148 66 C156 54 165 45 174 40" fill="none" stroke="'+INK+'" stroke-width="1.3"/>' +
    '<path d="M156 56 C160 52 164 48 170 42 M154 66 C158 62 160 58 164 52" fill="none" stroke="'+INK+'" stroke-width="1" opacity=".5"/>' +
    '<path d="M108 66 C106 46 132 42 148 58 C150 64 148 70 144 72 C132 62 118 60 108 66 Z" fill="'+INK+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<path d="M107 66 C118 58 134 60 147 70" stroke="'+YEL+'" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
    '<circle cx="124" cy="62" r="3.2" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.4"/>';
}

/* ---- J♦ 赫克托耳 Hector：红鬃铜盔 · 金星圆盾 · 长剑 · 金甲红裙 ---- */
function halfHector(){
  var riv = '', i, a;
  for(i = 0; i < 8; i++){
    a = i * Math.PI / 4;
    riv += '<circle cx="' + (66 + 18.2 * Math.cos(a)).toFixed(1) + '" cy="' + (138 + 18.2 * Math.sin(a)).toFixed(1) + '" r="1.25" fill="'+INK+'"/>';
  }
  return archBg(INK, YEL) +
    '<g fill="'+YEL+'" opacity=".7"><circle cx="74" cy="100" r="2"/><circle cx="178" cy="100" r="2"/><circle cx="84" cy="88" r="1.4"/><circle cx="170" cy="88" r="1.4"/><circle cx="66" cy="118" r="1.4"/><circle cx="186" cy="118" r="1.4"/></g>' +
    '<path d="M46 175 C48 142 72 114 102 106 L148 106 C178 114 202 142 204 175 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<g fill="'+RED+'" stroke="'+INK+'" stroke-width="1.8">' +
      '<rect x="62" y="156" width="14" height="19" rx="3"/><rect x="80" y="157" width="14" height="18" rx="3"/><rect x="98" y="157" width="14" height="18" rx="3"/><rect x="116" y="157" width="14" height="18" rx="3"/><rect x="134" y="157" width="14" height="18" rx="3"/><rect x="152" y="157" width="14" height="18" rx="3"/><rect x="170" y="156" width="14" height="19" rx="3"/>' +
    '</g>' +
    '<rect x="56" y="146" width="138" height="11" rx="3" fill="'+BLU+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<circle cx="125" cy="151.5" r="5.5" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8"/><circle cx="125" cy="151.5" r="2.2" fill="'+RED+'"/>' +
    '<path d="M104 118 Q125 130 146 118" fill="none" stroke="'+INK+'" stroke-width="1.4" opacity=".5"/>' +
    '<path d="M125 124 V146" stroke="'+INK+'" stroke-width="1.4" opacity=".5"/>' +
    '<rect x="116" y="98" width="18" height="12" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.8"/>' +
    '<path d="M90 124 Q79 128 76 134" fill="none" stroke="'+INK+'" stroke-width="11" stroke-linecap="round"/>' +
    '<path d="M90 124 Q79 128 76 134" fill="none" stroke="'+YEL+'" stroke-width="7" stroke-linecap="round"/>' +
    '<circle cx="66" cy="138" r="21.5" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2.4"/>' +
    riv +
    '<circle cx="66" cy="138" r="15.5" fill="'+BLU+'" stroke="'+INK+'" stroke-width="2"/>' +
    '<polygon points="'+starPoints(66, 138, 8, 9.2, 3.7)+'" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="1.2" stroke-linejoin="round"/>' +
    cuff(189, 146, -10, YEL) + swordRight(RED, YEL) +
    '<g fill="'+BRN+'" stroke="'+INK+'" stroke-width="1.5"><circle cx="104" cy="92" r="5.4"/><circle cx="146" cy="92" r="5.4"/><circle cx="102" cy="101" r="5"/><circle cx="148" cy="101" r="5"/></g>' +
    '<path d="M110 78 C110 62 117 56 125 56 C133 56 140 62 140 78 C140 93 134 103 125 106 C116 103 110 93 110 78 Z" fill="'+PAPER+'" stroke="'+INK+'" stroke-width="2.2"/>' +
    '<path d="M112 76.5 L122 79 M128 79 L138 76.5" stroke="'+INK+'" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M118 99.4 Q125 97.6 132 99.4" fill="none" stroke="'+INK+'" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M121 102.6 Q125 104 129 102.6" fill="none" stroke="'+INK+'" stroke-width="1.4" opacity=".55" stroke-linecap="round"/>' +
    '<path d="M104 61 C101 47 116 36 134 37 C152 38 168 48 171 62 C173 69 170 75 165 75 C163 61 152 48 136 48 C122 48 112 54 108 67 Z" fill="'+RED+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M116 49 C124 41 140 39 154 47 M111 56 C120 45 138 41 150 45" fill="none" stroke="'+INK+'" stroke-width="1.2" opacity=".45"/>' +
    '<path d="M102 74 C102 54 114 44 128 44 C144 44 154 56 154 74 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M108 50 C116 43 128 41 140 44" fill="none" stroke="'+PAPER+'" stroke-width="2" opacity=".6" stroke-linecap="round"/>' +
    '<path d="M100 72 Q127 64 154 72 L154 79 Q127 71 100 79 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<g fill="'+RED+'"><circle cx="110" cy="72.6" r="1.7"/><circle cx="125" cy="70.4" r="1.9"/><circle cx="140" cy="72.6" r="1.7"/></g>' +
    '<path d="M101 76 L108 78 L109 98 L103 93 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M153 76 L146 78 L145 98 L151 93 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M123.5 74 L126.5 74 L126 92 L125 95 L124 92 Z" fill="'+YEL+'" stroke="'+INK+'" stroke-width="1.8" stroke-linejoin="round"/>';
}

var COURT = {
  'spade-13': halfDavid, 'heart-13': halfCharles, 'club-13': halfAlexander, 'diamond-13': halfCaesar,
  'spade-12': halfPallas, 'heart-12': halfJudith, 'club-12': halfArgine, 'diamond-12': halfRachel,
  'spade-11': halfHogier, 'heart-11': halfLahire, 'club-11': halfLancelot, 'diamond-11': halfHector
};

var COURT_INFO = {
  'spade-13': { name:'大卫王', en:'King David', title:'以色列之王', tags:['竖琴','金冠','长剑','卷发长须'], lore:'英式牌面的黑桃 K 即大卫王。卷发长须、头戴金冠，一手扶竖琴（《诗篇》之琴），一手按长剑；红袍外披白鼬披肩，蓝底金星。' },
  'heart-13': { name:'查理王', en:'King Charles', title:'自刎之心', tags:['剑举脑后','八字须','尖髯','蓝袍金领'], lore:'红桃 K 通称“自刎国王（Suicide King）”：长剑高举脑后、剑刃弯过王冠，另一手按于胸前。长脸、上翘八字须、尖髯，蓝袍金领，金珠纽扣。' },
  'club-13': { name:'亚历山大大帝', en:'Alexander the Great', title:'征服王', tags:['十字圣球','长剑','棕卷发','红斗篷'], lore:'梅花 K 即亚历山大大帝。棕色卷发与卷髯，一手托十字圣球（globus cruciger，象征君临天下），一手持长剑；红斗篷下蓝衣，胸前缀维吉纳金星。' },
  'diamond-13': { name:'凯撒', en:'Julius Caesar', title:'罗马独裁官', tags:['侧脸','月桂冠','罗马战斧','敕令卷轴'], lore:'方块 K 是整副牌中唯一侧脸示人的国王——凯撒。月桂冠束发系红带，一手举罗马战斧，一手握敕令卷轴；红袍白托加，玄底金饰。' },
  'spade-12': { name:'帕拉斯', en:'Pallas Athena', title:'智慧与战争女神', tags:['猫头鹰','长矛','金冠','白袍金饰'], lore:'黑桃 Q 为帕拉斯·雅典娜。金冠长发，右手握红缨长矛，左手托一只小猫头鹰（智慧之鸟）；白袍金领，腰束蓝带，玄底金星。' },
  'heart-12': { name:'犹滴', en:'Judith', title:'圣经女英雄', tags:['玫瑰','短剑','垂纱','红袍金饰'], lore:'红桃 Q 为犹滴（Judith）。珠冠垂纱，一手拈红玫瑰，一手执短剑下垂；神情端静，红袍白襟，金饰点缀，黄底红纹。' },
  'club-12': { name:'阿金', en:'Argine', title:'王后之名', tags:['鸢尾王杖','白百合','红披风','棕发辫'], lore:'梅花 Q 名“阿金（Argine）”，是 Regina（王后）的变位字。鸢尾花冠，红披风镶白鼬边，棕发垂辫；一手持鸢尾王杖，一手举白百合，蓝底金鸢尾。' },
  'diamond-12': { name:'拉结', en:'Rachel', title:'井畔新娘', tags:['青花水罐','康乃馨','珠冠','蓝裙'], lore:'方块 Q 为拉结（Rachel）。珠冠长卷发，一手拈康乃馨，一手托青花水罐——记她井畔遇雅各的故事；蓝裙金边，红底金露。' },
  'spade-11': { name:'霍吉尔', en:'Hogier the Dane', title:'丹麦勇士', tags:['长戟','羽饰软帽','举掌当胸','红袍金带'], lore:'黑桃 J 为丹麦勇士霍吉尔。棕卷发，软帽插一支大红翎，红袍金缘斜披金带；一手持长戟，一手举掌当胸。' },
  'heart-11': { name:'拉伊尔', en:'La Hire', title:'百年战争队长', tags:['鸢尾军旗','金甲红袖','羽帽白翎','叉腰'], lore:'红桃 J 为拉伊尔（Étienne de Vignolles）。瘦脸短须，金甲红袖；一手擎红底金鸢尾的军旗，一手叉腰，软帽垂一支白翎。' },
  'club-11': { name:'兰斯洛特', en:'Sir Lancelot', title:'湖上骑士', tags:['侧脸','出鞘长剑','剑鞘','羽帽'], lore:'梅花 J 为湖上骑士兰斯洛特，侧脸示人。一手拔剑出鞘，一手握住黑鞘金饰；白袍斜披红绶，黑绒帽插白羽，红底金星。' },
  'diamond-11': { name:'赫克托耳', en:'Hector of Troy', title:'特洛伊城墙', tags:['红鬃铜盔','金星圆盾','短剑','金甲红裙'], lore:'方块 J 为特洛伊王子赫克托耳。红鬃青铜盔、护颊鼻梁俱全，左臂挽蓝地白星圆盾，右手持剑；金甲下红皮条裙，玄底金饰。' }
};

/* ---------- 合成经典牌面中央的立绘 SVG ---------- */
/* 主站牌面不放外框与米色衬底：只叠两幅半身立绘（各自的拱形底纹 + 全部持物），
   viewBox 直接收在立绘实际外接范围（x 41–209，y 34–316），高度交给 .card-center--court 控制，
   人物尽量放大；左上/右下的角标在两侧自然让开。 */
function courtHTML(suitKey, rank) {
  var fn = COURT[suitKey + '-' + rank];
  if (!fn) return '';
  var half = fn();
  return '<span class="court court--art"><svg viewBox="41 34 168 282" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
    half +
    '<g transform="rotate(180 125 175)">' + half + '</g>' +
    '</svg></span>';
}

window.CourtArt24 = { svg: courtHTML, info: COURT_INFO, has: function (suitKey, rank) { return !!COURT[suitKey + '-' + rank]; } };
})();
