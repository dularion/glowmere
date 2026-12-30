/** German for trading between players (src/trade.ts), by its English wording; merged into the word table and the patterns of de.ts. */
export const DE_TRADE: Record<string, string> = {
  Trade: 'Handeln',
  'You give': 'Du gibst',
  'Copper coins': 'Kupfermünzen',
  'No coins': 'Keine Münzen',
  Ready: 'Bereit',
  'Still choosing': 'Wählt noch',
  'Ready to trade': 'Bereit zum Handeln',
  'Not ready after all': 'Doch noch nicht bereit',
  Decline: 'Ablehnen',
  'Click a thing in your bag to offer it. Nothing changes hands until both are ready.': 'Klick auf ein Ding in deiner Tasche, um es anzubieten. Nichts wechselt den Besitzer, bevor beide bereit sind.',
  'Click to take it back.': 'Klick nimmt es zurück.',
  'You are trading already': 'Du handelst gerade schon',
  'Too far away to trade': 'Zu weit weg zum Handeln',
  'Nobody there to trade with': 'Niemand da, mit dem du handeln könntest',
  'Make room in your bag first': 'Mach erst Platz in deiner Tasche',
  'You no longer have all of what you offered': 'Du hast nicht mehr alles, was du angeboten hast',
  'You have no more of that to offer': 'Davon hast du nichts mehr anzubieten',
  'A trade holds no more than that': 'Mehr passt in einen Handel nicht',
  'Too far apart: the trade is off': 'Zu weit auseinander: Der Handel ist geplatzt',
};

/** The same for texts with a name in them. */
export const DE_TRADE_PATTERNS: [RegExp, (m: RegExpExecArray) => string][] = [
  [/^Trade with (.+)$/, (m) => `Handel mit ${m[1]}`],
  [/^(.+) gives$/, (m) => `${m[1]} gibt`],
  [/^(.+) wants to trade with you$/, (m) => `${m[1]} möchte mit dir handeln`],
  [/^Asked (.+) to trade$/, (m) => `${m[1]} wurde gefragt`],
  [/^(.+) does not want to trade right now$/, (m) => `${m[1]} möchte gerade nicht handeln`],
  [/^(.+) has ended the trade$/, (m) => `${m[1]} hat den Handel beendet`],
  [/^(.+) has gone: the trade is off$/, (m) => `${m[1]} ist weg: Der Handel ist geplatzt`],
  [/^Traded with (.+)$/, (m) => `Mit ${m[1]} gehandelt`],
  [/^Trading with (.+): click what you want to offer\.$/, (m) => `Handel mit ${m[1]}: Klick an, was du anbieten willst.`],
  [/^Click to offer it to (.+)\.$/, (m) => `Klick bietet es ${m[1]} an.`],
];
