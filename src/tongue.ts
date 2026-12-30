/**
 * The elves' own tongue, as far as a wanderer hears it: what the folk say in greeting and in parting. The
 * words are Glowmere's own and belong to no other language, so they are the same in every language the game
 * is played in.
 */
/**
 * The greetings. Each is also spoken, by a woman and by a man: public/voice/hail-f-<n>.mp3 and hail-m-<n>.mp3, in
 * this order. A greeting added here needs its two recordings, or it is shown without being heard.
 */
export const GREETINGS = ["Sela'ni varuun.", "Aelu thir'an, vaen.", 'Oshu melorae.', "Vae sul'aneth.", "Lumae dor'ielen."];
const FAREWELLS = ['Navae sul.', "Thir'an aelu.", "Ora'vel meluin.", "Sen'dai, vaen.", "Lumae va'thir."];

const pick = (list: string[]): string => list[Math.floor(Math.random() * list.length)];

/** One of the greetings, by its place in `GREETINGS`: the same number shows the words and plays the voice. */
export const elvenGreeting = (): number => Math.floor(Math.random() * GREETINGS.length);
export const elvenFarewell = (): string => pick(FAREWELLS);

/**
 * What someone says in greeting who does not speak the elves' tongue (Antonia, 2026-12-29: "a default voice for
 * humans, just like you did with the elves ... The humans also need a default greeting"): the humans of the
 * Sheaflands and of Stagwall, and whoever else is `plain`. Shown in the player's language and spoken in it, from
 * `public/voice/<de/>plain-<f|m>-<n>.mp3`, by the same number. A greeting added here needs its German in
 * src/de.ts and its four recordings (`bun _automatic_testing/plain-voice.ts`).
 */
export const PLAIN_GREETINGS = ['Good day to you.', 'Well met.', 'A fair day to you.', 'Bread and a dry roof to you.', 'Good day. Mind the mud.'];
export const plainGreeting = (): number => Math.floor(Math.random() * PLAIN_GREETINGS.length);

/**
 * What a child says in greeting, whatever its people (Antonia, 2026-12-30: "vielleicht sollten kinder auch sowas
 * sagen wie 'hallo!' - more innocent"): a grown-up's "Bread and a dry roof to you." is not a child's word. Shown
 * in the player's language and spoken in it, from `public/voice/<de/>child-<n>.mp3`, by the same number: one
 * recording for girls and boys, which the sound code plays higher by the child's size. A greeting added here
 * needs its German in src/de.ts and its two recordings (`bun _automatic_testing/plain-voice.ts child`).
 */
export const CHILD_GREETINGS = ['Hello!', 'Hello, you!', 'Oh! Hello!', 'Hello! Who are you?', 'Hello, hello!'];
export const childGreeting = (): number => Math.floor(Math.random() * CHILD_GREETINGS.length);
/** What a child says at parting. */
const CHILD_FAREWELLS = ['Bye!', 'Bye-bye!', 'Come back soon!'];
export const childFarewell = (): string => CHILD_FAREWELLS[Math.floor(Math.random() * CHILD_FAREWELLS.length)];

/** What someone says at parting who does not speak the elves' tongue: the farm folk of the Sheaflands. */
export const PLAIN_FAREWELLS = ['Go well.', 'Mind how you go.', 'A good harvest to you.', 'Keep to the way after dark.'];
export const plainFarewell = (): string => PLAIN_FAREWELLS[Math.floor(Math.random() * PLAIN_FAREWELLS.length)];
