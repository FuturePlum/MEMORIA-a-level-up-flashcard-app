/* Service worker de Memoria.
   - Gère le cache basique (comme avant, pour le fonctionnement PWA hors-ligne).
   - Gère un rappel quotidien local : le client (index.html) programme un
     'setTimeout' via une notification différée en storant l'heure voulue ;
     comme un service worker peut être tué par le système à tout moment,
     on utilise plutôt un mécanisme de vérification périodique via
     'periodicSync' quand disponible, et en repli une vérification à
     chaque activation/ouverture de page (moins fiable mais fonctionne
     sans permission supplémentaire).

   IMPORTANT : incrémente SW_VERSION à chaque déploiement qui modifie ce
   fichier. Ça garantit que le navigateur voit un fichier différent et
   installe la nouvelle version au lieu de garder l'ancienne en cache.

   v3 : plus aucun window.location.reload() automatique n'est déclenché côté
   client (index.html) suite à une mise à jour de ce service worker — cf.
   bug remonté où l'app installée (mode standalone) se figeait (plus aucun
   clic possible) quelques secondes après l'ouverture, probablement à cause
   d'un reload forcé en plein milieu de l'usage. Ce SW nettoie aussi tout
   cache résiduel d'une version antérieure au démarrage, par précaution.

   v325 : v519-v521 (images fiables, maîtrise sur la barre, limite d’images à 40 avec relance ; index.html change, donc nouvelle version du cache).
   v294 : v485 stats animation FLIP manuel Maîtrise grand écran (index.html change).
   v293 : v484 stats stables, retour au fondu simple sur grand écran (index.html change).
   v291 : v482 accueil rééquilibré, semaine restaurée, bandeau jaune resserré (index.html change).
   v290 : v481 accueil contrôles plus lisibles + dates manquantes 2 ouvertures (index.html change).
   v289 : v480 boutons Séance dans le thème .pp-mode (index.html change).
   v288 : v479 séance automatique, un seul preset (index.html change).
   v287 : v478 réglages de séance simplifiés (index.html change).
   v286 : v477 correction démarrage + rappel code perso raccourci (index.html change).
   v285 : v476 optimisation + code mort (index.html change).
   v284 : v475 fiabilité Prof + cartes sans « ? » inutile (index.html change).
   v283 : v474 pré-test (précache du shell à l'installation : une mise à jour ne vide plus le cache hors ligne ; rappel générique seulement si les rappels sont actifs et des cartes dues ; push ignoré si les rappels ont été désactivés sur l'appareil) : sw.js + index.html changent.
   v273 : v473 (XP : « Tout réviser » 5 XP par carte, passes suivantes 70 / 40 / 15 %) : index.html change, donc nouvelle version du cache.
   v272 : v472 (bilan de fin de séance : compteur d'XP à rouleaux, braises, étincelles, flash) : index.html change, donc nouvelle version du cache.
   v271 : v471 (moment fort : reflet lumineux sur la carte, attente avant la sortie) : index.html change, donc nouvelle version du cache.
   v270 : v470 (moment fort : plus de halo sur le bouton touché) : index.html change, donc nouvelle version du cache.
   v269 : v469 (dos de la carte Maîtrise : XP de la saison, XP par jour sur 7 jours, périodes nommées, cartes à amener au palier 3) : index.html change, donc nouvelle version du cache.
   v268 : v468 (Statistiques : cadre « 7 derniers jours », réussite sur 7 jours, libellés sans période répétée) : index.html change, donc nouvelle version du cache.
   v260 : v456 (le reflet doré se joue sur la carte qui part, plus de coche) : index.html change, donc nouvelle version du cache.
   v259 : v455 (Statistiques : une seule barre, l'XP de la saison ; la maîtrise n'est plus qu'un boost d'XP) : index.html change, donc nouvelle version du cache.
   v254 : v451 (Statistiques : la carte de maîtrise se retourne à tout moment, sans attendre la fin de l'animation) : index.html change, donc nouvelle version du cache.
   v253 : v450 (« Annuler la dernière réponse » : la carte revient du côté par lequel elle est partie et le bouton se replie en douceur, plus de saut) : index.html change, donc nouvelle version du cache.
   v252 : v449 (grand écran : « Cette semaine » en colonnes pleines d'une seule couleur, rangées de hauteur fixe : le jour du contrôle n'est plus décalé) : index.html change, donc nouvelle version du cache.
   v251 : v448 (accueil : bandeau du contrôle simplifié, mêmes dimensions) : index.html change, donc nouvelle version du cache.
   v250 : v447 (« À venir » : un jour qui n'a que de l'entretien n'est plus marqué « ≈ » comme une estimation) : index.html change, donc nouvelle version du cache.
   v249 : v446 (« À venir » : un seul repère ↻ pour tout ce qui est à revoir, plus de ligne « rappels » ni de date sur le jour de contrôle) : index.html change, donc nouvelle version du cache.
   v248 : v445 (« À venir » : l'entretien des cartes maîtrisées compte dans « à revoir » et dans la bulle du jour, même total que l'accueil) : index.html change, donc nouvelle version du cache.
   v247 : v444 (partage : l'envoi demande maintenant un code de synchro, pour que personne ne puisse épuiser le quota d'écritures du Worker) : index.html change, donc nouvelle version du cache.
   v246 : v443 (entretien des cartes maîtrisées étalé sur plusieurs jours au lieu de s'empiler le même jour ; la carte peut être retournée à nouveau pendant l'animation) : index.html change, donc nouvelle version du cache.
   v245 : v442 (carte de maîtrise sur Chromebook : animation refaite en une seule transformation, plus de saccade) : index.html change, donc nouvelle version du cache.
   v244 : v441 (ouverture de l'app : délai réseau réduit à 0,7 s pour la page principale quand une copie existe, pour que le splash natif ne reste plus à l'écran plusieurs secondes sur un mauvais wifi) : sw.js change.
   v243 : v439 (PC : même animation de retournement que sur téléphone, dos de la carte plus rempli, « cartes qui résistent » corrigées) : index.html change, donc nouvelle version du cache.
   v242 : v438 (PC : la fenêtre des Stats ne change plus de taille pendant le dos, plus de rejeu d'entrée des blocs) : index.html change, donc nouvelle version du cache.
   v241 : v437 (PC : la carte de maîtrise s'agrandit en douceur, sans pivot) : index.html change, donc nouvelle version du cache.
   v240 : v436 (la carte de maîtrise s'agrandit / rétrécit à l'écran en se retournant) : index.html change, donc nouvelle version du cache.
   v239 : v435 (dos de la carte de maîtrise en pleine page) : index.html change, donc nouvelle version du cache.
   v238 : v434 (carte de maîtrise et « Aujourd'hui » allégées) : index.html change, donc nouvelle version du cache.
   v237 : v433 (rang de maîtrise synchronisé, stats PC sans trous) : index.html change, donc nouvelle version du cache.
   v236 : v432 (dos de la carte de maîtrise : statistiques de progression) : index.html change, donc nouvelle version du cache.
   v235 : v431 (rangs Bronze → Légende, saison par trimestre, séquence de montée de rang) : index.html change, donc nouvelle version du cache.
   v227 : v423 (stats, planning, langue par défaut, voile réservé à l'app installée).
   v226 : v422 (balise de vérification Google dans index.html ; index.html change, donc nouvelle version).

   v225 : v421 (référencement Google : balises dans index.html, robots.txt et sitemap.xml ; index.html change, donc nouvelle version du service worker).

   v221 : v417 (boutons de la visionneuse et croix de l'image lisibles en mode clair ; images de Prof : file d'attente polie pour Wikimedia, nouveaux essais plus patients, bilan qui dit quoi a raté et chez qui) : index.html change, donc nouvelle version du cache.
   v222 : v418 (carte qui glisse au-dessus de tout en séance ; Prof : « déplacer » accepte la matière d'arrivée même mal placée ; images Wikimedia en tailles standard ; demande automatique de notifications à la première ouverture ; prompt des cartes ; Modifier avec l'IA : fichiers et images ; prompt des cartes en consigne système) : index.html change, donc nouvelle version du cache.

   v220 : v416 (plus de correcteur orthographique : plus de mots soulignés en rouge ni de petit menu « Ajouter au dictionnaire » qui baissait le clavier) : index.html change, donc nouvelle version du cache.

   v219 : v415 (image retirée sur un appareil = retirée sur l'autre ; images de Prof : téléchargements plus solides + recherche web aussi quand un téléchargement échoue ; visionneuse sans texte d'aide ; image d'une fiche = visionneuse) : index.html change, donc nouvelle version du cache.

   v218 : v414 (Prof : trois niveaux de réflexion low / medium / high choisis avec l'intention du routeur, routeur sauté pour salutations et quiz, garde-fou « réponse illisible ») : index.html change, donc nouvelle version du cache.

   v217 : v413 (recherche d'images sur le web = Openverse à la place de Brave, via le Worker) : index.html change, donc nouvelle version du cache.

   v216 : v412 (recherche d'image pour tous les sujets : article Wikipédia (fichiers non libres admis), recherche web en dernier recours) : index.html change, donc nouvelle version du cache.

   v215 : v411 (recherche d'image : cartes de pays lues dans l'article Wikipédia, requêtes courtes de secours, juge moins strict sur les cartes, bilan qui explique les échecs) : index.html change, donc nouvelle version du cache.

   v214 : v410 (recherche d'image : deuxième chance, requêtes en parallèle, mémoire courte, nouvel essai si Wikimedia / Gemini saturé) : index.html change, donc nouvelle version du cache.

   v213 : v409 (Prof : « Annuler » reste 30 min même en quittant Prof, recherche d'images annulable et expliquée) : index.html change, donc nouvelle version du cache.

   v212 : v408 (recherche d'image : le champ « Image par IA » et Prof utilisent le même moteur ; l'IA choisit en regardant des miniatures ; Wikipédia ajouté aux sources) : index.html change, donc nouvelle version du cache.

   v211 : v407 (synthèse : le bouton « Enregistrer comme modèle » reprend sa place au-dessus de « Générer la synthèse » ; feuille du choix de matière : bouton « Créer une nouvelle synthèse » vers l'onglet Ajouter) : index.html change, donc nouvelle version du cache.

   v210 : v406 (« Supprimer toutes mes données » : le champ de confirmation devient un champ ppCE, plus de barre clés / cartes / adresses au-dessus du clavier) : index.html change, donc nouvelle version du cache.

   v203 : v399 (menu d'un message de Prof : « Ajouter à la mémoire », reformulé par 3.1 Flash-Lite) : index.html change, donc nouvelle version du cache.

   v202 : v398 (Prof : la conversation en cours peut être supprimée, une conversation vierge la remplace) : index.html change, donc nouvelle version du cache.

   v201 : v397 (menu ⋯ de Prof : bouton « Copier le journal » retiré) : index.html change, donc nouvelle version du cache.

   v200 : v396 (bouton Retour du téléphone : garde de sortie « Appuie encore sur Retour pour quitter », Retour écran par écran partout ; message de marge du planning en police sans empattements) : index.html change, donc nouvelle version du cache.

   v199 : v395 (statistiques : paliers à 0 sans couleur, légende lisible, cartes en pause et archivées comptées ; synthèses sans saut au changement d'écran) : index.html change, donc nouvelle version du cache.

   v198 : v394 (menu « Modifier la carte » allégé sur Chromebook) : index.html change, donc nouvelle version du cache.

   v197 : v393 (synthèses : changement d'écran dans la même fenêtre, boutons pleine largeur, barre de défilement masquée) : index.html change, donc nouvelle version du cache.

   v190 : v385 (routeur de Prof et recherche d'image : 3.1 Flash-Lite, pour décharger le quota de 3.5 Flash-Lite) : index.html change, donc nouvelle version du cache.

   v189 : v384 (modèles des IA : cartes sur 3.6 Flash puis 3.5 Flash-Lite high ; Prof et synthèses sur 3.5 Flash-Lite high puis 3.1 Flash-Lite high) : index.html change, donc nouvelle version du cache.

   v188 : v383 (cartes : les facettes d'un même sujet restent sur une seule carte, une ligne à puce par facette ; Prof : 3.5 Flash puis 3.1 Flash-Lite puis 3.5 Flash-Lite) : index.html change, donc nouvelle version du cache.

   v187 : v382 (Prof : flash-lite en réflexion « medium » au lieu de 3.8 / 3.7 / 3.6) : index.html change, donc nouvelle version du cache.

   v186 : v381 (échelle de modèles : surcharge et lenteur passent au modèle suivant ; bouton « Génération en cours… » animé) : index.html change, donc nouvelle version du cache.

   v185 : v380 (bouton « Générer les cartes » : la bande lumineuse reboucle sans saut ni clignotement) : index.html change, donc nouvelle version du cache.

   v184 : v379 (Ajouter : boutons Synthèse / À la main / Code d'ami assortis ; anneau de Prof visible en mode clair) : index.html change, donc nouvelle version du cache.

   v183 : v378 (bouton « arrêter » pendant les réponses de l'IA : Prof, cartes, synthèses, recherche d'images) : index.html change, donc nouvelle version du cache.

   v182 : v377 (réflexion des cartes et des synthèses : low -> medium) : index.html change, donc nouvelle version du cache.

   v181 : v376 (modèles des IA : chaîne de modèles par fonction, échelle partagée gmEchelle / gmAppelEchelle) : index.html change, donc nouvelle version du cache.

   v180 : v375 (mode clair : ombre indigo du gros chiffre de l'accueil) : index.html change, donc nouvelle version du cache.

   v179 : v374 (prompt des cartes : questions télégraphiques en mots-clés, comme les réponses) : index.html change, donc nouvelle version du cache.

   v178 : v373 (modèle principal des IA : gemini-3.5-flash -> gemini-3.8-flash ; secours et petites tâches inchangés) : index.html change, donc nouvelle version du cache.

   v177 : v372 (Image : choix Galerie / IA sur l'aperçu des cartes IA et dans les synthèses ; interrupteurs orange ; grand chiffre du mode clair inversé) : index.html change, donc nouvelle version du cache.

   v176 : v371 (synthèses enregistrées : carte dans Parcourir, synchro, partage par code) : index.html change, donc nouvelle version du cache.

   v175 : v369 (état vide « Ta première carte » : même style que sur Chromebook, adapté au mobile) : index.html change, donc nouvelle version du cache.

   v174 : v368 (Importer par code : la matière vient avec les cartes, plus besoin d'en avoir une avant ; Ajouter : « Contrôle » devient « Date de contrôle ») : index.html change, donc nouvelle version du cache.

   v173 : v367 (Parcourir : les filtres En pause / Archivées s'éteignent 1 min après avoir quitté l'onglet ; Ajouter : bouton « À la main » mis en avant) : index.html change, donc nouvelle version du cache.

   v172 : v366 (Prof : correction à deux matières ; pastille touchée avant la 1re question = indice, la parole d'abord ; la pastille ne reste plus allumée après usage) : index.html change, donc nouvelle version du cache.

   v171 : v365 (la barre d'une matière va jusqu'au bout quand tout est maîtrisé) : index.html change, donc nouvelle version du cache.

   v170 : v364 (une carte ratée revient toujours demain ; rappels surprise parmi les maîtrisées les plus anciennes) : index.html change, donc nouvelle version du cache.

   v169 : v363 (plafond d'intervalle : après une réussite, une carte ne revient jamais au-delà de 3 × le temps réellement écoulé) : index.html change, donc nouvelle version du cache.

   v168 : v362 (une carte n'est jugée qu'une fois par jour ; « Facile » sans effet sur une carte déjà répondue ou pas encore à revoir) : index.html change, donc nouvelle version du cache.

   v167 : v361 (repère du contrôle : « marge de N j » au lieu de « en avance de N j ») : index.html change, donc nouvelle version du cache.

   v166 : v360 (planning : repère « en retard / en avance de N j », « prévus » retiré, ligne de la semaine qui ne se chevauche plus) : index.html change, donc nouvelle version du cache.

   v156 : v336 (statistiques : plus de cartes en pause ni de matières archivées dans les chiffres) : index.html change, donc nouvelle version du cache.

   v155 : v335 (filet de secours flash-lite avec réflexion haute pour les cartes, la synthèse et Prof) : index.html change, donc nouvelle version du cache.

   v154 : v334 (création de cartes : modèle gemini-3.5-flash + réflexion « low » avec repli automatique, comme la synthèse) : index.html change, donc nouvelle version du cache.

   v153 : v333 (synthèse : prompt de style nettoyé, style en system_instruction, ordre du message, modèle gemini-3.5-flash + réflexion « low » avec repli ; fiche d'une carte : fermer enregistre, bouton Annuler) : index.html change, donc nouvelle version du cache.

   v152 : v332 (prompt de création de cartes : listes sans oubli, cours de langue, contexte dans la question, rappel final après le cours) : index.html change, donc nouvelle version du cache.

   v151 : v331 (Prof : prompt réécrit, chaque règle dite une seule fois, rangée par thème) : index.html change, donc nouvelle version du cache.

   v150 : v330 (Prof : modèle plus gros et réflexion « medium » avec repli automatique, prompt avec table de routage des actions) : index.html change, donc nouvelle version du cache.

   v142 : v309 (Chromebook : les fenêtres épousent leur contenu, Réglages plus aérés ; import de cartes par code uniquement, plus de JSON collé).

   v141 : v309 (correctif synchro : une carte reçue sans image n'efface plus l'image locale, et une image manquante ici revient si l'autre appareil l'a ; miniatures des images dans Parcourir).

   v140 : v309 (RAPPELS APP FERMÉE par Web Push : l'app s'abonne et le Worker envoie le rappel et la relance via D1 ; Réglages : « Tester la notification », rappels aussi sur iPhone et Mac ; relance désactivée par défaut) : écoute « push », le cache « memoria-etat » survit au nettoyage des caches.

   v139 : v309 (intro, écran Prof : réponses de Prof de structures variées, plus de « tu valides ? » partout) : index.html change, donc nouvelle version du cache.

   v138 : v309 (intro, écran Prof : Prof ne répète plus la demande, il répond par de courts messages variés du type « C'est prêt, tu valides ? ») : index.html change, donc nouvelle version du cache.

   v137 : v309 (intro, écran Prof : un peu moins rapide, pause plus longue avant le message suivant) : index.html change, donc nouvelle version du cache.

   v136 : v309 (intro, écran Prof : mots, points de réflexion et enchaînement des messages plus rapides) : index.html change, donc nouvelle version du cache.

   v135 : v309 (menu de la fiche : icône pause/reprise comme sur PC ; intro : synchro avec un fichier qui voyage, Prof : fusion + déplacement en un seul message, « Appliquer » plus rapide) : index.html change, donc nouvelle version du cache.

   v133 : introduction, écran Maîtrise : les cartes se classent seules dans trois dossiers (Demain / 3 jours / 7 jours) : index.html change, donc nouvelle version du cache.

   v132 : v296 (introduction : écrans Maîtrise (frise où la carte saute de station en station, doigt de démo, étincelles) et Planning (jours réels, piles de cartes, drapeau qui vole, plus rapide)) : index.html change, donc nouvelle version du cache.

   v131 : v295 (introduction : démos automatiques — maîtrise, planning sans boutons, synchro aller-retour ; halo jaune de Prof retiré ; un seul bouton « Go réviser » à la fin) : index.html change, donc nouvelle version du cache.

   v129 : v278 (le mot-clé d'une image de Prof est effacé de la conversation au bout de 7 jours : l'image ne revient plus) : index.html change, donc nouvelle version du cache.

   v128 : v277 (titres de conversation donnés par l'IA dès le premier message ; l'image demandée à Prof revient quand on rouvre la conversation ; bouton « Image » d'une carte : menu Galerie / IA ; phrase retirée dans « Modifier avec l'IA ») : index.html change, donc nouvelle version du cache.

   v127 : v276 (fiche d'une carte : « Mettre en pause » et « Modifier » échangent leur place) : index.html change, donc nouvelle version du cache.

   v126 : v270 (Parcourir : filtre « Archivées » à côté de « En pause », les matières archivées n'encombrent plus la liste ; bouton « Désarchiver » dans la feuille d'une matière archivée) : index.html change, donc nouvelle version du cache.

   v125 : v269 (réglages d'une matière regroupés dans le menu ⋯ de Parcourir ; la feuille « À venir » ne garde que la date du contrôle ; les matières sans carte restent visibles dans Parcourir) : index.html change, donc nouvelle version du cache.

   v124 : v268 (correctif : l'accueil plantait au démarrage dès qu'il y avait des cartes, variable « mas » oubliée dans la carte « cartes en 7 jours ») : index.html change, donc nouvelle version du cache.

   v123 : v267 (carte de l'accueil : « cartes en 7 jours » à la place de la série, barres et grille des 30 jours lues dans le journal des réponses synchronisé) : index.html change, donc nouvelle version du cache.

   v122 : v266 (icône de Prof : étoile variante C agrandie dans l'en-tête et le chat, anneau doré pendant la réflexion) : index.html change, donc nouvelle version du cache.

   v121 : v265 (aperçu flottant d'une seule phrase au-dessus du clavier) : index.html change, donc nouvelle version du cache.

   v194 : v390 (synthèse : lecture plein écran avec bouton « Ajuster », retour du menu vers la lecture, ouverture et fermeture douces) : index.html change, donc nouvelle version du cache.

   v193 : v389 (boutons de génération : texte « Génération en cours… » seul, sans carré ni « Arrêter » ; synthèse animée comme les cartes ; étoile de Prof noire en mode clair) : index.html change, donc nouvelle version du cache.

   v192 : v387 (Prof : réflexion « low » pour les salutations et l'interrogation sur le cours, « high » pour le reste) : index.html change, donc nouvelle version du cache.

   v191 : v386 (Chromebook : le voile de sortie n'est plus posé quand on quitte l'app pour un autre onglet ; téléphone inchangé) : index.html change, donc nouvelle version du cache.

   v101 : v228 (Prof : champ sans barre d'autofill, « Nouvelle conversation » sans confirmation + « Annuler », animation de changement de conversation, clavier sans saut, prototype Chromebook) : index.html change, donc nouvelle version du cache.

   v89 : Prof branché à Gemini (v207) : index.html change, donc nouvelle version du cache.

   v69 : « navigation preload » : la page est demandée au réseau pendant que le service worker démarre (retour par l'icône plus rapide, donc logo natif d'Android moins longtemps) ; sauvegarde complète de l'écran : index.html change aussi.

   v68 : le faux splash se rejoue seulement après une vraie fermeture de l'app (décision selon l'heure du dernier « pagehide ») : index.html change, donc nouvelle version du cache.

   v67 : journal de diagnostic (retours à l'accueil) + instantané d'écran toutes les 3 s : index.html change, donc nouvelle version du cache.

   v60 : champs de saisie conservés lors d'un redessin (Réglages, Modifier la carte, aperçu des cartes) : index.html change, donc nouvelle version du cache.

   v50 : cadre « champ + bouton Image », confirmation avant « Remettre à zéro », message de côté vide : index.html change, donc nouvelle version du cache.

   v165 : nouvelles icônes (même logo, fond travaillé) : nouvelle version du cache.

   v49 : cartes « réponse à écrire » complètes (clavier réel, quiz) : index.html change, donc nouvelle version du cache.

   v48 : renommage Flashcard → Memoria (nom du cache et titre des notifications).

   v47 : les notifications existent en français et en anglais. Le client envoie sa langue (data.lang) avec chaque message ;
   sans message (rappel générique en arrière-plan), on suit la langue de l'appareil : français pour toute variante fr, anglais sinon. */
