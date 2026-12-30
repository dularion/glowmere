/**
 * The German of the Wreckers' Hold (src/wreckers.ts), keyed by id like the rest of the second act (src/de-story.ts).
 * Pirate Cove keeps its name: it is a town. People keep their surnames; a title and a byname are translated.
 */
export const DE_HOLD_QUESTS: Record<string, { title: string; offer: string; waiting: string; check: string; thanks: string; label?: string }> = {
  'hold-lights': {
    title: 'Ein Licht, wo keines hingehört',
    offer: 'Setz dich. Nein, bleib stehen, es gibt einen Stuhl, und der ist meiner. Vierzig Jahre hüte ich dieses Leuchtfeuer, und ich kenne jede Lampe zwischen hier und dem Horizont. Seit drei Nächten ist es eine zu viel.\n\nSie brennt tief unten an der Westseite vom Fels, wo nichts ist als Stein. Sie brennt ruhig, so wie ein Hafenlicht brennt. Wer müde ein Schiff hereinsteuert, sieht zwei Lichter und hält dazwischen. Dazwischen liegt das Riff. Am Dienstag ist die Möwenschwur daraufgelaufen. Am Morgen lag keine Planke mehr von ihr auf dem Fels und kein Fass. Jemand hatte alles fortgetragen.\n\nSag der Hafenmeisterin, was ich gesehen habe. Sie wird es in ihrem Buch haben wollen, und sie weiß, wie man so etwas nennt.',
    waiting: 'Geh zu Hafenmeisterin Ondra Vane am Kopf des Stegs und erzähl ihr von dem zweiten Licht am Fels.',
    check: 'Ansel schickt dich. Er schickt niemanden ohne Grund diese Stufen hinunter. Was hat er gesehen?',
    thanks: 'Ein zweites Licht, tief am Fels. Dann hat es einen Namen, und ich hatte gehofft, ihn nie wieder schreiben zu müssen. Strandräuber.\n\nSie entern kein Schiff. Das überlassen sie dem Riff und nehmen, was antreibt. Im Westfuß vom Fels ist ein Loch. Ich kenne es seit Jahren als einen Ort, an dem Schmuggler Tauwerk gelagert haben. Offenbar lagert dort jetzt jemand mehr als Tauwerk.\n\nVier Schiffe stehen seit dem Frühjahr in meinem Buch als „auf dem Riff verloren“. Das streiche ich durch und schreibe hin, was mit ihnen geschehen ist. Dafür brauche ich den Hort leer.',
  },
  'hold-clear': {
    title: 'Keiner bleibt stehen',
    offer: 'An solche Orte schicke ich niemanden leichtfertig, also hör dir alles an.\n\nDer Strandräuberhort liegt unter dem Fels. Sein Eingang ist am Westfuß, daneben hängt eine Schiffslaterne. Diese Laterne ist das Licht, das Ansel gesehen hat. Drinnen sind siebenunddreißig, über die ich Buch führen kann, Leute und die Tiere, die sie halten, und vier, die das Sagen haben. Die vier haben eigene Zeilen in meinem Buch, und über die werden andere auf dieser Insel mit dir reden.\n\nIch will die siebenunddreißig. Alle. Ein Hort, der halb geleert ist, füllt sich binnen einer Woche wieder.',
    waiting: 'Räum den Strandräuberhort unter dem Fels im Südosten der Insel: Bring dort alle zu Fall, Leute wie Tiere. Der Eingang liegt am Westfuß vom Fels. Komm danach zurück zu Hafenmeisterin Ondra Vane am Kopf des Stegs.',
    check: 'Du riechst nach Teer und Lampenrauch. Wie viele sind da drin noch übrig?',
    thanks: 'Keiner. Dann kann ich es schreiben.\n\nDie Möwenschwur, die Ringelblume, die Geduldige Anne, die Dritte Schwester. Nicht auf dem Riff verloren. Von einem falschen Licht ertränkt, ihrer Ladung wegen. Das ist die hässlichere Zeile und die wahrere, und dieses Buch wird für die wahren geführt.\n\nDer Hafen zahlt seine Schulden. Diese ist groß, also ist es der Beutel auch.',
    label: 'Besatzung des Horts zu Fall gebracht',
  },
  'hold-ledger': {
    title: 'Ihr Buch und meines',
    offer: 'Auch die Strandräuber führen ein Buch. Das weiß ich, weil ich weiß, wer es führt. Dessa Crookfinger war zwei Winter lang meine Schreiberin. Sie hatte die sauberste Hand der Insel und hat sich kein einziges Mal verzählt. In einem Frühjahr war sie dann fort, und die Hafenkasse mit ihr.\n\nJetzt ist sie deren Quartiermeisterin. Jedes Schiff, das sie ertränkt haben, steht in ihrem Hauptbuch, mit dem, was es geladen hatte, und dem, was es eingebracht hat. Sie sitzt im Kontor, nicht weit hinter dem Eingang vom Hort, mit zweien von der Mannschaft an der Tür.\n\nIch bitte dich nicht, mir das Buch zu bringen. Ich weiß, was darin steht. Ich bitte dich, dafür zu sorgen, dass nichts mehr dazukommt.',
    waiting: 'Bring Quartiermeisterin Dessa Crookfinger im Kontor vom Strandräuberhort zu Fall, unter dem Fels im Südosten der Insel. Sie ist stark, und sie ist nicht allein. Komm danach zurück zu Hafenmeisterin Ondra Vane.',
    check: 'Das Kontor. Ist ihr Buch zu?',
    thanks: 'Zu. Gut.\n\nSie hat eine schönere Sieben geschrieben als ich. Das ist mir aufgefallen, als sie bei mir gearbeitet hat, und es wurmt mich immer noch. Zwei Winter am Pult nebenan, und ich habe nie gesehen, was sie da zusammenrechnet.\n\nIch habe in meinem eigenen Buch einen Strich unter ihren Namen gezogen. Es ist kein sauberer Strich. Er genügt.',
    label: 'Quartiermeisterin Crookfinger besiegt',
  },
  'hold-shell': {
    title: 'Kein Topf ist groß genug',
    offer: 'Du gehst hinunter in den Hort. Das sagen alle. Du kommst vermutlich nicht zurück, die meisten kommen nicht zurück, und wer isst dann den Eintopf.\n\nAber falls du gehst: Da unten lebt eine Krabbe. Die Strandräuber nennen sie den alten Eisenpanzer und füttern sie mit dem, was sie nicht verkaufen können. Sie ist so groß wie ein Langboot. Ich habe einmal eine ihrer Scheren gesehen, nach einem Sturm angespült. Darin hätte ich Suppe für den ganzen Hafen kochen können.\n\nIch habe mein Leben lang kleine Krabben gekocht. Kleine Krabben, kleine Fische, kleiner Dank. Bring die da zu Fall. Einen Topf, der groß genug wäre, bekomme ich nie, und trotzdem wüsste ich gern, dass es geht.',
    waiting: 'Bring den alten Eisenpanzer zu Fall, die Riesenkrabbe im gefluteten Laderaum vom Strandräuberhort, unter dem Fels im Südosten der Insel. Komm danach zurück zu Koch Sibbet Brine am Kochhaus im Hafen.',
    check: 'Du bist wieder da. Ich hatte schon aufgehört, für dich mitzudecken. Stimmt das mit der Krabbe?',
    thanks: 'Gefallen. So groß wie ein Langboot, und gefallen.\n\nKochen werde ich sie nie. Sie liegt unter einem Berg, sie würde nicht durch die Tür passen, und sie hat Dinge gefressen, an die ich lieber nicht denke. Das war es also. Die beste Krabbe meines Lebens, und kein Topf.\n\nImmerhin. Auf dieser Insel hat einmal jemand etwas ordentlich gemacht. Setz dich. Der Eintopf ist heute gut. Das habe ich nie gesagt.',
    label: 'Alter Eisenpanzer zu Fall gebracht',
  },
  'hold-deadeye': {
    title: 'Der Schuss auf den Steuerstand',
    offer: 'Ein falsches Licht bringt ein Schiff nah heran. Auf den Fels bringt es das nicht immer. Wer gut steuert, merkt den Schwindel im letzten Augenblick und legt das Ruder um. Für die, die gut steuern, halten sich die Strandräuber jemanden.\n\nKessa Thorn. Scharfauge. Sie steht mit dem Langbogen auf dem Fels und holt dir den Menschen vom Steuerstand, auf zweihundert Schritt, im Dunkeln, von einem Schiff, das rollt. Ich weiß es, ich habe sie schießen sehen. Sie ist einen Sommer lang mit der Rotflut gesegelt. Saltscar hat sie hinausgeworfen. Überleg dir, was man tun muss, damit Saltscar einen hinauswirft.\n\nSie hat eine Galerie tief im Hort, hinter dem gefluteten Teil. Geh nicht über freien Boden auf sie zu. Sei schnell bei ihr, oder geh gar nicht.',
    waiting: 'Bring Scharfauge Kessa Thorn in ihrer Galerie zu Fall, tief im Strandräuberhort unter dem Fels im Südosten der Insel. Sie schießt von weitem: Sei schnell bei ihr. Komm danach zurück zu Rook Saltlip auf dem Pfad südlich vom Ort.',
    check: 'Du bist zu Fuß zurück. Also hat sie verfehlt, oder sie ist erledigt. Was davon?',
    thanks: 'Erledigt. Gut.\n\nIch habe mir früher gesagt, die Rotflut sei das Schlimmste an dieser Küste. Das hat es leichter gemacht. Dann triffst du auf so jemanden wie sie, die es von weitem tut und nie ein Gesicht ansehen muss. Ich musste wenigstens hinsehen.\n\nDie auf den Schiffen werden deinen Namen nicht kennen. Sie kommen einfach heim. So gehört sich das.',
    label: 'Scharfauge Kessa Thorn besiegt',
  },
  'hold-king': {
    title: 'Der Wrackkönig',
    offer: 'Ich habe einen Namen für den, der diese Laterne aufgehängt hat. Gorrum. Ein Troll, groß sogar für einen Troll, und er nennt sich den Wrackkönig. Er sitzt in der letzten Halle vom Hort auf einem Stuhl aus Schiffsplanken. Über ihm hängt jede Schiffslaterne, die er sich geholt hat. Es sollen mehr als sechzig sein.\n\nSechzig Laternen. Jede war für jemanden der Weg nach Hause.\n\nIch kann nicht gehen. Sieh dir dieses Knie an. Aber ich hebe seit vierzig Jahren etwas auf, für den Tag, an dem das Leuchtfeuer mehr braucht als Öl. Mach ihm ein Ende. Dann komm diese Stufen wieder herauf, und ich lege es dir in die Hände.',
    waiting: 'Bring Gorrum, den Wrackkönig, in der letzten Halle vom Strandräuberhort zu Fall, unter dem Fels im Südosten der Insel. Nichts auf der Insel ist stärker, und er hat Wachen: Geh mit einer Gruppe. Komm danach zurück zu Ansel Wick am Leuchtfeuer.',
    check: 'Das zweite Licht ist aus. Ich habe gesehen, wie es erloschen ist, vor einer Stunde. Warst du das?',
    thanks: 'Dann ist es getan, und heute Nacht brennt an dieser Küste wieder ein Licht. Eines. So gehört es sich.\n\nIch habe gesagt, ich hebe etwas auf. Die Hüter vor mir haben es hinterlassen, und die Hüter vor ihnen. Gemacht wurde es für den Menschen, der das Dunkel von diesem Hafen fernhält, und vierzig Jahre lang dachte ich, das sei ich. Jemandem, der seine eigene Treppe nicht mehr schafft, nützt es wenig.\n\nEs gehört dir. Du hast die Arbeit des Leuchtfeuers besser getan, als ich es gekonnt hätte. Pass auf die Schwelle auf, wenn du hinuntergehst.',
    label: 'Wrackkönig zu Fall gebracht',
  },
};

