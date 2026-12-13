# nVent RAYCHEM SENZ

Termostatos nVent RAYCHEM SENZ: temperatura, consigna y modo, leídos desde la nube SENZ.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **nVent RAYCHEM SENZ** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

La integración usa la nube SENZ (requiere internet, sin acceso local). Como la integración de Home Assistant, necesita una aplicación del portal de desarrolladores de nVent:

1. Cree una aplicación y anote su **client id** y su **client secret**.
2. Autorícela una vez con su cuenta SENZ y conserve el **refresh token**.
3. Introduzca los tres valores en la pestaña **Configuración**, opcionalmente el intervalo de actualización (de 60 s a 1 h, 5 min por defecto), guarde y use **Probar la conexión**.

El procedimiento se describe en la [guía de Home Assistant](https://www.home-assistant.io/integrations/senz/). El servicio no está limitado a ciertos países.

## Uso

Cada termostato de su cuenta se convierte en un dispositivo con tres valores de solo lectura: **temperatura**, **consigna** (°C) y **modo** (1 = Auto, 2 = Manual, los demás códigos se muestran tal cual). Añádalos a sus paneles y escenas. Cambiar la consigna o el modo desde Gladys no es compatible.

## Escenas y paneles

- **Disparadores**: _Modo modificado_ (variables: nombre, modo, modo anterior, temperatura, consigna), _Termostato sin conexión_ y _Termostato de nuevo en línea_. Se activan cuando se ve un cambio entre dos lecturas, no en la primera lectura.
- **Acción**: _Actualizar los termostatos_ lee la nube de inmediato (salidas: número de termostatos y de termostatos sin conexión).
- **Widget**: _Termostatos SENZ_ muestra en directo la temperatura, la consigna, el modo y la conexión de cada termostato, con un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-nvent-raychem-senz/issues).
