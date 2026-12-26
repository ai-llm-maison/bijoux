# La Caverne de Micka — bijoux en acier inoxydable (boutique en ligne — démonstration)

Site e-commerce vitrine d'une boutique de bijoux en acier inoxydable 316L : catalogue, panier,
comptes clients, espace administrateur et **module de paiement simulé** (carte bancaire / PayPal).

**Site en ligne :** https://ai-llm-maison.github.io/bijoux/

> ⚠️ **Démonstration** : aucun paiement réel n'est encaissé, aucune donnée bancaire n'est transmise.
> Les comptes, commandes, panier et le catalogue modifié sont enregistrés **dans le navigateur**
> (localStorage) : ils ne sont pas partagés entre appareils ni entre visiteurs.

## Ce que le site sait faire

- **Boutique** : accueil éditorial (nuit d'ardoise, acier poli, ivoire), collection filtrable
  (catégories, recherche, tri prix), fiche produit, panier (livraison 4,90 €, offerte dès 59 €),
  commande avec adresse de livraison.
- **Catalogue** : 10 pièces en acier inoxydable 316L — bagues (Roc, Faille, Éclat de Caverne),
  colliers (Veine, Stalactite), boucles (Écho, Goutte Froide), bracelets (Grille, Chaînon),
  parure (Duo).
- **Comptes clients** : inscription, connexion, mot de passe changé depuis « Mon compte »,
  historique des commandes et leur statut. Mots de passe stockés hachés (SHA-256 + sel) côté navigateur.
- **Administration** (`#/admin`, réservé au rôle administrateur) :
  - **Bijoux** : ajouter, modifier, supprimer, réordonner les pièces ; badges, stock, mise en avant ;
  - **Commandes** : liste, détail, changement de statut (payée → en préparation → expédiée → livrée / annulée) ;
  - **Client·es** : liste des comptes inscrits ;
  - **Réglages** : indicateurs (CA, panier moyen…), export / import JSON du catalogue, réinitialisation.
- **Paiement (démonstration)** :
  - **Carte bancaire** : formulaire avec validation Luhn, date MM/AA, CVC — carte de test `4242 4242 4242 4242` ;
  - **PayPal** : parcours simulé.
  - Le tout est branché sur la création de commande dans le navigateur.

## Compte administrateur par défaut

| | |
|---|---|
| Adresse | `admin@caverne-micka.fr` |
| Mot de passe | `Caverne-Micka-2026` |

À changer depuis **Compte → Changer mon mot de passe** (démonstration : le mot de passe est le
compte admin par défaut d'un site de démo public, ne réutilisez pas un mot de passe réel).

## Lancer en local

```bash
python3 tools/serve.py 8107      # puis http://127.0.0.1:8107/  (serveur multi-tâches)
```

Tests fonctionnels automatisés (Chrome headless + CDP, 29 vérifications) :

```bash
python3 tools/test_e2e.py
```

## Structure

```
index.html          page unique (routeur par ancre : #/collection, #/piece/<slug>, #/compte, #/admin…)
css/app.css         feuille de style (palette ardoise / acier / ivoire, responsive)
js/catalog.js       catalogue de démonstration (10 pièces en acier inoxydable, 5 catégories)
js/app.js           application : routes, comptes, panier, commandes, admin, paiement simulé
images/*.jpg        visuels produits générés (JuggernautXL / Stable Diffusion XL, locaux)
tools/              scripts de génération d'images, serveur local, test E2E et déploiement (hors site publié)
```

## Passer en production (vraie boutique)

1. **Comptes et données partagées** : brancher un back-end (Supabase ou Firebase conviennent ;
   tables `profiles`, `products`, `orders`, règles d'accès « admin » pour la gestion du catalogue).
2. **Paiement réel** : Stripe (Payment Links ou Checkout + webhook) pour la carte bancaire,
   PayPal Business pour PayPal ; ne jamais mettre de clé secrète dans le navigateur.
3. **E-mails** transactionnels (confirmation de commande, expédition), factures.
4. **Juridique** : CGV, mentions légales, médiateur de la consommation, politique de confidentialité,
   déclaration de statut professionnel sur les plateformes le cas échéant.

## Licence / crédits

Contenu (textes, photos, code) : La Caverne de Micka — démonstration, éditée par Aillm Maison (EI).
Visuels produits générés localement, sans banque d'images.
