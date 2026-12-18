const FILES = [{ file: 'galaxy' }, { file: 'player' }, { file: 'wall_0' }, { file: 'wall_1' }, { file: 'score_0' }, { file: 'score_1' }, { file: 'score_2' }, { file: 'score_3' }, { file: 'score_4' }, { file: 'score_5' }, { file: 'enemy' }, { file: 'effect_player_0' }, { file: 'effect_player_1' }, { file: 'effect_player_2' }, { file: 'effect_player_3' }, { file: 'effect_enemy' }, { file: 'flash' }, { file: 'particle' }, { file: 'ui/btn_pause' }, { file: 'ui/btn_wide' }, { file: 'ui/panel_small' }, { file: 'ui/dim' }];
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
function bmc(parent, name, text, x, y, scale) {
  const r = bm(parent, name, text, x, y, scale, 1);
  r.label.verticalAlign = C.Label.VerticalAlign.CENTER;
  r.node.getComponent(C.UITransform).setAnchorPoint(0.5, 0.5);
  return r;
}
function img(parent, name, file, fw, fh, x, y) {
  const n = sprite(parent, name, 0, 0, { file: file, fw: fw, fh: fh });
  n.setPosition(x, y, 0);
  return n;
}
function anchor(n, ax, ay) { n.getComponent(C.UITransform).setAnchorPoint(ax, ay); }

root.getComponent(C.UITransform).setAnchorPoint(0.5, 0.5);
root.setPosition(0, 0, 0);
stretch(root);

const galaxy = sprite(root, 'Galaxy', 0, 0, { file: 'galaxy', fw: 8583, fh: 6141 });
galaxy.setPosition(266 - 540, 960 - 357, 0);

const world = group(root, 'World', {});
const background = group(world, 'Background', {});
const objects = group(world, 'Objects', {});
const playerLayer = group(world, 'PlayerLayer', {});

const player = sprite(playerLayer, 'Player', 0, 0, { file: 'player', fw: 228.6, fh: 180.9 });
anchor(player, 0.5, 0.493);
const playerFade = fadeOf(player);

const top = group(root, 'TopGroup', { w: 1080, h: 1, ax: 0.5, ay: 1 });
top.setPosition(0, 960, 0);
pin(top, 'top');
const tutorial = bm(top, 'Tutorial', 'Tap to change direction.', 0, -159, 0.8, 0);
const tutorialFade = fadeOf(tutorial.node);

const pauseBtn = img(top, 'PauseButton', 'ui/btn_pause', 130, 130, -540 + 40 + 65, -30 - 65);
const pauseButton = pauseBtn.addComponent(C.Button);
pauseButton.transition = C.Button.Transition.SCALE;
pauseButton.zoomScale = 1.1;

const bottom = group(root, 'BottomGroup', { w: 1080, h: 1, ax: 0.5, ay: 0 });
bottom.setPosition(0, -960, 0);
pin(bottom, 'bottom');
const scoreText = bm(bottom, 'ScoreText', '0', 0, 1920 - 1598, 2, 0);
const scoreFade = fadeOf(scoreText.node);

const pausePopup = group(root, 'PausePopup', {});
pausePopup.active = false;
const pauseDim = img(pausePopup, 'Dim', 'ui/dim', 16, 16, 0, 0);
pauseDim.setScale(500, 500, 1);
pauseDim.addComponent(C.BlockInputEvents);
const pausePanel = img(pausePopup, 'Panel', 'ui/panel_small', 760, 640, 0, 0);
bmc(pausePanel, 'Title', 'PAUSED', 0, 320 - 75, 0.8);
function pauseAction(name, text, y) {
  const b = img(pausePanel, name, 'ui/btn_wide', 460, 140, 0, y);
  b.addComponent(C.Button).transition = C.Button.Transition.NONE;
  bmc(b, 'Label', text, 0, 0, 0.8);
  return b.getComponent(C.Button);
}
const resumeButton = pauseAction('ResumeButton', 'RESUME', 50);
const menuButton = pauseAction('MenuButton', 'MENU', -150);

const templates = group(root, 'Templates', {});
templates.active = false;

function frameList(prefix, count) {
  const out = [];
  for (let i = 0; i < count; i++) out.push(_frames[prefix + i]);
  return out;
}
function template(name, file, w, h, ay) {
  const n = sprite(templates, name, 0, 0, { file: file, fw: w, fh: h });
  if (ay != null) anchor(n, 0.5, ay);
  setOpacity(n, 1);
  const fx = n.addComponent(cls('Fx'));
  fx.fade = fadeOf(n);
  return { node: n, fx: fx };
}

const wallRed = template('WallRed', 'wall_0', 560, 560);
const wallGray = template('WallGray', 'wall_1', 560, 560);

const coin = template('Coin', 'score_0', 130, 130);
coin.fx.sine = coin.node.addComponent(cls('SinePulse'));
coin.fx.anim = coin.node.addComponent(cls('FrameAnim'));
coin.fx.anim.frames = [_frames.score_0, _frames.score_1, _frames.score_2, _frames.score_3, _frames.score_4, _frames.score_5];
coin.fx.anim.fps = 8;

const enemy = template('Enemy', 'enemy', 121, 116.6);

const playerTrail = template('PlayerTrail', 'effect_player_0', 162, 69);
playerTrail.fx.anim = playerTrail.node.addComponent(cls('FrameAnim'));
playerTrail.fx.anim.frames = [_frames.effect_player_0, _frames.effect_player_1, _frames.effect_player_2, _frames.effect_player_3];
playerTrail.fx.anim.fps = 6;

const enemyTrail = template('EnemyTrail', 'effect_enemy', 110, 102, 0.482);

const flash = template('Flash', 'flash', 9000, 6000);

const burstNode = group(templates, 'Burst', { w: 1, h: 1 });
setOpacity(burstNode, 1);
const burstFx = burstNode.addComponent(cls('Fx'));
burstFx.fade = fadeOf(burstNode);
burstFx.burst = burstNode.addComponent(cls('Burst'));
const dots = [];
for (let i = 0; i < 16; i++) dots.push(sprite(burstNode, 'Dot', 0, 0, { file: 'particle', fw: 15, fh: 15 }));
burstFx.burst.dots = dots;

const gs = root.addComponent(cls('GameScreen'));
gs.world = world;
gs.backgroundLayer = background;
gs.objectsLayer = objects;
gs.playerNode = player;
gs.playerFade = playerFade;
gs.wallRedTemplate = wallRed.node;
gs.wallGrayTemplate = wallGray.node;
gs.coinTemplate = coin.node;
gs.enemyTemplate = enemy.node;
gs.playerTrailTemplate = playerTrail.node;
gs.enemyTrailTemplate = enemyTrail.node;
gs.burstTemplate = burstNode;
gs.flashTemplate = flash.node;
gs.scoreText = scoreText.label;
gs.scoreFade = scoreFade;
gs.tutorialFade = tutorialFade;
gs.pauseButton = pauseButton;
gs.pausePopup = pausePopup;
gs.resumeButton = resumeButton;
gs.menuButton = menuButton;