const SW_VERSION = 'v333';
const CACHE_NOM = 'memoria-' + SW_VERSION;

function enAnglais(lang){
  if(lang === 'en') return true;
  if(lang === 'fr') return false;
  try{ return !/^fr/i.test(String((self.navigator && self.navigator.language) || 'fr')); }catch(e){ return false; }
}

/* v283 : précache du shell à l'installation. Avant, install ne mettait rien en cache et activate supprimait
   l'ancien cache : mise à jour en ligne, fermeture, mode avion = app inaccessible hors ligne. Chaque fichier
   est tenté séparément (un échec ne bloque pas l'installation) ; activate ne purge les anciens caches que si
   le nouveau contient bien index.html, sinon l'ancien shell reste utilisable hors ligne. */
const SHELL_PRECACHE = ['./index.html', './manifest.json', './icon-192x192-any.png', './icon-512x512-any.png', './icon-512x512-maskable.png', './icon-monochrome-512x512.png'];
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NOM)
      .then((c) => Promise.all(SHELL_PRECACHE.map((u) => c.add(u).catch(() => {}))))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    let shellPret = false;
    try{ const c = await caches.open(CACHE_NOM); shellPret = !!(await c.match('./index.html')); }catch(e){}
    if(shellPret){
      const noms = await caches.keys();
      await Promise.all(noms.filter((n) => n !== CACHE_NOM && n !== 'memoria-etat').map((n) => caches.delete(n)));
    }
    await self.clients.claim();
    if(self.registration.navigationPreload){ try{ await self.registration.navigationPreload.enable(); }catch(e){} }
  })());
});

