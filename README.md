# Website Shubha Stumptner – Vorschau

Statische Vorschau der fertigen Website. Alle Seiten wurden direkt aus dem
lauffähigen Projekt erzeugt und zeigen genau das, was nach dem Hochladen
zu sehen ist.

**[→ Alle Seiten auf einen Blick](uebersicht.html)**

## Was hier funktioniert

- alle Inhalte, Texte und die vollständige Gestaltung
- die Reiter-Übersicht „Für Frauen / Für Männer / Für Paare“ inklusive Tastaturbedienung
- der mehrstufige Fragebogen mit Schrittführung
- sämtliche Rechtstexte
- eine Ansicht des Admin-Panels unter `admin/`

## Was hier nicht funktioniert

Diese Vorschau besteht nur aus HTML-Dateien. Ohne Webserver mit PHP fehlen:

- Absenden von Kontaktformular und Fragebogen
- die Google-Maps-Karte (wird ohnehin erst nach Zustimmung geladen)
- Anmeldung und Speichern im Admin-Panel

Die vollständige Fassung läuft auf jedem Webhosting mit **PHP 8.0 oder neuer**.
Ein Datenbanksystem wird nicht benötigt.

## Veröffentlichen über GitHub Pages

1. Diesen Ordner in ein Repository legen.
2. *Settings → Pages → Source: Deploy from a branch* wählen,
   Branch `main`, Ordner `/ (root)`.
3. Nach wenigen Minuten ist die Vorschau unter
   `https://BENUTZERNAME.github.io/REPOSITORY/` erreichbar.

Die Datei `.nojekyll` liegt bereits bei, damit GitHub die Dateien unverändert ausliefert.

## Hinweis

Die Inhalte sind ein Entwurfsstand. Angaben zu Gewerbe, Qualifikation und
Unternehmensdaten müssen vor einer Veröffentlichung als echte Website
bestätigt und ergänzt werden.
