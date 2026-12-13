# nVent RAYCHEM SENZ

nVent RAYCHEM SENZ Thermostate: Temperatur, Sollwert und Modus, gelesen aus der SENZ-Cloud.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **nVent RAYCHEM SENZ** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Die Integration nutzt die SENZ-Cloud (Internet erforderlich, kein lokaler Zugriff). Wie die Home-Assistant-Integration braucht sie eine Anwendung des nVent-Entwicklerportals:

1. Erstellen Sie eine Anwendung und notieren Sie **Client-ID** und **Client-Secret**.
2. Autorisieren Sie sie einmal mit Ihrem SENZ-Konto und bewahren Sie den **Refresh-Token** auf.
3. Tragen Sie die drei Werte im Tab **Konfiguration** ein, optional das Aktualisierungsintervall (60 s bis 1 h, standardmäßig 5 min), speichern Sie und nutzen Sie **Verbindung testen**.

Das Verfahren steht in der [Home-Assistant-Anleitung](https://www.home-assistant.io/integrations/senz/). Der Dienst ist nicht auf bestimmte Länder beschränkt.

## Verwendung

Jedes Thermostat Ihres Kontos wird zu einem Gerät mit drei schreibgeschützten Werten: **Temperatur**, **Sollwert** (°C) und **Modus** (1 = Auto, 2 = Manuell, andere Codes werden unverändert angezeigt). Fügen Sie sie Dashboards und Szenen hinzu. Sollwert oder Modus von Gladys aus zu ändern wird nicht unterstützt.

## Szenen und Dashboards

- **Auslöser**: _Modus geändert_ (Variablen: Name, Modus, voriger Modus, Temperatur, Sollwert), _Thermostat offline_ und _Thermostat wieder online_. Sie werden ausgelöst, wenn zwischen zwei Lesungen eine Änderung auffällt, nicht bei der allerersten Lesung.
- **Aktion**: _Thermostate aktualisieren_ liest die Cloud sofort (Ausgaben: Anzahl der Thermostate und der Offline-Thermostate).
- **Widget**: _SENZ-Thermostate_ zeigt live Temperatur, Sollwert, Modus und Verbindung jedes Thermostats, mit einer Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-nvent-raychem-senz/issues).