/* Réseau d'abord (toujours la dernière version déployée), et on garde une copie
   des fichiers du site pour le mode hors ligne. Avant, le cache n'était jamais
   rempli : hors connexion, l'app ne s'ouvrait pas du tout, sans aucune erreur
   visible. Ne touche pas aux requêtes vers d'autres domaines (Gemini, synchro).
   v419 : DÉLAI. Avant, « réseau d'abord » attendait le réseau SANS limite : avec une mauvaise connexion (page de 1,7 Mo qui arrive au compte-gouttes),
   le faux splash restait figé à l'écran pendant des minutes, voire des heures, alors qu'une copie de l'app était déjà sur l'appareil. Maintenant :
   si une copie existe et que le réseau n'a pas fini d'envoyer le fichier en DELAI_RESEAU_MS, on ouvre la copie tout de suite ; le téléchargement continue
   en arrière-plan et met la copie à jour pour la prochaine ouverture. Sans copie (toute première ouverture), on attend le réseau comme avant. */
const DELAI_RESEAU_MS = 4000;
/* v244 : pour l'OUVERTURE de l'app (page principale), 4 s c'était trop long : tant que le service worker ne répond pas, c'est le splash NATIF d'Android
   (ou celui de Chrome sur PC) qui reste à l'écran, avant même que notre faux splash puisse s'afficher. Avec une copie sur l'appareil, on l'ouvre après 0,7 s ;
   la nouvelle version se télécharge en arrière-plan et s'ouvre à la prochaine ouverture. */
