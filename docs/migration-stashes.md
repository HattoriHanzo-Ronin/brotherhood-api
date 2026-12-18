# Preparación de Brotherhood API

Fuente: `api-nft`, snapshot `c11954ebdc7e231c50134870bb0bb5b69ab7ef3e`.

## Base aplicada

El scaffold de First commit está aplicado y preparado en el índice, sin commit ni rama con historial. Incluye la guía final del proyecto y el nombre `brotherhood-api`. B01 queda satisfecha por esa base, conforme a las issues; no se ha inventado un stash vacío. Por petición posterior del usuario, health se ha retirado ya de la base y no se introduce en ninguna entrega.

## Entregas guardadas

Los stashes son incrementales: cada entrega presupone las anteriores. Están identificados por su referencia Bxx y rama prevista. No se han creado las ramas de funcionalidades. Los índices de stash siguientes son los de la entrega; al eliminar stashes, los índices cambian. Los hashes permiten seguir identificando el mismo cambio.

Para conservar el historial que construyas, aplica cada stash sobre la rama creada desde tu estado acumulado. `git stash branch` partiría de los snapshots técnicos internos de preparación, en vez de tus nuevos commits.

| Orden | Stash al entregar | Rama prevista | Hash | Pruebas de la etapa |
| --- | --- | --- | --- | --- |
| B02 | `stash@{0}` | `feature/persistent-json-logging` | `da1a8adcafc5` | 17 |
| B03 | `stash@{1}` | `feature/postgresql-infrastructure` | `c09093277f0f` | 21 |
| B04 | `stash@{2}` | `feature/api-validation-and-errors` | `1d22cf3eeb39` | 22 |
| B05 | `stash@{3}` | `feature/resource-version-tracking` | `57fbc8f3e7a3` | 22 |
| B06 | `stash@{4}` | `feature/user-role-domain` | `501dc1a691f1` | 26 |
| B07 | `stash@{5}` | `feature/cookie-authentication` | `ade581f8f29a` | 61 |
| B08 | `stash@{6}` | `feature/user-management-endpoints` | `4e9454f4e9d9` | 68 |
| B09 | `stash@{7}` | `feature/account-linking` | `8b9fcc2244a4` | 69 |
| B10 | `stash@{8}` | `feature/websocket-sessions` | `b2f3ee01e1f0` | 80 |
| B11 | `stash@{9}` | `feature/postgresql-notifications` | `d330351c11a2` | 83 |
| B12 | `stash@{10}` | `feature/log-browsing` | `4222ab2149bc` | 87 |
| B13 | `stash@{11}` | `feature/shared-image-storage` | `082ba204b3dd` | 91 |
| B14 | `stash@{12}` | `feature/town-characters` | `7e3484a13efc` | 99 |
| B15 | `stash@{13}` | `feature/town-character-interactions` | `892e069dba7d` | 103 |
| B16 | `stash@{14}` | `feature/battle-cats` | `88e22929ef7e` | 111 |

## Comprobaciones

- En B02–B16 se ejecutaron instalación offline, typecheck, lint, test y build, con salida correcta. Los avisos de lint, si aparecen, no se han ocultado; los registros están conservados en la preparación local.
- Cada stash se aplicó en secuencia en un repositorio temporal con commits independientes y se comparó su árbol completo con la etapa esperada.
- El resultado de B16 coincide con los 226 archivos de la referencia final, salvo el nombre del paquete, el título del README, las rutas de ejemplo del proyecto y los prefijos de directorios temporales de pruebas.
- Se conservan las rutas públicas, las cookies, las variables de entorno, los identificadores de base de datos y el canal de notificaciones existentes.
- La etapa final pasa las 111 pruebas originales. Son pruebas con dobles de persistencia; no se ha validado una base PostgreSQL real ni modificado su esquema.
- Tras restaurar la base, se ejecutaron instalación offline con lockfile congelado, typecheck, lint y build, y se comprobó por HTTP que health y las rutas desconocidas responden 404. La base no tiene script de tests todavía.

## Organización al aplicar cada entrega

Cada stash reúne las modificaciones de su issue. Las dependencias y el lockfile, la implementación de src, las pruebas y el README están disponibles como grupos separados para que puedas crear tus commits por alcance. No se han creado commits en main, remotos, issues, PRs ni merges.

## Identidad

El destino activo de este chat es `/home/ronin/projects/js-projects/brotherhood-api`. El repositorio original se mantiene intacto como referencia. Las exclusiones locales y los archivos de configuración privada no se han añadido a los stashes.

## Licencia MIT

La base preparada incorpora `LICENSE`, copiado de `api-node-express` con su autoría original, y `license: MIT` en `package.json`. La licencia se conserva al aplicar los 15 stashes. Se ha comprobado de nuevo su aplicación secuencial sobre esta base, conservando el archivo y la propiedad de licencia sin conflictos ni cambios adicionales.

## Retirada de health

Health se ha eliminado de la base, de B02 y del punto de transición B03, por instrucción expresa del usuario. Solo han cambiado los hashes de B02 y B03; B04–B16 mantienen los anteriores. Se volvió a comprobar la secuencia completa sin archivos de health y conservando MIT. B02 pasa instalación, typecheck, lint, sus 17 pruebas y build, además del smoke HTTP de health 404.
