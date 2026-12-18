# Modules

## game — `assets/scripts/game`
Role: mô phỏng thuần (không `cc`), 1 step = 1 tick C3 (1/60s).
Key files: `OrbitalLogic.ts` (state, step §5.2, events), `Collision.ts` (quad xoay vs circle), `EveryTimer.ts` (rule Every C3), `SeededRng.ts` (mulberry32).
Depends on: data/Config | Used by: screens/GameScreen, tests.
Gotchas: `side` đổi cuối step (Wait 0 của source); `advance` xoá events cũ; tap bị bỏ khi state=1; vật `y > player.y` là "đã qua" (không va chạm) nhưng chỉ despawn khi `y > player.y + DESPAWN_BELOW_Y` (spec §0 #4).

## data — `assets/scripts/data/Config.ts`
Role: mọi hằng §3, bán kính va chạm, quad player, `SFX_DB`/`dbToLinear`, `SAVE_KEY_BEST`, `CAMERA_OFFSET_Y`.

## core — `assets/scripts/core`
Role: runtime dùng chung.
Key files: `GameApp.ts` (boot, scale FIXED_WIDTH/HEIGHT theo tỉ lệ, đổi màn, màu clear camera), `Input.ts` (touch + Space/Enter, double-tap §4.1, owner bind), `Pool.ts` (NodePool theo template, cache component), `Sfx.ts`, `Save.ts` (`userName`, `key(base)` = key local theo user), `NetworkManager.ts` (copy nguyên Batta, chỉ đổi `GAME_KEY`; `httpPost` trả null khi lỗi), `Fade.ts` (FadeEnd None/Destroy/Pool), `SinePulse.ts`, `FrameAnim.ts`, `Burst.ts` (16 dot thay ParticleSystem2D vì module particle tắt), `Fx.ts` (gom handle), `SafeArea.ts`.
Depends on: data, screens | Used by: screens.
Gotchas: Input không nghe MOUSE (double fire). Space/Enter chỉ ăn sau click/tap đầu (focus — minor, chưa fix).

## screens — `assets/scripts/screens`
Role: `MenuScreen` (layout §4.1, best/record), `GameScreen` (World/Background/Objects/PlayerLayer/HUD, map id→node, xử lý events).
Popup platform (§9): `Popup` (base open/close + closeButton), `ListPopup`/`ListRow` → `RankPopup` (`/getRankList`), `HistoryPopup` (`/getHistory`), `GuidePopup`; là con inactive trong `Menu.prefab`. Pause popup nằm trong `Game.prefab`, `director.pause()`, nút transition NONE.
Gotchas: template entity nằm trong `Game.prefab/Templates` (inactive); player ở `PlayerLayer` riêng để luôn trên trail/flash. Popup mở → `Input.unbind` màn đó, đóng → bind lại. Input TOUCH toàn cục vẫn nhận chạm lên nút → GameScreen lọc bằng hitTest nút pause (`press(screenPoint)`).

## tests — `tests/`
Role: unit (`tests/unit`, 36 test) + replay (`tests/replay`, 6 case, bot `coinChaserTaps`). Chạy Node 24 qua `register.mjs`/`resolve-hook.mjs` (import không đuôi → `.ts`).

## tools — `tools/extract_assets.py`, `.claude/tools/`
Role: cắt atlas C3 + dựng BMFont; `mcp.sh`/`mcpjs.sh`/`tsc.sh`/`bake/`.