const DELAI_OUVERTURE_MS = 700;

async function chercherReseau(req, preload){
  let res = null;
  if(req.mode === 'navigate' && preload){ try{ res = await preload; }catch(e){ res = null; } }
  if(!res) res = await fetch(req);
  if(!res || res.status !== 200 || res.redirected || res.type !== 'basic') return res;
  /* le corps est lu en entier ICI : un réseau qui répond vite mais envoie lentement compte aussi comme « lent » */
  const corps = await res.blob();
  const entetes = new Headers(res.headers);
  entetes.delete('content-encoding'); entetes.delete('content-length');
  try{ const c = await caches.open(CACHE_NOM); await c.put(req, new Response(corps, { status: 200, statusText: res.statusText, headers: entetes })); }catch(e){}
  return new Response(corps, { status: 200, statusText: res.statusText, headers: entetes });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if(req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  /* v69 : pour l'ouverture de la page, la demande réseau est déjà partie (navigation preload) pendant que ce service worker démarrait. */
  const reseau = chercherReseau(req, event.preloadResponse);
  event.waitUntil(reseau.catch(() => {}));   /* le téléchargement finit de mettre la copie à jour même si on a déjà répondu avec l'ancienne */
  event.respondWith((async () => {
    let local = null;
    try{ local = (await caches.match(req)) || (req.mode === 'navigate' ? await caches.match('./index.html') : null); }catch(e){ local = null; }
    try{
      if(!local) return await reseau;
      const rep = await Promise.race([reseau, new Promise((ok) => setTimeout(() => ok(null), req.mode === 'navigate' ? DELAI_OUVERTURE_MS : DELAI_RESEAU_MS))]);
      return rep && rep.status < 400 ? rep : local;
    }catch(e){
      return local || Response.error();
    }
  })());
});

