# NeuroDesk — сборка и установка

Основная инструкция по подготовке PWA и Android APK находится в `APK_BUILD_GUIDE_RU.md`.

Для быстрой автоматической установки зависимостей и production-проверки в Termux выполни:

```bash
bash scripts/termux-build.sh
```

Этот скрипт собирает PWA (`out/`), а не APK. Android-пакет создаётся через PWABuilder после публикации PWA на HTTPS-домене.
