/** The Lantern Spire in German, by id (see src/spirestory.ts). Merged into the word table at the end of src/de.ts. */
export const DE_SPIRE_QUESTS: Record<string, { title: string; offer: string; waiting: string; check: string; thanks: string; label?: string }> = {
  'spire-call': {
    title: 'Ein Turm ohne Licht',
    offer: "Bevor du in die Stadt gehst: Schau nach Norden, über die Heide. Die Nadel am Horizont ist der Laternenturm. Zu Zeiten meiner Großmutter brannte seine Laterne jede Nacht, und kein Wolf kam bis an die Straße herunter.\n\nSie erlosch in dem Jahr, als die Felder zum ersten Mal grau wurden, und seitdem hat sie niemand wieder zum Brennen gebracht. Die Hüterin schickt mir jedes Frühjahr dieselbe Nachricht: Schick jemanden mit ruhigen Händen. Ich habe vier Speere und keinen übrig. Du hast ruhige Hände. Der Weg hinauf beginnt am Tor nördlich der Treibersteine.",
    waiting: 'Das Tor zum Laternenturm steht gleich nördlich der Treibersteine, am Ende des Wegs von Pennycross nach Norden. Hesta Longwatch hütet den Turm und wartet an seinem Fuß.',
    check: 'Garrow schickt dich? Dann sind ihr endlich die Ausreden ausgegangen.',
    thanks: "Ruhige Hände, sagt sie. Wir werden sehen.\n\nSchau hinauf. Vier Windungen Treppe und ein Stück, und ganz oben eine Laterne, so hoch wie zwei Leute. Meine Mutter hat sie entzündet, und davor deren Mutter. Ich putze sie seit vierzig Jahren und habe sie nicht ein einziges Mal brennen sehen. Das Grau sitzt im Docht, verstehst du. Von mir nimmt er keine Flamme mehr an. Von dir vielleicht.",
  },
  'spire-stair': {
    title: 'Vier Flammen auf der Treppe',
    offer: "Eine Flamme muss hinaufgetragen werden, und zwar der Reihe nach. So ist es Brauch, und ich habe ihn mir nicht ausgedacht.\n\nAn der Treppe hängen vier kleine Laternen, an jeder Windung eine. Entzünde zuerst die unterste, dann die nächste, und so weiter hinauf. Jede nimmt ihre Flamme von der darunter. Lässt du eine aus, fängt die nächste nicht. Hier ist ein Span. Renn nicht. Na gut, renn ruhig. Ich würde es tun.",
    waiting: 'An der Innenwand der Treppe hängen vier kleine Laternen, an jeder Windung eine. Entzünde sie der Reihe nach, die unterste zuerst, und komm dann wieder herunter zu Hesta Longwatch am Fuß des Turms.',
    check: 'Ich habe von hier unten mitgezählt. Eins, zwei, drei, vier?',
    thanks: "Vier. Ich habe jede einzelne aufflammen sehen, und ich schäme mich nicht zu sagen, dass ich mich hinsetzen musste.\n\nSo weit ist die Flamme zu meinen Lebzeiten nie gekommen. Die Treppe ist hell. Jetzt bleibt nur noch die eine, und auf die kommt es an.",
    label: 'Treppenlaternen der Reihe nach entzündet',
  },
  'spire-lantern': {
    title: 'Die Große Laterne',
    offer: "Jetzt die Große Laterne von Hearthmoor. Die ganze Treppe hinauf, bis ganz oben, unter das Dach. Zu ihren Füßen steht eine Schale, dort kommt die Flamme hinein.\n\nIch komme nicht mit. Vierzig Jahre wollte ich sie brennen sehen, und jetzt merke ich: Ich will es von hier unten sehen, so wie alle anderen auch. Geh schon. Trag die Flamme von der vierten Laterne hinauf und halte sie an die Schale.",
    waiting: 'Steig die Treppe des Laternenturms bis ganz nach oben. Unter dem Dach steht die Große Laterne, mit einer Feuerschale zu ihren Füßen. Entzünde sie und komm dann wieder herunter zu Hesta Longwatch.',
    check: 'Sag nichts. Ich sehe es von hier.',
    thanks: "Sieh dir das an. Sieh es dir an.\n\nHeute Nacht sehen sie es in Pennycross und auf der Mauer von Stagwall, und sie werden nicht wissen, wem sie danken sollen. Ich weiß es. Nimm das. Wer diesen Turm hütet, trägt eines, entzündet an der großen Flamme: ein Weglicht. Es geht nicht aus, solange die Laterne brennt. In anderen Ländern stehen andere Große Laternen, alle dunkel. Wenn du je wieder eine weckst, wird dein Weglicht es wissen.",
    label: 'Große Laterne entzündet',
  },
};

export const DE_SPIRE_FOLK: Record<string, { role?: string; greeting: string; barks: string[] }> = {
  longwatch: { role: 'Turmhüterin', greeting: 'Vierzig Jahre hüte ich eine Laterne, von der keiner mehr weiß, wie man sie entzündet. Pass auf der Treppe auf. Sie ist länger, als sie aussieht.', barks: ['Vier Windungen Treppe und ein Stück. Das Stück habe ich nachgezählt.', 'In klaren Nächten sah man sie bis zum Meer. Sagte meine Mutter.'] },
};

export const DE_SPIRE_NAMES: Record<string, string> = {
  'The Lantern Spire': 'Der Laternenturm',
  "The Keeper's Lodge": 'Die Hütte der Hüterin',
  'Lighting the Great Lantern': 'Große Laterne wird entzündet',
};
