# Cesťáky

**Online: https://ebrithilnogare.github.io/cestaky/**

Výpočet cestovních náhrad pro roky 2026 a 2027. Aplikace je jediný soubor `cestaky.html`: otevřete ho v prohlížeči, nic se neinstaluje a data zůstávají ve vašem počítači.

- **Soukromí.** Zadané cesty se nikam neodesílají, ani z online verze. Online verze a stažený soubor mají každý vlastní úložiště, data mezi nimi přenesete zálohou.
- **Místní časy.** Časy v zahraničí se opisují tak, jak jsou na letence. Na český čas, ve kterém se počítá, je převede aplikace i s letním časem.
- **Předání účetní.** Tlačítko pod tiskem zkopíruje odkaz s vyplněnou cestou. Vede na adresu, kde aplikace právě běží, proto nefunguje ze souboru otevřeného z disku. Kdo ho otevře, má cestu předvyplněnou a uloženou ve svém prohlížeči. Údaje jsou v odkazu až za znakem `#`, na server se neposílají, ale přečte je každý, kdo odkaz dostane.
- **Přehled pro účetní.** V seznamu cest jde hledat, označit cestu jako zkontrolovanou nebo proplacenou a zobrazené cesty vyexportovat do Excelu. U cesty z odkazu aplikace porovná výsledek s tím, co vyšlo odesílateli.
- **Hlášení chyb.** Stránka Nahlásit chybu pošle napsaný text přes službu Web3Forms na e-mail správce. Cesty se nepřikládají.
- **Trvalé uložení.** Po založení první cesty aplikace požádá prohlížeč, aby data sám nemazal. Výsledek ukáže v Nastavení, v části Záloha. Před ručním vymazáním dat prohlížeče to nechrání.
- **Zálohujte.** Data jsou vázaná na prohlížeč a umístění souboru. Před přesunutím souboru nebo změnou prohlížeče stáhněte zálohu v Nastavení, v části Záloha.
- **Nové sazby:** v Nastavení, část Nová vyhláška, vložte zkopírovaný text vyhlášky. Přidají se jako další období, stará zůstanou.
- **Pravidla, zdroje a nejasnosti** popisuje [PLAN.md](PLAN.md).

## Vývoj

`npm install`, potom `npm test` a `npm run build` (vytvoří `cestaky.html`). Sazby jsou v `podklady/sazby.json`, kurzy ČNB za rok 2026 v `src/data/kurzy2026.txt`. Soubor kurzů končí 23. 12. 2026, po Novém roce ho stáhněte z ČNB znovu a aplikaci sestavte.
