/**
 * The German of the Howling Wilds (src/wilds.ts), keyed by id like the rest of the second act (src/de-story.ts).
 * Pirate Cove and Amberford keep their names: they are towns. People keep their surnames; a byname is translated.
 */
export const DE_WILDS_QUESTS: Record<string, { title: string; offer: string; waiting: string; check: string; thanks: string; label?: string }> = {
  'wilds-howl': {
    title: 'Was die Affen sagen',
    offer: 'Komm näher. Noch näher. Ah, du bist es. Gut. Hör zu. Nein, nicht mir. Ihnen.\n\nDu hörst nichts? Eben. Die Palmenaffen sind seit vier Tagen nicht mehr zum Schrein gekommen. Sie kommen immer: wegen der Früchte, und um mir das Wetter zu sagen. Gestern Nacht kam eine, eine alte Mutter, allein. Sie saß dort, wo du stehst, und sie zitterte.\n\nSie sagt, der tiefe Dschungel heult in der Nacht. Sie sagt, die Brüllaffen haben einen neuen Herrn, einen großen mit silbernem Rücken, und er hat alles dort drin zornig gemacht. Ich sehe keinen Pfad mehr, geschweige denn, dass ich einen fände. Liss Farwater hat die einzige Karte, auf der der alte Pfad noch steht. Sag ihr, die Einsiedlerin bittet darum.',
    waiting: 'Geh zu Liss Farwater, der Kartenzeichnerin, an ihrem Tisch beim Werftschuppen im Hafen und frag sie nach dem alten Pfad in den tiefen Dschungel.',
    check: 'Pass auf die Tinte auf. Du kommst von der Einsiedlerin, ich rieche den Weihrauch. Was will sie mit meinen Karten?',
    thanks: 'Der tiefe Dschungel. Natürlich. Der eine Teil dieser Küste, den ich als grünen Fleck gezeichnet habe, mit den Worten „hier gibt es Zähne“.\n\nEs gibt einen alten Pfad. Er beginnt auf dem Festland, hinter dem Landtor: Folg dem Weg durchs Dickicht an den Alten Steinen vorbei bis an sein Ende, wo sich zwei große Stämme aneinanderlehnen wie ein Tor. Meine Mutter hat ihn gezeichnet. Sie hat auch etwas danebengeschrieben: „nicht“.\n\nSeit elf Jahren will ich aufzeichnen, was hinter diesem Tor liegt. Wer Karten zeichnet, muss gehen können, wo gezeichnet wird, und niemand geht durch einen Ort voller Dinge, die beißen. Also. Wenn die Einsiedlerin es dort drin ruhig haben will, wollen sie und ich ausnahmsweise dasselbe.',
  },
  'wilds-clear': {
    title: 'Hier gibt es Zähne',
    offer: 'Ich sage das einmal, und ich sage es genau.\n\nHinter dem Tor aus den zwei Stämmen liegt die Heulende Wildnis. Nach dem, was man nachts hört, zähle ich dort mehr als vierzig Tiere: Brüllaffen überall, Vipern an den nassen Stellen, Skorpione so groß wie ein Ruderboot auf dem trockenen Boden und große Katzen im Schatten. Die vier großen zähle ich nicht mit. Über die wollen andere auf dieser Insel mit dir reden.\n\nIch will die vierundvierzig. Alle, damit ich jede Lichtung mit der Feder abgehen kann und wieder herauskomme. Eine Karte mit einem Loch ist keine Karte.',
    waiting: 'Räum die Heulende Wildnis: Bring dort alle vierundvierzig Tiere zu Fall. Das Tor aus den zwei Stämmen steht auf dem Festland: Geh durch das Landtor und folg dem Weg durchs Dickicht an den Alten Steinen vorbei bis an sein Ende. Komm danach zurück zu Liss Farwater beim Werftschuppen.',
    check: 'Du tropfst mir auf den Boden. Ist das Harz oder Blut? Egal. Wie viele sind noch übrig?',
    thanks: 'Keines. Dann gehe ich morgen hinein, mit drei Federn und sehr viel Papier.\n\nSiebzehn Lichtungen, sagst du. Meine Mutter hat neun geschätzt. Das werde ich mit Vergnügen berichtigen. Eine nenne ich nach dir, eine kleine. Bedank dich nicht, es ist bloß genau.\n\nDein Lohn. Ich habe ihn zweimal abgemessen.',
    label: 'Tiere der Wildnis zu Fall gebracht',
  },
  'wilds-okk': {
    title: 'Das Wort, das die Papageien gelernt haben',
    offer: 'Hä? Nein, ins andere Ohr. So. Und jetzt hör dir Pfeffer an. Na los, Pfeffer. Sag es.\n\nHörst du das? Das ist kein Wort. Das ist ein Heulen, und sie hat es aus dem Dschungel. Alle vierzig Vögel können es jetzt. Sie tun es die ganze Nacht. Ich bin auf einem Ohr taub und kann trotzdem nicht schlafen.\n\nEs ist der große Weiße. Okk haben ihn die alten Jäger genannt. Er sitzt dort drin unter einem hohlen Baum und schlägt darauf wie auf eine Trommel, und jeder Brüllaffe der Insel antwortet. Bring die Trommel zum Schweigen. Den Vögeln bringe ich etwas anderes bei. Ein Kirchenlied vielleicht. Oder einfach Ruhe.',
    waiting: 'Bring Okk den Brüller zu Fall, den großen weißen Affen unter dem Trommelbaum in der Heulenden Wildnis hinter dem Landtor. Er ist stark, und die Horde kommt, wenn er ruft. Komm danach zurück zu Maro Feathersleeve beim Schiffsbedarf.',
    check: 'Hä? Lauter. Nein, warte. Still, ihr alle. Horch. Ist es ruhig dort drin?',
    thanks: 'Ruhig. Hörst du das, Pfeffer? Nein, natürlich nicht, du machst ja noch weiter.\n\nEs wird einen Monat dauern, ihnen das abzugewöhnen. Das Letzte, was sie gelernt haben, war die Meinung der Hafenmeisterin über einen gewissen Kapitän, und das hat einen ganzen Sommer gebraucht.\n\nHier. Das ist für deine Mühe. Und falls dich in diesem Hafen je ein Papagei anheult: Von mir hat er das nicht.',
    label: 'Okk der Brüller zu Fall gebracht',
  },
  'wilds-coil': {
    title: 'Eine Spur, so breit wie ein Boot',
    offer: 'Leise. Sie trinkt dort, wo die Lagune in die Bäume läuft, und Wasser trägt Gerede weit.\n\nIch habe ihre Spur im ersten Licht im Schlamm gefunden. Eine einzige Linie, so breit wie mein Boot, und keine Füße daneben. Die Ziege vom alten Hask war dort angebunden. Die Ziege ist fort. Der Strick auch. Der Pfosten auch.\n\nDie alten Taucher hatten einen Namen für sie: die Große Schlinge. Sie sagten, sie schläft in einem Ring aus stehenden Steinen im tiefen Dschungel und wacht auf, wenn der Regen ausbleibt. Ich knüpfe einen Knoten für jeden Tauchgang, von dem ich zurückkomme. Ich würde gern weiterknüpfen. Mach ihr ein Ende, und zwar in ihrem eigenen Bett, nicht an meinem Wasser.',
    waiting: 'Bring Sissara, die Große Schlinge, in ihrer Grube aus stehenden Steinen in der Heulenden Wildnis hinter dem Landtor zu Fall. Komm danach zurück zu Nem Deepwell an der Lagune.',
    check: 'Du gehst wie jemand, der aufgehört hat, auf etwas zu horchen. Ist es getan?',
    thanks: 'Dann ist das Wasser am Kopf der Lagune wieder bloß Wasser.\n\nIch habe mir heute Morgen den Schlamm angesehen. Die Spur ist noch da. Sie bleibt bis zum nächsten Regen. Ich lasse sie. Die Leute sollen sehen, wie breit sie war, sonst glaubt Hask nie jemand das mit dem Pfosten.\n\nNimm das. Und ein Knoten an meiner Schnur gehört dir: Ich habe ihn geknüpft, als du hineingegangen bist. Ich bin froh, dass ich ihn nicht herausschneiden muss.',
    label: 'Große Schlinge zu Fall gebracht',
  },
  'wilds-needle': {
    title: 'Drei Namen auf der Tafel',
    offer: 'Setz dich, Herzchen, und schau auf meine Tafel. Drei Namen ganz unten. Dob, Wicker und die lange Sal. Weißt du, warum sie nicht gezahlt haben? Weil sie nicht aufstehen können.\n\nSie sind wegen einer Wette in den tiefen Dschungel gegangen. Wegen eines Skorpionstachels, ausgerechnet: Irgendein Dummkopf hat ihnen erzählt, dafür gebe es in Amberford Gold. Den Skorpion haben sie gefunden. Den alten Nadelschwanz. Er ist so groß wie mein Tresen, und sein Schwanz geht ihm über den Kopf und kommt von oben auf dich herunter. Alle drei wurden herausgetragen.\n\nSie werden wieder, ich füttere sie ja. Aber der nächste Dummkopf geht auch, und der übernächste. Bring das Vieh zu Fall, bevor mir die Betten ausgehen. Und iss vorher etwas!',
    waiting: 'Bring den alten Nadelschwanz zu Fall, den großen Skorpion auf seinem Nest aus hellen Steinen in der Heulenden Wildnis hinter dem Landtor. Achte auf seinen Schwanz: Er schlägt über seinen Kopf hinweg zu. Komm danach zurück zu Grizel an der Seepocke und Glocke.',
    check: 'Da bist du ja! Setz dich. Du humpelst nicht. Gut. Heißt das, was ich hoffe?',
    thanks: 'Gefallen! Ach, du Schatz. Dob! Wicker! Sal! Hört ihr? Er ist tot, und keiner von euch war es.\n\nIch wische ihre drei Zechen von der Tafel. Nicht, weil ich weich bin. Sondern weil ich sie dem auf die Tafel schreibe, der ihnen das mit dem Gold erzählt hat, sobald ich ihn finde.\n\nDas hier ist deins. Und es gibt Eintopf. Nein, keine Widerrede. Niemand kämpft gegen so etwas und geht hungrig aus meinem Haus.',
    label: 'Alter Nadelschwanz zu Fall gebracht',
  },
  'wilds-king': {
    title: 'Der mit dem silbernen Rücken',
    offer: 'Die alte Mutter kam gestern Nacht wieder. Sie hat ihr Junges mitgebracht und bei mir gelassen. Verstehst du, was das heißt? Eine Affenmutter gibt ihr Kind keiner blinden Frau, es sei denn, daheim ist es schlimmer.\n\nSie hat mir seinen Namen gezeigt. Sie hat sich auf die Brust geschlagen, langsam, so. Donner. Er ist vom Hochland heruntergekommen, als der Regen ausblieb. Er ist größer als mein Schrein. Wo er sitzt, schläft nichts, und was nicht schläft, wird toll. Das ist das Heulen.\n\nIch bitte dich nicht, ihn zu hassen. Er ist nur zu groß für diese Insel. Aber er muss fort, sonst leert sich der Hain, und der Schrein mit ihm. Er sitzt ganz hinten, in einer Senke, vor einer Felsbank. Geh nicht allein.',
    waiting: 'Bring Mogrul, den Donnerrücken, zu Fall, den riesigen Gorilla in der letzten Senke der Heulenden Wildnis hinter dem Landtor. Kein Tier an dieser Küste ist stärker: Geh mit einer Gruppe. Komm danach zurück zu Juna Shellback am Muschelschrein.',
    check: 'Komm näher. Du riechst nach zerdrückten Blättern und nach etwas sehr Großem. Ist der Dschungel ruhig?',
    thanks: 'Ruhig. Ja. Ich habe gehört, wie es aufhörte, kurz bevor du kamst. Dann habe ich gehört, wie der Hain wieder anfing: die Kleinen, die sich um Früchte zanken. Ich war noch nie so froh über einen Zank.\n\nDie alte Mutter hat ihr Junges in der Dämmerung geholt. Sie hat etwas auf der Stufe gelassen. Die Affen heben auf, was sie dort drin finden, von all den Leuten, die hineingingen und nicht wieder herauskamen. Das hier war das Beste davon. Ich glaube, es ist für dich gedacht.\n\nNimm es. Und setz dich an einem Abend einmal her. Dir sagen sie jetzt auch das Wetter.',
    label: 'Donnerrücken zu Fall gebracht',
  },
};

