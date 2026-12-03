# Исправление static export manifest route

## Симптом

При `next build --webpack` Next.js сообщает:

`export const dynamic = "force-static"/export const revalidate not configured on route "/manifest.webmanifest" with "output: export"`

## Исправление

В `src/app/manifest.ts` добавлен статический режим:

```ts
export const dynamic = "force-static";
```

Manifest NeuroDesk полностью статический, поэтому он должен генерироваться во время `next build` и попадать в экспорт как `manifest.webmanifest`.

## Проверка

После распаковки и установки зависимостей выполните:

```bash
npm run build:pwa
```

Сборка считается успешной только если Next.js завершился с кодом 0 и скрипт `scripts/check-release.mjs` подтвердил наличие `out/index.html`, `out/manifest.webmanifest`, service worker, offline page, иконок и статических ресурсов.

Эта правка устраняет конкретную ошибку manifest route. Она не является доказательством успешной APK/AAB-сборки: Android TWA упаковка выполняется отдельно после HTTPS-публикации PWA.