/* Le client envoie le nombre de cartes dues + l'heure de rappel voulue ;
   on affiche la notification tout de suite si on est appelés au bon
   moment (voir périodicité côté client dans registerServiceWorker). */
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if(data.type === 'SHOW_REMINDER'){
    const count = data.count || 0;
    if(count <= 0) return;
    self.registration.showNotification('Memoria', {
      body: enAnglais(data.lang)
        ? (count === 1 ? '1 card to review today.' : `${count} cards to review today.`)
        : (count === 1
          ? '1 carte à réviser aujourd\'hui.'
          : `${count} cartes à réviser aujourd'hui.`),
      icon: './icon-192x192-any.png',
      badge: './icon-192x192-any.png',
      tag: 'revision-rappel',
      renotify: true
    });
  }
  if(data.type === 'SHOW_REMINDER_RELANCE'){
    const count = data.count || 0;
    if(count <= 0) return;
    self.registration.showNotification('Memoria', {
      body: enAnglais(data.lang)
        ? (count === 1 ? 'Still 1 card waiting today.' : `Still ${count} cards waiting today.`)
        : (count === 1
          ? 'Toujours 1 carte en attente aujourd\'hui.'
          : `Toujours ${count} cartes en attente aujourd'hui.`),
      icon: './icon-192x192-any.png',
      badge: './icon-192x192-any.png',
      tag: 'revision-rappel',
      renotify: true
    });
  }
});

