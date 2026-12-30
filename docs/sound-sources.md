# Glowmere: where the recorded sounds come from

Every recording taken from outside goes in here: its file in the game, what it is, who made it and where it was found.
The rule for taking sounds from Pixabay is in `AGENTS.md` ("Sounds from Pixabay"). Sounds made in the browser
(`src/audio.ts`) and the music need no entry. Recordings from before 2026-12-30 stand in the second table, "The older recordings".

| File in the game | Used for | Title and author | Found at | Licence as the page says | Taken |
|---|---|---|---|---|---|
| `public/audio/druid-bear.mp3` | The druid's bear: growl at every blow, deeper for the roar and the spirit bear | "Bear Growl" by Universfield (Antonia's download `universfield-bear-growl-191995.mp3`) | https://pixabay.com/sound-effects/nature-bear-growl-191995/ | "Free for use under the Pixabay Content License" | 2026-12-30, unchanged |
| `public/audio/druid-howl.mp3` | The druid's Hunting Howl | "Wolf Howl" by Universfield | https://pixabay.com/sound-effects/nature-wolf-howl-140235/ | "Free for use under the Pixabay Content License" | 2026-12-30, cut to 3.8 s (0.12 s to 3.92 s of 7.2 s) with a fade at the end |
| `public/audio/hiss.mp3` | A snake's strike (voice `hiss`); the Great Coil plays it slower (`hiss-great`) | "Snake Hissing High Quality" by TanwerAman | https://pixabay.com/sound-effects/nature-snake-hissing-high-quality-240154/ | "Free for use under the Pixabay Content License" | 2026-12-30, cut to 1.5 s (0.1 s to 1.6 s of 2.4 s), mono, with a fade at the end |
| `public/audio/gorilla.mp3` | The Thunderback's blow (voice `pound`) | "silverback gorilla roar" by flutie8211 (its page marks it as AI generated) | https://pixabay.com/sound-effects/horror-silverback-gorilla-roar-491076/ | "Free for use under the Pixabay Content License" | 2026-12-30, cut to 1.0 s (4.0 s to 5.0 s of 8.0 s), mono, with a fade at the end |
| `public/audio/monkey.mp3` | A monkey's bite (voice `monkey`: howlers and palm monkeys); Okk plays it slower (`monkey-chief`) | "monkey" by u_zpj3vbdres | https://pixabay.com/sound-effects/nature-monkey-128368/ | "Free for use under the Pixabay Content License" | 2026-12-30, cut to 0.95 s (1.35 s to 2.3 s of 2.7 s), mono |
| `public/audio/jungle-loop.mp3` | The background of the Howling Wilds (`audio.jungle`) | "jungle ambience" by _Emycutiepants_ | https://pixabay.com/sound-effects/nature-jungle-ambience-339096/ | "Free for use under the Pixabay Content License" | 2026-12-30, cut to 60 s (20 s to 80 s of 213 s), mono, faded in and out |
| `public/audio/scorpion.mp3` | A giant scorpion's attack (voice `clack`); Old Needletail plays it slower (`clack-great`) | "Scorpion Claw Attack (1)" by Yodguard (its page marks it as AI generated) | https://pixabay.com/sound-effects/film-special-effects-scorpion-claw-attack-1-482515/ | "Free for use under the Pixabay Content License" | 2026-12-30, cut to 0.95 s (0.03 s to 0.98 s of 3.0 s), mono, with a fade at the end |
| `public/audio/boon-wash.mp3` | The wash of light a boon for a whole party sends over the ground (`audio.wash`), under the boon's chime | "Magic Shimmer Swell" by Chisper (its page marks it as AI generated) | https://pixabay.com/sound-effects/film-special-effects-magic-shimmer-swell-645304/ | "Free for use under the Pixabay Content License" | 2026-12-30, cut to 2.2 s (0.5 s to 2.7 s of the download), faded in over 0.15 s and out over 0.8 s. Antonia heard the three candidates on the Sounds tab and chose this one |
| `public/audio/boon-bless.mp3` | The priest's Blessing (`audio.boon`, `BOON_CLIPS` in `src/audio.ts`), in place of the chime made in the browser; the wash plays under it | "Holy Healing Spell" by TommasoMotteran | https://pixabay.com/sound-effects/film-special-effects-holy-healing-spell-533279/ | "Free for use under the Pixabay Content License" | 2026-12-30, cut to 1.83 s (0.17 s to 2.0 s of 2.5 s), faded out over 0.55 s, 7 dB louder (peak -2.4 dB). Antonia heard both candidates on the Sounds tab and chose this one ("i like 4 Holy Healing Spell") |
| `public/audio/achievement.mp3` | An achievement unlocked (`audio.achievement`), with its banner | "Magic UI Level Up Stinger \| Fantasy Confirmation Sound" by TommasoMotteran | https://pixabay.com/sound-effects/musical-magic-ui-level-up-stinger-fantasy-confirmation-sound-552109/ | "Free for use under the Pixabay Content License" | 2026-12-30, cut to 3.4 s (the first 3.4 s of 5.0 s), faded out over 1.0 s, 6 dB louder (peak -3.3 dB). Antonia heard the seven candidates (numbers 28 to 34 on the Sounds tab) and chose this one ("i like 32") |
| `public/audio/gloom.mp3` | The music of Vinegloom and of the vaults under it (`score('gloom')` in `src/audio.ts`), in place of the village score there | Composed for Glowmere with Artlist's music generator (Lyria 3 Pro, instrumental, 2:56) from our own description | Artlist, generated in Antonia's account through its connector | As Artlist's plan grants for what is generated there; whether that covers a public game is still open (see `CLAUDE.md`, "Deployment") | 2026-12-30, unchanged |
| `public/audio/amberford.mp3` | The music of Amberford (`score('amberford')`, `LAND_MUSIC` in `src/audio.ts`), in place of the village score there | Composed for Glowmere with Artlist's music generator (Lyria 3 Pro, instrumental, 2:58) from our own description | Artlist, generated in Antonia's account through its connector | As Artlist's plan grants for what is generated there; whether that covers a public game is still open (see `CLAUDE.md`, "Deployment") | 2026-12-30, unchanged |
| `public/audio/willow-road.mp3` | The music of the Willow Road (`LAND_MUSIC` in `src/audio.ts`), in place of the village score there | Composed for Glowmere with Artlist's music generator (Lyria 3 Pro, instrumental, 2:57) from our own description | Artlist, generated in Antonia's account through its connector | As Artlist's plan grants for what is generated there; whether that covers a public game is still open (see `CLAUDE.md`, "Deployment") | 2026-12-30, unchanged |
| `public/audio/pirate-cove.mp3` | The music of Pirate Cove and of the Crossing (`LAND_MUSIC`), in place of the village score there | Composed for Glowmere with Artlist's music generator (Lyria 3 Pro, instrumental, 2:39) from our own description | Artlist, generated in Antonia's account through its connector | As for `willow-road.mp3` | 2026-12-30, unchanged |
| `public/audio/farmland.mp3` | The music of the Sheaflands, the Drovers' Road and the Lantern Spire (`LAND_MUSIC`), in place of the village score there | Composed for Glowmere with Artlist's music generator (Lyria 3 Pro, instrumental, 2:58) from our own description | Artlist, generated in Antonia's account through its connector | As for `willow-road.mp3` | 2026-12-30, unchanged |
| `public/audio/stagwall.mp3` | The music of Stagwall (`LAND_MUSIC`), in place of the village score there | Composed for Glowmere with Artlist's music generator (Lyria 3 Pro, instrumental, 2:59) from our own description | Artlist, generated in Antonia's account through its connector | As for `willow-road.mp3` | 2026-12-30, unchanged |
| `public/audio/whitestair.mp3` | The music of the Whitestair (`LAND_MUSIC`), in place of the village score there | Composed for Glowmere with Artlist's music generator (Lyria 3 Pro, instrumental, 2:56) from our own description | Artlist, generated in Antonia's account through its connector | As for `willow-road.mp3` | 2026-12-30, unchanged |
| `public/audio/underground.mp3` | The music under ground: the Gloom Cave, the Sunken Cellars, the Granary Cellars, the Wreckers' Hold and the Brightseam Mine (`LAND_MUSIC`), in place of the village score there | Composed for Glowmere with Artlist's music generator (Lyria 3 Pro, instrumental, 2:57) from our own description | Artlist, generated in Antonia's account through its connector | As for `willow-road.mp3` | 2026-12-30, unchanged |
| `public/audio/undead.mp3` | Composed for the undead's country, which is not built; until it is, the music of Hollowroot Barrow, the Drowned Stair and the wreck of the Grey Heron (`LAND_MUSIC`), in place of the village score there | Composed for Glowmere with Artlist's music generator (Lyria 3 Pro, instrumental, 2:56) from our own description | Artlist, generated in Antonia's account through its connector | As for `willow-road.mp3` | 2026-12-30, unchanged |
| `public/audio/tavern.mp3` | The music of the inns (`score('tavern')` in `src/audio.ts`), in place of the village score while the player is in one | "Oakbeam Tavern", Antonia's download `Oakbeam Tavern.mp3`; by the file's download mark it comes from the music generator at aimusicgen.ai | https://aimusicgen.ai/ | Not free as it stands: the site says music made there "can be lawfully used under the rights granted by your plan", and that use in games needs its commercial licence (free to download for annual subscribers, else 100 credits a song). Whether Antonia holds that licence for this song is open | 2026-12-30, the file as downloaded (2:32, stereo, 192 kbit/s), not cut |

