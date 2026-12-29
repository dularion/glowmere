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

/** What someone says at parting who does not speak the elves' tongue: the farm folk of the Sheaflands. */
export const PLAIN_FAREWELLS = ['Go well.', 'Mind how you go.', 'A good harvest to you.', 'Keep to the way after dark.'];
export const plainFarewell = (): string => PLAIN_FAREWELLS[Math.floor(Math.random() * PLAIN_FAREWELLS.length)];
