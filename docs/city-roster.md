# Shops and characters for every city

Use this checklist once for the [shared city plan](city-architecture.md). Each city gets all five districts, 33 plots and 50 character slots. Race selects the visual kit only. Names below identify the existing Amberford roles. Checked items describe its current staffing, open items describe additions to the shared template.

## Classic Darnassus benchmark

| Measure | Amberford today | Every city proposed | Classic Darnassus |
| --- | ---: | ---: | ---: |
| Character entries | 25 | 50 | 121 |
| Merchants selling goods | 7 | 16 | 40 |
| Other characters | 18 | 34 | 81 |
| Merchant share | 28% | 32% | 33% |

I counted the [Classic Era Darnassus roster](https://thewowdb.com/classic/npcs/by-zone/darnassus/) once per Humanoid row among 133 entries. The merchant count includes any service containing “vendor” regardless of case, including the tabard vendor. Repeated spawns count once. This estimates role variety. It cannot tell us how many storefronts or people are visible at once.

For Amberford, count town and inn entries in `src/story.ts` once each, including the six people inside the inn. A seller or merchant has `wares`. Training alone does not qualify. Pim and Zerah each count once even though they also teach. The proposal keeps roughly the same merchant share as Darnassus at about two fifths of its roster size. Spend the other 16 new roles on street life and services.

## Fountain Isle · 14 characters, 3 merchants

- [x] Town hall and square — Magistrate Alda, Tobin and Ilse.
- [x] Fruit stall — Nan sells fruit.
- [x] Tavern — Hulda sells provisions. Nell tends bar. Orren, Tilda, Iven and Sorrel gather inside.
- [ ] Scribe — one merchant sells paper, ink and scrolls.
- [ ] Guesthouse — a host and a visiting scholar.
- [ ] Square — a busker with a clear audience space off the bridge approach.

## Makers’ Bank · 11 characters, 4 merchants

- [x] Smithy, armourer and weaponsmith — Dorn teaches, Mirela sells armour and Kest sells weapons.
- [x] Tannery and miners’ lodge — Bodo, Tessa and Grum teach their trades.
- [ ] Coal shed and wheelwright — one fuel merchant and one tool merchant.
- [ ] Apprentice lodging, shared yard and row house — a forge apprentice, a cart repairer and a resident carrying water.

## Market Bank · 12 characters, 6 merchants

- [x] Bakery, apothecary and general store — Pim, Zerah and Odalys sell goods.
- [x] Herb garden and Hall of Callings — Lin and Elowen guide players.
- [ ] Tea house — a tea merchant and a seated regular.
- [ ] Covered exchange — separate cloth and bag merchants under one roof.
- [ ] Warehouse and two homes — a porter, a weaver and a shopper walking to the exchange.

## Gate Side · 8 characters, 1 merchant

- [x] Gate road and shrine — Pike, Captain Roderic and Brother Aldous.
- [ ] Stable — a tack merchant and a groom.
- [ ] Gate lodge, courier office and four homes — a relief guard, a courier and a resident tending a garden.

## Fishers’ Shore · 5 characters, 2 merchants

- [x] Fishing hut — Marek teaches fishing.
- [ ] Smokehouse and net loft — a smoked fish merchant and a fishing supply merchant.
- [ ] Landing — a dockhand unloading crates and a net mender.

## Release checks

- [ ] Instantiate human and elven cities from the same data. Assert 33 plots, 50 unique local roles and 16 sellers in each. Check every new seller has working inventory and a matching double-sided wooden sign. Use two emblems at the exchange.
- [ ] Keep service NPCs reachable during opening hours and through the night. Walk ambient routes past doorways, queue areas and bridges without blocking access.
- [ ] Walk the same errands in both cities with labels off. Check map icons, shop interactions, inn exit and homestone return. Measure walk times and frame times before increasing the population.
