# PRD — Alert'i

**Product Requirements Document**
Système intelligent d'alerte précoce aux inondations — Bamako, Mali

| | |
|---|---|
| **Produit** | Alert'i (app v2.0.0+12) |
| **Version du document** | 1.0 |
| **Date** | 12 août 2026 |
| **Statut** | Draft — à valider |
| **Auteur** | Équipe Alert'i |
| **Documents liés** | `CAHIER_DES_CHARGES.md` (cadrage), rapport `/code-review` (qualité) |

> Ce PRD traduit le cahier des charges en **exigences produit actionnables** : specs de fonctionnalités, critères d'acceptation, exigences non-fonctionnelles, priorisation et backlog qualité. Il ne redéveloppe pas le contexte projet (voir `CAHIER_DES_CHARGES.md`).

---

## 1. Résumé exécutif

Alert'i prévient les habitants des quartiers inondables de Bamako **avant** la montée des eaux, en combinant trois signaux : **capteurs IoT temps réel**, **prédiction IA locale (LSTM + CNN)**, et **canal d'alerte adapté** (push FCM + SMS). L'écosystème est **déjà partiellement en production** (Railway, Vercel, AWS) et couvre 6 grandes fonctionnalités MVP + 5 bonus.

**Backend de référence : `new_back_alerti`** (Node.js/Express, déployé sur Vercel). Le backend Java `Back_end-Alert-I` est désormais **legacy** : la migration progressive prévue au cahier des charges est devenue le chemin principal. Le moteur IA Python (`alerti`) et la couche notifications (`flood-alert-lambda`) restent en place.

**Objectif de ce cycle** : fiabiliser le MVP de bout en bout (chaîne capteur → notification < 2 min) sur le backend Node, corriger la dette technique bloquante (sécurité), et finaliser la bascule des endpoints depuis le Java.

---

## 2. Utilisateurs & valeur

| Persona | Besoin clé | Métrique de succès |
|---|---|---|
| **Awa** — habitante quartier inondable | Être prévenue tôt, simplement, même sans data | Alerte reçue < 2 min ; taux d'ouverture push |
| **Modibo** — jeune citoyen engagé | Signaler (SOS), consulter la carte, apprendre | % SOS traités ; usage quiz/récompenses |
| **Agent de prévention** (secondaire) | Vue d'ensemble des niveaux de risque par quartier | Couverture ≥ 10 quartiers |

**Proposition de valeur unique** : seule solution combinant détection terrain temps réel + IA locale Bamako + canal push/SMS + participation citoyenne.

---

## 3. Périmètre & priorisation (MoSCoW)

