# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- A SENZ server that never answers no longer blocks the integration for up to five minutes: every request now gives up after 15 seconds.

## [1.1.0] - 2026-12-13

### Added

- First version of the nVent RAYCHEM SENZ integration: thermostats read from the SENZ cloud (OAuth2 refresh token), with temperature, setpoint and mode (read-only).
- Scene triggers _Mode changed_, _Thermostat offline_ and _Thermostat back online_, the scene action _Refresh the thermostats_ and the _SENZ thermostats_ dashboard widget.
- "Test the connection" button, documentation and manifest texts in English, French, German and Spanish, and a cover image.

### Removed

- The template demo devices (weather station, plug, light, switch, motion sensor, camera), the Open-Meteo example and their scenes, widget and tests.

[Unreleased]: https://github.com/gboulvin/gladys-nvent-raychem-senz/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-nvent-raychem-senz/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-nvent-raychem-senz/releases/tag/v1.1.0
