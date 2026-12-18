const FILES = [{ file: 'ui/btn_rank' }, { file: 'ui/btn_history' }, { file: 'ui/btn_guide' }, { file: 'ui/btn_close' }, { file: 'ui/panel_list' }, { file: 'ui/panel_guide' }, { file: 'ui/row_hilite' }, { file: 'ui/dim' }, { file: 'player' }, { file: 'score_0' }, { file: 'enemy' }, { file: 'wall_0' }];
const C = cc;
const FONT = await _load('14c1cd7a-5501-45a6-b7fb-4a92abca37eb');
const cls = (n) => C.js.getClassByName(n);

function stretch(n) {
  const w = n.addComponent(C.Widget);
  w.isAlignTop = w.isAlignBottom = w.isAlignLeft = w.isAlignRight = true;
  w.top = w.bottom = w.left = w.right = 0;
  w.alignMode = C.Widget.AlignMode.ALWAYS;
}
function pin(n, edge) {
  const w = n.addComponent(C.Widget);
  if (edge === 'top') { w.isAlignTop = true; w.top = 0; } else { w.isAlignBottom = true; w.bottom = 0; }
  w.isAlignHorizontalCenter = true;
  w.horizontalCenter = 0;
  w.alignMode = C.Widget.AlignMode.ALWAYS;
  n.addComponent(cls('SafeArea')).top = edge === 'top';
}
function bm(parent, name, text, x, y, scale, opacity) {
  const [n, ut] = _node(parent, name);
  const lb = n.addComponent(C.Label);
  lb.useSystemFont = false;
  lb.font = FONT;
  lb.string = text;
  lb.fontSize = 98 * scale;
  lb.lineHeight = 98 * scale;
  lb.overflow = C.Label.Overflow.NONE;
  lb.horizontalAlign = C.Label.HorizontalAlign.CENTER;
  lb.verticalAlign = C.Label.VerticalAlign.TOP;
  lb.color = C.Color.WHITE.clone();
  ut.setAnchorPoint(0.5, 1);
  n.setPosition(x, y, 0);
  setOpacity(n, opacity);
  return { node: n, label: lb };
}
function fadeOf(n) { return n.addComponent(cls('Fade')); }

const ALIGN = { left: C.Label.HorizontalAlign.LEFT, center: C.Label.HorizontalAlign.CENTER, right: C.Label.HorizontalAlign.RIGHT };
function bmx(parent, name, text, x, y, scale, ax, align, opacity) {
  const [n, ut] = _node(parent, name);
  const lb = n.addComponent(C.Label);
  lb.useSystemFont = false;
  lb.font = FONT;
  lb.string = text;
  lb.fontSize = 98 * scale;
  lb.lineHeight = 98 * scale;
  lb.overflow = C.Label.Overflow.NONE;
  lb.horizontalAlign = ALIGN[align];
  lb.verticalAlign = C.Label.VerticalAlign.CENTER;
  lb.color = C.Color.WHITE.clone();
  ut.setAnchorPoint(ax, 0.5);
  n.setPosition(x, y, 0);
  setOpacity(n, opacity);
  return { node: n, label: lb };
}
function img(parent, name, file, fw, fh, w, h, x, y) {
  const n = sprite(parent, name, 0, 0, { file: file, fw: fw, fh: fh, w: w, h: h });
  n.setPosition(x, y, 0);
  return n;
}
function button(n, transition) {
  const b = n.addComponent(C.Button);
  b.transition = transition;
  if (transition === C.Button.Transition.SCALE) b.zoomScale = 1.1;
  return b;
}
function popupShell(parent, name, panelFile, pw, ph, title) {
  const shell = group(parent, name, {});
  shell.active = false;
  const dim = img(shell, 'Dim', 'ui/dim', 16, 16, 8000, 8000, 0, 0);
  dim.addComponent(C.BlockInputEvents);
  const panel = img(shell, 'Panel', panelFile, pw, ph, pw, ph, 0, 0);
  bmx(panel, 'Title', title, 0, ph / 2 - 75, 0.8, 0.5, 'center', 1);
  const close = img(panel, 'Close', 'ui/btn_close', 100, 100, 100, 100, pw / 2 - 70, ph / 2 - 75);
  button(close, C.Button.Transition.SCALE);
  return { shell: shell, panel: panel, close: close };
}
function listPopup(parent, name, title, className, cols, withYou) {
  const s = popupShell(parent, name, 'ui/panel_list', 920, 1240, title);
  const list = group(s.panel, 'List', { w: 840, h: 896 });
  list.setPosition(0, 2, 0);
  list.addComponent(C.Mask).type = C.Mask.Type.GRAPHICS_RECT;
  const content = group(list, 'Content', { w: 840, h: 0, ax: 0.5, ay: 1 });
  content.setPosition(0, 448, 0);
  const sv = list.addComponent(C.ScrollView);
  sv.content = content;
  sv.horizontal = false;
  sv.vertical = true;
  sv.inertia = true;
  sv.elastic = true;
  const rowNode = group(s.shell, 'RowTemplate', { w: 840, h: 64 });
  rowNode.active = false;
  const hilite = img(rowNode, 'Hilite', 'ui/row_hilite', 840, 64, 840, 64, 0, 0);
  hilite.active = false;
  const row = rowNode.addComponent(cls('ListRow'));
  row.hilite = hilite;
  row.a = bmx(rowNode, 'A', '', cols[0][0], 0, 0.4, cols[0][1], cols[0][2], 0.8).label;
  row.b = bmx(rowNode, 'B', '', cols[1][0], 0, 0.4, cols[1][1], cols[1][2], 0.8).label;
  row.c = bmx(rowNode, 'C', '', cols[2][0], 0, 0.4, cols[2][1], cols[2][2], 0.8).label;
  const status = bmx(s.panel, 'Status', '', 0, 2, 0.6, 0.5, 'center', 0.8);
  const popup = s.shell.addComponent(cls(className));
  popup.closeButton = s.close.getComponent(C.Button);
  popup.scrollView = sv;
  popup.content = content;
  popup.rowTemplate = row;
  popup.statusLabel = status.label;
  if (withYou) {
    const you = bmx(s.panel, 'You', '', 0, -530, 0.5, 0.5, 'center', 0.8);
    you.node.active = false;
    popup.youLabel = you.label;
  }
  return popup;
}

