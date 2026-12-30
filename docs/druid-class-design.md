# Druid — Guardian of the Wild

*The strength of the wild is not found in one creature, but in the bond between them all.*

Status: Initial design proposal. All numerical values are provisional.

## 1. Class identity

A melee tank and offensive/defensive support class that shapeshifts to protect and empower allies. Low–medium personal damage, very high group utility and survivability, medium solo effectiveness. Nature magic prevents and redirects damage rather than providing traditional healing. Suggested equipment: staff, natural armor or leather; animal attacks replace weapon attacks while transformed.

## 2. Forms and transformation rules

| Form | Role | Duration | How entered |
|---|---|---|---|
| Natural (humanoid) | Targeted magical support | Persistent | Casting a Natural Form ability |
| Bear | Main tank, interrupts, area threat | Persistent | Using a Bear Form ability |
| Wolf | Offensive support, mobility, marking | Persistent | Using a Wolf Form ability |
| Ancient (treant) | Stationary group protection | 6 seconds | Deep Roots |
| Primal (colossal spirit bear) | Ultimate group protection | 8 seconds | Avatar of the Wild |

Ordinary abilities automatically trigger their associated form before resolving. Basic melee attacks are available in the three persistent forms. Manual form selection may also be provided. Shifting does not reset cooldowns or remove existing buffs, marks, bonds or auras. Passives work in every form. Temporary forms return to the previous form when they end; ordinary abilities cannot override them accidentally. Deep Roots prevents movement and attacks and may be cancelled. During Primal Form, compatible abilities should preserve the ultimate transformation; exact restrictions require implementation testing.

Bear should be the most durable persistent form, but Natural and Wolf must remain sufficiently durable to support allies while tanking. Consider brief mitigation retention after leaving Bear Form if needed.

## 3. Passive abilities — all forms

- **Strength of the Pack:** 5% damage reduction per allied player within 15 meters, maximum 20%.
- **Nature's Rhythm:** Nearby party members gain 10% cooldown reduction while the Druid is alive.
- **Mark of the Hunt:** Every successful melee attack marks the enemy for 12 seconds. Party members attacking that enemy gain 20% attack speed against it and deal 10% additional damage to it. Unlimited marked targets, no cooldown. Subsequent hits refresh the mark; identical marks do not stack. Melee area attacks mark every enemy successfully hit. The combined bonuses can yield 32% more auto-attack DPS if multiplicative; actual benefit depends on the combat system.
- **Primal Resilience:** Blocking or successfully guarding against an attack reduces remaining active support cooldowns by 0.5 seconds, at most once per second.

## 4. Active abilities

### Natural Form — targeted support

| Ability | Cooldown | Duration | Effect |
|---|---|---|---|
| Nature's Vigor | 10s | 30s | Target ally gains 40% hit recovery speed. Multiple allies can benefit; recasting refreshes duration. Approximately three allies can be maintained at base cooldown. |
| Symbiosis | 20s | 15s | Redirect 35% of target ally's incoming damage to Druid. One active bond. |
| Wild Freedom | 25s | 3s immunity | Remove stuns, roots and slows from ally; grant movement-impairment immunity. |
| Predator's Instinct | 30s | 8s | Target ally's next damaging ability deals 30% additional damage. |

### Bear Form — tanking

| Ability | Cooldown | Effect |
|---|---|---|
| Crushing Paw | 8s | Melee interrupt; reduce enemy armor by 10% for 8s. |
| Thunderous Roar | 15s | Taunt nearby enemies for 5s. |
| Thick Hide | 30s | Gain 30% additional damage reduction for 6s. |
| Earthshaker | 12s | Ground slam damages nearby enemies and marks all successfully hit targets. |

### Wolf Form — pack support

| Ability | Cooldown | Effect |
|---|---|---|
| Howl of the Pack | 45s | Nearby allies gain 20% attack and casting speed for 10s. |
| Protective Leap | 20s | Leap toward ally and intercept their next incoming damaging attack within 3s. |
| Rending Claws | 6s | Frontal melee swipe marks each enemy successfully hit. |
| Call of the Wild | 30s | Nearby allies gain 25% movement speed for 6s. |

### Ancient Form — Deep Roots

Cooldown 60s; channel up to 6s. Transform into a massive ancient tree guardian. Gain 50% damage reduction; nearby allies gain 25% damage reduction. Cannot move or attack. May cancel at any time. Return to previous form when channel ends.

### Primal Form — Avatar of the Wild (ultimate)

Cooldown 180s; duration 8s. Transform into a colossal spirit bear. Redirect 50% of nearby party members' incoming damage to the Druid; gain 60% damage reduction; nearby allies gain 25% attack and casting speed; Druid is immune to stuns and knockbacks. Return to previous form on expiry.

## 5. Optional resource — Primal Essence

Maximum 100. Gain 5 for blocking/guarding, 10 for interrupting, 15 for intercepting, and 5 for taking redirected damage (once per second maximum for redirected damage).

| Ability | Cost | Effect |
|---|---:|---|
| Renewal | 25 | Reduce target ally's remaining ability cooldowns by 5s. |
| Barkskin | 50 | Grant ally a shield equal to 20% of their maximum health. |
| Gift of the Wild | 75 | Restore 30% of ally's maximum mana or equivalent resource. |

Suggested form for resource spenders: Natural. Implement only after testing the core kit.

## 6. Example gameplay loop

1. Bear: engage with Thunderous Roar and Earthshaker; mark enemies.
2. Natural: maintain Nature's Vigor and Symbiosis on allies.
3. Wolf: use Howl of the Pack for offensive windows; Protective Leap to rescue allies; spread marks with Rending Claws.
4. Bear: return to tanking, interrupting and refreshing marks.
5. Ancient: channel Deep Roots during anticipated area damage.
6. Primal: use Avatar of the Wild during a critical encounter phase.

## 7. Strengths and weaknesses

Strong group survivability, offensive amplification, rescue abilities and teamwork. Lower personal damage, weaker solo effectiveness, positioning dependence and danger from excessive redirected damage. Skill expression comes from timing, positioning, target selection and buff management rather than a complex damage rotation.

## 8. Balancing and implementation questions

- Define form-specific baseline mitigation, threat, movement speed and melee damage. Avoid making support shifts prohibitively dangerous.
- Define transformation timing, global cooldown interaction, animation cancellation and manual shifting rules.
- Define temporary-form ability restrictions and interactions between Deep Roots and the ultimate.
- Define damage reduction stacking and caps, redirected damage mitigation order, and prevent recursive redirection. Define how Symbiosis and the ultimate interact.
- Prevent stacking identical auras and marks from multiple Druids.
- Define aura ranges, self-benefit, ally targeting and party-size limits.
- Define hit recovery precisely, as well as attack/casting speed, armor reduction and damage amplification stacking.
- Define cooldown reduction limits and ultimate eligibility. Prevent resource/cooldown feedback loops.
- Establish threat, boss taunt restrictions, PvP rules and resource costs.
- Provide clear visual indicators for marked enemies, active forms, buffs and protective bonds.
- Test Mark of the Hunt carefully in large parties; both bonuses are intentionally retained for initial playtesting.

Design goal: Allies should be excited when a Druid joins their party because the Druid makes their own characters more effective and enjoyable to play.
