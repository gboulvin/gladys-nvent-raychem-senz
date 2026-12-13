# nVent RAYCHEM SENZ

Thermostats nVent RAYCHEM SENZ : température, consigne et mode, lus depuis le cloud SENZ.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **nVent RAYCHEM SENZ** et cliquez sur **Installer**.
3. Attendez que le conteneur démarre : l'intégration apparaît dans la liste.

## Configuration

L'intégration passe par le cloud SENZ (internet requis, pas d'accès local). Comme l'intégration Home Assistant, elle demande une application du portail développeur nVent :

1. Créez une application et notez son **client id** et son **client secret**.
2. Autorisez-la une fois avec votre compte SENZ et conservez le **refresh token**.
3. Saisissez les trois valeurs dans l'onglet **Configuration**, éventuellement l'intervalle de rafraîchissement (60 s à 1 h, 5 min par défaut), enregistrez puis utilisez **Tester la connexion**.

La procédure est décrite dans le [guide Home Assistant](https://www.home-assistant.io/integrations/senz/). Le service n'est pas limité à certains pays.

## Utilisation

Chaque thermostat de votre compte devient un appareil avec trois valeurs en lecture seule : **température**, **consigne** (°C) et **mode** (1 = Auto, 2 = Manuel, les autres codes sont affichés tels quels). Ajoutez-les à vos tableaux de bord et à vos scènes. Modifier la consigne ou le mode depuis Gladys n'est pas pris en charge.

## Scènes et tableaux de bord

- **Déclencheurs** : _Mode modifié_ (variables : nom, mode, ancien mode, température, consigne), _Thermostat hors ligne_ et _Thermostat de nouveau en ligne_. Ils partent quand un changement est vu entre deux lectures, pas à la toute première lecture.
- **Action** : _Actualiser les thermostats_ lit le cloud tout de suite (sorties : nombre de thermostats et de thermostats hors ligne).
- **Widget** : _Thermostats SENZ_ affiche en direct la température, la consigne, le mode et la connexion de chaque thermostat, avec un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-nvent-raychem-senz/issues).