/* Périodic Background Sync : si le navigateur le permet (Chrome Android,
   sous condition que l'app soit installée et utilisée régulièrement),
   on peut vérifier périodiquement en arrière-plan sans que l'app soit
   ouverte. Ce n'est pas garanti sur tous les appareils. */
self.addEventListener('periodicsync', (event) => {
  if(event.tag === 'revision-check'){
    event.waitUntil(checkAndNotify());
  }
});

async function checkAndNotify(){
  try{
    const clientsList = await self.clients.matchAll({ type: 'window' });
    if(clientsList.length > 0){
      // Une fenêtre est ouverte : on la laisse gérer elle-même via message.
      return;
    }
    // Pas de fenêtre ouverte : on ne peut pas recalculer le nombre de
    // cartes dues sans accès aux données de l'app (stockées en
    // localStorage, inaccessible depuis le service worker). On affiche
    // donc un rappel générique, mais seulement si l'app a dit que les
    // rappels sont actifs, que l'heure est atteinte et qu'il restait des
    // cartes au dernier état connu d'aujourd'hui (v283 : après une
    // désactivation, l'état dit actif:false et ce rappel se tait).
    const etat = await lireCacheEtat('/etat-rappel');
    if(etat){
      if(etat.actif === false) return;
      if(etat.jour === jourLocalSw() && !(etat.count > 0)) return;
      if(typeof etat.heure === 'string' && /^\d{2}:\d{2}$/.test(etat.heure)){
        const d = new Date(), mins = d.getHours() * 60 + d.getMinutes();
        const seuil = Number(etat.heure.slice(0, 2)) * 60 + Number(etat.heure.slice(3, 5));
        if(mins < seuil) return;
      }
    }
    await self.registration.showNotification('Memoria', {
      body: enAnglais() ? 'Remember to review your cards today!' : 'Pense à réviser tes cartes aujourd\'hui !',
      icon: './icon-192x192-any.png',
      badge: './icon-192x192-any.png',
      tag: 'revision-rappel',
      renotify: true
    });
  }catch(e){}
}