/** The land, its creatures, its things, and the lines the game says about a dungeon. */
export const DE_HOLD_NAMES: Record<string, string> = {
  "The Wreckers' Hold": 'Der Strandräuberhort',
  'Hold Wrecker': 'Hort-Strandräuber',
  'Hold Lookout': 'Hort-Ausguck',
  'Hull Breaker': 'Rumpfbrecher',
  'Salvage Crab': 'Strandgutkrabbe',
  'Quartermaster Dessa Crookfinger': 'Quartiermeisterin Dessa Crookfinger',
  'Old Ironshell': 'Der alte Eisenpanzer',
  'Deadeye Kessa Thorn': 'Scharfauge Kessa Thorn',
  'Gorrum, the Wreck-King': 'Gorrum, der Wrackkönig',
  "Wrecker's Tally": 'Kerbholz der Strandräuber',
  "Quartermaster's Coat": 'Rock der Quartiermeisterin',
  'Ledger Chain': 'Kontorkette',
  'Ironshell Buckler': 'Eisenpanzerschild',
  'Pincer Gauntlets': 'Scherenhandschuhe',
  'Ironshell Greaves': 'Eisenpanzer-Beinschienen',
  "Deadeye's Tricorn": 'Scharfauges Dreispitz',
  'Reefshot Bracers': 'Riffschuss-Armschienen',
  'False Light': 'Falsches Licht',
  'It has drowned ships. Now it lights your way.': 'Es hat Schiffe ertränkt. Jetzt leuchtet es dir den Weg.',
  "Wreck-King's Mantle": 'Mantel des Wrackkönigs',
  'Ring of the Drowned Crown': 'Ring der Ertrunkenen Krone',
  "Salvager's Sack": 'Bergesack',
  'Stormglass Staff': 'Sturmglasstab',
  Reefbreaker: 'Riffbrecher',
  "Keeper's Crook": 'Krummstab des Hüters',
  "Wrecker's Whisper": 'Strandräuberflüstern',
  'A dungeon: what falls here stays down. It fills again once it has stood empty for three minutes.': 'Ein Verlies: Was hier fällt, bleibt liegen. Es füllt sich erst wieder, wenn es drei Minuten leer gestanden hat.',
  "The Wreckers' Hold is a dungeon. Whatever falls there stays down for as long as anybody is inside, so every fight you win stays won. It only fills again once it has stood empty for three minutes. It is meant for a party: do not go alone.":
    'Der Strandräuberhort ist ein Verlies. Was dort fällt, bleibt liegen, solange jemand drin ist: Jeder gewonnene Kampf bleibt gewonnen. Er füllt sich erst wieder, wenn er drei Minuten leer gestanden hat. Er ist für eine Gruppe gedacht: Geh nicht allein.',
};
