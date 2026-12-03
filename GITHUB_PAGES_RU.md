# GitHub Pages — NeuroDesk Aurora Studio

Этот проект подготовлен для **user site** GitHub Pages. Имя репозитория должно быть ровно:

`slorex1233.github.io`

Тогда сайт публикуется в корне домена `https://slorex1233.github.io/`. Это важно для текущего PWA: manifest и Service Worker используют корневые пути (`/`, `/sw.js`, `/manifest.webmanifest`). Не переименовывайте репозиторий в обычное имя проекта без отдельной настройки `basePath` и PWA-путей.

## Однократная настройка репозитория

1. Создайте **публичный** пустой репозиторий `slorex1233.github.io` в аккаунте `slorex1233`.
2. Не добавляйте README, `.gitignore` или license при создании — репозиторий должен быть пустым.
3. В репозитории откройте **Settings → Pages**.
4. В разделе **Build and deployment → Source** выберите **GitHub Actions**.
5. После добавления исходников и workflow запустится автоматическая сборка и публикация.

GitHub Pages для GitHub Free требует публичный репозиторий; опубликованный сайт доступен всем в интернете. Не храните в репозитории API-ключи, пароли, `.env`-файлы, signing keystore или персональные резервные копии. `.gitignore` исключает типичные секретные файлы, но перед коммитом всё равно проверяйте состав изменений.

## Автоматическая публикация

Файл `.github/workflows/deploy-pages.yml`:

- запускается при `push` в `main` или вручную из Actions;
- устанавливает Node.js 24;
- устанавливает зависимости;
- запускает `npm run verify` (TypeScript, тесты, production PWA build и проверку `out/`);
- публикует только `./out` через GitHub Pages artifact/deploy actions.

Никакие GitHub токены, deployment secrets или API-ключи для этой схемы не нужны: публикация использует `pages: write` и OIDC `id-token: write`.

## Адрес

После успешного workflow сайт будет доступен по адресу:

`https://slorex1233.github.io/`

Первый деплой может занять некоторое время. Проверяйте вкладку **Actions** и результат последнего запуска workflow. Если Pages не активируется, проверьте, что Source установлен в `GitHub Actions`.

## APK / TWA

GitHub Pages публикует веб-PWA, а не APK. Для Android TWA следующий этап — упаковка опубликованного HTTPS-сайта, создание Android-подписи и размещение корректного `/.well-known/assetlinks.json`. Не добавляйте приватный signing key в GitHub.