/* v309 : Web Push. Le Worker réveille ce service worker à l'heure du rappel (puis pour la relance), même app fermée. L'envoi n'a pas de
   contenu : le texte est écrit ici, avec le nombre de cartes que l'app a mis de côté dans le cache « memoria-etat » (/etat-rappel).
   Une notification est TOUJOURS affichée (obligatoire, surtout sur iPhone). 1er envoi du jour = rappel ; 2e = relance. */
async function lireCacheEtat(chemin){
  try{
    const c = await caches.open('memoria-etat');
    const r = await c.match(chemin);
    return r ? await r.json() : null;
  }catch(e){ return null; }
}
async function ecrireCacheEtat(chemin, obj){
  try{
    const c = await caches.open('memoria-etat');
    await c.put(chemin, new Response(JSON.stringify(obj), { headers: { 'Content-Type': 'application/json' } }));
  }catch(e){}
}
function jourLocalSw(){
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
async function afficherPush(){
  const etat = await lireCacheEtat('/etat-rappel');
  const en = enAnglais(etat && etat.lang);
  const jour = jourLocalSw();
  const base = { icon: './icon-192x192-any.png', badge: './icon-192x192-any.png' };
  if(etat && etat.test && Date.now() - etat.test < 3 * 60 * 1000){
    let etatApp = 'fermee';
    try{
      const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if(fenetres.some((c) => c.visibilityState === 'visible')) etatApp = 'ouverte';
      else if(fenetres.length) etatApp = 'arriere';
    }catch(e){}
    const corpsTest = {
      fermee: en ? 'Test OK: the app was closed, reminders will reach you too.' : 'Test réussi : l\'app était fermée, les rappels t\'arriveront aussi.',
      arriere: en ? 'Test received, but the app was still running in the background. Remove it from recent apps and test again.' : 'Test reçu, mais l\'app tournait encore en arrière-plan. Retire-la des applis récentes et refais le test.',
      ouverte: en ? 'Test received, but the app was still open. Close it and test again.' : 'Test reçu, mais l\'app était encore ouverte. Ferme-la et refais le test.'
    }[etatApp];
    await self.registration.showNotification('Memoria', Object.assign({ body: corpsTest, tag: 'revision-test', renotify: true }, base));
    return;
  }
  if(etat && etat.actif === false) return;   /* v283 : rappels désactivés sur cet appareil (même hors ligne) : le serveur peut encore envoyer une fois, on n'affiche rien */
  const rangBrut = await lireCacheEtat('/push-jour');
  const rang = (rangBrut && rangBrut.jour === jour ? rangBrut.n : 0) + 1;
  await ecrireCacheEtat('/push-jour', { jour, n: rang });
  const n = (etat && etat.jour === jour) ? (etat.count || 0) : 0; // nombre connu seulement s'il date d'aujourd'hui
  let corps;
  if(rang >= 2){
    corps = n > 0
      ? (en ? (n === 1 ? 'Still 1 card waiting today.' : 'Still ' + n + ' cards waiting today.')
            : (n === 1 ? 'Toujours 1 carte en attente aujourd\'hui.' : 'Toujours ' + n + ' cartes en attente aujourd\'hui.'))
      : (en ? 'You still have cards to review today.' : 'Il te reste des cartes à réviser aujourd\'hui.');
  }else{
    corps = n > 0
      ? (en ? (n === 1 ? '1 card to review today.' : n + ' cards to review today.')
            : (n === 1 ? '1 carte à réviser aujourd\'hui.' : n + ' cartes à réviser aujourd\'hui.'))
      : (en ? 'Remember to review your cards today!' : 'Pense à réviser tes cartes aujourd\'hui !');
  }
  /* Même tag que les rappels locaux : une notification déjà affichée est remplacée (pas de pile). Pas de nouvelle vibration pour un 1er
     envoi qui remplace une notification encore là ; la relance vibre toujours. */
  let existe = false;
  try{ existe = (await self.registration.getNotifications({ tag: 'revision-rappel' })).length > 0; }catch(e){}
  await self.registration.showNotification('Memoria', Object.assign({ body: corps, tag: 'revision-rappel', renotify: !(rang < 2 && existe) }, base));
}
self.addEventListener('push', (event) => {
  event.waitUntil(afficherPush().catch(() => self.registration.showNotification('Memoria', {
    body: enAnglais() ? 'Remember to review your cards today!' : 'Pense à réviser tes cartes aujourd\'hui !',
    icon: './icon-192x192-any.png', badge: './icon-192x192-any.png', tag: 'revision-rappel'
  })));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clientsList) => {
      for(const client of clientsList){
        if('focus' in client) return client.focus();
      }
      if(self.clients.openWindow) return self.clients.openWindow('./');
    })
  );
});
