# Сборка NeuroDesk в APK / AAB (Android)

Этот проект подготовлен под PWA → Trusted Web Activity (TWA). APK не собирается непосредственно из Next.js-кода: сначала создаётся статический сайт, он размещается на HTTPS-домене, после этого PWABuilder упаковывает опубликованный PWA в Android-приложение.

## 1. Подготовка в Termux

Открой папку проекта и проверь версии:

```bash
node -v
npm -v
```

Нужны Node.js 20.9+ и npm 10+. Затем установи зависимости:

```bash
npm install --no-audit --no-fund
```

Не используй `npm ci`, пока в проекте не создан `package-lock.json`. После первого `npm install` сохрани созданный lock-файл рядом с `package.json`.

## 2. Проверка и production web export

Полная проверка:

```bash
npm run verify
```

Или только сборка web-пакета для Android-обёртки:

```bash
npm run build:pwa
```

При успехе появится папка `out/`. Скрипт `check-release.mjs` проверяет наличие HTML, manifest, service worker, offline page и иконок, а также базовые поля web manifest.

Перед публикацией можно открыть production export на телефоне:

```bash
npm run preview
```

В Chrome открой `http://localhost:4173`. Остановить сервер можно сочетанием `CTRL+C` в Termux.

## 3. Размещение сайта

Содержимое папки `out/` нужно развернуть в корне публичного HTTPS-сайта. Если у NeuroDesk уже есть рабочий домен/URL от предыдущей сборки, обновляй содержимое на том же origin, не меняя домен и путь без необходимости. Это помогает сохранить локальные данные браузера и существующую связь Android-приложения с сайтом.

Важно:

- нужен публичный HTTPS, `localhost` для TWA не подходит;
- PWA должен открываться с корня сайта `/`;
- `manifest.webmanifest`, `sw.js` и папка `icons/` должны быть доступны без авторизации;
- `sw.js` должен отдаваться с `Cache-Control: no-cache` и `Service-Worker-Allowed: /`;
- загрузи именно содержимое `out/`, а не папку `neurodesk` целиком.

В архив включены `public/_headers` для Netlify-подобного хостинга и `vercel.json` для Vercel. Для другого хостинга установи эквивалентные HTTP-заголовки.

## 4. Создание Android-пакета

1. Открой https://www.pwabuilder.com/.
2. Вставь публичный HTTPS URL NeuroDesk.
3. Дай сервису проверить manifest и service worker; устрани обязательные ошибки, если они показаны.
4. Открой секцию Android / Package for stores и создай TWA package.
5. Для обычной установки на телефон скачай APK, для Google Play используй AAB, если интерфейс сборщика предлагает оба формата.

TWA загружает веб-приложение с указанного сайта. Обновление сайта на том же URL обычно обновляет содержимое приложения без повторной компиляции Android-обёртки.

## 5. Digital Asset Links и подпись

В Android ZIP от PWABuilder будет файл `assetlinks.json`. Размести его по точному адресу:

```text
https://ТВОЙ-ДОМЕН/.well-known/assetlinks.json
```

Проверь, что URL открывается публично и возвращает JSON, а `package_name` и SHA-256 fingerprint соответствуют именно собранному Android-приложению. Без корректной проверки Digital Asset Links TWA может показывать адресную строку браузера вместо полноценного полноэкранного режима.

**Не публикуй и никому не отправляй** файл `.keystore` / `.jks`, пароль хранилища, пароль ключа или приватные ключи.

### Если это обновление уже существующего приложения

- сохрани прежний Android application ID / package name;
- увеличь version code;
- используй ту же совместимую upload/signing identity, которая применялась для предыдущих релизов (или официально обнови upload key через Play Console, если ключ был утрачен);
- перепроверь `assetlinks.json` после смены signing certificate.

Если приложение ещё не публиковалось и не существует прежней подписи, создай новый ключ и сохрани его отдельно в надёжном месте. Не клади его в ZIP с исходниками.

## 6. Что считается успешной проверкой

- `npm run verify` завершился с кодом 0;
- существует `out/index.html`;
- `out/manifest.webmanifest` открывается и содержит `display: standalone`, `start_url: /`, иконки 192/512/maskable;
- `out/sw.js` доступен и обновляется;
- production preview открывается на `http://localhost:4173`;
- опубликованный HTTPS URL корректно открывается в Chrome на телефоне;
- PWABuilder успешно создаёт Android package;
- `assetlinks.json` публичен и совпадает с package ID и fingerprint подписи;
- итоговый APK устанавливается и открывает NeuroDesk без адресной строки.

## Ограничение

Исходный ZIP не содержит Android signing key и не может содержать действительный `assetlinks.json` до выбора домена и сертификата подписи. Это не ошибка архива: эти значения индивидуальны для каждого владельца и Android-пакета. Их нужно сгенерировать в PWABuilder и хранить конфиденциально.
