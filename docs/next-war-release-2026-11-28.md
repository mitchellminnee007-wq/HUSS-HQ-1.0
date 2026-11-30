# Next-war functies vrijgegeven — 28 november 2026

Op verzoek van de eigenaar is het bestaande next-war-pakket vrijgegeven na het einde van Able War 142, ter voorbereiding op War 143. De War API meldt nog de beëindigde War 142; deze vrijgave betekent niet dat War 143 al gestart is.

## Live beschikbaar

- `/operation-team`: squads koppelen aan operaties.
- `/approvals`: centrale wachtrij voor bevoegde beoordelaars.
- `/tasklink`: bestaande logistieke taken en orders koppelen.
- `/help`: handleiding op basis van de gebruikersrol.
- `/debrief`: operatieverslagen en beoordeling.
- `/squad-review`: voortgang en voorgestelde squad-doelen.
- `/notifications`: meldingsvoorkeuren en privé-inbox.
- `/wararchive`: beschikbare warhistoriek raadplegen.

De modules en Discord-commando's stonden al op de productieserver. Alleen hun acht expliciete next-war-onderhoudsblokkeringen zijn verwijderd, gevolgd door een korte herstart van `huss-hq-bot`. De configuratie is vooraf op de server geback-upt onder `/root/huss-release-backups/next-war-2026-11-28T12-09-49-329Z/`. De overige processen zijn niet herstart.

## Controle

- De live gereedheidscontrole voor War 143 had geen blokkerende problemen; rollen, kanalen, opslag en verse War API-gegevens waren beschikbaar.
- Alle acht commando's zijn in Discord geregistreerd en hun modules laden.
- 49 lokale controles voor workflows, rechten, onderhoud en de afzonderlijke UX-blokkering zijn geslaagd. De acht vrijgegeven featurebestanden komen byte voor byte overeen met productie. Het verschil in de meldingshelper betreft uitsluitend het nog niet uitgerolde War 144-knoplabel.
- Na herstart: PM2 online, publieke status verbonden en vers, alle acht functies groen, nul onderhoudsblokkeringen. De eerste statusmeting toonde wel een algemene gezondheidswaarschuwing voor Discord-throttling of event-loopvertraging.
- Geen handmatige eindgebruikersacties of echte goedkeuringen uitgevoerd als test.

## Apart blijven staan

De eigenaar bevestigde expliciet dat HUSS Home/UX voor War 144 blijft. Deze UX-module staat nog niet op productie en is niet geactiveerd.

De open activiteitcheck is behouden. Rollover is niet uitgevoerd en vereist nog steeds de volledige responstermijn en aparte Commander-bevestiging. Vier squad-doelen moeten nog worden beoordeeld voor War 143. Bij deze functievrijgave bleef de opslag JSON. Daarna is op afzonderlijk verzoek de [SQLite-migratie uitgevoerd](sqlite-migration-2026-11-28.md).
