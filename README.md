# Dota 2 Coach ES

Entrenador postpartida de Dota 2 con interfaz en español. Analiza partidas a partir de sus datos y, cuando hay una repetición disponible, extrae eventos y momentos concretos para respaldar las conclusiones.

Este repositorio es una versión independiente basada en el proyecto original [dota2.ai](https://github.com/qianhaoq/dota2.ai). No está afiliado a Valve.

## Estado del proyecto

La primera iteración incorpora:

- Español como idioma predeterminado de la interfaz.
- Selector de idioma: español, inglés, chino simplificado y ruso.
- Respuestas y análisis generados por el modelo en español.
- Traducciones iniciales para la página principal, navegación y flujo de análisis.
- Nombre y metadatos propios para esta versión.

La localización todavía es incremental: algunos textos secundarios pueden aparecer en inglés. Esta rama es una primera entrega de desarrollo, **todavía no es la versión para desplegar en el servidor**.

## Fuentes de datos y repeticiones

El código heredado todavía incluye integraciones con OpenDota. El repositorio también contiene un cliente opcional para Steam Game Coordinator (GC), un parser autoalojado basado en `odota/parser` y un worker para extraer datos de las repeticiones.

El objetivo de esta versión es que el funcionamiento no dependa de la API de OpenDota:

1. Obtener los datos de la partida desde Valve/Steam GC.
2. Recuperar el archivo de repetición desde el CDN de Valve usando los datos proporcionados por GC.
3. Analizarlo con nuestro propio worker.
4. Guardar repeticiones, trazas y análisis en almacenamiento persistente local.

**Ese desacoplamiento aún no está terminado.** No se debe asumir que OpenDota está deshabilitado solo por configurar Steam GC como fuente principal.

## Autoalojamiento

El proyecto incluye un `Dockerfile` para la aplicación y otro para el worker de repeticiones. Todavía falta consolidar un `compose.yaml` de producción con:

- Aplicación web.
- Servicio persistente de Steam GC retriever.
- Parser de repeticiones.
- Worker de trazas.
- Volúmenes locales para repeticiones, trazas y análisis.
- Cloudflare Tunnel para publicar `dota.jason.net.pe` sin abrir puertos entrantes.

El worker necesita el binario `dota-extract` fijado a una versión concreta. Ese binario no está incluido en el repositorio; antes del despliegue se debe verificar su disponibilidad y compatibilidad con ARM64 en el servidor.

No publiques el parser ni el retriever directamente en Internet. Deben permanecer en la red privada de Docker y la aplicación web debe ser el único servicio expuesto por Cloudflare Tunnel.

## Configuración

La aplicación necesita una clave de API de DeepSeek para generar los análisis. Las integraciones externas y los límites de uso se documentan en `.env.example` y en `docs/`.

No guardes claves API, contraseñas de Steam, tokens del retriever ni credenciales de Cloudflare en Git. Usa un archivo `.env` local protegido o el gestor de secretos del servidor.

## Desarrollo

Requisitos: Node.js 20.10 o posterior.

```bash
npm ci
npm run dev
```

Pruebas y compilación:

```bash
npm test
npx tsc --noEmit
npm run build
```

## Licencia

Este proyecto conserva la licencia **PolyForm Noncommercial 1.0.0** del proyecto base. Está destinada a usos no comerciales; no presupongas que permite ofrecer el servicio comercialmente, cobrar suscripciones o revender acceso.

El aviso obligatorio de la licencia se conserva en [NOTICE](NOTICE), y el texto íntegro en [LICENSE](LICENSE). Si redistribuyes copias, conserva también ambos avisos y entrega los términos de la licencia.

