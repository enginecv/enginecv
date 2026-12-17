import type { GallerySlug } from "../gallery";
import type { LocalizedTemplateProse } from "./types";

/**
 * German text for every template page. Written for German searches and German
 * application habits, not translated line by line from the English files.
 * Template names are the German ones from `template.name.*` in `i18n/de.ts`.
 */
export const DE_TEMPLATE_PROSE: Record<GallerySlug, LocalizedTemplateProse> = {
    modern: {
        slug: "modern",
        page: {
            heading: "Moderne Lebenslauf-Vorlage",
            title: "Moderne Lebenslauf-Vorlage, kostenlos | EngineCV",
            description: "Moderne Lebenslauf-Vorlage kostenlos im Browser ausfüllen und als PDF oder Word-Dokument herunterladen. Eine Spalte, klare Linien, ohne Anmeldung.",
        },
        overview: [
            "Modern ist die richtige Vorlage, wenn du keinen besonderen Grund für eine andere hast. Der Lebenslauf läuft in einer Spalte, die Überschriften stehen in Großbuchstaben, und unter jeder liegt eine feine Linie. Nichts lenkt vom Inhalt ab. Das passt zu den meisten Stellen, etwa in Marketing, Vertrieb, Produktmanagement, Verwaltung oder Kundenservice.",
            "Modern heißt hier zurückhaltend: schwarze Schrift auf weißem Grund, keine Symbole, keine Balken, keine Farbflächen. So ein Lebenslauf lässt sich auf jedem Drucker sauber ausgeben und wirkt auch in ein paar Jahren nicht veraltet. Wenn du mehr Eigenständigkeit willst, änderst du Schrift und Akzentfarbe direkt im Editor.",
        ],
        build: [
            "Der Text ist in Source Serif Pro mit 11 Punkt gesetzt, dein Name steht zentriert und fett in Großbuchstaben oben auf der Seite. Bei jedem Eintrag findest du links die Position oder den Abschluss, darunter kursiv den Arbeitgeber oder die Hochschule und rechts den Zeitraum. Wer die rechte Kante entlangschaut, versteht deinen Werdegang, bevor er ein Detail gelesen hat.",
            "Ein Bewerbungsfoto ist möglich, aber nicht nötig. Wenn du eines hinzufügst, sitzt es rechts im Kopfbereich. Die Reihenfolge der Abschnitte bestimmst du selbst, und was du nicht brauchst, blendest du aus.",
        ],
        tips: [
            "Beginne jede Station mit einem Ergebnis statt mit einer Aufgabe. „Bearbeitungszeit von fünf auf zwei Tage gesenkt“ bleibt eher hängen als „zuständig für die Auftragsbearbeitung“.",
            "Kürze ältere Stationen, die mit der Stelle nichts zu tun haben. Durch die Daten am rechten Rand fallen sie sonst stark auf.",
            "Nutze das Kurzprofil für zwei bis drei Sätze darüber, was du beruflich machst. Eigenschaften wie „teamfähig“ überzeugen nur, wenn die Stationen darunter sie belegen.",
        ],
        alternatives: [
            "Für eine klassische Bewerbung mit Datumsspalte links und Bewerbungsfoto ist die Vorlage Lebenslauf näher an dem, was viele Personalabteilungen kennen.",
            "Läuft die Bewerbung über ein Online-Portal, ist ATS schlicht noch einfacher aufgebaut.",
            "Hast du viele Kenntnisse, Sprachen oder Zertifikate, bekommen sie in der Vorlage Seitenleiste eine eigene Spalte.",
        ],
    },
    "ats-plain": {
        slug: "ats-plain",
        page: {
            heading: "ATS-Lebenslauf: schlichte Vorlage",
            title: "ATS-Lebenslauf: Vorlage kostenlos | EngineCV",
            description: "Schlichte ATS-Lebenslauf-Vorlage für Online-Portale: eine Spalte, keine Symbole, markierbarer Text. Kostenlos ausfüllen und als PDF speichern, ohne Anmeldung.",
        },
        overview: [
            "Viele Unternehmen nehmen Bewerbungen über ein Portal an, hinter dem ein Bewerbermanagementsystem steht, kurz ATS. Die Software liest deine Datei oft aus, bevor ein Mensch sie öffnet. Diese Vorlage beschränkt sich deshalb auf das, was sich gut auslesen lässt: eine Spalte, normaler Text, übliche Überschriften und keine Dekoration.",
            "Garantieren kann das keine Vorlage, denn die Systeme arbeiten sehr unterschiedlich. Sie vermeidet aber die häufigsten Ursachen für Fehler: Spalten, die in falscher Reihenfolge gelesen werden, Symbole, aus denen seltsame Zeichen werden, und Grafiken, die beim Auslesen verschwinden. Für Menschen bleibt der Lebenslauf trotzdem angenehm zu lesen.",
        ],
        build: [
            "Alles steht in einer einzigen Spalte, also entspricht die Reihenfolge auf der Seite der Reihenfolge in der Datei. Jede Station besteht aus Position, Arbeitgeber und Zeitraum, darunter folgen die Stichpunkte. Symbole und grafische Niveauanzeigen bei den Kenntnissen sind ausgeschaltet.",
            "Die Schrift ist Inter mit 10,5 Punkt, etwas kleiner als bei den Serifenvorlagen, damit mehr auf eine Seite passt. Dein Name steht linksbündig, und die einzigen grafischen Elemente sind die feinen Linien unter den Überschriften. Ein Foto kannst du einfügen, für ein Portal ist es aber selten sinnvoll.",
        ],
        tips: [
            "Bleib bei Überschriften wie Berufserfahrung, Ausbildung und Kenntnisse. Kreative Namen bringen wenig und erschweren das automatische Einordnen.",
            "Übernimm Begriffe aus der Stellenanzeige, wenn sie auf dich zutreffen. Steht dort „Finanzbuchhaltung“ und „DATEV“, dann schreib genau das und nicht nur „Buchhaltungssoftware“.",
            "Mach nach dem Export einen schnellen Test: Markiere den gesamten Text im PDF und kopiere ihn in ein leeres Dokument. Steht alles in sinnvoller Reihenfolge da, ist das ein gutes Zeichen.",
        ],
        alternatives: [
            "Schickst du den Lebenslauf direkt an eine Person, wirkt Modern etwas fertiger und bleibt trotzdem schlicht.",
            "Wird eine klassische Bewerbungsmappe mit Foto erwartet, nimm die Vorlage Lebenslauf oder Fotokopf.",
            "Für technische Berufe mit eigenen Projekten lohnt sich ein Blick auf die Vorlage Entwickler.",
        ],
    },
    sidebar: {
        slug: "sidebar",
        page: {
            heading: "Zweispaltige Lebenslauf-Vorlage",
            title: "Zweispaltige Lebenslauf-Vorlage, kostenlos | EngineCV",
            description: "Zweispaltige Lebenslauf-Vorlage: Kenntnisse, Sprachen und Zertifikate in der Seitenleiste, Berufserfahrung im Hauptteil. Kostenlos und ohne Anmeldung nutzen.",
        },
        overview: [
            "Diese Vorlage teilt die Seite in eine schmale und eine breite Spalte. Kurze Listen wie Kenntnisse, Sprachen und Zertifikate stehen an der Seite, alles, was ganze Sätze braucht, bekommt den breiten Platz. Das hilft, wenn deine Qualifikationen ein wichtiges Argument sind und die Berufserfahrung sonst auf die zweite Seite rutschen würde.",
            "Anders als viele zweispaltige Designs kommt sie ohne farbigen Balken aus. Die Seite bleibt schwarz auf weiß und wirkt geordnet statt bunt. Auf einen Blick ist klar, was du kannst und wo du es gelernt hast.",
        ],
        build: [
            "Die linke Spalte nimmt etwa ein Drittel der Breite ein und enthält Kenntnisse, Sprachen und Zertifikate. Rechts stehen Berufserfahrung, Ausbildung und Projekte. Name und Kontaktdaten liegen darüber in einem Kopfbereich über die ganze Breite, den eine Linie abschließt. Ein Foto ist dort rechts möglich.",
            "Du musst nichts von Hand verschieben. Trägst du eine Sprache oder ein Zertifikat ein, erscheint der Eintrag automatisch in der Seitenspalte. Gesetzt ist der Text in Source Serif Pro mit 11 Punkt.",
        ],
        tips: [
            "Nenne nur Kenntnisse, über die du im Vorstellungsgespräch sprechen könntest. Eine kurze, ehrliche Liste wirkt stärker als eine lange Spalte, die niemand zu Ende liest.",
            "Gib Sprachen mit einem GER-Niveau wie B2 oder C1 an. Das sagt mehr als „gut“ oder „fließend“ und lässt sich mit einem Zertifikat belegen.",
            "Achte in der Vorschau auf die Länge beider Spalten. Ist eine deutlich länger als die andere, wirkt die Seite unausgewogen. Dann hilft es, eine Liste zu kürzen oder einen Abschnitt auszublenden.",
        ],
        alternatives: [
            "Bei Online-Portalen ist eine einspaltige Vorlage wie ATS schlicht sicherer, weil es dort keine Zweifel an der Lesereihenfolge gibt.",
            "Hast du nur wenige Kenntnisse oder Sprachen einzutragen, bleibt die Seitenspalte fast leer. Dann nutzt Modern den Platz besser.",
            "Soll vor allem dein Werdegang im Mittelpunkt stehen, ist die Zeitachse die bessere Wahl.",
        ],
    },
    "photo-header": {
        slug: "photo-header",
        page: {
            heading: "Lebenslauf-Vorlage mit Foto",
            title: "Lebenslauf-Vorlage mit Foto, kostenlos | EngineCV",
            description: "Lebenslauf mit Foto online erstellen: rundes Bewerbungsfoto neben Name und Kontaktdaten, darunter eine klare Spalte. Kostenlos, ohne Anmeldung, als PDF.",
        },
        overview: [
            "In Deutschland, Österreich und der Schweiz gehört ein Foto für viele noch zum Lebenslauf. Oft sitzt es dann in einer Ecke, in der gerade Platz war. Bei dieser Vorlage ist es Teil des Aufbaus: Ein rundes Porträt steht neben deinem Namen und deinen Kontaktdaten und eröffnet die Seite.",
            "Pflicht ist ein Bewerbungsfoto in Deutschland nicht, die Entscheidung liegt bei dir. Lässt du es weg, funktioniert der Kopfbereich auch nur mit Text. So kannst du dieselbe Vorlage für Bewerbungen mit und ohne Foto verwenden.",
        ],
        build: [
            "Links im Kopfbereich steht das runde Foto mit einer dünnen dunklen Kontur, daneben dein Name und die Kontaktdaten in zwei Spalten. Der Rest bleibt schwarz auf weiß, damit das Foto der einzige Blickfang ist.",
            "Darunter folgt eine einzelne Spalte mit fetten Überschriften in Großbuchstaben, jeweils mit feiner Linie. Die Zeiträume stehen rechts neben den Einträgen. Als Schrift kommt Source Serif Pro mit 11 Punkt zum Einsatz, gut lesbar am Bildschirm und auf Papier.",
        ],
        tips: [
            "Wähle ein aktuelles Porträt mit gleichmäßigem Licht und ruhigem Hintergrund. Kopf und Schultern reichen, denn der runde Ausschnitt schneidet die Ecken ab.",
            "Verzichte auf Urlaubsbilder, Selfies und starke Filter. Kleide dich so, wie du auch zum Vorstellungsgespräch kommen würdest.",
            "Trage vier bis sechs kurze Kontaktangaben ein, zum Beispiel Telefon, E-Mail, Wohnort und LinkedIn. Mit nur einer oder zwei sieht der zweispaltige Block leer aus.",
        ],
        alternatives: [
            "Möchtest du die klassische Form mit rechteckigem Bewerbungsfoto und Datumsspalte, nimm die Vorlage Lebenslauf.",
            "Bewirbst du dich ohne Foto, zum Beispiel in Großbritannien oder den USA, ist Modern der bessere Ausgangspunkt.",
            "Für leitende Positionen mit förmlichem Auftritt eignet sich Führungskraft, ebenfalls mit optionalem Foto.",
        ],
    },
    lebenslauf: {
        slug: "lebenslauf",
        page: {
            heading: "Tabellarischer Lebenslauf: kostenlose Vorlage",
            title: "Lebenslauf-Vorlage kostenlos, tabellarisch | EngineCV",
            description: "Kostenlose Lebenslauf-Vorlage, tabellarisch mit Datumsspalte und Bewerbungsfoto. Im Browser ausfüllen und als PDF oder Word herunterladen, ohne Anmeldung.",
        },
        overview: [
            "Der tabellarische Lebenslauf ist in Deutschland, Österreich und der Schweiz der Standard: links die Zeiträume, rechts die Stationen, dazu auf Wunsch ein Bewerbungsfoto. Diese Vorlage ist genau dafür gebaut. Personalverantwortliche finden alles dort, wo sie es erwarten, und du musst keine Tabelle in Word zurechtrücken.",
            "Du füllst die Vorlage kostenlos im Browser aus, ohne Konto und ohne Wasserzeichen. Deine Angaben bleiben dabei auf deinem Gerät. Den fertigen Lebenslauf lädst du als PDF für die Bewerbung oder als bearbeitbares Word-Dokument herunter.",
        ],
        build: [
            "Jeder Eintrag hat links eine feste Datumsspalte, die etwa ein Viertel der Breite einnimmt. Rechts daneben stehen Position, Arbeitgeber und Details. Das Foto sitzt oben rechts im Hochformat 3 zu 4, also in den üblichen Proportionen eines Bewerbungsfotos, und die Kontaktdaten sind in zwei Spalten angeordnet.",
            "Die Überschriften sind in normaler Groß- und Kleinschreibung gesetzt, darunter liegt jeweils eine feine Linie. Die Abstände sind eng genug, dass auch ein längerer Werdegang auf ein bis zwei A4-Seiten passt. Ort, Datum und Unterschrift ergänzt du im Editor über den Abschnitt „Erklärung“, dort kannst du deine Unterschrift zeichnen oder hochladen.",
        ],
        tips: [
            "Beginne mit der aktuellen Station und gehe dann zeitlich zurück. Gib Monat und Jahr an, zum Beispiel 03/2022 bis 08/2025, und bleib überall beim selben Format.",
            "Erkläre Lücken von mehreren Monaten kurz und sachlich, etwa mit Elternzeit, Weiterbildung oder Arbeitssuche. Das wirkt besser als eine Leerstelle, nach der im Gespräch gefragt wird.",
            "Überlege, welche persönlichen Angaben nötig sind. Name, Anschrift, Telefon und E-Mail reichen in der Regel aus. Familienstand, Religion oder die Berufe der Eltern kannst du weglassen.",
            "Schreib konkrete Aufgaben und Ergebnisse unter jede wichtige Station. Zwei bis vier Stichpunkte genügen, ältere Stationen dürfen kürzer sein.",
        ],
        alternatives: [
            "Bewirbst du dich auf Englisch oder bei einem internationalen Unternehmen, passt Modern meist besser.",
            "Möchtest du ein Foto zeigen, aber keine tabellarische Form, ist Fotokopf die lockerere Variante.",
            "Verlangt das Unternehmen den Upload in ein Bewerbungsportal, ist ATS schlicht am einfachsten auszulesen.",
        ],
    },
    timeline: {
        slug: "timeline",
        page: {
            heading: "Lebenslauf-Vorlage mit Zeitstrahl",
            title: "Lebenslauf mit Zeitstrahl: Vorlage kostenlos | EngineCV",
            description: "Chronologischer Lebenslauf mit Zeitstrahl: Eine senkrechte Linie verbindet deine Stationen. Vorlage kostenlos im Browser ausfüllen und als PDF speichern.",
        },
        overview: [
            "Manche Lebensläufe erzählen eine Geschichte in der richtigen Reihenfolge: vom Trainee zur Teamleitung, von einer Branche in die nächste oder von einem Land ins andere. Diese Vorlage macht das sichtbar. Eine gestrichelte Linie läuft links an jedem Abschnitt entlang und führt das Auge von einer Station zur nächsten.",
            "Der Zeitstrahl ist das einzige grafische Element. Es gibt keine Punkte, Pfeile oder Farbverläufe, die vom Inhalt ablenken. Der Lebenslauf bleibt einspaltig und so schlicht, dass er auch in konservativen Branchen nicht aus dem Rahmen fällt.",
        ],
        build: [
            "Die Einträge sind leicht eingerückt und stehen rechts neben der Linie. Position und Beschreibung füllen den breiten Bereich, die Zeiträume stehen in einer schmalen Spalte am rechten Rand. So beginnt jede Zeile mit dem, was du gemacht hast, und nicht mit einer Jahreszahl.",
            "Dein Name steht mit 28 Punkt groß und fett am Anfang, die Kontaktdaten folgen direkt darunter. Die Schrift ist Source Serif Pro mit 11 Punkt. Ein Foto kannst du rechts im Kopfbereich ergänzen.",
        ],
        tips: [
            "Ordne die Stationen antichronologisch, also die neueste zuerst. Das ist heute üblich und zeigt sofort, wo du gerade stehst.",
            "Fasse mehrere kurze Einsätze beim selben Arbeitgeber zusammen. Acht Einträge zu je drei Monaten lassen den Zeitstrahl unruhig wirken, auch wenn es dafür gute Gründe gibt.",
            "Verwende ein einheitliches Datumsformat. Entweder überall Monat und Jahr oder überall nur das Jahr, denn Abweichungen fallen in einer eigenen Spalte sofort auf.",
        ],
        alternatives: [
            "Stehst du noch am Anfang und hast erst wenige Stationen, verspricht ein Zeitstrahl mehr, als er zeigen kann. Dann ist Modern die bessere Wahl.",
            "Für die in Deutschland gewohnte Form mit Datum auf der linken Seite gibt es die Vorlage Lebenslauf.",
            "Sind deine Projekte aussagekräftiger als deine Stellen, stellt Entwickler sie an den Anfang.",
        ],
    },
    executive: {
        slug: "executive",
        page: {
            heading: "Lebenslauf-Vorlage für Führungskräfte",
            title: "Lebenslauf für Führungskräfte: Vorlage gratis | EngineCV",
            description: "Klassische Lebenslauf-Vorlage für Führungskräfte, Recht, Finanzen und Wissenschaft: Garamond, zentrierter Kopf, viel Raum. Kostenlos und ohne Anmeldung.",
        },
        overview: [
            "Wer sich auf eine leitende Position bewirbt, muss mit dem Layout nicht auffallen, sondern seriös wirken. Diese Vorlage orientiert sich an gedruckten Berichten und Verträgen: eine klassische Serifenschrift, schwarzer Text und großzügige Abstände. Sie passt zu Geschäftsführung und Bereichsleitung, aber auch zu Kanzleien, Banken und Hochschulen.",
            "Lange Laufbahnen brauchen Platz, und hier bekommen sie ihn. Breitere Ränder und ein offener Zeilenabstand sorgen dafür, dass man den Lebenslauf in Ruhe liest, statt ihn nur nach Stichworten zu überfliegen.",
        ],
        build: [
            "Dein Name steht zentriert in Großbuchstaben oben, gesetzt mit 30 Punkt in EB Garamond. Auch die Überschriften der Abschnitte sind zentriert, weit gesperrt und mit einer feinen Linie versehen. Der Fließtext hat 11 Punkt und einen Zeilenabstand von 1,5, mehr als bei jeder anderen Vorlage in dieser Galerie.",
            "Eine Linie trennt den Kopfbereich vom Inhalt. Fügst du ein Foto hinzu, steht es mittig über deinem Namen. Farben oder Symbole gibt es nicht, die Wirkung entsteht allein durch die Typografie.",
        ],
        tips: [
            "Beginne mit einem Kurzprofil aus drei bis vier Sätzen: Verantwortungsbereich, Branche und wofür du bekannt bist. Das beantwortet die wichtigsten Fragen schon auf der ersten halben Seite.",
            "Nenne Größenordnungen. Teamgröße, Budget, Umsatzverantwortung oder die Zahl der Standorte sagen mehr über deine Rolle als der Titel allein.",
            "Beschreibe lieber wenige Stationen ausführlich als viele knapp. Positionen, die länger als fünfzehn Jahre zurückliegen, kannst du in einer Zeile zusammenfassen.",
        ],
        alternatives: [
            "In jungen Unternehmen mit lockerer Kultur kann die Serifenschrift etwas steif wirken. Dort ist Modern zugänglicher.",
            "Muss viel Inhalt auf wenige Seiten, gehen Seitenleiste und Lebenslauf sparsamer mit dem Platz um.",
            "Für technische Leitungsrollen, bei denen Projekte zählen, ist Entwickler eine gute Alternative.",
        ],
    },
    developer: {
        slug: "developer",
        page: {
            heading: "Lebenslauf-Vorlage für Softwareentwickler",
            title: "Lebenslauf für Softwareentwickler: Vorlage | EngineCV",
            description: "Lebenslauf-Vorlage für Softwareentwickler und Programmierer: Projekte zuerst, Überschriften in Monospace, Platz für GitHub-Links. Kostenlos, ohne Anmeldung.",
        },
        overview: [
            "Bei Softwareentwicklern sagt ein laufendes Projekt oft mehr als ein Jobtitel. Deshalb stehen die Projekte hier ganz oben, noch vor der Berufserfahrung. Die Überschriften in Monospace-Schrift zeigen, woher du kommst, ohne dass der Lebenslauf wie ein Terminalfenster aussieht.",
            "Die Vorlage eignet sich für Programmierer und Webentwickler genauso wie für DevOps, Data Engineering oder IT-Sicherheit. Hast du kaum öffentliche Projekte, ziehst du die Berufserfahrung im Editor einfach nach oben.",
        ],
        build: [
            "Die Reihenfolge lautet zunächst Projekte, Berufserfahrung, Kenntnisse, Ausbildung, Sprachen und Zertifikate. Name und Überschriften sind in JetBrains Mono gesetzt, einer Schrift, die viele aus ihrer Entwicklungsumgebung kennen. Der restliche Text steht in Inter mit 11 Punkt, damit auch längere Beschreibungen gut lesbar bleiben.",
            "Die Kontaktdaten verteilen sich auf zwei Spalten. So ist neben Telefon und E-Mail genug Platz für GitHub, LinkedIn und die eigene Website. Farbe gibt es keine, nur eine Linie unter jeder Überschrift.",
        ],
        tips: [
            "Beschreibe Projekte in drei Schritten: Welches Problem gab es, was hast du beigetragen, und was kam dabei heraus? Verlinke das Repository oder die laufende Anwendung.",
            "Nenne Technologien dort, wo du sie eingesetzt hast, zum Beispiel „Migration von Java 11 auf 21 mit Spring Boot“. Der Abschnitt Kenntnisse dient dann nur noch als kurze Übersicht.",
            "Lass Balken und Sterne für Programmiersprachen weg. Niemand weiß, was vier von fünf Punkten in Python bedeuten, aber „drei Jahre produktiv im Einsatz“ versteht jeder.",
            "Deine Daten liegen schon auf GitHub? Dann übernimm Projekte und Profil mit dem GitHub-Import, statt alles abzutippen.",
        ],
        alternatives: [
            "Ist deine Berufserfahrung das stärkere Argument, beginnen Modern und Zeitachse damit, ganz ohne Umstellen.",
            "Bewirbst du dich bei einem Konzern über ein Portal, ist ATS schlicht die einfachere Struktur.",
            "Für Behörden oder den klassischen Mittelstand kommt die Vorlage Lebenslauf mit Datumsspalte oft besser an.",
        ],
    },
};
