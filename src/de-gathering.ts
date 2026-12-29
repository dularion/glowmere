/**
 * The German of the Gathering (src/gathering.ts), keyed by id like the rest of the second act (src/de-story.ts).
 * Pirate Cove, Amberford, Wheelbrook, Hammerdeep and Brasswick keep their names: they are towns.
 */
export const DE_GATHER_QUESTS: Record<string, { title: string; offer: string; waiting: string; check: string; thanks: string; label?: string }> = {
  'pact-strangers': {
    title: 'Vier Flaggen und kein Benehmen',
    offer: 'Vier Gesandtschaften sind diese Woche an Land gegangen, und keine davon läuft vor irgendetwas weg. Das finde ich verdächtig. Eine aus der Lichtung der Elfen, eine von den Höfen hinter Amberford und zwei aus den Bergen im Süden: ein Zwerg aus Hammerdeep und eine Gnomin aus Brasswick. Für die musste ich eine neue Seite linieren.\n\nSie fragen alle nach demselben. Nach jemandem, der vor dem Dunkel gestanden hat, das Lampen austrinkt, und nicht gerannt ist. Sie fragen es an meinem besten Tisch, laut und jeder in eine andere Richtung. Geh hin und lass dich fragen. Fang mit dem Zwerg an. Er steht am Werftschuppen und ist von einem Boot enttäuscht.',
    waiting: 'Ottar Kettlebrand, der Zwerg aus Hammerdeep, steht am Werftschuppen auf der Ostseite des Hafens.',
    check: 'Du bist also, was die Hafenmeisterin schickt. Hm. Größer als bestellt.',
    thanks: 'Ottar Kettlebrand, Schmiedewart von Hammerdeep. Neun Tage in einem hölzernen Eimer, um hier zu stehen, also hör ordentlich zu.\n\nBei uns brennen die großen Essen kalt. Nicht aus. Kalt. Die Kohle glüht und gibt nichts her, und das Eisen kommt grau wie Haferbrei vom Amboss. Unsere Überlieferer sagen, die Elfen hatten dieselbe Krankheit in ihren Lampen, und jemand hat sie geheilt. Ich bin gekommen, um diesem Jemand die Hand zu schütteln und zu fragen, wie das ging.',
  },
  'pact-chests': {
    title: 'Kohle, die nichts hergibt',
    offer: 'Ich habe den Beweis mitgebracht. Drei Kisten Herzkohle aus den tiefen Flözen, damit jeder, der zweifelt, zusehen kann, wie sie kalt brennt. Meine Träger haben sie den Dschungelpfad hinaufgetragen, zur Schreinhüterin der Insel. Sie sind Leuten mit roten Tüchern begegnet und kamen ohne die Kisten zurück, und ohne ihre Stiefel.\n\nDie Kisten liegen noch auf dem Pfad, südlich vom Ort, wo die roten Tücher sitzen. Verbrennen können sie die Kohle nicht. Das kann keiner, das ist ja der ganze Jammer. Aber sie gehört mir, und ich lasse nicht darauf herumsitzen.',
    waiting: 'Ottars drei Kisten Herzkohle liegen auf dem Dschungelpfad südlich vom Ort, mitten unter den Rotflut-Halsabschneidern. Bring sie ihm zurück zum Werftschuppen.',
    check: 'Drei? Zähl sie vor. Zwerge zählen laut. Das hält alle ehrlich.',
    thanks: 'Drei. Und noch versiegelt, das ist mehr, als ich von meinen Trägern sagen kann.\n\nJetzt sieh hin. Eine Kohle, ein Funke. Da. Siehst du sie glühen? Halt die Hand darüber. Nichts. Ein Wintermorgen hat mehr Wärme. Das liegt in jeder Esse von Hammerdeep.\n\nDie Gnomin sagt, sie kann eine Zahl dafür nennen. Das sagt sie über alles, und das Ärgerliche ist, dass sie es kann. Nettie Thimblewick, am Netzlager. Pass auf, wo du hintrittst. Man übersieht sie leicht.',
    label: 'Kohlekisten zurückgeholt',
  },
  'pact-beetles': {
    title: 'Das kleinste Messgerät der Insel',
    offer: 'Ah, gut, du bist das große Wesen mit den Händen. Ich brauche Hände. Meine sind genau, aber es sind nur zwei, und sie sind sehr nah am Boden.\n\nIn Brasswick hat jede Lampe seit dem Frühjahr ein Fünftel ihres Lichts verloren. Ich habe es gemessen. Gedankt hat es mir niemand. Mein Messgerät ist beim ersten Seegang über Bord gegangen, also machen wir es auf die alte Art: Laternenkäfer. Ein Käfer leuchtet genau so hell, wie die Luft ihn lässt. Sechs davon in diesem Glas, und ich habe wieder ein Gerät. Sie sitzen im Dschungel zwischen dem Schnatterhain und der Lagune. Schüttle das Glas nicht. Dann schmollen sie.',
    waiting: 'Fang sechs Laternenkäfer in Netties Glas. Sie leuchten im Dschungel zwischen dem Schnatterhain und der Stillen Lagune, südlich vom Ort. Bring das Glas dann zurück zu Nettie am Netzlager.',
    check: 'Halt es bitte gerade. Gerade. Danke. Eins, zwei, drei.',
    thanks: 'Sechs, alle leuchten, keiner schmollt. Du hast eine Begabung dafür. Das notiere ich.\n\nHier am Hafen leuchten sie mit voller Kraft. Das ist mein Nullpunkt. Jetzt brauche ich das andere Ende der Skala: einen Ort, an dem das Licht genommen wird.',
    label: 'Laternenkäfer gefangen',
  },
  'pact-reading': {
    title: 'Eine Zahl für das Dunkel',
    offer: 'Die Perlentaucherin geht nicht in die Nähe der Westklippe. Als ich sie nach dem Grund fragte, hat sie das Wasser angesehen statt mich. Genau dort will ich meine Messung.\n\nTrag das Glas auf die Klippe über der Höhle, die sie die Ertrunkene Treppe nennen, und halt es hoch. Zähl bis zwanzig. Sieh den Käfern zu und merk dir genau, was sie tun. Dann komm nicht zu mir. Geh zu der Elfe, Faelan Reedlight, hinter dem Haus der Hafenmeisterin. Elfen haben das schon einmal gesehen. Ich will wissen, ob deine Käfer und ihre Erinnerung übereinstimmen.',
    waiting: 'Trag das Glas mit den Laternenkäfern auf die Klippe über dem Eingang der Ertrunkenen Treppe, am Westufer hinter der Stillen Lagune, und halt es dort hoch. Erzähl dann Faelan Reedlight, der Elfe hinter dem Haus der Hafenmeisterin, was die Käfer getan haben.',
    check: 'Du trägst ein Glas voll dunkler Käfer und ein bekümmertes Gesicht. Erzähl langsam.',
    thanks: 'Sie sind einer nach dem anderen ausgegangen, vom Boden des Glases nach oben. Ja. So sind bei uns in der Dämmerlichtung die Lampen ausgegangen. Nicht ausgeblasen. Ausgetrunken.\n\nBei uns saß es unter einer Gruft, und wir nannten es das Verglimmen. Hier sitzt es unter der Flut. In Hammerdeep sitzt es unter den Essen und in Brasswick hinter dem Lampenglas. Ein Durst mit vielen Mündern.\n\nIn der Lichtung haben wir es zurückgehalten, weil wir zusammengehalten haben. Also muss genau das hier geschehen, in größerem Maßstab, unter Leuten, die sich nicht einmal auf die Höhe eines Tisches einigen können.',
    label: 'Messung genommen',
  },
  'pact-banners': {
    title: 'Vier Banner an einem Tor',
    offer: 'Auf der Sandbank am Südostufer, wo die Insel das Festland beinahe berührt, steht ein Tor. Das Landtor. Dahinter liegt ein ganzer Kontinent, und was immer dort das Licht trinkt, wir werden hineingehen und ihm begegnen müssen.\n\nNiemand geht allein hindurch. Jeder von uns hat ein Banner mitgebracht, auch wenn keiner zugeben wollte, wozu. Häng sie nebeneinander an das Tor: das der Lichtung, das der Höfe, das der Esse und das der Werkstatt. Dann geh zu Wat Barleymow, der für Wheelbrook spricht. Er hütet unsere Vorräte bei der Taverne, und er will hören, dass es getan ist, bevor er es glaubt.',
    waiting: 'Trag die vier Banner über die Insel zum Landtor, auf der Sandbank am Südostufer hinter dem Galgenfels. Häng sie eines nach dem anderen an das Tor, von links, wenn du zum Festland schaust. Sag es dann Wat Barleymow bei der Seepocke und Glocke.',
    check: 'Striemen vom Seil und ein zufriedenes Gesicht. Die Banner?',
    thanks: 'Alle vier an einem Tor, und keines hängt höher als ein anderes? Dann ist das das Erste, worauf sich diese Gesellschaft geeinigt hat, seit sie an Land ist.\n\nVon Lampen und Essen verstehe ich nicht viel. Ich weiß nur: Wenn der Hagel kommt, holt jeder Hof am Bach das Korn von jedem anderen Hof herein, und keiner fragt, wem es gehört hat, bevor es trocken liegt. Mir scheint, das hier ist Hagel.',
    label: 'Banner aufgehängt',
  },
  'pact-sworn': {
    title: 'Eine Zeile im Buch',
    offer: 'Das ist das Elend mit vier Völkern. Die Elfe will es gesungen haben, der Zwerg in Stein gehauen, die Gnomin in drei Abschriften mit nachgerechneten Summen, und ich kann meinen Namen schreiben, wenn mich keiner hetzt.\n\nAber es gibt ein Buch auf dieser Insel, dem alle glauben, sogar die Piraten. Geh zur Hafenmeisterin und bitte sie, es einzutragen. Vier Völker, eine Zeile: dass sie zusammenstehen gegen das Verglimmen, und dass das Landtor für alle aufgeht oder für keinen. Steht es in ihrem Buch, dann ist es geschehen.',
    waiting: 'Bitte Hafenmeisterin Ondra Vane am Anfang des Stegs, den Bund der vier Völker ins Hafenbuch einzutragen.',
    check: 'Vier Banner an meinem Tor. Ich habe es gesehen. Ich sehe alles, was auf dieser Insel aufgehängt wird.',
    thanks: '„Vier Völker, die zusammenstehen.“ Keine Fracht, keine Schulden, kein Herkunftshafen. Das ist der schlechteste Eintrag, den ich je geschrieben habe, und ich schreibe ihn in meiner besten Schrift.\n\nSo. Bezeugt. Weißt du, was dich das macht? Den einzigen Namen, der auf beiden Seiten steht: nach dem gefragt wurde, und der dann auch gegangen ist.\n\nNimm das. Der Zwerg hat ihn gegossen, die Gnomin gewogen, die Elfe hat etwas darüber gesungen, und der Bauer hat ihn bezahlt. Vier Hände, ein Ring. Das Tor bleibt zu, bis sie bereit sind hindurchzugehen. Und wenn sie es sind, gehen sie nicht ohne dich.',
  },
};

