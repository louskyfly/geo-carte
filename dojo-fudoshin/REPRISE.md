# Reprise - Serveur Dojo Fudoshin (pause du 10/08/2026)

## Contexte
Site statique à `C:\Users\sanch\Documents\New OpenCode Project\dojo-fudoshin`
**ATTENTION CHEMIN** : `New OpenCode Project` (SANS espace entre "Open" et "Code").
Mes tests de session utilisaient `New Open Code Project` (avec espaces) = chemin inexistant, source de confusion.

Structure : `admin/`, `assets/`, `css/`, `data/`, `js/`, `pages/`, `index.html`
Deux scripts serveur :
- `start-server.ps1` = version avec API save/upload (mon travail en cours, 7019 octets)
- `server.ps1` = version originale SANS API (2001 octets, fonctionne pour GET)

## État final (à la pause)
- Aucun serveur actif. Port 8080 libéré.
- `data/contact.json` = **VIDE (0 octet, écrasé à 23:39:42)** — contenu d'origine perdu. Les autres `data/*.json` sont intacts (datés du 13-14/07).

## Ce qui fonctionne
- `server.ps1` original : GET des fichiers statiques = OK (200).
- `start-server.ps1` version monothreadée d'origine : GET OK, POST curl = réponse (erreur 500 parsing BOM), puis après fix BOM + redémarrage : **test Node POST = STATUS 200 "Fichier contact.json enregistré"** → l'API save fonctionnait.

## Le problème en cours
1. **POST /api/save timeout avec Invoke-WebRequest / HttpWebRequest (.NET)** : le client attend (probablement `Expect: 100-continue`). curl répondait bien. Les navigateurs (fetch, testé via Node.js) fonctionnent.
2. **Réécriture en serveur async** (`[PowerShell]::Create()` + `BeginInvoke()` par requête, pour gérer plusieurs requêtes sans blocage) : depuis cette version, le POST ne reçoit AUCUNE réponse (curl = 000). Le log du handler montre `body lu len=73` puis rien — le pipeline async meurt silencieusement après la lecture du corps (le log `E1` n'apparaît jamais).
3. **Mystère écriture** : `[System.IO.File]::WriteAllText` et `Set-Content` dans `Documents` → `UnauthorizedAccessException` (accès refusé), MÊME en processus PowerShell séparé. Mais `cmd /c echo > fichier` écrit parfaitement dans `Documents` et dans `data/`. `$env:USERPROFILE\test-w.txt` = OK. Seul `Documents` (et sous-dossiers) est refusé pour .NET.
   - Jeton : niveau obligatoire moyen (Medium), Administrateurs en "refus uniquement" (UAC filtré).
   - Aucune trace de "Accès contrôlé aux dossiers" configuré. OneDrive absent.
   - Hypothèse à creuser : Windows Defender "Accès contrôlé aux dossiers" qui bloque powershell.exe mais pas cmd, OU protection UAC des known folders.

## Prochaines étapes suggérées
1. **Restaurer `data/contact.json`** : chercher une copie (VS Code local history, git, backup). Sans ça, la page contact est vide.
2. **Résoudre l'écriture .NET dans Documents** (bloquant pour l'API). Tests possibles :
   - `Add-MpPreference -ControlledFolderAccessAllowedApplications` si CFA actif
   - Élever le serveur (RunAs admin)
   - Écrire via `cmd /c echo` (contournement testé OK) au lieu de .NET
   - Déplacer le projet hors de Documents (ex: `C:\Projets\dojo-fudoshin`) — le plus fiable
3. **Déboguer le handler async** : le pipeline `[PowerShell]::Create()` + `BeginInvoke()` meurt après la lecture du corps. Capturer l'erreur avec `EndInvoke` sur `$ps.AsyncInvoke`, ou revenir à un serveur monothreadé (l'API marchait en monothreadé pour curl/Node).

## Fichiers utiles pour le debug
- Logs handler : `C:\Users\sanch\AppData\Local\Temp\opencode\srv-handler.log`
- Tests Node OK : `C:\Users\sanch\AppData\Local\Temp\opencode\test-post.js`
- Serveur sync de test : `C:\Users\sanch\AppData\Local\Temp\opencode\test-sync-srv.ps1` (port 8090, journalise chaque étape)
- Logs serveur sync : `C:\Users\sanch\AppData\Local\Temp\opencode\sync-debug.log`

## Lancer le serveur
```
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\Users\sanch\Documents\New OpenCode Project\dojo-fudoshin\start-server.ps1"
```
URL : http://localhost:8080/  ·  Admin : http://localhost:8080/admin/
