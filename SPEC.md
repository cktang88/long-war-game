# Long War - Game Design Document

> **THIS IS A PROTOTYPE MVP** - The goal is to quickly iterate on game mechanics to see if it's fun. DO NOT polish. Keep code modular, small functions, small files - easy to modify and throw away.

**Consult this file regularly during development.**

---

## Overview

**Genre:** Slow-paced Hex-based RTS / Grand Strategy
**Platform:** Web (local MVP first, multiplayer later)
**Core Loop:** Capture hexes, control resources, research upgrades, build armies, dominate the map

---

## Core Concept

A real-time strategy game where time moves slowly—units take 30+ minutes to traverse a single hex. Players issue orders and check back periodically, making strategic decisions that play out over days or weeks. Think "Neptune's Pride" meets hex-based territory control.

---

## Map & Hexes

### Hex Types

| Type             | Description                                                    | Rarity |
| ---------------- | -------------------------------------------------------------- | ------ |
| **Empty**        | No resources, just territory                                   | ~70%   |
| **Resource Hex** | Produces one of 3 resource types                               | ~25%   |
| **City**         | High value, can produce armies, generates all resources slowly | ~5%    |

### Resources (3 Types)

| Resource | Primary Use                                    | Found In                | Trickle Rate |
| -------- | ---------------------------------------------- | ----------------------- | ------------ |
| **Iron** | Military upgrades (damage, health)             | Mountain/Mine hexes     | 10/hour      |
| **Oil**  | Speed upgrades (movement, production)          | Desert/Industrial hexes | 10/hour      |
| **Tech** | Vision & special upgrades (camo, entrenchment) | City hexes, rare labs   | 5/hour       |

**Economy:** Passive trickle - controlled hexes automatically generate resources over time. No garrison required.

### Hex Control

- Each hex has an **owner** (or neutral)
- Capturing requires an army in **Capture Stance** for a duration
- Contested hexes (multiple armies) cannot be captured
- Cities take longer to capture than regular hexes

---

## Armies

### Core Stats

| Stat              | Description                 | Base Value |
| ----------------- | --------------------------- | ---------- |
| **Health**        | Damage before destruction   | 100        |
| **Damage**        | Dealt per combat tick       | 10         |
| **Vision**        | Hexes visible around army   | 2          |
| **Move Speed**    | Time per hex (base)         | 30 min     |
| **Capture Speed** | Time to capture neutral hex | 15 min     |

### Stances (4 Total)

| Stance         | Movement    | Combat                               | Special                               |
| -------------- | ----------- | ------------------------------------ | ------------------------------------- |
| **March**      | 1.5x speed  | 0.5x damage dealt, 1.5x damage taken | Cannot capture                        |
| **Standard**   | 1x speed    | 1x damage                            | Can capture (normal speed)            |
| **Capture**    | 0.5x speed  | 0.75x damage                         | 2x capture speed                      |
| **Entrenched** | Cannot move | 1.5x damage dealt, 0.5x damage taken | Defensive bonus, visible entrenchment |

**Stance Switching:** Takes ~10 minutes real-time (scales with time slider)

### Army Stacking

- **Unlimited stacking allowed** on a single hex
- Stacked armies combine damage output in combat
- Creates strategic choice: many small armies vs. fewer strong ones

### Combat

- Triggered when opposing armies occupy the same hex
- **Ticking damage over time:** Combat resolves over multiple ticks (e.g., every 5 min real-time)
- Both sides deal damage simultaneously each tick
- **Damage split evenly** across all armies on the hex (proportional to max HP)
- Armies can retreat (switch to March and move) but take bonus damage while fleeing
- Destroyed armies are removed from the game
- Combat continues until one side is eliminated or retreats

### Combat Math Example

```
Attacker: 3 armies (100 HP each, 10 dmg each) = 300 total HP, 30 dmg/tick
Defender: 1 army (100 HP, 10 dmg) entrenched (0.5x dmg taken, 1.5x dealt) = 15 dmg/tick

Per tick:
- Defender takes 30 × 0.5 = 15 damage
- Attackers take 15 / 3 = 5 damage each

Result: Defender destroyed in ~7 ticks, attackers each at ~65 HP
```

### Army Orders

- **Move To:** Path to target hex
- **Attack Move:** Move, but stop and fight if encountering enemies
- **Hold Position:** Stay in current hex
- **Patrol:** Move between two points

---

## Research Tree

### Categories & Upgrades

**Military Branch (Iron-heavy)**

- Army Damage +10% (5 levels)
- Army Health +10% (5 levels)
- Health Regen (heal X HP/hour when not in combat)

**Mobility Branch (Oil-heavy)**

- Move Speed +10% (5 levels)
- Production Speed +15% (5 levels)
- Stance Switch Speed +20% (3 levels)

**Intelligence Branch (Tech-heavy)**

- Vision Range +1 hex (3 levels)
- Capture Speed +15% (5 levels)
- Camouflage (enemies need closer range to see you)
- Entrenchment Bonus +20% (3 levels)

### Research Mechanics

- One research active at a time per player
- Research time scales with upgrade level
- Resources consumed when research starts

---

## Production

### Army Production

- Only in **City** hexes you control
- Costs resources (Iron + Oil)
- Production time affected by Production Speed research
- Queue system: can queue multiple armies

### Production Queue (per city)

- Max queue size: 5 armies
- Can cancel (partial resource refund?)

---

## Fog of War & Detection

### Visibility Levels

| Level          | Range                           | Information Shown                       |
| -------------- | ------------------------------- | --------------------------------------- |
| **Full Intel** | Within 1 hex of your army       | Army count, health, stance, owner       |
| **Detected**   | Within vision range (2-4 hexes) | "Enemy presence" indicator, owner color |
| **Unknown**    | Beyond vision                   | Last-known state or unexplored          |

