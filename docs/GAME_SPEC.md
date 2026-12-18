# Orbital Adventure — Game Spec

STATUS: APPROVED (auto, từ source)

Nguồn sự thật cho code. Port 1:1 từ bản Construct 3 export.

## 0. Phạm vi

**Nguồn:** `D:/BeoNH/NewGame/reference/orbitalAdventure/` (Construct 3 export, không có source code JS gameplay).
- Logic: `data.json` → `project[6]` (event sheets), expression trong `scripts/c3runtime.js` (`C3_ExpressionFuncs`). Bản decode đọc được: [docs/SOURCE_EVENTS.txt](SOURCE_EVENTS.txt) — trích dẫn dạng `G#n` (sheet Gameplay event n), `M#n` (sheet Menu). Lưu ý decode in AND nhưng **G#18 và M#7 là OR-block**.
- Layout + instance: `data.json` → `project[5]` (Gameplay, Menu). Object type + frame: `project[3]`.
- Ảnh: `images/shared-0-sheet0..4.png`, `effectlose-sheet0.png`. Âm thanh: `media/*.ogg`. Ảnh chụp: `D:/BeoNH/NewGame/screenshots/`.
- Semantics runtime đã kiểm trong `c3runtime.js`: `Every` (catch-up rule §5.2), double-tap gesture (§4.1), Sine movement 5 = SIZE.

