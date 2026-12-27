# TeverunApp

Сайт для налаштування Teverun Blade Mini Ultra через Web Bluetooth: без акаунта, хмари й сервера.

**Зараз (0.1): лише читання.** Підключається, перевіряє, чи самокат говорить відомим протоколом, показує налаштування кожної передачі й зберігає їх у файл. Єдине, що надсилається самокату, — привітання, без якого він не віддає даних.

Адреса: <https://rozputnii.github.io/TeverunApp/>. Працює в Chrome на Android; Firefox і браузери на iOS не мають Web Bluetooth.

## Розробка

```sh
npm install
npm run dev      # потрібен localhost або HTTPS, інакше Web Bluetooth недоступний
npm test
npm run build
```

Без самоката: кнопка «Спробувати без самоката» запускає вигадані дані.

Деплой: кожен push у `main` через GitHub Actions. Один раз треба ввімкнути *Settings → Pages → Source: GitHub Actions*.

## Документи

- [docs/DESIGN.md](docs/DESIGN.md): що будуємо, етапи, правила безпеки, відкриті питання.

## Подяка

Протокол описав автор [Laufbursche Edition](https://github.com/Laufbursche42/tr-lb-edition). Код тут написано з нуля за тим описом: той проєкт має ліцензію PolyForm Noncommercial, цей — MIT, тож звідти нічого не копіюємо.

Проєкт не пов'язаний із Teverun. Користуєшся на власний ризик.
