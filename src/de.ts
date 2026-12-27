import { DE_FOLK, DE_NAMES, DE_QUESTS } from './de-story.ts';
import { FOLK, STORY } from './story.ts';
/** German for every text of the game, keyed by the English text as it stands in the code. */

export const WORDS: Record<string, string> = {
  // Start screen and creator
  'The Dawnglade – Glowmere': 'Die Dämmerlichtung – Glowmere',
  'A village at dusk, and lamps to light': 'Ein Dorf in der Dämmerung, und Lampen zum Anzünden',
  'Enter game': 'Spiel starten',
  'Who will you be tonight?': 'Wer möchtest du heute Abend sein?',
  'Create new elf': 'Neuen Elf erstellen',
  'Has not left the stone ring yet': 'Hat den Steinring noch nicht verlassen',
  'Create your elf': 'Erstelle deinen Elf',
  'Enter the glade': 'Die Lichtung betreten',
  'Your name': 'Dein Name',
  'Back to your characters': 'Zurück zu deinen Charakteren',
  'The glade is full: four wanderers are already here.': 'Die Lichtung ist voll: Vier Wanderer sind schon hier.',
  Elf: 'Elf',
  Eyes: 'Augen',
  'Face tattoo': 'Gesichtsbemalung',
  'Tattoo colour': 'Farbe der Bemalung',
  Hairstyle: 'Frisur',
  'Skin tone': 'Hautton',
  'Hair colour': 'Haarfarbe',
  Clothing: 'Kleidung',
  Female: 'Weiblich',
  Male: 'Männlich',
  Amber: 'Bernstein',
  Ice: 'Eis',
  Pearl: 'Perle',
  None: 'Keine',
  Thorn: 'Dorn',
  Wing: 'Flügel',
  Flame: 'Flamme',
  Rain: 'Regen',
  Ivy: 'Efeu',
  Riverfall: 'Flussfall',
  'High knot': 'Hoher Knoten',
  Windswept: 'Windzerzaust',
  Twins: 'Zwillingszöpfe',
  Ponytail: 'Pferdeschwanz',
  Trunks: 'Badehose',
  Vest: 'Weste',
  '↻ Rotate': '↻ Drehen',
  Face: 'Gesicht',
  'Full body': 'Ganzer Körper',
  Run: 'Laufen',
  Idle: 'Stehen',
  Wireframe: 'Drahtgitter',

  // Bar, panels, settings
  Map: 'Karte',
  Character: 'Charakter',
  Settings: 'Einstellungen',
  Bag: 'Tasche',
  'Shows or hides your quest list.': 'Zeigt oder versteckt deine Questliste.',
  'Opens the map of the Dawnglade. Key M.': 'Öffnet die Karte der Dämmerlichtung. Taste M.',
  'Your elf, the gear you wear and your numbers. Key C.': 'Dein Elf, deine Ausrüstung und deine Werte. Taste C.',
  'Music, sound effects, leaving the game.': 'Musik, Soundeffekte, Sprache, Spiel verlassen.',
  'What you carry, and your glimmer. Key B.': 'Was du bei dir trägst, und dein Glimmer. Taste B.',
  Music: 'Musik',
  'Sound effects': 'Soundeffekte',
  Language: 'Sprache',
  'Leave game': 'Spiel verlassen',
  'Start a new elf': 'Neuen Elf beginnen',
  'For sale': 'Zu verkaufen',
  'Click an item in your bag to sell it.': 'Klick auf etwas in deiner Tasche, um es zu verkaufen.',
  'The Dawnglade': 'Die Dämmerlichtung',
  'You have reached': 'Du hast erreicht',
  Level: 'Stufe',
  Health: 'Leben',
  Might: 'Stärke',
  'Lost the way to the glade, trying again...': 'Den Weg zur Lichtung verloren, neuer Versuch...',

  // Gear slots and items
  Charm: 'Anhänger',
  Tunic: 'Tunika',
  Wraps: 'Wickel',
  Band: 'Ring',
  Boots: 'Stiefel',
  Weapon: 'Waffe',
  'Dewglass Charm': 'Tauglas-Anhänger',
  "Lampwright's Thimble": 'Fingerhut des Lampenmachers',
  'Thornhide Wraps': 'Dornhaut-Wickel',
  'Bramble Sling': 'Brombeerschleuder',
  'Ring-Shard Pendant': 'Ringsplitter-Amulett',
  'Humming Band': 'Summender Ring',
  'Birch Wand': 'Birkenstab',
  "Peddler's Gloves": 'Händlerhandschuhe',
  'Moss Tunic': 'Moostunika',
  'Reed Boots': 'Schilfstiefel',
  'Reed Bow': 'Schilfbogen',
  'Forest Bread': 'Waldbrot',
  'Willowpan Soup': 'Willowpan-Suppe',
  'Dew Tonic': 'Tautrank',
  'Curled Thorn': 'Gekrümmter Dorn',
  'Gloom Spore': 'Düsterspore',
  Food: 'Essen',
  Tonic: 'Trank',
  Spoils: 'Beute',
  'A merchant will buy this.': 'Ein Händler kauft das.',
  'Click to wear it.': 'Klicken zum Anlegen.',
  'Click to drink it.': 'Klicken zum Trinken.',
  'Click to eat it.': 'Klicken zum Essen.',
  'Click to take it off.': 'Klicken zum Ablegen.',
  'Sell it to a merchant.': 'Verkauf es einem Händler.',
  'You are in full health': 'Du hast volles Leben',
  'Not enough glimmer': 'Nicht genug Glimmer',
  'Your bag is full': 'Deine Tasche ist voll',
  'Your bag is full. Make room first.': 'Deine Tasche ist voll. Mach erst Platz.',
  'Lets you shoot arrows.': 'Damit kannst du Pfeile schießen.',

  // Fighting
  'Thorn Lash': 'Dornenhieb',
  'Leaf Arrow': 'Blattpfeil',
  'Glimmer Bolt': 'Glimmerblitz',
  'Dusk Flare': 'Dämmerfeuer',
  Mend: 'Heilen',
  Thornling: 'Dornling',
  Gloomcap: 'Düsterkappe',
  close: 'nah',
  instant: 'sofort',
  'no wait': 'ohne Wartezeit',
  yourself: 'du selbst',
  'Not ready yet': 'Noch nicht bereit',
  'Nothing to fight here': 'Hier gibt es nichts zu bekämpfen',
  'Stand still to cast': 'Bleib stehen zum Zaubern',
  'Your target got away': 'Dein Ziel ist entkommen',
  'Casting interrupted': 'Zauber unterbrochen',
  'You wake at the stone ring.': 'Du wachst am Steinring auf.',
  'You have fallen': 'Du bist gefallen',
  // Callings and their skills.
  Calling: 'Berufung',
  Mage: 'Magier/in',
  Warrior: 'Krieger/in',
  Priest: 'Priester/in',
  Rogue: 'Dieb/in',
  'Thorn, light, fire and ice from afar, and a little mending.': 'Dornen, Licht, Feuer und Eis aus der Ferne, dazu ein wenig Heilung.',
  'Close blows, a thick hide, and a taunt that draws every creature to you.': 'Hiebe aus der Nähe, ein dickes Fell und ein Spott, der jeden Gegner auf dich zieht.',
  'A little wrath and a great deal of mending, for you and your party.': 'Ein wenig Zorn und sehr viel Heilung, für dich und deine Gruppe.',
  'Quick blades, best from behind, and a way of not being seen.': 'Schnelle Klingen, am besten von hinten, und die Kunst, nicht gesehen zu werden.',
  'Frost Shard': 'Frostsplitter',
  Cleave: 'Spalthieb',
  'Shield Bash': 'Schildschlag',
  Taunt: 'Spott',
  Whirlwind: 'Wirbelwind',
  'Shield Wall': 'Schildwall',
  Smite: 'Lichtschlag',
  Heal: 'Heilen',
  'Circle of Light': 'Lichtkreis',
  Blessing: 'Segen',
  Radiance: 'Strahlen',
  Stab: 'Stich',
  Backstab: 'Meuchelstich',
  Vanish: 'Verschwinden',
  'Poisoned Blade': 'Giftklinge',
  Flurry: 'Klingenwirbel',
  'Slows the creature for 5 seconds.': 'Verlangsamt den Gegner 5 Sekunden lang.',
  'Stuns the creature for a moment.': 'Betäubt den Gegner einen Moment lang.',
  'Every creature within 14 m attacks you for 6 seconds.': 'Jeder Gegner im Umkreis von 14 m greift 6 Sekunden lang dich an.',
  'Strikes every creature within 4 m.': 'Trifft jeden Gegner im Umkreis von 4 m.',
  'For 6 seconds you take far less damage.': '6 Sekunden lang nimmst du viel weniger Schaden.',
  'Mends whoever in your party needs it most, or yourself.': 'Heilt, wer es in deiner Gruppe am nötigsten hat, sonst dich selbst.',
  'Mends you and everyone of your party within 18 m.': 'Heilt dich und alle aus deiner Gruppe im Umkreis von 18 m.',
  'You and your party nearby strike 20% harder for a minute.': 'Du und deine Gruppe in der Nähe schlagt eine Minute lang 20 % härter zu.',
  'Burns every creature within 4 m.': 'Verbrennt jeden Gegner im Umkreis von 4 m.',
  'Twice as hard against a creature that is not after you.': 'Doppelt so stark gegen einen Gegner, der nicht hinter dir her ist.',
  'For 8 seconds no creature sees you. Your next blow strikes twice as hard.': '8 Sekunden lang sieht dich kein Gegner. Dein nächster Hieb trifft doppelt so hart.',
  'The wound goes on hurting for 6 seconds.': 'Die Wunde schmerzt 6 Sekunden lang weiter.',
  'They all turn on you!': 'Alle stürzen sich auf dich!',
  'You fade from sight': 'Du verschwindest aus dem Blick',
  'A blessing settles on you': 'Ein Segen legt sich auf dich',
  'You raise your guard': 'Du hebst den Schild',
  'You wake where you came in.': 'Du erwachst dort, wo du hereingekommen bist.',
  // Trades.
  Trades: 'Berufe',
  Make: 'Herstellen',
  Mining: 'Bergbau',
  Blacksmithing: 'Schmiedekunst',
  Herbalism: 'Kräuterkunde',
  Alchemy: 'Alchemie',
  Skinning: 'Kürschnerei',
  Leatherworking: 'Lederverarbeitung',
  Fishing: 'Angeln',
  Cooking: 'Kochen',
  Picking: 'Pflücken',
  Material: 'Material',
  Tool: 'Werkzeug',
  'Break ore from veins in the rock. Needs a pick.': 'Brich Erz aus den Adern im Fels. Braucht eine Spitzhacke.',
  'Smelt ore into bars and forge weapons and armour.': 'Schmilz Erz zu Barren und schmiede Waffen und Rüstung.',
  'Pick the herbs that grow in meadows and dark places.': 'Pflücke die Kräuter, die auf Wiesen und an dunklen Orten wachsen.',
  'Brew tonics and draughts from herbs.': 'Braue Tränke und Tinkturen aus Kräutern.',
  'Take the hide of a fallen beast when you search it. Needs a knife.': 'Nimm einem besiegten Tier das Fell ab, wenn du es durchsuchst. Braucht ein Messer.',
  'Cure hides and sew leather gear.': 'Gerbe Felle und nähe Lederausrüstung.',
  'Fish where the water rings. Needs a rod.': 'Angle dort, wo das Wasser Ringe zieht. Braucht eine Angel.',
  'Turn meat and fish into meals that restore far more than bread.': 'Mach aus Fleisch und Fisch Mahlzeiten, die viel mehr Leben zurückgeben als Brot.',
  'Learn it from its teacher in Amberford': 'Lerne es bei der Lehrmeisterin oder dem Lehrmeister in Bernfurt',
  'Learn this trade': 'Diesen Beruf lernen',
  'You learn this trade': 'Du lernst diesen Beruf',
  'Digging up': 'Ausgraben',
  'Learn this trade (from level 15)': 'Diesen Beruf lernen (ab Stufe 15)',
  'What you have learned to gather and to make. Key K.': 'Was du sammeln und herstellen gelernt hast. Taste K.',
  'Skinning 25 needed for this hide': 'Für dieses Fell brauchst du Kürschnerei 25',
  'Worn now': 'Gerade angelegt',
  Circlet: 'Stirnreif',
  Mantle: 'Umhang',
  Gloves: 'Handschuhe',
  Sash: 'Gürtel',
  Leggings: 'Hose',
  'Off hand': 'Nebenhand',
  'Reed Circlet': 'Schilf-Stirnreif',
  'Dusk Mantle': 'Dämmerumhang',
  "Weaver's Gloves": 'Weberhandschuhe',
  'Cord Sash': 'Kordelgürtel',
  'Moss Leggings': 'Mooshose',
  'Glow Lantern': 'Leuchtlaterne',
  'Nothing worn here.': 'Hier ist nichts angelegt.',
  Loot: 'Beute',
  'Click to take.': 'Klick, um es zu nehmen.',
  'Invite to party': 'In die Gruppe einladen',
  'Give something': 'Etwas geben',
  'Invitation sent': 'Einladung verschickt',
  'Leave party': 'Gruppe verlassen',
  Decline: 'Ablehnen',
  Merchant: 'Händler',
  'Opening the chest': 'Truhe wird geöffnet',
  Interrupted: 'Unterbrochen',
  Gathering: 'Sammeln',
  'Lighting the lamp': 'Lampe wird entzündet',
  'Deep Nest': 'Tiefes Nest',
  Spellbook: 'Zauberbuch',
  'Needs a bow': 'Braucht einen Bogen',
  'Everything you can do and will learn. Key P.': 'Alles, was du kannst und noch lernst. Taste P.',
  'Zoom in': 'Näher heran',
  'Zoom out': 'Weiter weg',
  "Wanderer's Tunic": 'Wandertunika',
  'Tunic colour': 'Farbe der Tunika',
  Menu: 'Menü',
  'The Pond Way': 'Der Teichweg',
  'The Gloom Cave': 'Die Düsterhöhle',
  'Too far away': 'Zu weit weg',
  'Bag places': 'Taschenplätze',
  'Free bag place': 'Freier Taschenplatz',
  'You cannot eat while something is after you': 'Du kannst nicht essen, solange dich etwas verfolgt',
  'You sit down to eat': 'Du setzt dich zum Essen',
  'You need a bow for that': 'Dafür brauchst du einen Bogen',
  Miss: 'Daneben',
  'Damage and mending +10%': 'Schaden und Heilung +10 %',
  'New skill': 'Neue Fähigkeit',
  'The lamp wakes.': 'Die Lampe erwacht.',

  // Places
  'The Stone Ring': 'Der Steinring',
  'Stillwater Pond': 'Der Stillwasserteich',
  "Keeper's Hall": 'Halle der Hüterin',
  "Lampwright's Hall": 'Halle des Lampenmachers',
  'Willowpan Kitchen': 'Willowpans Küche',
  'The South Way': 'Der Südweg',
  'The North Elder': 'Der Nordälteste',
  'Thornling Hollow': 'Dornlingsenke',
  'Bramble Rise': 'Brombeerhügel',
  'Gloomcap Dell': 'Düsterkappen-Grund',

  // Talking and quests
  Rewards: 'Belohnungen',
  'Choose one:': 'Wähle eins:',
  'You will choose one of:': 'Du wählst eins davon:',
  'What to do': 'Aufgabe',
  'Still needed': 'Noch nötig',
  Required: 'Benötigt',
  Completed: 'Erledigt',
  Done: 'Erledigt',
  Accept: 'Annehmen',
  Back: 'Zurück',
  Continue: 'Weiter',
  Cancel: 'Abbrechen',
  'Complete quest': 'Quest abschließen',
  Goodbye: 'Auf Wiedersehen',
  Trade: 'Handeln',
  Close: 'Schließen',
  'Quest journal': 'Questbuch',
  'Hand in to': 'Abgeben bei',
  Dewbells: 'Tauglöckchen',
  'Lamps relit': 'Lampen entzündet',
  'Ladle found': 'Kelle gefunden',
  'Thornlings driven off': 'Dornlinge vertrieben',
  'Rune shards': 'Runensplitter',

  'I keep the ring and the ring keeps the glade. Stay a while. There is always something the stones want done.':
    'Ich hüte den Ring, und der Ring hütet die Lichtung. Bleib ein wenig. Die Steine haben immer etwas zu tun.',
  'Light on your path, wanderer.': 'Licht auf deinem Weg, Wanderer.',
  'Mind the moss. It remembers.': 'Gib acht auf das Moos. Es merkt sich alles.',
  'The stones are humming today.': 'Die Steine summen heute.',
  'Every lamp you see here passed through these hands. They do not light themselves, whatever the children say.':
    'Jede Lampe, die du hier siehst, ist durch diese Hände gegangen. Von allein gehen sie nicht an, egal was die Kinder sagen.',
  'Careful, that one is still warm.': 'Vorsicht, die ist noch warm.',
  'A lamp is only a promise until someone lights it.': 'Eine Lampe ist nur ein Versprechen, bis jemand sie anzündet.',
  'Dusk already? Then I am late.': 'Schon Dämmerung? Dann bin ich spät dran.',
  'You are just in time, the pot is nearly ready. Nearly. There are one or two small things in the way.':
    'Du kommst genau richtig, der Topf ist fast fertig. Fast. Ein, zwei Kleinigkeiten stehen noch im Weg.',
  'Sit, sit. You look hungry.': 'Setz dich, setz dich. Du siehst hungrig aus.',
  'Soup waits for nobody.': 'Suppe wartet auf niemanden.',
  'If it smells burnt, it was the wind.': 'Wenn es angebrannt riecht, war es der Wind.',
  'Thorns, spores, anything odd you find out there: I pay in glimmer. And I have a few things you will not find in the grass.':
    'Dornen, Sporen, alles Seltsame, das du da draußen findest: Ich zahle in Glimmer. Und ich habe ein paar Dinge, die du im Gras nicht findest.',
  'Fair prices, mostly.': 'Faire Preise, meistens.',
  'Everything here fell off a very honest cart.': 'Alles hier ist von einem sehr ehrlichen Karren gefallen.',

  'A New Face': 'Ein neues Gesicht',
  'Tavik is at the tall hall, across the stone ring.': 'Tavik ist an der hohen Halle, auf der anderen Seite des Steinrings.',
  'A new face, and sent by Maren?': 'Ein neues Gesicht, und von Maren geschickt?',

  'Dew for the Lamps': 'Tau für die Lampen',
  'The dewbells grow around the pond, some a little way off in the grass. Eight will do.':
    'Die Tauglöckchen wachsen rund um den Teich, manche ein Stück weiter im Gras. Acht reichen.',
  'Have you brought the dewbells?': 'Hast du die Tauglöckchen dabei?',

  'The Dark Lamps': 'Die dunklen Lampen',
  'Five lamps stand unlit out in the forest, far beyond the halls.': 'Fünf Lampen stehen dunkel draußen im Wald, weit hinter den Hallen.',
  'Are all five lamps burning again?': 'Brennen alle fünf Lampen wieder?',

  'The Wandering Ladle': 'Die wandernde Kelle',
  'A bench. I am almost sure it was a bench.': 'Eine Bank. Ich bin mir fast sicher, es war eine Bank.',
  'Is that my ladle I see?': 'Ist das meine Kelle, die ich da sehe?',

  'Thorns in the Herb Beds': 'Dornen im Kräuterbeet',
  'The thornlings nest in the hollow south-west of the pond. Ten fewer would help.':
    'Die Dornlinge nisten in der Senke südwestlich vom Teich. Zehn weniger würden helfen.',
  'Are my herbs safe from those thornlings?': 'Sind meine Kräuter sicher vor diesen Dornlingen?',

  'The Humming Stones': 'Die summenden Steine',
  'Six shards, somewhere in the grass. They shine a little.': 'Sechs Splitter, irgendwo im Gras. Sie leuchten ein bisschen.',
  'Do you carry all six shards?': 'Hast du alle sechs Splitter?',

  // What the villagers say when they offer a quest and when they thank for it.
  "You come as the lamps wake, and that is a good hour to arrive. Most wanderers pass the glade by day and never learn why we love it. Stay until dusk and you will.\n\nBut first you should meet the one who makes our evenings possible. Tavik Emberfern keeps every lamp between the pond and the trees, and he grumbles that he has only two hands for it.\n\nGo and see him at the tall hall, across the stone ring. Tell him Maren sent you. He will pretend not to be pleased.":
    "Du kommst, während die Lampen erwachen, und das ist eine gute Stunde zum Ankommen. Die meisten Wanderer ziehen bei Tag an der Lichtung vorbei und erfahren nie, warum wir sie so lieben. Bleib bis zur Dämmerung, dann weißt du es.\n\nAber zuerst solltest du den kennenlernen, der unsere Abende möglich macht. Tavik Emberfern hütet jede Lampe zwischen Teich und Bäumen, und er brummt, dass er dafür nur zwei Hände hat.\n\nGeh zu ihm an die hohe Halle, auf der anderen Seite des Steinrings. Sag ihm, Maren schickt dich. Er wird so tun, als freue er sich nicht.",
  "Sent by Maren, are you? Hm. She has a good eye, I will give her that. The last one she sent me could not tell a wick from a willow twig, and he still lights the lamps by the pond today.\n\nSo you are welcome here. The glade needs every hand before dark, and dark comes sooner than anyone likes.\n\nLook around, learn where the lamps stand, and then come back to me. I have work that will not wait for tomorrow.":
    "Von Maren geschickt, ja? Hm. Sie hat ein gutes Auge, das muss ich ihr lassen. Der Letzte, den sie mir geschickt hat, konnte einen Docht nicht von einem Weidenzweig unterscheiden, und heute zündet er die Lampen am Teich an.\n\nAlso sei willkommen. Die Lichtung braucht vor der Dunkelheit jede Hand, und die Dunkelheit kommt früher, als allen lieb ist.\n\nSieh dich um, merk dir, wo die Lampen stehen, und komm dann wieder zu mir. Ich habe Arbeit, die nicht bis morgen wartet.",
  "Do you know what burns in our lamps? Not oil. Oil smokes, and smoke makes the moths cough. Our lamps burn dew.\n\nNot any dew, mind you. It has to come from dewbells, the little flowers that open at the pond when the light goes. Each one holds a single cold drop, and that drop glows for a whole night.\n\nI am down to my last jar. Bring me eight dewbells. You will find them around the pond, some a little way off in the grass. Pick them gently, they startle easily.":
    "Weißt du, was in unseren Lampen brennt? Kein Öl. Öl qualmt, und vom Qualm müssen die Motten husten. Unsere Lampen brennen mit Tau.\n\nAber nicht mit irgendeinem Tau. Er muss aus Tauglöckchen kommen, den kleinen Blumen, die sich am Teich öffnen, wenn das Licht geht. Jede hält einen einzigen kalten Tropfen, und dieser Tropfen leuchtet eine ganze Nacht.\n\nIch bin bei meinem letzten Glas. Bring mir acht Tauglöckchen. Du findest sie rund um den Teich, manche ein Stück weiter im Gras. Pflück sie behutsam, sie erschrecken leicht.",
  "Let me see. One, two, three... eight. And still cold from the water. Perfect. You did not squeeze a single one, I can tell, because squeezed dewbells sulk and give no light at all.\n\nThis will keep the hall lamps going for a good while. You have saved an old lampwright a wet walk and a sore back.\n\nNow, I do not let good work go unpaid. Take one of these. I made them on a slow evening, when the lamps were all lit and my hands had nothing to do.":
    "Lass mal sehen. Eins, zwei, drei... acht. Und noch kalt vom Wasser. Perfekt. Du hast kein einziges gedrückt, das sehe ich, denn gedrückte Tauglöckchen schmollen und geben gar kein Licht.\n\nDamit brennen die Lampen der Halle eine gute Weile. Du hast einem alten Lampenmacher einen nassen Weg und einen wehen Rücken erspart.\n\nUnd gute Arbeit bleibt bei mir nicht unbezahlt. Nimm dir eins davon. Ich habe sie an einem ruhigen Abend gemacht, als alle Lampen brannten und meine Hände nichts zu tun hatten.",
  "I have been counting lights from the doorway, and I come up five short. Five lamps out in the forest, far beyond the last hall, have gone dark.\n\nThat is where the dark is thickest, of course. The children will not go past the last bright lamp, and I cannot blame them. I would go myself, but if I leave the hall, the wicks here burn down and then we have ten dark lamps instead of five.\n\nTake the dew and wake them, would you? One drop each is enough. You will see them from far away once they burn.":
    "Ich habe von der Tür aus die Lichter gezählt, und mir fehlen fünf. Fünf Lampen draußen im Wald, weit hinter der letzten Halle, sind erloschen.\n\nAusgerechnet dort, wo es am dunkelsten ist. Die Kinder gehen nicht weiter als bis zur letzten hellen Lampe, und ich kann es ihnen nicht verdenken. Ich würde selbst gehen, aber wenn ich die Halle verlasse, brennen hier die Dochte herunter, und dann haben wir zehn dunkle Lampen statt fünf.\n\nNimm den Tau und weck sie auf, ja? Ein Tropfen für jede reicht. Wenn sie brennen, siehst du sie schon von Weitem.",
  "I saw them come on, one after the other, like someone threading beads on a string. First the one by the old root, then the far one I had almost given up on.\n\nDo you hear how quiet it has become? That is the forest stepping back. It does not like to be looked at.\n\nWell done. Truly. Tonight the children can run all the way to the trees, and I can sit down for the first time since morning.":
    "Ich habe gesehen, wie sie angingen, eine nach der anderen, als würde jemand Perlen auf eine Schnur fädeln. Erst die an der alten Wurzel, dann die ganz hinten, die ich fast schon aufgegeben hatte.\n\nHörst du, wie still es geworden ist? Das ist der Wald, der einen Schritt zurücktritt. Er mag es nicht, wenn man ihn ansieht.\n\nGut gemacht. Wirklich. Heute Abend können die Kinder bis zu den Bäumen rennen, und ich kann mich zum ersten Mal seit dem Morgen hinsetzen.",
  "Oh, you have a helpful face. Good. My soup ladle has walked off again.\n\nI know what you are thinking. Ladles do not walk. This one does, I promise you. I put it down for one moment to wave at Maren, and when I turned around it was gone. I had it at one of the benches, I think. Or I was on my way to a bench.\n\nThe soup cannot be stirred with a spoon, it is far too proud for that. Find my ladle, and there is a bowl in it for you.":
    "Oh, du hast ein hilfsbereites Gesicht. Gut. Meine Suppenkelle ist schon wieder weggelaufen.\n\nIch weiß, was du denkst. Kellen laufen nicht. Diese schon, das verspreche ich dir. Ich habe sie nur einen Moment abgelegt, um Maren zu winken, und als ich mich umdrehte, war sie weg. Ich hatte sie an einer der Bänke, glaube ich. Oder ich war auf dem Weg zu einer Bank.\n\nMit einem Löffel lässt sich die Suppe nicht rühren, dafür ist sie viel zu stolz. Finde meine Kelle, und es gibt eine Schüssel für dich.",
  "There it is! Look at it, lying in your hands as if it had done nothing wrong. Where was it? No, do not tell me. I would only be cross with the bench.\n\nThe soup has been waiting, and it has not been waiting kindly. Three more minutes and it would have boiled over out of spite.\n\nNow sit down and eat. I mean it. Nobody leaves my pot hungry, and you look as if you have been running around the whole glade.":
    "Da ist sie ja! Sieh sie dir an, liegt in deinen Händen, als hätte sie nichts angestellt. Wo war sie? Nein, sag es mir nicht. Ich wäre nur böse auf die Bank.\n\nDie Suppe hat gewartet, und sie hat nicht freundlich gewartet. Noch drei Minuten, und sie wäre aus Trotz übergekocht.\n\nJetzt setz dich und iss. Das meine ich ernst. Von meinem Topf geht niemand hungrig weg, und du siehst aus, als wärst du durch die ganze Lichtung gerannt.",
  "Come and look at this. No, do not look, it is too sad. Something has been at my herb beds. The thyme is chewed, the sorrel is gone, and somebody has sat on the mint.\n\nThornlings. I know their little footprints. They come up from the hollow south-west of the pond when they think I am busy with the pot, and they are right, I am always busy with the pot.\n\nThey are prickly and they bite, so mind yourself. Drive off ten of them before they eat the lot. Without herbs my soup is only warm water with opinions.":
    "Komm und sieh dir das an. Nein, sieh nicht hin, es ist zu traurig. Jemand war an meinen Kräuterbeeten. Der Thymian ist angeknabbert, der Sauerampfer ist weg, und auf der Minze hat jemand gesessen.\n\nDornlinge. Ich kenne ihre kleinen Fußspuren. Sie kommen aus der Senke südwestlich vom Teich herauf, wenn sie glauben, ich sei mit dem Topf beschäftigt, und sie haben recht, ich bin immer mit dem Topf beschäftigt.\n\nSie sind stachelig und sie beißen, also pass auf dich auf. Vertreib zehn von ihnen, bevor sie alles auffressen. Ohne Kräuter ist meine Suppe nur warmes Wasser mit Meinung.",
  "Ten of them! I heard the squeaking all the way up here and I will admit I enjoyed it a little.\n\nNot a nibble since. The thyme is already standing up straighter, and I have told the mint that everything is going to be all right. Herbs like to hear that sort of thing.\n\nYou have scratches on your arms. That is what thornlings do. Here, pick something. One keeps the bites off, the other lets you answer them from a distance. You earned it.":
    "Zehn Stück! Ich habe das Quieken bis hier oben gehört, und ich gebe zu, es hat mir ein bisschen gefallen.\n\nSeitdem kein einziger Bissen mehr. Der Thymian steht schon wieder gerader, und der Minze habe ich gesagt, dass alles gut wird. Kräuter hören so etwas gern.\n\nDu hast Kratzer an den Armen. Das machen Dornlinge so. Hier, such dir etwas aus. Das eine hält die Bisse ab, mit dem anderen kannst du aus der Ferne antworten. Du hast es dir verdient.",
  "Stand still for a moment and listen. Do you hear it? The stones hum out of tune tonight. It is like a song where someone has forgotten a few of the words.\n\nI walked the ring this morning and found the reason. Six rune shards have come loose. They fall out now and then, when the ground shifts or a badger gets curious, and then they lie scattered in the grass. Some of them have rolled out among the trees.\n\nThey shine a little, so you will know them when you see them. Bring them home. The ring is not whole without them, and neither is the glade.":
    "Bleib einen Moment stehen und hör hin. Hörst du es? Die Steine summen heute Abend schief. Es klingt wie ein Lied, bei dem jemand ein paar Worte vergessen hat.\n\nIch bin heute Morgen den Ring abgegangen und habe den Grund gefunden. Sechs Runensplitter haben sich gelöst. Sie fallen hin und wieder heraus, wenn der Boden sich regt oder ein Dachs neugierig wird, und dann liegen sie verstreut im Gras. Manche sind bis unter die Bäume gerollt.\n\nSie schimmern ein wenig, du erkennst sie also, wenn du sie siehst. Bring sie nach Hause. Ohne sie ist der Ring nicht ganz, und die Lichtung auch nicht.",
  "All six. Give them here, carefully. They are warm, do you feel it? They know they are nearly home.\n\nListen. There. The ring sings again. Every stone has found its note, and the lamps burn steadier for it. You may not notice it yet, but you will sleep better tonight, and so will everyone in the glade.\n\nYou came here as a stranger at dusk and you have lit our lamps, saved the soup and mended the ring. That is a full evening. Take a piece of its song with you, wherever you go next.":
    "Alle sechs. Gib sie her, vorsichtig. Sie sind warm, spürst du das? Sie wissen, dass sie fast zu Hause sind.\n\nHör hin. Da. Der Ring singt wieder. Jeder Stein hat seinen Ton gefunden, und die Lampen brennen ruhiger davon. Du merkst es vielleicht noch nicht, aber du wirst heute Nacht besser schlafen, und alle in der Lichtung auch.\n\nDu bist in der Dämmerung als fremdes Gesicht gekommen und hast unsere Lampen angezündet, die Suppe gerettet und den Ring geheilt. Das ist ein voller Abend. Nimm ein Stück von seinem Lied mit, wohin du auch als Nächstes gehst.",

  // The second evening's quests.
  "The ring sings, and still something answers it from far away. A sour note, north-east of here, past the last lamp and over two hills.\n\nGloomcaps. They grow where light has been gone too long, and they have taken a whole dell for themselves, right in front of an old cave. They are slow, but they hit hard. Drive off six of them, and take food with you. It is a long way.":
    "Der Ring singt, und trotzdem antwortet ihm etwas aus der Ferne. Ein saurer Ton, nordöstlich von hier, hinter der letzten Lampe und über zwei Hügel.\n\nDüsterkappen. Sie wachsen dort, wo das Licht zu lange fort war, und sie haben sich eine ganze Senke genommen, direkt vor einer alten Höhle. Sie sind langsam, aber sie schlagen hart zu. Vertreib sechs von ihnen, und nimm Essen mit. Es ist ein weiter Weg.",
  "The dell lies far to the north-east, in front of the cave. Six gloomcaps fewer would quiet it.":
    "Die Senke liegt weit im Nordosten, vor der Höhle. Sechs Düsterkappen weniger, und es wird still.",
  "Has the dell gone quiet?":
    "Ist es in der Senke still geworden?",
  "I heard it stop. One sour note after the other, until only the ring was left.\n\nYou walked further tonight than most of us do in a year. The glade will remember it, and so will I. Here, for the road back and the next one.":
    "Ich habe gehört, wie es aufhörte. Ein saurer Ton nach dem anderen, bis nur noch der Ring übrig war.\n\nDu bist heute Nacht weiter gegangen als die meisten von uns in einem Jahr. Die Lichtung wird es nicht vergessen, und ich auch nicht. Hier, für den Rückweg und den nächsten.",
  "Gloomcaps driven off": "Düsterkappen vertrieben",
  "Shadows in the Dell": "Schatten in der Senke",
  "The herbs are safe, so now I can think about the feast. And a dusk feast without glowcaps is only supper.\n\nThey are small pale mushrooms that shine a little, and they only grow in the Gloom Cave, far to the north-east, and around its mouth. Bring me six. Mind the big sour ones standing in front of it. Those do not go in the pot.":
    "Die Kräuter sind sicher, also kann ich jetzt an das Fest denken. Und ein Dämmerfest ohne Leuchtkappen ist nur ein Abendessen.\n\nDas sind kleine blasse Pilze, die ein wenig schimmern, und sie wachsen nur in der Düsterhöhle weit im Nordosten und rund um ihren Eingang. Bring mir sechs. Pass auf die großen sauren auf, die davor stehen. Die kommen nicht in den Topf.",
  "Six glowcaps, from the cave in the north-east or right in front of it.":
    "Sechs Leuchtkappen, aus der Höhle im Nordosten oder direkt davor.",
  "Do I see something glowing in your bag?":
    "Sehe ich da etwas in deiner Tasche leuchten?",
  "Oh, look at them. Still shining. You carried them all that way without squashing one.\n\nThey go in last, when the pot is off the fire, and then the whole soup glows. The children will not sleep tonight. Take a bowl of the ordinary kind for now.":
    "Oh, sieh sie dir an. Sie leuchten noch. Du hast sie den ganzen Weg getragen, ohne eine zu zerdrücken.\n\nSie kommen ganz zum Schluss hinein, wenn der Topf vom Feuer ist, und dann leuchtet die ganze Suppe. Die Kinder werden heute Nacht nicht schlafen. Nimm fürs Erste eine Schüssel von der gewöhnlichen.",
  "Glowcaps": "Leuchtkappen",
  "Caps for the Pot": "Kappen für den Topf",
  "The forest lamps burn again, and that is more than I hoped for. So I will ask for something I never dared to ask anyone.\n\nFour beacons stand at the far edges of our land. My grandmother lit them last. They show travellers that someone lives here. Take dew and light all four: one where the south way ends, one far in the west, one far in the north, one far in the east.":
    "Die Waldlampen brennen wieder, und das ist mehr, als ich gehofft hatte. Also bitte ich um etwas, worum ich noch nie jemanden zu bitten gewagt habe.\n\nVier Leuchtfeuer stehen an den fernen Rändern unseres Landes. Meine Großmutter hat sie zuletzt entzündet. Sie zeigen Reisenden, dass hier jemand wohnt. Nimm Tau und zünde alle vier an: eins am Ende des Südwegs, eins weit im Westen, eins weit im Norden, eins weit im Osten.",
  "Four beacons, at the far edges: south, west, north and east.":
    "Vier Leuchtfeuer an den fernen Rändern: Süden, Westen, Norden und Osten.",
  "Are all four beacons burning?":
    "Brennen alle vier Leuchtfeuer?",
  "I climbed onto the roof to see it. Four lights, as far out as the eye goes. I have not seen that since I was small enough to sit on a lamp post.\n\nNow anyone who is lost out there knows which way home is. That is worth more than I can pay, but take this anyway.":
    "Ich bin aufs Dach gestiegen, um es zu sehen. Vier Lichter, so weit draußen, wie das Auge reicht. Das habe ich nicht mehr gesehen, seit ich klein genug war, um auf einem Lampenpfahl zu sitzen.\n\nJetzt weiß jeder, der sich da draußen verirrt hat, wo es nach Hause geht. Das ist mehr wert, als ich bezahlen kann, aber nimm das hier trotzdem.",
  "Beacons lit": "Leuchtfeuer entzündet",
  "Beacons at the Edge": "Leuchtfeuer am Rand",
  "You look like someone who walks a lot. Good. I have a small problem, and it is spread over half the south.\n\nMy cart lost a wheel on the way here, far down past the end of the south way, and five crates rolled off into the grass. I would fetch them myself, but then who watches the shop? Bring them back and I pay in honest glimmer.":
    "Du siehst aus wie jemand, der viel läuft. Gut. Ich habe ein kleines Problem, und es ist über den halben Süden verteilt.\n\nMein Karren hat auf dem Weg hierher ein Rad verloren, weit unten hinter dem Ende des Südwegs, und fünf Kisten sind ins Gras gerollt. Ich würde sie selbst holen, aber wer passt dann auf den Laden auf? Bring sie zurück, und ich zahle in ehrlichem Glimmer.",
  "Five crates, in the grass far to the south, beyond the end of the way.":
    "Fünf Kisten, im Gras weit im Süden, hinter dem Ende des Wegs.",
  "Are those my crates?":
    "Sind das meine Kisten?",
  "All five, and not one of them opened. You are either very honest or not very curious, and I like both in a customer.\n\nHere is your pay. If you ever find a wheel out there, I would take that too.":
    "Alle fünf, und keine einzige geöffnet. Du bist entweder sehr ehrlich oder nicht sehr neugierig, und beides mag ich an Kundschaft.\n\nHier ist dein Lohn. Falls du da draußen mal ein Rad findest, das würde ich auch nehmen.",
  "Crates found": "Kisten gefunden",
  "The Honest Cart": "Der ehrliche Karren",
  "The pot is ready. Truly ready this time, glowcaps and all. There is only one thing missing, and it is not in any cave.\n\nMaren never comes to eat unless someone asks her. She says the ring needs her. Go and tell her the feast is waiting, and that I will not serve a single bowl before she sits down.":
    "Der Topf ist fertig. Diesmal wirklich fertig, mit Leuchtkappen und allem. Es fehlt nur noch eins, und das liegt in keiner Höhle.\n\nMaren kommt nie zum Essen, wenn sie niemand bittet. Sie sagt, der Ring braucht sie. Geh und sag ihr, dass das Fest wartet und dass ich keine einzige Schüssel austeile, bevor sie sitzt.",
  "Maren stands at the stone ring, as always.":
    "Maren steht am Steinring, wie immer.",
  "Odra sent you, did she not?":
    "Odra schickt dich, nicht wahr?",
  "A feast. And she will not start without me. That sounds like Odra.\n\nThen the ring can hum by itself for one evening. It has you to thank for that: the lamps burn, the stones are whole, and the dell is quiet. Come, wanderer. Tonight you eat with us, and tomorrow the road will still be there.":
    "Ein Fest. Und sie fängt nicht ohne mich an. Das klingt nach Odra.\n\nDann kann der Ring einen Abend lang allein summen. Das hat er dir zu verdanken: Die Lampen brennen, die Steine sind ganz, und in der Senke ist es still. Komm, Wanderer. Heute Abend isst du mit uns, und morgen ist der Weg auch noch da.",
  "The Dusk Feast": "Das Dämmerfest",

  // The cave quests.
  "You found my crates, so you find things. Good. I have a buyer in the next town who pays silly money for cave spider eggs. Do not ask me why.\n\nThe Gloom Cave, far in the north-east, is full of them. The spiders in there have yellow names: they leave you alone as long as you leave them alone. So do not swing at anything, tiptoe in, and bring me six eggs.":
    "Du hast meine Kisten gefunden, du findest also Dinge. Gut. Ich habe einen Käufer in der nächsten Stadt, der für Höhlenspinneneier alberne Summen zahlt. Frag mich nicht, warum.\n\nDie Düsterhöhle weit im Nordosten ist voll davon. Die Spinnen dort drin haben gelbe Namen: Sie lassen dich in Ruhe, solange du sie in Ruhe lässt. Also schlag nach nichts, schleich hinein und bring mir sechs Eier.",
  "Six eggs, from deep inside the Gloom Cave. Leave the spiders be.":
    "Sechs Eier, tief aus der Düsterhöhle. Lass die Spinnen in Ruhe.",
  "Careful with that bag. Are they whole?":
    "Vorsicht mit der Tasche. Sind sie ganz?",
  "Six, and not one cracked. My buyer will be delighted and I will be a little richer, which is the natural order of things.\n\nHere is your share. And if I were you, I would tell Maren what you saw in there. That nest is bigger than it should be.":
    "Sechs, und kein einziges angeknackst. Mein Käufer wird entzückt sein und ich ein wenig reicher, wie es die natürliche Ordnung will.\n\nHier ist dein Anteil. Und an deiner Stelle würde ich Maren erzählen, was du da drin gesehen hast. Das Nest ist größer, als es sein sollte.",
  "Spider eggs": "Spinneneier",
  "Eggs in the Dark": "Eier im Dunkeln",
  "Pell told me about the eggs. So many? Then the nest in the Gloom Cave has grown far past what the cave can feed, and soon they will come out to hunt in the glade.\n\nGo back in and thin it. Ten spiders. They are peaceful until you strike the first one, so choose your moment, and do not go alone if you can help it.":
    "Pell hat mir von den Eiern erzählt. So viele? Dann ist das Nest in der Düsterhöhle weit über das hinausgewachsen, was die Höhle ernähren kann, und bald kommen sie heraus, um in der Lichtung zu jagen.\n\nGeh noch einmal hinein und lichte es. Zehn Spinnen. Sie sind friedlich, bis du die erste triffst, also wähle deinen Moment, und geh nicht allein, wenn es sich vermeiden lässt.",
  "Ten spiders, in the Gloom Cave.":
    "Zehn Spinnen, in der Düsterhöhle.",
  "Is the nest thinner?":
    "Ist das Nest kleiner geworden?",
  "Ten. I could feel each one through the stones, like a string being cut.\n\nThe cave will be quiet for a long while now. This was woven from what the spiders left behind. It is lighter than it looks and stronger than it feels.":
    "Zehn. Ich habe jede einzelne durch die Steine gespürt, wie eine Saite, die durchtrennt wird.\n\nIn der Höhle wird es jetzt lange still sein. Das hier ist aus dem gewebt, was die Spinnen zurückgelassen haben. Es ist leichter, als es aussieht, und stärker, als es sich anfühlt.",
  "Cave spiders driven off": "Höhlenspinnen besiegt",
  "The Nest": "Das Nest",
  "There is one more thing in that cave. With her nest thinned, the queen will come out of the back of it. She is the reason there were so many.\n\nShe is far bigger than the others and she does not wait to be struck. End it while you are there.":
    "In dieser Höhle ist noch etwas. Jetzt, wo ihr Nest gelichtet ist, kommt die Königin aus dem hinteren Teil hervor. Ihretwegen waren es so viele.\n\nSie ist viel größer als die anderen und wartet nicht, bis man sie trifft. Bring es zu Ende, solange du dort bist.",
  "The queen is at the back of the Gloom Cave.":
    "Die Königin ist im hinteren Teil der Düsterhöhle.",
  "The stones have gone still. Is she gone?":
    "Die Steine sind still geworden. Ist sie fort?",
  "She is gone. The whole ring felt it.\n\nYou have done everything this glade could ask of you, and more than we could have done ourselves. Take this staff. It was cut from the oldest tree here and it has waited a long time for hands like yours.\n\nThere is a town beyond the south way where they will need you next. When you are ready, the road is open.":
    "Sie ist fort. Der ganze Ring hat es gespürt.\n\nDu hast alles getan, worum diese Lichtung dich bitten konnte, und mehr, als wir selbst geschafft hätten. Nimm diesen Stab. Er wurde aus dem ältesten Baum hier geschnitten und hat lange auf Hände wie deine gewartet.\n\nHinter dem Südweg liegt eine Stadt, in der man dich als Nächstes braucht. Wenn du bereit bist, steht der Weg offen.",
  "Spider Queen defeated": "Spinnenkönigin besiegt",
  "The Spider Queen": "Die Spinnenkönigin",
  'Cave Spider': 'Höhlenspinne',
  'Spider Queen': 'Spinnenkönigin',
  'Spider Nest': 'Spinnennest',
  "The Queen's Web": 'Netz der Königin',
  'Webwood Staff': 'Netzholzstab',
  'Silkweave Tunic': 'Seidenweb-Tunika',
};