### Must have (MVP — bloquant pour la démo jury)
- **F1 — Détection capteurs temps réel** (MQTT ESP32 → niveau NORMAL/ATTENTION/DANGER)
- **F2 — Alertes & notifications** (Push FCM + SMS Pinpoint, anti-spam)
- **F3 — Prédiction IA par quartier** (LSTM+CNN, niveaux low/medium/high/critical)
- **F4 — Carte interactive** (OSM, capteurs 3 états, météo, bouton « Vérifier avec l'IA »)
- **F5 — Authentification & profil** (téléphone + mot de passe, choix quartier)
- **F6 — SOS participatif** (géolocalisé, type/priorité/photo, anonyme ou authentifié)

### Should have (fort impact, non bloquant)
- **B3 — Conseils** (avant / pendant / après inondation)
- **B4 — Onboarding & tutoriel** (4 slides + 10 étapes guidées)
- Correction de la **dette technique bloquante** (voir §7)

### Could have (bonus si temps disponible)
- **B1 — Gamification** (points, récompenses, leaderboard)
- **B2 — Quiz éducatifs** (chronométrés, 15 s/question)
- **B5 — Prédiction « live »** (reconstruction fenêtre météo 30 j)

### Won't have (hors scope explicite ce cycle)
- Chat d'urgence temps réel · i18n Bambara · multi-villes · déploiement matériel massif · monétisation · SMS Twilio côté Java

---

## 4. Spécifications fonctionnelles détaillées

### F1 — Détection capteurs temps réel
**Description** : ingestion des mesures ESP32 (niveau d'eau, pluviométrie, température, vent, GPS) via MQTT (`esp32/data/#`), persistance Supabase (`sensors`, `history`), calcul du niveau de risque par seuils.

**Critères d'acceptation**
- [ ] Une mesure MQTT valide est persistée dans Supabase en < 5 s.
- [ ] Le niveau est calculé selon des seuils **centralisés et cohérents** entre capteurs et pluviométrie (⚠️ voir Q3 §7 : ATTENTION démarre à 0.6 côté capteurs mais 0.7 côté pluviométrie).
- [ ] Une vérification périodique détecte les capteurs inactifs.

### F2 — Alertes & notifications
**Description** : émission d'alertes lors d'un changement de niveau ou d'un niveau DANGER, via Push FCM (Vercel) et SMS (Pinpoint, +223).

**Critères d'acceptation**
- [ ] Latence événement capteur → réception notification **< 2 min**.
- [ ] Anti-spam : **aucune** notification dupliquée pour un même niveau inchangé.
- [ ] Un utilisateur reçoit uniquement les alertes de son quartier.
- [ ] Repli SMS fonctionnel si l'appareil n'a pas de data.

### F3 — Prédiction IA par quartier
**Description** : moteur Python/Flask, LSTM (60 %) + CNN (40 %) fusionnés, prédiction à 7 jours par commune/quartier de Bamako.

**Critères d'acceptation**
- [ ] Le backend Node relaie la prédiction via `aiProxyController` vers le moteur Python (`POST /api/predict`, `/api/bamako/predict`, `/api/mali/neighborhood/*/predict`) et renvoie un niveau parmi low/medium/high/critical.
- [ ] Seuils IA respectés : critical ≥ 0.8, high ≥ 0.6, medium ≥ 0.4, low ≥ 0.2.
- [ ] Mode `predict_live` avec **repli** automatique sur séquences `.npy` si la donnée météo live manque.
- [ ] Le proxy renvoie **502** clair si le service Python est injoignable (comportement déjà en place).

### F4 — Carte interactive
**Critères d'acceptation**
- [ ] Carte OpenStreetMap affichant les capteurs en 3 états (vert/orange/rouge).
- [ ] Overlay cours d'eau (GeoJSON) + météo (pluie 24 h, T°, AQI).
- [ ] Bouton « Vérifier avec l'IA » déclenchant F3 pour le quartier sélectionné.

### F5 — Authentification & profil
**Critères d'acceptation**
- [ ] Inscription/connexion par téléphone + mot de passe (mots de passe hachés, jamais en clair).
- [ ] JWT mobile valide **1 an** (OK côté Node : `expiresIn: '365d'`). ⚠️ `JWT_SECRET` **doit** être défini en env — sinon secret de repli codé en dur (voir Q2 §7).
- [ ] Choix du quartier + gestion des préférences de notification.
- [ ] Réinitialisation de mot de passe fonctionnelle.

### F6 — SOS participatif
**Critères d'acceptation**
- [ ] Signalement avec type d'urgence, priorité, GPS, photo, mode anonyme ou authentifié.
- [ ] Validation d'entrée : latitude/longitude manquantes → **400** clair, jamais 500 (⚠️ voir Q4 §7 : le SOS anonyme renvoie actuellement 500).
- [ ] Les endpoints de lecture/modification (`GET /signaux`, `PATCH /signal/:id/statut`) sont **authentifiés** (⚠️ voir Q1 §7 : actuellement publics → fuite de données personnelles).
- [ ] Liste et filtres des signalements.
- [ ] Notification des SOS pertinents.

---

## 5. Exigences non-fonctionnelles

| Domaine | Exigence |
|---|---|
| **Performance** | Alerte de bout en bout < 2 min ; réponse API < 1 s (p95) ; cache météo 15 min. |
| **Disponibilité** | ≥ 99 % sur services critiques (health check horaire déjà en place). |
| **Sécurité** | Endpoints d'action authentifiés ; secrets hors code (env/secret manager) ; JWT correct ; hachage mots de passe. |
| **Résilience** | Repli SMS (data absente), repli `.npy` (IA), reconstruction d'état au démarrage. |
| **Accessibilité** | App légère (smartphones entrée de gamme), libellés clairs en français. |
| **Confidentialité** | Minimisation des données (GPS, téléphone, photos SOS) ; SOS anonyme possible ; consentement. |
| **Observabilité** | Logs structurés, monitoring uptime, métriques de latence d'alerte. |

---

## 6. Contraintes techniques & architecture

- **Backend cible** : `new_back_alerti` (Node.js/Express, ~2210 LOC, déployé sur Vercel). Architecture MVC : `routes → controllers → services → Supabase`. Proxy IA vers le moteur Python (`aiProxyController`). Notifications via passerelle FCM (`FCM_GATEWAY_URL`).
- **Écosystème** : Node (cœur, `new_back_alerti`) + Python (IA, `alerti`) + Node serverless (notifications, `flood-alert-lambda`) + Flutter (mobile) + Java (`Back_end-Alert-I`, **legacy** en cours de retrait).
- **État de la migration** : routes santé/migration, alertes, SOS, capteurs, quiz, météo, notifications et proxy IA déjà portés. **Restant** : couche d'authentification (aucun middleware auth actuellement — voir Q1), harmonisation des seuils (Q3), bascule complète du trafic Flutter.
- Dépendances tierces : Supabase, OpenWeatherMap (API 2.5 côté Node), Firebase/FCM, AWS Pinpoint, Vercel.
- Point de vigilance : **harmoniser les seuils** entre chemins de code (capteurs vs pluviométrie — voir Q3).

---

## 7. Backlog qualité — dette technique (backend Node `new_back_alerti`)

Anomalies **vérifiées** sur le backend cible Node, classées par sévérité. Elles conditionnent la fiabilité et la sécurité du MVP.

| # | Sévérité | Statut | Fichier | Problème | Impact produit |
|---|---|---|---|---|---|
| Q1 | 🔴 Critique | ✅ **Corrigé** | `src/middlewares/authenticate.js` (nouveau) + `routes/*` | **Aucune couche d'authentification** auparavant. Ajout d'un middleware JWT `authenticate` appliqué à : notifications (toutes), SOS (création authentifiée, lectures/modif de données perso), `sensors/adddispo`. Restent publics : SOS anonyme, listes de référence, lecture carte capteurs | Spam push + fuite des données SOS **bloqués** |
| Q2 | 🔴 Critique | ✅ **Corrigé** | `src/services/jwtService.js` | Secret JWT de repli **codé en dur** supprimé ; `getSecret()` **échoue** désormais si `JWT_SECRET` absent | Impossible de forger un token avec un secret public connu |
| Q3 | 🟠 Majeur | ⏳ À faire | `src/services/alertService.js:15` vs `src/services/weatherService.js:208-211` | **Incohérence des seuils** : ATTENTION démarre à ratio ≥ 0.6 (capteurs) mais ≥ 0.7 (pluviométrie) | Un même événement classé différemment selon l'endpoint |
| Q4 | 🟡 Mineur | ⏳ À faire | `src/controllers/sosController.js:55-60` | SOS anonyme : le `catch` force `status(500)` en ignorant `error.status` (400) de `validateSignalement` | Lat/long manquants → HTTP 500 au lieu d'un 400 de validation clair |
| Q5 | 🟡 Mineur | ⏳ À faire | `src/config/env.js:corsOrigin` | CORS `*` par défaut si `CORS_ORIGIN` non défini | Origine large en production si mal configuré |

**Priorité de correction** : ~~Q1–Q2 (sécurité bloquante)~~ ✅ faits → Q3 (cohérence des alertes) → Q4–Q5 (robustesse/hygiène).

> ⚠️ **Action de config requise** : `JWT_SECRET` doit être défini dans les variables d'environnement (Vercel + `.env` local), sinon la génération/vérification de token échouera désormais volontairement (plus de secret de repli). L'app Flutter doit envoyer `Authorization: Bearer <token>` sur les endpoints nouvellement protégés.

> **✅ Corrigé par la migration Node** : les bugs critiques du legacy Java sont absents ici — expiration JWT `365d` correcte (plus d'overflow), parsing pluie robuste (nombre *et* objet), seuil DANGER correct à ratio ≥ 0.85. La migration a donc un bénéfice qualité concret.
>
> *Le rapport `/code-review` initial portait sur le backend Java `Back_end-Alert-I`, désormais **legacy**. Ces 8 findings ne s'appliquent plus au backend actif ; ils restent pertinents uniquement si le Java reste temporairement en service pendant la bascule.*

---

## 8. Métriques de succès

| # | Indicateur | Cible |
|---|---|---|
| C1 | Couverture quartiers avec prédiction IA active | ≥ 10 |
| C2 | Latence alerte (seuil → réception) | < 2 min |
| C3 | Uptime services critiques | ≥ 99 % |
| C4 | Chaîne bout en bout + anti-spam validé | 0 alerte dupliquée / niveau |
| C5 | Satisfaction tests utilisateurs | ≥ 70 % ; ≥ 50 % ayant consulté ≥ 1 prédiction/conseil |

---

## 9. Plan de release (aligné sur les 10 semaines)

| Phase | Contenu | Livrable |
|---|---|---|
| **R0 — Sécurité backend Node** | ✅ Q1 (middleware d'auth JWT sur routes sensibles) + Q2 (secret de repli retiré, `JWT_SECRET` exigé) — **faits** ; reste : définir `JWT_SECRET` en env + envoi du Bearer côté Flutter | Backend Node sécurisé |
| **R1 — Cohérence alertes** | Corriger Q3 (harmoniser les seuils capteurs/pluviométrie), centraliser leur définition | Moteur d'alerte cohérent |
| **R2 — Chaîne bout en bout** | Notifications < 2 min, anti-spam validé sur Node | Démo alerte complète |
| **R3 — Parcours app** | Carte + prédiction + SOS + profil (bascule Flutter vers Node) | Parcours principal démo |
| **R4 — Engagement** | Conseils, onboarding, (quiz/récompenses si temps) | Boucle d'engagement |
| **R5 — Livraison** | Robustesse (Q4–Q5), retrait complet du Java, docs, pitch deck | Version candidate + jury |

---

## 10. Risques principaux

| Risque | Mitigation |
|---|---|
| Endpoints Node non authentifiés | Ajouter une couche d'auth JWT (middleware) avant la bascule complète (lié à Q1) |
| Secret JWT de repli codé en dur | Exiger `JWT_SECRET` en env, échouer au démarrage si absent (lié à Q2) |
| Incohérence des seuils | Centraliser les seuils + tests de non-régression (lié à Q3) |
| Bascule Java → Node incomplète | Migration endpoint par endpoint, smoke tests (`scripts/cutover-smoke.js`), retrait progressif du Java |
| Connectivité faible utilisateur | Canal SMS de secours, app légère, cache local |
| Fausses alertes / alertes manquées | Anti-spam, fusion capteurs + IA, transparence sur l'incertitude |

---

## 11. Questions ouvertes

- [ ] Noms de l'équipe et référents par dépôt (voir cahier des charges §12).
- [ ] Budget alloué (hébergement, SMS Pinpoint, quotas API).
- [ ] Statistiques locales inondations Bamako (sources officielles à documenter).
- [ ] Priorité réelle des bonus (quiz/gamification) vs stabilisation.

---

*PRD Alert'i — v1.0 — 12 août 2026*