/** The land, its creatures, its things, and the line the game says about this dungeon. */
export const DE_WILDS_NAMES: Record<string, string> = {
  'The Howling Wilds': 'Die Heulende Wildnis',
  'Howler Monkey': 'Brüllaffe',
  'Canopy Viper': 'Baumkronenviper',
  'Giant Scorpion': 'Riesenskorpion',
  'Jungle Prowler': 'Dschungelschleicher',
  'Sissara, the Great Coil': 'Sissara, die Große Schlinge',
  'Old Needletail': 'Der alte Nadelschwanz',
  'Okk the Howler': 'Okk der Brüller',
  'Mogrul, the Thunderback': 'Mogrul, der Donnerrücken',
  "Howler's Tooth": 'Brüllerzahn',
  'Viper Fang': 'Vipernzahn',
  'Scorpion Sting': 'Skorpionstachel',
  'Coilskin Sash': 'Schlingenhaut-Schärpe',
  "Serpent's Eye": 'Schlangenauge',
  'Stingtail Dirk': 'Stachelschwanz-Dolch',
  'Chitin Greaves': 'Chitin-Beinschienen',
  "Howler's Mask": 'Brüllermaske',
  'Whitefur Mantle': 'Weißfellmantel',
  "Thunderback's Fists": 'Fäuste des Donnerrückens',
  'Silverback Signet': 'Silberrücken-Siegel',
  'Vinewoven Pack': 'Rankengeflecht-Rucksack',
  'Robe of the Green Dark': 'Robe des Grünen Dunkels',
  'Thunderback Harness': 'Donnerrücken-Harnisch',
  'Wildheart Vestment': 'Wildherz-Gewand',
  "Prowler's Hide": 'Fell des Schleichers',
  'The Howling Wilds are a dungeon. Whatever falls there stays down for as long as anybody is inside, so every fight you win stays won. They only fill again once they have stood empty for three minutes. They are meant for a party: do not go alone.':
    'Die Heulende Wildnis ist ein Verlies. Was dort fällt, bleibt liegen, solange jemand drin ist: Jeder gewonnene Kampf bleibt gewonnen. Sie füllt sich erst wieder, wenn sie drei Minuten leer gestanden hat. Sie ist für eine Gruppe gedacht: Geh nicht allein.',
};