type Build = (match: RegExpExecArray, tr: (text: string) => string) => string;

/** Texts with something changing inside them. The first pattern that fits is used; the general ones come last. */
export const PATTERNS: [RegExp, Build][] = [
  [/^Skill (\d+)$/, (m) => `Können ${m[1]}`],
  [/^Earned through tasks for its teacher in Amberford, from level (\d+)$/, (m) => `Verdienst du dir ab Stufe ${m[1]} mit Aufgaben bei der Lehrmeisterin in Bernfurt`],
  [/^Learned in Amberford from level (\d+)$/, (m) => `Lernst du in Bernfurt ab Stufe ${m[1]}`],
  [/^You have learned (.+)$/, (m, tr) => `Du hast ${tr(m[1])} gelernt`],
  [/^You have not learned (.+)$/, (m, tr) => `Du hast ${tr(m[1])} nicht gelernt`],
  [/^You need a (.+)$/, (m, tr) => `Du brauchst: ${tr(m[1])}`],
  [/^(.+) (\d+) needed$/, (m, tr) => `Du brauchst ${tr(m[1])} ${m[2]}`],
  [/^\+1 (.+)$/, (m, tr) => `+1 ${tr(m[1])}`],
  [/^★ (.+)$/, (m, tr) => `★ ${tr(m[1])}`],
  [/^(.+) in the Dawnglade – Glowmere$/, (m) => `${m[1]} in der Dämmerlichtung – Glowmere`],
  [/^(.+) \(you\)$/, (m) => `${m[1]} (du)`],
  [/^Level (\d+) elf of the Dawnglade$/, (m) => `Elf der Dämmerlichtung, Stufe ${m[1]}`],
  [/^Level (\d+)$/, (m) => `Stufe ${m[1]}`],
  [/^Has been to (.+?)(?: and (\d+) more)?$/, (m, tr) => `War schon hier: ${m[1].split(', ').map(tr).join(', ')}${m[2] ? ` und ${m[2]} weitere Orte` : ''}`],
  [/^(\d+) glimmer$/, (m) => `${m[1]} Glimmer`],
  [/^(\d+) of (\d+) places$/, (m) => `${m[1]} von ${m[2]} Plätzen`],
  [/^Gear · (.+)$/, (m, tr) => `Ausrüstung · ${tr(m[1])}`],
  [/^\+(\d+) health$/, (m) => `+${m[1]} Leben`],
  [/^\+(\d+)% damage and mending$/, (m) => `+${m[1]} % Schaden und Heilung`],
  [/^Restores (\d+) health over a few moments\. Not while fighting\.$/, (m) => `Stellt nach und nach ${m[1]} Leben wieder her. Nicht im Kampf.`],
  [/^Restores (\d+) health at once\.$/, (m) => `Stellt sofort ${m[1]} Leben wieder her.`],
  [/^Sells for (\d+) glimmer$/, (m) => `Verkaufswert: ${m[1]} Glimmer`],
  [/^Click to sell one for (\d+) glimmer\.$/, (m) => `Klicken, um eins für ${m[1]} Glimmer zu verkaufen.`],
  [/^Click to buy it for (\d+) glimmer\.$/, (m) => `Klicken, um es für ${m[1]} Glimmer zu kaufen.`],
  [/^(.+) unlocks at level (\d+)$/, (m, tr) => `${tr(m[1])} gibt es ab Stufe ${m[2]}`],
  [/^(.+) driven off {2}\+(\d+) XP$/, (m, tr) => `${tr(m[1])} besiegt  +${m[2]} EP`],
  [/^Chest: (.+), (\d+) glimmer$/, (m, tr) => `Truhe: ${tr(m[1])}, ${m[2]} Glimmer`],
  [/^Party of (\d+)$/, (m) => `Gruppe zu ${m[1]}`],
  [/^Click to give it to (.+)\.$/, (m) => `Klick, um es ${m[1]} zu geben.`],
  [/^Giving to (.+): click what you want to hand over\.$/, (m) => `Du gibst ${m[1]} etwas: Klick auf das, was du abgeben willst.`],
  [/^Given to (.+): (.+)$/, (m, tr) => `An ${m[1]} gegeben: ${tr(m[2])}`],
  [/^(.+) gave you: (.+)$/, (m, tr) => `${m[1]} gibt dir: ${tr(m[2])}`],
  [/^Their bag is full, you keep it: (.+)$/, (m, tr) => `Die Tasche ist dort voll, du behältst: ${tr(m[1])}`],
  [/^(.+) invites you to a party$/, (m) => `${m[1]} lädt dich in eine Gruppe ein`],
  [/^(.+) is in your party$/, (m) => `${m[1]} ist in deiner Gruppe`],
  [/^Looted: (\d+) glimmer$/, (m) => `Erbeutet: ${m[1]} Glimmer`],
  [/^Looted: (.+), (\d+) glimmer$/, (m, tr) => `Erbeutet: ${tr(m[1])}, ${m[2]} Glimmer`],
  [/^Health \+20 \(now (\d+)\)$/, (m) => `Leben +20 (jetzt ${m[1]})`],
  [/^New skill: (.+) \(key (\d)\)$/, (m, tr) => `Neue Fähigkeit: ${tr(m[1])} (Taste ${m[2]})`],
  [/^Press (\d) to use it$/, (m) => `Drück ${m[1]}, um sie zu benutzen`],
  [/^\+(\d+) XP$/, (m) => `+${m[1]} EP`],
  [/^Discovered: (.+?) {2}\+(\d+) XP$/, (m, tr) => `Entdeckt: ${tr(m[1])}  +${m[2]} EP`],
  [/^(\d+) experience$/, (m) => `${m[1]} Erfahrung`],
  [/^Given by (.+)$/, (m) => `Von ${m[1]}`],
  [/^Speak with (.+)$/, (m) => `Sprich mit ${m[1]}`],
  [/^Return to (.+)$/, (m) => `Zurück zu ${m[1]}`],
  [/^Quest accepted: (.+)$/, (m, tr) => `Quest angenommen: ${tr(m[1])}`],
  [/^(.+) complete$/, (m, tr) => `${tr(m[1])} abgeschlossen`],
  [/^([\d.]+) s cast$/, (m) => `${m[1].replace('.', ',')} s Zauberzeit`],
  [/^([\d.]+) s wait$/, (m) => `${m[1]} s Wartezeit`],
  [/^Learned at level (\d+)$/, (m) => `Ab Stufe ${m[1]}`],
  [/^Key (\d)$/, (m) => `Taste ${m[1]}`],
  [/^Damage (\S+)$/, (m) => `Schaden ${m[1]}`],
  [/^Heals (\S+)$/, (m) => `Heilt ${m[1]}`],
  [/^(\d+)\/(\d+) (.+)$/, (m, tr) => `${m[1]}/${m[2]} ${tr(m[3])}`],
  // "Name: this · that" and "Label: 2/8": the name and each part are translated on their own.
  [/^([^:]+): (.+)$/, (m, tr) => `${tr(m[1])}: ${m[2].split(' · ').map(tr).join(' · ')}`],
];

// The second act is translated by id in de-story.ts; here its texts are entered under their English wording.
for (const quest of STORY) {
  const de = DE_QUESTS[quest.id];
  if (!de) continue;
  for (const field of ['title', 'offer', 'waiting', 'check', 'thanks'] as const) WORDS[quest[field]] = de[field];
  if (quest.goal && de.label) WORDS[quest.goal.label] = de.label;
}
for (const one of FOLK) {
  const de = DE_FOLK[one.id];
  if (!de) continue;
  WORDS[one.greeting] = de.greeting;
  if (one.role && de.role) WORDS[one.role] = de.role;
  one.barks.forEach((bark, i) => (WORDS[bark] = de.barks[i] ?? bark));
}
Object.assign(WORDS, DE_NAMES);
