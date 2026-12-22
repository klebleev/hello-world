# hello-world

new test

## Планетарий

`planetarium/index.html` — интерактивная карта неба с экскурсией по сегодняшней ночи (русский и английский). Сборка не нужна: откройте файл в браузере.

- `app.js` — расчёт, рисование, управление
- `tour.js` — какие остановки попадают в экскурсию, когда и с каким текстом
- `catalog.js` — имена, города, метеорные потоки
- `sky-data.js` — звёзды до 6-й величины, созвездия, Млечный Путь; собирается `tools/build-data.js`
- `vendor/` — [Astronomy Engine](https://github.com/cosinekitty/astronomy) 2.1.19 (MIT) и лицензия данных [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD-3-Clause)
