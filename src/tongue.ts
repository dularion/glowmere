/**
 * The elves' own tongue, as far as a wanderer hears it: what the folk say in greeting and in parting. The
 * words are Glowmere's own and belong to no other language, so they are the same in every language the game
 * is played in.
 */
const GREETINGS = ["Sela'ni varuun.", "Aelu thir'an, vaen.", 'Oshu melorae.', "Thael'os inuvea.", "Vae sul'aneth.", "Lumae dor'ielen.", "Ae'lin shavu."];
const FAREWELLS = ['Navae sul.', "Thir'an aelu.", "Ora'vel meluin.", "Sen'dai, vaen.", "Lumae va'thir."];

const pick = (list: string[]): string => list[Math.floor(Math.random() * list.length)];

export const elvenGreeting = (): string => pick(GREETINGS);
export const elvenFarewell = (): string => pick(FAREWELLS);