root.getComponent(C.UITransform).setAnchorPoint(0.5, 0.5);
root.setPosition(0, 0, 0);
stretch(root);

const galaxy = sprite(root, 'Galaxy', 0, 0, { file: 'galaxy', fw: 8583, fh: 6141 });
galaxy.setPosition(625 - 540, 960 - 621, 0);

const top = group(root, 'TopGroup', { w: 1080, h: 1, ax: 0.5, ay: 1 });
top.setPosition(0, 960, 0);
pin(top, 'top');

const logo = sprite(top, 'Logo', 0, 0, { file: 'logo', fw: 875, fh: 460 });
logo.getComponent(C.UITransform).setAnchorPoint(0.512, 0.5);
logo.setPosition(0, -309, 0);
const logoSine = logo.addComponent(cls('SinePulse'));

const start = bm(top, 'Start', 'double-tap to start', 0, -596, 0.5, 1);
const startFade = fadeOf(start.node);
const rec1 = bm(top, 'Record1', 'Congratulations,', 0, -716, 0.7, 0.8);
const rec2 = bm(top, 'Record2', 'new record!', 0, -821, 0.7, 0.8);
rec1.node.active = false;
rec2.node.active = false;

const bestLabel = bm(root, 'BestLabel', 'Best:', 0, 960 - 1047, 1, 0);
const bestValue = bm(root, 'BestValue', '0', 0, 960 - 1126, 2, 0);

const bottom = group(root, 'BottomGroup', { w: 1080, h: 1, ax: 0.5, ay: 0 });
bottom.setPosition(0, -960, 0);
pin(bottom, 'bottom');
const scoreLabel = bm(bottom, 'ScoreLabel', 'Score:', 0, 1920 - 1505, 1, 0);
const scoreValue = bm(bottom, 'ScoreValue', '0', 0, 1920 - 1590, 2, 0);

const SCALE = C.Button.Transition.SCALE;
const rankBtn = img(root, 'RankButton', 'ui/btn_rank', 150, 150, 150, 150, -210, 960 - 1410);
const historyBtn = img(root, 'HistoryButton', 'ui/btn_history', 150, 150, 150, 150, 0, 960 - 1410);
const guideBtn = img(root, 'GuideButton', 'ui/btn_guide', 150, 150, 150, 150, 210, 960 - 1410);
button(rankBtn, SCALE);
button(historyBtn, SCALE);
button(guideBtn, SCALE);

const rankPopup = listPopup(root, 'RankPopup', 'RANKING', 'RankPopup', [[-400, 0, 'left'], [-310, 0, 'left'], [400, 1, 'right']], true);
const historyPopup = listPopup(root, 'HistoryPopup', 'HISTORY', 'HistoryPopup', [[-400, 0, 'left'], [170, 1, 'right'], [400, 1, 'right']], false);

const gs = popupShell(root, 'GuidePopup', 'ui/panel_guide', 920, 1180, 'HOW TO PLAY');
function guideLine(y, text) {
  const t = bmx(gs.panel, 'Text', text, -190, y, 0.45, 0, 'left', 0.8);
  t.label.overflow = C.Label.Overflow.RESIZE_HEIGHT;
  t.label.enableWrapText = true;
  t.node.getComponent(C.UITransform).setContentSize(590, 100);
}
img(gs.panel, 'Player', 'player', 182, 144, 150, 119, -300, 300);
guideLine(300, 'Tap to change direction');
img(gs.panel, 'Coin', 'score_0', 100, 100, 110, 110, -300, 70);
guideLine(70, 'Collect coins to score');
img(gs.panel, 'Wall', 'wall_0', 350, 350, 100, 100, -350, -160);
img(gs.panel, 'Enemy', 'enemy', 66, 64, 80, 78, -255, -160);
guideLine(-160, 'Avoid asteroids and planets');
bmx(gs.panel, 'Text', 'Double-tap to start', 0, -390, 0.5, 0.5, 'center', 0.8);
const guidePopup = gs.shell.addComponent(cls('GuidePopup'));
guidePopup.closeButton = gs.close.getComponent(C.Button);

const ms = root.addComponent(cls('MenuScreen'));
ms.logoSine = logoSine;
ms.startFade = startFade;
ms.bestLabelFade = fadeOf(bestLabel.node);
ms.bestValueFade = fadeOf(bestValue.node);
ms.scoreLabelFade = fadeOf(scoreLabel.node);
ms.scoreValueFade = fadeOf(scoreValue.node);
ms.bestValue = bestValue.label;
ms.scoreValue = scoreValue.label;
ms.record1 = rec1.node;
ms.record2 = rec2.node;
ms.rankButton = rankBtn.getComponent(C.Button);
ms.historyButton = historyBtn.getComponent(C.Button);
ms.guideButton = guideBtn.getComponent(C.Button);
ms.rankPopup = rankPopup;
ms.historyPopup = historyPopup;
ms.guidePopup = guidePopup;
