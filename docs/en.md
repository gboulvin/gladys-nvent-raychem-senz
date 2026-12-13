# nVent RAYCHEM SENZ

nVent RAYCHEM SENZ thermostats: temperature, setpoint and mode, read from the SENZ cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **nVent RAYCHEM SENZ** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

The integration talks to the SENZ cloud (internet required, no local access). Like the Home Assistant integration, it needs an application of the nVent developer portal:

1. Create an application and note its **client id** and **client secret**.
2. Authorize it once with your SENZ account and keep the **refresh token**.
3. Fill in the three values in the **Configuration** tab, optionally the refresh interval (60 s to 1 h, 5 min by default), then save and use **Test the connection**.

See the [Home Assistant guide](https://www.home-assistant.io/integrations/senz/) for the procedure. The service is not limited to some countries.

## Usage

Each thermostat of your account becomes a device with three read-only values: **temperature**, **setpoint** (°C) and **mode** (1 = Auto, 2 = Manual, other codes are shown as-is). Add them to your dashboards and scenes. Changing the setpoint or mode from Gladys is not supported.

## Scenes and dashboards

- **Triggers**: _Mode changed_ (variables: name, mode, previous mode, temperature, setpoint), _Thermostat offline_ and _Thermostat back online_. They fire when a change is seen between two reads, not on the very first read.
- **Action**: _Refresh the thermostats_ reads the cloud now (outputs: number of thermostats and of offline ones).
- **Widget**: _SENZ thermostats_ shows the live temperature, the setpoint, the mode and the connection of each thermostat, with a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-nvent-raychem-senz/issues).
