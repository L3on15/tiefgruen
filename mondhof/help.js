// Jedes Fenster sagt oben in einem Satz, was man hier macht. intro: der alte Einleitungstext entfällt.
const HOW = {
  'Mondlingstall': ['Tippe unten auf einen Mondling. Oben kannst du ihn ins Team nehmen, ausrüsten und füttern.'],
  'Werkbank': ['Wähle oben einen Bereich. Grün umrandet heißt: Du kannst es jetzt bauen. Rote Zahlen zeigen, was fehlt.'],
  'Küche': ['Gericht kochen = Bonus für die nächste Jagd. Tränke wirken für immer.'],
  'Samenhändler': ['Kaufe Saat. Tippe auf „Diese säen“, dann tippe auf dem Hof auf ein leeres Beet.'],
  'Schmiede': ['Neu: Ausrüstung für DICH herstellen. Veredeln: verbessern. Fusion: aus 3 mach 1 Besseres.'],
  'Ausrüstung': ['Deine eigene Ausrüstung. Wähle ein Fach und tippe auf „Anlegen“. ▲ heißt: besser als das jetzige.', true],
  'Arena': ['Tippe auf „Kämpfen“. Nimm der Reihe nach Kugeln: 3 gleiche hintereinander sind ein Superangriff.', true],
  'Auftragsbrett': ['Hast du genug von etwas, tippe auf „Liefern“ und kassiere den Lohn.', true],
  'Dorf': ['Sammle die Rohstoffe und lade jemanden ein. Jeder Bewohner bringt dir einen Vorteil.', true],
  'Tagestafel': ['Spiele ganz normal. Ist eine Aufgabe voll, tippe auf „Abholen“. Alle drei = Extra-Fund und neue Tafel.', true],
  'Expeditionsbuch': ['Sammle in den Entdeckungsgebieten Funde und gib sie hier ab: mehr Leben, für immer.', true],
  'Entdeckungen': ['Tippe auf „Los“, um ein Gebiet zu erkunden.', true],
  'Höhle': ['Steig hinab und wähle Türen. Geh rechtzeitig raus, sonst ist die Beute weg.', true],
  'Aufgaben': ['1. Aufgabe wählen. 2. Mondling schicken. 3. Später abholen. Höchstens 8 Stunden zählen.', true],
  'Begleiter': ['Wähle einen Mondling als Haustier. Er folgt dir und findet Sachen.', true],
  'Kopfgeldjagd': ['Steckbrief annehmen, in den Wildlanden 3 Spuren 🎯 antippen, dann das Ziel besiegen.', true],
  'Kochlabor': ['Drei Zutaten antippen, dann „Kochen“. Entdeckte Rezepte kannst du unten nachkochen.', true],
  'Weltbosse': ['Stell ein Team auf, dessen Elemente gegen die des Bosses stark sind.', true],
  'Endlosturm': ['Kämpfe Etage um Etage. Dein Leben bleibt angeschlagen, erst nach jeder 5. Etage wirst du geheilt.'],
  'Segelschiff': ['Erst Schiff bauen, dann lossegeln. Felder antippen: die Zahl sagt, wie weit die Truhe ist.'],
};
export function explain(panel) {
  const h = panel.querySelector('h2'), how = h && HOW[h.textContent.replace(/^\P{L}+/u, '')]; if (!how) return;
  if (how[1] && h.nextElementSibling?.matches('p') && !h.nextElementSibling.querySelector('button, b, u')) h.nextElementSibling.remove();
  h.insertAdjacentHTML('afterend', `<p class="how">${how[0]}</p>`);
}