## The older recordings

Traced on 2026-12-30, before the game went to a public repository: each of these 37 files was compared, as sound,
with every audio file in Antonia's Downloads whose download record names pixabay.com
(`python3 -I _automatic_testing/publish/match.py <folder with the game's audio> ~/Downloads <out.json>`), and each
was found in exactly one of them (likeness 0.95 to 1.0, the next best below 0.45; the three drum cuts lie in a file
that was downloaded twice). A download's name carries the sound's title, its maker's Pixabay name and its number.
Their pages were not read again; Pixabay offers its sound effects under the Pixabay Content License. Some were
made louder or faded when they were cut.

| File in the game | Pixabay sound and number | By (Pixabay name) | Antonia's download | Part used |
|---|---|---|---|---|
| `public/audio/arrow.mp3` | swoosh-sound-effect-for-fight-scenes-or-transitions-1, 149889 | dheerajakam4jor | `dheerajakam4jor-swoosh-sound-effect-for-fight-scenes-or-transitions-1-149889.mp3` | whole |
| `public/audio/attack-m.mp3` | male-fighter-voice-heavy-attack-grunt, 544355 | phatphrogstudio | `phatphrogstudio-male-fighter-voice-heavy-attack-grunt-544355.mp3` | whole |
| `public/audio/bag-equip.mp3` | backpack-sound, 96166 | freesound_community | `freesound_community-backpack-sound-96166.mp3` | 0.15 s to 0.65 s of 1.7 s |
| `public/audio/bag-open.mp3` | backpack-sound, 96166 | freesound_community | `freesound_community-backpack-sound-96166.mp3` | 0.15 s to 1.25 s of 1.7 s |
| `public/audio/coin.mp3` | drop-coin, 384921 | freesound_gamestudio | `freesound_gamestudio-drop-coin-384921.mp3` | whole |
| `public/audio/door.mp3` | opening-door, 450444 | dragon-studio | `dragon-studio-opening-door-450444.mp3` | whole |
| `public/audio/equip.mp3` | heavy-cloth-rustle, 106346 | freesound_community | `freesound_community-heavy-cloth-rustle-106346.mp3` | whole |
| `public/audio/fanfare.mp3` | sound2, 137356 | naeftali | `naeftali-sound2-137356.mp3` | 0.00 s to 2.00 s of 12.0 s |
| `public/audio/fight-loop.wav` | tribe-drum-loop, 103173 | freesound_community | `freesound_community-tribe-drum-loop-103173.mp3` | whole |
| `public/audio/fire.mp3` | fire-sound-effects, 224089 | alice_soundz | `alice_soundz-fire-sound-effects-224089.mp3` | 4.60 s to 7.30 s of 9.0 s |
| `public/audio/flap.mp3` | flapping, 39306 | freesound_community | `freesound_community-flapping-39306.mp3` | whole |
| `public/audio/frost.mp3` | ice-spell-impact, 448563 | dragon-studio | `dragon-studio-ice-spell-impact-448563.mp3` | 0.23 s to 4.70 s of 4.7 s |
| `public/audio/hurt-f-1.mp3` | pain-noises, 98469 | freesound_community | `freesound_community-pain-noises-98469.mp3` | 0.15 s to 0.95 s of 4.3 s |
| `public/audio/hurt-f-2.mp3` | pain-noises, 98469 | freesound_community | `freesound_community-pain-noises-98469.mp3` | 1.40 s to 2.00 s of 4.3 s |
| `public/audio/hurt-f-3.mp3` | pain-noises, 98469 | freesound_community | `freesound_community-pain-noises-98469.mp3` | 2.60 s to 3.05 s of 4.3 s |
| `public/audio/hurt-f-4.mp3` | pain-noises, 98469 | freesound_community | `freesound_community-pain-noises-98469.mp3` | 3.70 s to 4.20 s of 4.3 s |
| `public/audio/hurt-f-5.mp3` | ow, 38861 | freesound_community | `freesound_community-ow-38861.mp3` | whole |
| `public/audio/hurt-f-6.mp3` | gasp-uuh, 85993 | freesound_community | `freesound_community-gasp-uuh-85993.mp3` | whole |
| `public/audio/hurt.mp3` | male_hurt7, 48124 | freesound_community | `freesound_community-male_hurt7-48124.mp3` | whole |
| `public/audio/jump-f.mp3` | as015537_physical-endurance, 26482 | freesound_community | `freesound_community-as015537_physical-endurance-26482.mp3` | 30.60 s to 30.92 s of 33.0 s |
| `public/audio/kindle.mp3` | fire-sound-efftect, 21991 | maxhammarback | `maxhammarback-fire-sound-efftect-21991.mp3` | 0.06 s to 8.06 s of 15.2 s |
| `public/audio/level-up.mp3` | level-up-08, 402152 | universfield | `universfield-level-up-08-402152.mp3` | whole |
| `public/audio/mend.mp3` | magical-spell-cast, 190272 | daviddumaisaudio | `daviddumaisaudio-magical-spell-cast-190272.mp3` | whole |
| `public/audio/miss.mp3` | swoosh-sound-effect-for-fight-scenes-or-transitions-2, 149890 | dheerajakam4jor | `dheerajakam4jor-swoosh-sound-effect-for-fight-scenes-or-transitions-2-149890.mp3` | whole |
| `public/audio/paper.mp3` | foley-paper-handling-amp-page-turning-sfx, 584919 | lenspulse | `lenspulse-foley-paper-handling-amp-page-turning-sfx-584919.mp3` | 0.06 s to 0.76 s of 7.2 s |
| `public/audio/party-call.mp3` | atmospheric-drums, 443147 | dragon-studio | `dragon-studio-atmospheric-drums-443147.mp3` | 0.00 s to 2.30 s of 5.6 s |
| `public/audio/quest-drum.mp3` | atmospheric-drums, 443147 | dragon-studio | `dragon-studio-atmospheric-drums-443147.mp3` | 2.42 s to 3.52 s of 5.6 s |
| `public/audio/quest-ready.mp3` | cymbal-roll, 618556 | u_17uae5n6i6 | `u_17uae5n6i6-cymbal-roll-618556.mp3` | 0.48 s to 3.68 s of 10.4 s |
| `public/audio/quest-step.mp3` | correct_answer_toy_bi-bling, 476370 | u_o8xh7gwsrj | `u_o8xh7gwsrj-correct_answer_toy_bi-bling-476370.mp3` | whole |
| `public/audio/quest-taken.mp3` | atmospheric-drums, 443147 | dragon-studio | `dragon-studio-atmospheric-drums-443147.mp3` | 4.00 s to 5.59 s of 5.6 s |
| `public/audio/rat.mp3` | mouse-squeak, 261126 | tanweraman | `tanweraman-mouse-squeak-261126.mp3` | whole |
| `public/audio/rustle.mp3` | paper-rustle, 81855 | freesound_community | `freesound_community-paper-rustle-81855.mp3` | whole |
| `public/audio/snarl-1.mp3` | tiger, 439141 | susan-lu4esm | `susan-lu4esm-tiger-439141.mp3` | 0.00 s to 1.18 s of 5.0 s |
| `public/audio/snarl-2.mp3` | tiger, 439141 | susan-lu4esm | `susan-lu4esm-tiger-439141.mp3` | 1.76 s to 2.52 s of 5.0 s |
| `public/audio/snarl-3.mp3` | tiger, 439141 | susan-lu4esm | `susan-lu4esm-tiger-439141.mp3` | 3.33 s to 4.25 s of 5.0 s |
| `public/audio/spider.mp3` | spider-attack-1, 482542 | yodguard | `yodguard-spider-attack-1-482542.mp3` | 0.00 s to 1.78 s of 3.0 s |
| `public/audio/whack.mp3` | whack02, 87839 | freesound_community | `freesound_community-whack02-87839.mp3` | whole |

Not from Pixabay and not cleared for a public repository: the two pieces composed with Artlist before 2026-12-30
(`dusk-village.mp3`, `fight-boss.mp3`), the spoken lines in `public/voice/` that Artlist's voices speak (`hail-*`)
or whose origin is not written down (`maren-*`, `odra-*`, `tavik-*`, `pell-*`, `too-far-*`, also under `de/`), and
the inn's old loop `kettle-loop.mp3`, which is in no download record.

## Textures

`public/textures/glade-way.*`, `field-wall.*` and `village-setts.*` were made from the pack "Materials Stone
Floors" by JulioVII (https://juliovii.itch.io/materials-stone-floors; Antonia's download `Materials_StoneFloor.zip`
of 2026-12-29). Its page says: "This pack is licensed CC-BY." and "Any commercial application is allowed except
reselling." So they need a credit wherever the game is passed on (read on 2026-12-30).
