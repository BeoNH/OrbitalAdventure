# Architecture

## Overview
```mermaid
flowchart LR
  Scene[Main.scene] --> App[GameApp]
  App --> Menu[MenuScreen prefab]
  App --> Game[GameScreen prefab]
  App --> Pool
  App --> Sfx
  Input --> Menu
  Input --> Game
  Game --> Logic[OrbitalLogic]
  Logic --> Col[Collision]
  Logic --> Timer[EveryTimer]
  Logic --> Cfg[Config]
  Menu --> Save[(localStorage score_diag)]
  Game --> Fx[Fade/SinePulse/FrameAnim/Burst]
```

## Flows
```mermaid
sequenceDiagram
  participant U as User
  participant I as Input
  participant G as GameScreen
  participant L as OrbitalLogic
  participant A as GameApp
  U->>I: touch start
  I->>G: press()
  G->>L: tap()
  loop mỗi frame
    G->>L: advance(dt) (≤5 step 1/60)
    L-->>G: events (tap, trail, spawn*, despawn, coin, lose, toMenu)
    G->>G: Pool get/put, Sfx, sync World/Player
  end
  G->>A: onToMenu(score)
  A->>A: destroy Game, Pool.clear, instantiate Menu(score)
```
```mermaid
sequenceDiagram
  participant M as MenuScreen
  participant S as Save
  M->>S: loadBest()
  M->>M: hiện Best cũ, Score
  alt score > best
    M->>S: saveBest(score)
    M->>M: sfx record, hiện "Congratulations, new record!"
  end
  M->>M: double-tap → sfx start → GameApp.showGame
```

## Data
| Thứ | Nơi | Ghi chú |
|---|---|---|
| Best score | localStorage `score_diag` | string số nguyên |
| Step order | spec §5.2 | input → move → trail → enemy → row → wave → despawn → coin → lose → side → toMenu |
| Replay case | `tests/replay/golden/*.json` | `{seed, inputs, tape, trace}` |

## External
Không có network/SDK. Check: `python -I ~/.claude/skills/cocos-game-build/scripts/check_no_external.py .`
