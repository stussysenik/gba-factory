# GAME-LADDER.md — Compatibility Targets

These games are the compatibility test suite. Each must boot and play.

## Tier 1: Must Work (Phase 3 Gate)

These games must boot and be playable for the product to be viable:

| Game | Test Focus |
|---|---|
| Pokémon Emerald | Save data (Flash), RTC, complex scripting |
| The Legend of Zelda: The Minish Cap | Sprite-heavy, affine transforms, effects |
| Metroid Fusion | Mode transitions, alpha blending, sprite effects |
| Advance Wars | Tile-heavy, windowing, UI rendering |

## Tier 2: Should Work (Phase 5 Gate)

These games exercise additional hardware features:

| Game | Test Focus |
|---|---|
| Castlevania: Aria of Sorrow | Sprite effects, mosaic, extensive sprite use |
| Golden Sun | Color effects, pseudo-3D, lighting |
| Fire Emblem | Complex UI, text rendering, portrait sprites |
| Mario & Luigi: Superstar Saga | Sprite scaling, rotation, comedic timing |

## Tier 3: Nice to Have (Phase 7 Gate)

These games push the hardware:

| Game | Test Focus |
|---|---|
| WarioWare, Inc. | Rapid mode transitions, minigame variety |
| Final Fantasy Tactics Advance | Complex scenes, alpha blending, text |
| Mario Kart: Super Circuit | Mode 7-like effects, affine backgrounds |
| The Bokura | Unique hardware use cases |

## Compatibility Criteria

A game "works" when:
1. It boots to the title screen
2. Gameplay is playable without graphical glitches
3. Audio plays correctly
4. Save data persists between sessions
5. No crashes during normal gameplay