### Detection Modifiers

- **Camouflage research:** Reduces range at which enemies detect you
- **Entrenched armies:** Harder to detect at distance
- **Cities:** Provide passive vision radius (2 hexes)
- **Moving armies:** Easier to detect than stationary

---

## Victory Conditions

**MVP Options (pick one or configurable):**

1. **Domination:** Control X% of the map (e.g., 60%)
2. **Conquest:** Eliminate all enemy armies and cities
3. **Timed:** Most hexes controlled after X real-time hours

---

## Time System

### Real-Time with Slider (MVP)

- Base speed: 1x (30 min per hex move)
- Dev slider: 1x, 10x, 100x, 1000x speed
- All timers scale: movement, combat, research, production, capture

### Future Multiplayer Consideration

- Fixed time speed for all players
- Or "tick-based" where game advances in set intervals

---

## Local MVP Controls

### Player Switching

- Number keys 1-8 switch active player
- Each player has their own:
  - Fog of war
  - Resources
  - Research progress
  - Army control

### Camera & Selection

- Click to select army/city
- Right-click to issue move orders
- Drag to pan camera
- Scroll to zoom

### UI Panels

- **Top Bar:** Current player, resources, time speed
- **Left Panel:** Selected unit info, stance buttons
- **Right Panel:** Research tree (when city selected)
- **Bottom:** Minimap, army list

---

## Confirmed Design Decisions

- ✅ **Army stacking:** Unlimited armies per hex
- ✅ **Combat:** Ticking damage over time
- ✅ **Map size:** Large (150+ hexes)
- ✅ **Detection:** Tiered intel levels (full/detected/unknown)
- ✅ **Economy:** Passive resource trickle from controlled hexes
- ✅ **Combat damage:** Split evenly across all armies
- ✅ **Player count:** 2-8 players supported
- ✅ **Starting conditions:** 1 city, 0 armies (must produce first army)
- ✅ **Diplomacy:** None in MVP (future feature)
- ✅ **Elimination:** Can recapture - armies persist even if all cities lost

## Remaining Tuning Values (can adjust during playtesting)

| Parameter             | Suggested Value                    | Notes                   |
| --------------------- | ---------------------------------- | ----------------------- |
| Resource trickle rate | 10/hour (Iron, Oil), 5/hour (Tech) | Per controlled hex      |
| Army production cost  | 100 Iron + 50 Oil                  | Single army             |
| Army production time  | 30 min (base)                      | Scales with research    |
| Research cost (base)  | 50 of primary resource             | Doubles each level      |
| Combat tick rate      | Every 5 min real-time              | Scales with time slider |
| City capture time     | 60 min (base)                      | Longer than regular hex |
| Regular hex capture   | 15 min (base)                      | In Capture stance       |
| Starting resources    | 100 each                           | Enough for 1 army       |

## Future Features (Post-MVP)

- Diplomacy system (alliances, non-aggression pacts)
- Multiplayer networking (via Colyseus, see integration w Kaplay https://kaplayjs.com/docs/guides/how-to-make-a-multiplayer-game-with-colyseus-and-kaplay/)
- Map editor
- Different army types/unit variety
- Resource trading between allies
- Victory point hexes
- Weather/terrain effects

---

## Tech Stack

- **Framework:** Kaplay.js (successor to Kaboom.js)
- **Language:** JavaScript

---

## Code Guidelines (PROTOTYPE MINDSET)

### Philosophy

- **Speed of iteration > code quality** - We're testing if the game is FUN
- **Easy to delete** - Any code might get thrown away tomorrow
- **Hardcoded is fine** - Magic numbers are OK, extract constants later if needed
- **No premature abstraction** - Duplicate code is fine until patterns emerge

### File Organization

```
/src
  /systems       # Game systems (combat.js, movement.js, capture.js, etc.)
  /entities      # Entity factories (army.js, hex.js, city.js)
  /components    # ECS components (health.js, stance.js, ownership.js)
  /scenes        # Kaplay scenes (game.js, menu.js)
  /ui            # UI components (topbar.js, sidebar.js)
  /utils         # Pure helpers (hexMath.js, pathfinding.js)
  /state         # Game state management
  main.js        # Entry point
```

### Rules

1. **Small files** - Each file does ONE thing, <100 lines ideal
2. **Small functions** - Each function does ONE thing, <20 lines ideal
3. **No deep nesting** - Return early, flat is better
4. **Parameters over globals** - Pass what you need explicitly
5. **Console.log liberally** - Debug output helps iteration
6. **Comments for "why"** - Not "what" (code should be obvious)

---

## MVP Scope (Iterate Fast, Find Fun)

**Goal:** Get a playable loop ASAP, then tweak numbers and mechanics until it's fun.

### Phase 1: Minimal Playable

1. Hex grid rendering (camera later)
2. Click hex to select, basic info display
3. Time system with speed slider (critical for testing)
4. 2 players, switch with 1/2 keys

### Phase 2: Core Loop

1. Cities produce armies (simple button)
2. Click army, right-click to move (basic pathfinding)
3. Combat when armies meet (auto-resolve for now)
4. Capture hexes by standing on them

### Phase 3: Depth

1. Stance system (start with 2: Normal + Entrenched)
2. Resources actually matter (need them to produce)
3. Fog of war (simple: visible/not visible)
4. Basic research (1-2 upgrades to test the feel)

### Phase 4: Polish (ONLY IF FUN)

1. Better UI
2. Full 4 stances
3. Full research tree
4. Victory conditions
5. 2-8 players

**STOP after each phase and playtest. If not fun, iterate on mechanics before adding more.**