export const DE_GATHER_FOLK: Record<string, { role?: string; greeting: string; barks: string[] }> = {
  ottar: { role: 'Schmiedewart von Hammerdeep', greeting: 'Du bist groß. Auf dieser Insel sind alle groß. Sag, was du willst, und sag es in vernünftiger Höhe.', barks: ['Ein Schiff ist ein Keller, der sich bewegt. Davon halte ich nichts.', 'Neun Tage von Hammerdeep. Ich habe jeden einzelnen zweimal gezählt.'] },
  nettie: { role: 'Messmeisterin aus Brasswick', greeting: 'Bitte stillhalten. Vier Köpfe und eine Hand hoch, wie ich dachte. Ich bin Nettie. Ich messe Dinge, und dann stimmen sie.', barks: ['Siebzehn Palmen von hier bis zum Steg. Gezählt hatte sie noch keiner.', 'Was sich nicht wiegen lässt, hat bloß noch niemand gewogen.'] },
  faelan: { role: 'Lampenhüterin der Dämmerlichtung', greeting: 'Du siehst aus wie jemand, der schon einmal eine Lampe an einen dunklen Ort getragen hat. Gut. Diesen Blick brauchen wir.', barks: ['Die Lampen daheim brennen wieder ruhig. Ich zähle sie jeden Abend, sogar von hier aus.', 'Das Meer ist laut. Das macht das Lauschen schwer, und ich bin zum Lauschen gekommen.'] },
  barleymow: { role: 'Sprecher von Wheelbrook', greeting: 'Wat Barleymow, aus Wheelbrook. Mich haben sie geschickt, weil ich vom Markt immer mit dem richtigen Wechselgeld heimkomme.', barks: ['Sand im Mehl, Sand in den Stiefeln. In Sand wächst nichts außer Streit.', 'Drei Wochen bis zur Ernte, und ich stehe hier und hüte anderer Leute Banner.'] },
};

export const DE_GATHER_NAMES: Record<string, string> = {
  // What the hands do at the story's things.
  'Catching the beetle': 'Käfer wird gefangen',
  'Holding up the jar': 'Glas wird hochgehalten',
  'Hanging the banner': 'Banner wird aufgehängt',
  // What the story hands out.
  'Beetle Jar': 'Käferglas',
  "Nettie Thimblewick's jar. For lantern beetles, and for holding up where the light is taken.": 'Das Glas von Nettie Thimblewick. Für Laternenkäfer, und um es dort hochzuhalten, wo das Licht genommen wird.',
  'Four Banners': 'Vier Banner',
  'The banners of the glade, the farms, the forge and the workshop. For the Landward Gate.': 'Die Banner der Lichtung, der Höfe, der Esse und der Werkstatt. Für das Landtor.',
  'Signet of the Four': 'Siegelring der Vier',
  // Places the texts name that had no German yet.
  'The Landward Gate': 'Das Landtor',
};