**Keep:** toàn bộ gameplay (1 mode, endless), menu, best score lưu local, tất cả 6 sfx, hiệu ứng (trail, flash thua, particle coin, sine coin/logo, fade).
**Dropped:** nút fullscreen (`ButtonScreen`, M#12–14, Browser plugin), service worker/offline, GamePix wrapper, mọi URL ngoài (trừ API platform §9).

**Thể loại:** endless arcade 1 chạm (zig-zag né thiên thạch, nhặt coin).
**Design:** 1080×1920, **dọc** (portrait). Canvas/scene đúng 1080×1920, không xoay camera.
**Luồng:** `Boot → Menu ⇄ Game` (thua → chờ 2s → Menu hiển thị Score/Best). Không có màn Result riêng: Menu chính là Result.

### Quyết định tự chọn
1. **Bước cố định 60 Hz.** Source di chuyển theo pixel/tick (vsync). Logic chạy step cố định `1/60 s` với accumulator; mỗi step = 1 tick C3. Accumulator tối đa 5 step/frame (tránh spiral).
2. **Góc player ban đầu = 225°** (source để 0° → tên lửa chĩa sang phải trong khi bay lên-trái tới lần chạm đầu; coi là lỗi hiển thị source). `side` ban đầu = 1 như source.
3. **Wall chọn màu 1 lần lúc spawn** (stream trang trí). Source G#21 đổi frame ngẫu nhiên **mỗi tick** khi on-screen → nhấp nháy 60 Hz, coi là lỗi source.
4. **Vật đã qua vẫn trôi hết màn hình** (user yêu cầu 2026-12-18). Gameplay giữ đúng source: vật có `y > player.y` coi là *đã qua* — không va chạm, không ăn được. Hiển thị: chỉ xoá khi `y > player.y + 1500` (`DESPAWN_BELOW_Y`, ngoài đáy màn hình kể cả máy 20:9 + bán kính wall). Source xoá ngay khi qua tâm player → vật biến mất giữa màn.
5. **Va chạm** = tứ giác player (xoay theo góc) vs hình tròn (Wall r=260, Enemy r=54, Score r=60). Bán kính = trung bình polygon source (Wall 255–266, Enemy 53–56, Score 60).
6. **Timer `Every` bắn ngay step đầu của mỗi ván** (đúng hành vi C3 từ ván thứ 2 vì game time chạy liên tục qua layout; ván đầu khác ≤1.5s, bỏ qua).
7. **Thua chỉ kích hoạt 1 lần** (source OR-trigger có thể bắn 2 lần nếu chạm wall+enemy cùng tick → 2 lần lose1; port 1 lần).
8. **Letterbox:** xem §4.0.
9. **Audio giữ `.ogg`** (máy không có ffmpeg; Cocos web hỗ trợ ogg trên Chrome/Firefox/Android/Safari ≥17). Ghi lại để thay mp3 nếu cần iOS cũ.
10. **Font:** SpriteFont source → BMFont (`.fnt` + png) dựng từ `shared-0-sheet1.png`, ô 93×98, bảng độ rộng ký tự lấy từ G#19.
11. **Desktop:** click chuột = chạm; Menu: double-click = double-tap; thêm phím Space/Enter = chạm (game) / bắt đầu (menu) cho desktop (không có trong source, không ảnh hưởng mobile).
12. **Logo cắt lại** (user yêu cầu 2026-12-18): frame atlas C3 (sheet2 y 1–701) cắt mất chữ "E" cuối "ADVENTURE" (lỗi source, chữ thật tới y 758). Port lấy y 60–760, cùng cỡ 700×368, anchor 0.512 để chữ nằm giữa, x = 540.

## 1. Asset

Tất cả copy/cắt từ folder gốc (tác giả gốc; dùng nội bộ như bản port). Frame có cờ `rotated` trong atlas phải xoay lại (CCW 90°) khi cắt; kiểm bằng mắt: tên lửa chĩa sang **phải**, logo chữ nằm ngang.

`assets/resources/textures/` (PNG, tên giữ theo object source):

| File | Nguồn (sheet, x,y,w,h, rotated) | Kích thước hiển thị | Origin |
|---|---|---|---|
| `galaxy.png` | sheet0 0,0,1500,1062 | 8583×6141 | 0.5,0.5 |
| `player.png` | sheet3 1,1,182,144 rot | 228.6×180.9 | 0.5,0.507 |
| `effect_player_0..3.png` | sheet3 (147\|218\|289\|360),1,162,69 rot | 162×69 | 0.5,0.5 |
| `enemy.png` | sheet3 431,1,66,64 rot | 121×116.6 | 0.5,0.5 |
| `effect_enemy.png` | sheet3 449,193,60,56 rot | 110×102, opacity 0.7 | 0.5,0.518 |
| `score_0..5.png` | sheet3 (129,257)(257,257)(385,257)(1,385)(129,385)(257,385) 100×100 | 130×130 | 0.5,0.5 |
| `wall_0.png` (đỏ), `wall_1.png` (xám) | sheet2 513,1 / 513,513 350×350 | 560×560 | 0.5,0.5 |
| `logo.png` | sheet2 1,60,700,368 rot (§0 #12) | 875×460 | 0.512,0.5 |
| `particle.png` | sheet4 16×16 (chấm cyan) | — | — |
| `flash.png` | effectlose 10×10 màu (231,48,41) | tile 9000×6000 | 0.5,0.5 |

Font: `assets/resources/fonts/spritefont.fnt` + `.png` (từ sheet1, trắng). Animation: EffectPlayer 6 fps loop 4 frame; Score 8 fps loop 6 frame. Wall không animate.

`assets/resources/audio/`: `touch.ogg, score.ogg, lose1.ogg, lose2.ogg, start.ogg, record.ogg`.

## 2. Save data
- Key `score_diag` (giữ tên source), value = best score (số nguyên, lưu dạng string). Mặc định 0 khi chưa có.
- Ghi khi vào Menu và `score > best` (M#7–8).
- Mọi key local đi qua `Save.key(base)`: `<base>_<username>` khi đã login, `base` khi offline (§9).
- Đã login: best lấy từ server (`/getHighestScore`) và ghi đè cache local của user; offline dùng local.

## 3. Bảng dữ liệu (G#2–18, layout Gameplay)

| Hằng | Giá trị | Nguồn |
|---|---|---|
| `TICK` | 1/60 s | §0 #1 |
| Player spawn | (440, 1420), angle 225, side 1 | layout Gameplay |
| `PLAYER_SPEED` | 20 px/tick | G#7–8 |
| Góc theo side | side 0 → 315°, side 1 → 225° (0°=phải, 90°=xuống, y-down) | G#7–8 |
| `ENEMY_SPEED` | 10 px/tick, hướng 90° (xuống) | G#10 |
| `TRAIL_EVERY` | 0.12 s | G#9 |
| `ROW_EVERY` | 1.5 s | G#11 |
| Row offset | wall x = P.x + {0, −1000, +1000, −2000, +2000}; score x = P.x ± 500; y = P.y − 2000 | G#11 |
| `difficulty` | khởi 5; enemy spawn mỗi `difficulty` s | G#12 |
| Enemy wave | x = P.x + random(400,1100), P.x − random(400,1100), P.x; y = P.y − 2000 | G#12 |
| Difficulty giảm | mỗi coin: nếu `difficulty > 1` thì `-= 0.1` (float JS, không làm tròn) | G#17 |
| Camera | tâm view = (P.x, P.y − 300) | G#3 |
| Thua → Menu | 2 s | G#18 |

Va chạm (§0 #5): player quad local (y-down, quanh origin, chưa xoay) = `(54.61,−75.58) (54.61,70.18) (−68.58,72.88) (−68.58,−78.28)`, xoay theo `angle`. Wall r 260, Enemy r 54, Score r 60.

## 4. Màn hình

### 4.0 Scale & letterbox
- **Cứng màn dọc, ưu tiên điện thoại** (user chốt 2026-12-18). Orientation project = portrait. Canvas design 1080×1920.
- Điện thoại dọc (h/w ≥ 1920/1080, gồm 19.5:9, 20:9): **Fit Width** — luôn lấp đầy ngang, phần dọc dư hiển thị thêm galaxy. Không vạch đen.
- Màn thấp hơn 16:9 (tablet, desktop): Fit Height, hai bên lộ thêm galaxy. Không xoay sang ngang, không layout ngang.
- Safe area (tai thỏ/home bar): HUD bám mép nằm trong safe area (`SafeArea` hoặc Widget theo safe rect).
- HUD/Text bám mép bằng Widget theo **vùng nhìn thấy**: phần trên (logo, tutorial) bám top, phần dưới (score) bám bottom, giữ khoảng cách như design.
- Gameplay world không bị giới hạn; camera follow theo §3.

### 4.1 Menu (layout Menu, M#1–11)
Nền màu (56,48,84) + `galaxy` tại (625,621) size 8583×6141 (cố định theo màn hình).

| Node | Toạ độ design (y-down, origin text = top-center) | Nội dung / scale font | Hiệu ứng |
|---|---|---|---|
| Logo | (540,309) 875×460 | logo.png | Sine SIZE, period 2s, magnitude 26 px (width ± 26, giữ tỉ lệ) |
| Start | (540,596) | "double-tap to start", 0.5, opacity 1 | fade-in 0.5 s |
| Record1 | (540,716) | "Congratulations," 0.7 | ẩn; hiện khi có kỷ lục |
| Record2 | (540,821) | "new record!" 0.7 | như trên |
| BestLabel | (540,1047) | "Best:" 1.0 | fade-in 0.5 s |
| BestValue | (540,1126) | best, 2.0 | fade-in 1 s |
| ScoreLabel | (540,1505) | "Score:" 1.0 | fade-in 0.5 s |
| ScoreValue | (540,1590) | score ván vừa chơi (0 lần đầu), 2.0 | fade-in 1 s |

Text opacity 0.8 (trừ Start = 1), căn giữa. Font scale 1.0 = cell 98 px cao.

Vào Menu (M#2–9): load best; ScoreValue = score; nếu `score > best`: lưu best = score, phát `record`, hiện Record1+2, **BestValue = score mới** (user yêu cầu 2026-12-18; source hiện best cũ). Ngược lại BestValue = best.

Input: mỗi touch start → sfx `touch` (M#10). **Double-tap** (M#11) → sfx `start`, vào Game. Double-tap (runtime C3): tap = nhả ≤333 ms sau khi chạm và di chuyển <15 px; tap thứ 2 trong ≤666 ms kể từ tap 1 và cách <25 px (px CSS). Space/Enter = bắt đầu.

### 4.2 Game (layout Gameplay)
Thứ tự lớp (dưới → trên): galaxy (cố định màn hình, tại (266,357) 8583×6141, nền (94,94,94)) → **Background** (wall, score coin) → **Objects** (enemy, trail, effect, particle, flash, player luôn trên cùng) → **HUD** (cố định).
HUD: ScoreText (540,1598) scale 2, opacity 0.8, fade-in 2 s, text = score. Tutorial (540,159) "Tap to change direction." scale 0.8, opacity 0.8, fade in 0.2 / giữ 0.7 / out 0.8 rồi huỷ.
Input: touch start bất kỳ (state 0) → đổi hướng (§5.3). Space = chạm.

## 5. Gameplay

### 5.1 Biến & reset (G#2)
Global: `state` 0 (0 chơi, 1 thua), `difficulty` 5, `score` 0. `best` chỉ ở Menu. Vào Game: reset state/difficulty/score, xoá mọi wall/enemy/score/effect. Player (440,1420), angle 225, side 1.

### 5.2 Thứ tự cập nhật mỗi step (1 tick = 1/60 s)
`t = tick/60` (tính từ số tick, không cộng dồn float). Timer `Every(X)` (rule C3): giữ `last` (khởi −∞). Fire nếu `t ≥ last + X`; khi fire: `last += X`; nếu `t ≥ last + 0.04` thì `last = t`. Lần đầu (last = −∞) fire và `last = t`.

Nếu `state == 1` chỉ bước 0 và 10 chạy.
0. **Input** (G#4–6): với mỗi tap đã xếp hàng trong step này: sfx `touch`; nếu `side==0` → `angle=225`, `pendingSide=1`; nếu `side==1` → `angle=315`, `pendingSide=0`. **`side` chỉ đổi ở cuối step** (Wait 0 trong source) → step này vẫn bay hướng cũ. Nhiều tap cùng step: mỗi tap đọc `side` cũ (không đổi tới cuối step) — kết quả như 1 tap.
1. **Player move** (G#7–8): góc di chuyển = side 0 ? 315 : 225; `x += 20·cos(a)`, `y += 20·sin(a)` (độ → rad, y-down).
2. **Trail** (G#9) `Every(0.12)`: emit `trail` tại player (góc = góc di chuyển) và `enemyTrail` tại mỗi enemy.
3. **Enemy move** (G#10): mỗi enemy `y += 10`.
4. **Row** (G#11) `Every(1.5)`: tạo 5 wall + 2 score theo §3 (vị trí player sau bước 1). Mỗi wall rút 1 số stream trang trí chọn frame 0/1.
5. **Enemy wave** (G#12) `Every(difficulty)`: 3 enemy theo §3; rút gameplay rng theo thứ tự: random cho `+`, rồi random cho `−`.
6. **Despawn** (G#13–15, đổi theo §0 #4): xoá wall/enemy/score có `y > player.y + DESPAWN_BELOW_Y` (1500). Vật có `y > player.y` không tham gia bước 7–8.
7. **Coin** (G#16–17): mỗi score chưa qua (`y ≤ player.y`) overlap player → `score += 1`, sfx `score`, particle tại coin, xoá coin; nếu `difficulty > 1` → `difficulty -= 0.1`.
8. **Thua** (G#18): nếu overlap bất kỳ enemy hoặc wall chưa qua (`y ≤ player.y`) → `state = 1`, event `lose` (1 lần).
9. Áp `side = pendingSide`.
10. **Kết thúc**: nếu `state==1`, đếm 2 s (120 tick) từ lúc thua → event `toMenu`.

### 5.3 Player / điều khiển
Một chạm = đổi hướng zig-zag giữa lên-phải (315°) và lên-trái (225°). Tốc độ 20 px/tick (1200 px/s, thành phần dọc ≈848.5 px/s). Sprite xoay đúng `angle` (225/315).

### 5.4 Entity
- Wall: đứng yên, 560×560. Score coin: đứng yên, 130×130, anim 8fps, Sine SIZE period 2s magnitude 15, fade-in 0.3s. Enemy: 121×116.6, rơi 10 px/tick, fade-in 0.3s. Wall fade-in 0.3s.
- Trail player (`EffectPlayer`): spawn tại player, góc = góc di chuyển hiện tại, anim 6fps, fade-out 0.4s rồi huỷ. Trail enemy (`EffectEnemy`): spawn tại enemy, opacity 0.7, fade-out 0.3s rồi huỷ. Cả hai đi qua Pool.

### 5.5 Va chạm
Hình: §3. Kiểm "overlap" mỗi step (vì coin bị xoá ngay và thua là 1 lần, không cần edge-trigger). Quad vs circle: circle overlap nếu tâm trong quad hoặc khoảng cách tâm tới cạnh gần nhất ≤ r.

### 5.6 Điểm & độ khó
+1 mỗi coin. Enemy wave interval = `difficulty` (5 → giảm 0.1/coin, dừng khi ≤1; float JS nên có thể dừng ở ~0.9999 hoặc 1.0000x — giữ nguyên).

### 5.7 Hiệu ứng, camera, particle
- Camera: tâm (P.x, P.y−300) mỗi frame (sau step).
- Player luôn vẽ trên cùng lớp Objects.
- Thua: flash `flash.png` phủ màn hình tại player (9000×6000), fade in 0.2s rồi out 0.4s, huỷ. Player: chờ 0.5s rồi fade-out 2s (không huỷ).
- Particle coin (`ParticlesScore`): one-shot 16 hạt, nón 360°, tốc độ 160, size 15, opacity 60%, gia tốc −200, gravity 10, sống ~1s, fade dần. Texture `particle.png`. Gần đúng là đủ.
- Sine SIZE: `w = w0 + mag·sin(2π·t/period)`, `h` giữ tỉ lệ.

### 5.8 Âm thanh (volume dB → linear `10^(dB/20)`)

| Trigger | File | dB | linear |
|---|---|---|---|
| Touch start (Game state 0, và Menu mọi touch) | touch | −5 | 0.562 |
| Ăn coin | score | −8 | 0.398 |
| Thua (ngay) | lose1 | 0 | 1.0 |
| Thua +2s (trước khi chuyển Menu) | lose2 | −8 | 0.398 |
| Double-tap bắt đầu | start | −10 | 0.316 |
| Kỷ lục mới ở Menu | record | −5 | 0.562 |

Không có nhạc nền, không loop. Restart không cần dừng gì (one-shot). Không có pause trong source (pause thêm ở bước tích hợp platform). Audio unlock: lần chạm đầu.

### 5.9 Kết thúc
Không có thắng. Thua → Menu với `score` ván vừa rồi → so best (§4.1).

## 6. RNG
- Gameplay stream (`rng()` ∈ [0,1)): chỉ G#12. `random(400,1100) = 400 + rng()·700`. Thứ tự rút mỗi wave: (1) offset `+`, (2) offset `−`. Enemy tạo theo thứ tự `+`, `−`, giữa.
- Stream trang trí (không ảnh hưởng gameplay, không vào tape): frame wall (`< 0.5` → 0), particle.

## 8. Replay test
- Logic `game/` nhận `rng` và `dt` từ ngoài. Harness `tests/replay/`: case `{seed, inputs, tape, trace}`; `inputs` = danh sách tick có tap.
- State so sánh sau mỗi step: `tick, state, score, difficulty, player{x,y,angle,side}, walls[{x,y}], enemies[{x,y}], coins[{x,y}]`, events phát ra trong step. Không so frame wall (stream trang trí).
- Case: (1) không chạm gì tới khi thua, (2) zig-zag đều mỗi 40 tick, (3) tap dày (2 tap cùng step, tap mỗi step), (4) ván ăn ≥ 5 coin (tìm seed/input bằng bot), (5) chạy tới `toMenu`, (6) dt lệch (frame 1/30, 1/144 → cùng tick sequence).
- So chính xác, không tolerance.

## 7. Mô phỏng tuning
Không áp dụng: port giữ nguyên số source.

## 9. Tích hợp platform (Batta)
- Host được phép **duy nhất**: `https://${url_api}/game-service/api-minigame` (`url_api` = URL param). Không có `token` → offline, bỏ qua mọi call, game chơi bình thường.
- `core/NetworkManager.ts` copy nguyên từ `Batta_Integration`, `GAME_KEY = 'orbital-adventure'`.
- Boot: `/login {token}` → username; `/getHighestScore {username}` → best. Không chặn vào Menu.
- Kết thúc ván (thua → Menu): `/saveScore {username, score, time}` (time = giây chơi, làm tròn, không tính lúc pause). Thoát ván qua Pause → Menu: không lưu điểm.
- Menu: nút Rank (`/getRankList`), History (`/getHistory`), Guide. Game: nút Pause (Tiếp tục / Về menu), `director.pause()` khi mở.

