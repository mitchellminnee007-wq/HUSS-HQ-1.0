# SQLite-migratie — 28 november 2026

De productieversie van HUSS HQ gebruikt sinds 13:14 uur (Europe/Brussels) SQLite in plaats van losse JSON-bestanden voor de applicatiestatus. Dit is de voorbereide documentopslag: de bestaande gegevensstructuren blijven behouden in de SQLite-database. Er is geen MySQL-server toegevoegd.

## Uitvoering en controle

- Alleen `huss-hq-bot` is kort gestopt. De twee andere PM2-processen behielden hun proces-ID en bleven online.
- Voor de omzetting is een gecontroleerd archief van code, gegevens en configuratie gemaakt; installeerbare dependencies en Git-metadata zijn uitgesloten.
- Alle 21 JSON/JSONL-documenten zijn geïmporteerd. Hun inhoud is met SHA-256 vergeleken met de originelen; ook een export uit SQLite kwam exact overeen.
- Schrijven en teruglezen, database-integriteit en de opslagadapter zijn gecontroleerd vóór de herstart. De vijf afzonderlijke opslagtests zijn geslaagd.
- `HUSS_STORAGE_MODE=sqlite` staat in de productieomgeving en `.env`. De PM2-proceslijst is opgeslagen voor herstarts.
- Na de herstart zijn SQLite in de echte procesomgeving, `PRAGMA integrity_check = ok` en een nieuwe War API-poll in de database vastgesteld. De oorspronkelijke JSON-bestanden bleven ongewijzigd.
- De publieke status bleef vers en verbonden; de al eerder aanwezige algemene gezondheidswaarschuwing was nog zichtbaar. Er zijn geen echte gebruikersacties of goedkeuringen uitgevoerd als test.

## Productiepaden

- Database: `/root/HUSS-HQ-1.0/data/huss.sqlite`
- Herstelbackup: `/root/huss-release-backups/sqlite-migration-2026-11-28T12-14-04-285Z/`
- Backupinhoud: `code-data-env.tar.gz`, `original.env`, `initial.sqlite`, `verified-export/` en `migration.json` met de verificatiegegevens.

De backup bevat privégegevens en instellingen; deel deze niet met websitebouwers. Afbeeldingen en HTML-transcripten blijven gewone bestanden. De originele JSON-bestanden zijn historische kopieën en worden niet meer als actieve opslag gebruikt.

## Behoud en herstel

De eerder vrijgegeven acht functies blijven beschikbaar. De activiteitcheck en de aparte Commander-bevestiging voor rollover zijn behouden. HUSS Home/UX blijft gereserveerd voor War 144.

Gebruik voor nieuwe SQLite-backups het bestaande `scripts/storage.js backup`-commando met de productieruntime en een nieuw doelpad. Kopieer bij een draaiende database niet alleen `huss.sqlite`, omdat recente wijzigingen in het WAL-bestand kunnen staan.

Bij terugkeer naar JSON: stop eerst alleen HUSS, exporteer de actuele database met `scripts/storage.js export` naar een nieuwe map, bewaar een herstelbackup en herstel die actuele export naar de gegevensmap. Pas daarna zowel `.env` als de PM2-omgeving naar JSON aan en herstart HUSS. Sla de PM2-instelling opnieuw op. Schakel nooit simpelweg terug naar de oude JSON-bestanden: er zijn inmiddels nieuwe SQLite-wijzigingen.
