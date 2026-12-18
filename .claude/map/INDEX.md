# OrbitalAdventure — map
Endless arcade 1 chạm (zig-zag né thiên thạch, nhặt coin), port 1:1 từ Construct 3. Màn dọc 1080×1920, ưu tiên điện thoại.
Stack: Cocos Creator 3.8.7 + TS | Run: editor → preview `http://localhost:7456` | Type-check: `sh .claude/tools/tsc.sh`
Test: `node --import ./tests/register.mjs tests/run.ts` (unit) · `node --import ./tests/register.mjs tests/replay/run.ts` (replay, `--record` sinh golden)

## Where things are
| Area | Path | Notes |
|---|---|---|
| Spec (nguồn sự thật) | `docs/GAME_SPEC.md` | §0 quyết định tự chọn, §3 hằng số, §5.2 thứ tự step |
| Logic gốc đã decode | `docs/SOURCE_EVENTS.txt` | G#n / M#n event sheet C3 |
| Logic thuần (không `cc`) | `assets/scripts/game/` | `OrbitalLogic` step 60Hz, `Collision`, `EveryTimer`, `SeededRng` |
| Hằng số | `assets/scripts/data/Config.ts` | mọi số §3, dB sfx, key save |
| Core/runtime | `assets/scripts/core/` | GameApp, Input, Pool, Sfx, Save, Fade/SinePulse/FrameAnim/Burst/Fx, SafeArea |
| Màn | `assets/scripts/screens/` | `MenuScreen`, `GameScreen` (duy nhất có `update`) |
| Scene / prefab | `assets/scenes/Main.scene`, `assets/prefabs/{Menu,Game}.prefab` | prefab bake từ `.claude/tools/bake/specs/*.js` |
| Asset | `assets/resources/{textures,audio,fonts}` | cắt từ atlas C3 bằng `tools/extract_assets.py` |
| Test | `tests/unit`, `tests/replay` (golden JSON) | Node 24 type-stripping + resolve hook |

## Entry points
- `Main.scene` → `Canvas/GameApp` (`core/GameApp.ts`) — preload resources, scale policy, instantiate Menu/Game prefab.
- `screens/GameScreen.ts` `update(dt)` → `logic.advance(dt)` → xử lý events → sync node.

## Key flows (details: ARCHITECTURE.md#flows)
- Boot: GameApp.onLoad → Input.init → load textures/fonts + Sfx.load → showMenu(0)
- Menu: double-tap → sfx start → GameApp.showGame
- Game: tap → logic.tap → step (§5.2) → events → view; `toMenu` → GameApp.showMenu(score) → so best/record

## Conventions
- Logic y-down toạ độ C3; view đặt node tại (x, −y), góc Cocos = −góc logic. World.position = (−P.x, P.y−300).
- Logic nhận `rng`/`dt` từ ngoài; random trang trí dùng stream riêng (không vào tape replay).
- Events logic là `LogicEvent` tái sử dụng — đọc trong frame, không giữ ref.
- Spawn/despawn qua `Pool` (owner: GameApp, clear khi đổi màn). Input một owner (`bind/unbind(owner)`).
- Không comment trong code. Replay đỏ → sửa code, không sửa case.
- Input chỉ nghe TOUCH (Cocos web giả lập touch cho chuột; nghe thêm MOUSE → bắn 2 lần).

## Don't touch / generated
- `library/`, `temp/`, `*.meta`; scene/prefab chỉ sửa qua MCP/bake. Rebake đổi uuid → phải wire lại `GameApp`.
- `tests/replay/golden/*` chỉ sinh bằng `--record` khi spec đổi có chủ đích.

## Where to find X
- Đổi số gameplay → `data/Config.ts` + spec §3, rồi record lại golden.
- Thêm entity → logic (`OrbitalLogic` spawn + event) → template trong `Game.prefab` (`Templates`) → `GameScreen.handleEvent`.
- Thêm hiệu ứng UI → component trong `core/` theo mẫu `Fade.ts`, gom vào `Fx.ts`.
- Thêm popup/màn → prefab mới (bake spec mẫu `.claude/tools/bake/specs/Menu.js`) + `GameApp` show*.
- Platform Batta (§9): login/best/saveScore ở `GameApp`, popup ở `screens/*Popup.ts`, `extensions/build-zip`. Key local mới → `Save.key()`.
