// Экскурсия: какие объекты сегодня видны, когда на них смотреть и что о них рассказать.
// X — помощники из app.js; всё, что зависит от даты и места, вычисляется, а не записано заранее.
window.buildTour = function (X) {
  const { A, night, place, L, num, hm, dayMonth, altAt, azAt, sep, name, dirAt, magOf, noonT } = X;
  const S = night.samples, minSun = Math.min(...S.map(s => s.sun));
  const T = noonT + 432e5; // середина ночи: по ней берём блеск и фазы

  // Удобный момент: первый тёмный отрезок, когда объект уже поднялся достаточно высоко.
  function when(id, sun, floor = 8) {
    if (minSun > sun + 5) return null; // белая ночь: этой цели не хватит темноты
    const dark = S.filter(s => s.sun <= Math.max(sun, minSun + 1));
    const alts = dark.map(s => altAt(id, s)), top = Math.max(...alts);
    if (top < floor) return null;
    const i = alts.findIndex(a => a >= Math.min(25, top * .75));
    return { t: dark[i].t, top };
  }
  // Ближайшая заметная соседка: яркая звезда или планета
  function nearest(id, t) {
    const pool = ['Venus', 'Mars', 'Jupiter', 'Saturn'].map(b => 'b:' + b)
      .concat([21421, 25428, 49669, 65474, 80763, 37826, 36850, 113368, 37279].map(h => 's:' + h), 'd:M45').filter(x => x !== id);
    return pool.map(x => ({ id: x, d: sep(id, x, t) })).sort((a, b) => a.d - b.d).filter(x => x.d < 12)[0];
  }
  const nearText = (id, t) => {
    const n = nearest(id, t); if (!n) return '';
    const d = Math.max(1, Math.round(n.d));
    return L(` Рядом, примерно в ${d}°, — ${name(n.id)}.`, ` About ${d}° away is ${name(n.id)}.`);
  };
  const inCon = (b, t) => X.inCon('b:' + b, t);
  const info = b => A.Illumination(b, new Date(T));
  const mins = au => Math.round(au * 8.317);
  const out = [];
  const add = (key, id, w, title, text, o = {}) => w && out.push({ key, id, t: w.t, title, text, fov: 65, also: [], ...o });

  // --- Звезда под утро: самое яркое светило в восточной и южной части рассветного неба
  const tail = S.filter(s => s.t > noonT + 432e5), dawnS = tail.filter(s => s.sun <= Math.max(-12, minSun + .5)).pop();
  let dawn = null;
  if (dawnS && minSun < -4) {
    const pool = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].map(b => 'b:' + b)
      .concat([32349, 69673, 91262, 24608, 37279, 97649, 65474, 80763, 49669, 113368, 30438, 21421, 24436, 27989, 37826].map(h => 's:' + h));
    const id = pool.filter(x => altAt(x, dawnS) > 5 && azAt(x, dawnS) > 80 && azAt(x, dawnS) < 200).sort((a, b) => magOf(a) - magOf(b))[0];
    if (id) dawn = { id, t: dawnS.t, planet: id[0] === 'b' };
  }

  // --- Планеты
  const planetText = {
    Saturn(w) {
      const i = info('Saturn'), tilt = Math.round(Math.abs(i.ring_tilt));
      return L(`Спокойный желтоватый огонёк ${inCon('Saturn', w.t)}. Невооружённым глазом кольца не разглядеть, но их покажет телескоп с увеличением от 30 крат. Сейчас кольца наклонены к нам на ${tilt}°. Свет от Сатурна идёт до нас ${mins(i.geo_dist)} минут.`,
        `A calm yellowish light ${inCon('Saturn', w.t)}. The rings are beyond the naked eye, but a telescope at 30× or more shows them. They are tilted ${tilt}° towards us now. Its light takes ${mins(i.geo_dist)} minutes to reach us.`);
    },
    Jupiter(w) {
      const i = info('Jupiter');
      return L(`Очень яркая ровная «звезда» ${inCon('Jupiter', w.t)}, блеск ${num(i.mag, 1)}.${nearText('b:Jupiter', w.t)} Возьмите бинокль и обоприте локти: по бокам планеты видны до четырёх крошечных точек. Это спутники, которые открыл Галилей в 1610 году. Завтра они будут стоять уже иначе.`,
        `A very bright, steady “star” ${inCon('Jupiter', w.t)}, magnitude ${num(i.mag, 1)}.${nearText('b:Jupiter', w.t)} Brace a pair of binoculars and you will see up to four tiny dots beside it: the moons Galileo found in 1610. Tomorrow they will have moved.`);
    },
    Mars(w) {
      const i = info('Mars'), m = mins(i.geo_dist);
      return L(`Узнать Марс легко по оранжевому цвету: так светятся окислы железа в его пыли. Сейчас он ${inCon('Mars', w.t)}, блеск ${num(i.mag, 1)}, свет идёт до нас ${m} мин.${nearText('b:Mars', w.t)} ${i.mag < .8 ? 'Планета сближается с Землёй раз в 26 месяцев, и сейчас она заметно ярче обычного.' : 'Планета сейчас далеко, поэтому в небольшой телескоп диск выглядит крошечным.'}`,
        `Its orange colour gives Mars away: that is iron oxide in the dust. It is ${inCon('Mars', w.t)}, magnitude ${num(i.mag, 1)}, ${m} light-minutes away.${nearText('b:Mars', w.t)} ${i.mag < .8 ? 'Mars comes close to Earth every 26 months, and it is noticeably brighter than usual now.' : 'It is far from us now, so its disc looks tiny in a small telescope.'}`);
    },
    Mercury() {
      return L('Редкая гостья: Меркурий никогда не отходит далеко от Солнца и виден лишь в сумерках, низко над горизонтом. Найдите место с открытым горизонтом и начните с бинокля.',
        'A rare catch: Mercury never strays far from the Sun and shows only in twilight, low down. Find an open horizon and start with binoculars.');
    },
    Venus(w, morning) {
      const i = info('Venus'), k = Math.round(2.512 ** (-1.44 - i.mag)), p = Math.round(i.phase_fraction * 100), rise = X.rise('b:Venus'), set = X.set('b:Venus');
      const look = p < 35 ? L('узким серпом', 'a thin crescent') : p < 65 ? L('почти как половинка Луны', 'much like a half Moon') : L('маленьким выпуклым диском', 'a small gibbous disc');
      let far = '';
      const e = A.SearchMaxElongation('Venus', new Date(T - 5 * 864e5));
      if (e && e.time.date - T < 45 * 864e5 && (e.visibility === 'morning') === morning)
        far = L(` Дальше всего от Солнца на небе она окажется ${dayMonth(e.time.date)}: ${Math.round(e.elongation)}°.`, ` It stands farthest from the Sun in the sky on ${dayMonth(e.time.date)}, at ${Math.round(e.elongation)}°.`);
      const first = morning
        ? L(`Это она, яркая звезда под утро, только на самом деле это планета.${rise ? ` Венера восходит в ${hm(rise)} и видна до самого рассвета.` : ''}`, `This is the bright morning star, except that it is a planet.${rise ? ` Venus rises at ${hm(rise)} and stays visible until sunrise.` : ''}`)
        : L(`Первая «звезда» вечера на самом деле планета.${set ? ` Венера заходит в ${hm(set)}.` : ''}`, `The first “star” of the evening is a planet.${set ? ` Venus sets at ${hm(set)}.` : ''}`);
      return first + L(` Её блеск ${num(i.mag, 1)}, примерно в ${k} раз ярче Сириуса. Свет ровный, почти без мерцания: по этому планету и отличают от звезды. В телескоп она выглядит ${look}, освещено ${p} % диска.${far}`,
        ` At magnitude ${num(i.mag, 1)} it is about ${k} times brighter than Sirius. The light is steady, hardly twinkling, which is how you tell a planet from a star. In a telescope it looks like ${look}, ${p}% lit.${far}`);
    }
  };
  for (const b of ['Saturn', 'Jupiter', 'Mars', 'Mercury', 'Venus']) {
    const id = 'b:' + b; if (dawn && dawn.id === id) continue;
    const w = when(id, b === 'Mercury' || b === 'Venus' ? -5 : -8);
    if (w) add(b, id, w, name(id), planetText[b](w, false), { fov: b === 'Jupiter' || b === 'Mars' ? 60 : 70 });
  }

  // --- Луна
  {
    const w = when('b:Moon', -5, 5), i = info('Moon'), p = Math.round(i.phase_fraction * 100);
    if (w && p > 1) {
      const full = A.SearchMoonPhase(180, new Date(T - 12 * 36e5), 30), neu = A.SearchMoonPhase(0, new Date(T - 12 * 36e5), 30);
      const next = full && (!neu || full.date < neu.date) ? L(`Полнолуние — ${dayMonth(full.date)} в ${hm(full.date.getTime())}.`, `Full Moon is on ${dayMonth(full.date)} at ${hm(full.date.getTime())}.`)
        : neu ? L(`Новолуние — ${dayMonth(neu.date)}.`, `New Moon is on ${dayMonth(neu.date)}.`) : '';
      const high = p > 88 && w.top > 45 && night.sunDec * place.lat < -18 * Math.abs(place.lat)
        ? L(' Зимой почти полная Луна поднимается так же высоко, как Солнце летом: она стоит напротив него.', ' In winter a nearly full Moon climbs as high as the summer Sun, because it sits opposite the Sun.') : '';
      const glare = p > 50 ? L(' Она засвечивает слабые звёзды, поэтому сегодня держитесь ярких целей.', ' Its glare hides faint stars, so stay with bright targets tonight.') : L(' Света от неё немного, слабые звёзды останутся видны.', ' It gives little light, so faint stars stay visible.');
      add('Moon', 'b:Moon', w, name('b:Moon'), L(`Сегодня это ${X.phaseName(T)}, освещено ${p} % диска. ${next}${glare}${high}${nearText('b:Moon', w.t)}`, `Tonight it is a ${X.phaseName(T)}, ${p}% lit. ${next}${glare}${high}${nearText('b:Moon', w.t)}`), { fov: 60 });
    }
  }

  // --- Ориентир: полюс мира
  if (place.lat > 18) {
    const w = when('s:54061', -14, 10);
    add('north', 's:11767', w, L('Ковш и Полярная звезда', 'The Plough and Polaris'),
      L(`Найдите ковш Большой Медведицы. Проведите линию через две крайние звезды чаши, Мерак и Дубхе, и продолжите её впятеро дальше. Она приведёт к Полярной звезде. Полярная стоит точно на севере, а её высота, ${Math.round(place.lat)}°, равна вашей широте. Всё остальное небо за ночь поворачивается вокруг неё.`,
        `Find the Plough in Ursa Major. Draw a line through the two end stars of its bowl, Merak and Dubhe, and carry it on five times as far. It leads to Polaris. Polaris marks due north, and its height, ${Math.round(place.lat)}°, equals your latitude. The rest of the sky turns around it all night.`),
      { fov: 85, con: ['UMa', 'UMi'], guide: [[53910, 54061, 11767]], frame: ['s:11767', 's:54061', 's:67301'] });
  } else if (place.lat < 5) {
    add('south', 's:60718', when('s:60718', -10, 12), L('Южный Крест', 'The Southern Cross'),
      L('Самое маленькое созвездие неба и главный ориентир южного полушария. Продлите длинную перекладину креста от Гакрукса через Акрукс примерно в четыре с половиной раза, и вы попадёте к южному полюсу мира. Яркой полярной звезды там нет.',
        'The smallest constellation and the main signpost of the southern sky. Extend the long bar from Gacrux through Acrux about four and a half times and you reach the south celestial pole. No bright star marks it.'),
      { fov: 50, con: ['Cru', 'Cen'], guide: [[61084, 60718]] });
  }

  // --- Созвездия сезона: берём четыре лучших
  const season = [
    [1, 's:26311', 'orion', L('Орион', 'Orion'), L('Три звезды в ряд — пояс Ориона. По одну сторону от него красная Бетельгейзе, по другую голубой Ригель: разница цвета видна глазом, потому что Ригель втрое горячее. Рядом с поясом есть размытое пятнышко, Туманность Ориона, где прямо сейчас рождаются звёзды. Лучше всего она видна в бинокль.', 'Three stars in a row make Orion’s Belt. On one side is red Betelgeuse, on the other blue Rigel; you can see the difference because Rigel is about three times hotter. Near the belt is a hazy spot, the Orion Nebula, where stars are forming right now. Binoculars show it best.'), { fov: 48, con: ['Ori'], also: ['d:M42', 's:27989', 's:24436'] }],
    [2, 'd:M45', 'taurus', L('Плеяды и Телец', 'The Pleiades and Taurus'), L('Плеяды похожи на крошечный ковшик. Обычно глаз насчитывает в них шесть звёзд, бинокль показывает десятки. Свет, который вы видите, вышел оттуда около 440 лет назад. Рядом горит оранжевый Альдебаран, глаз Тельца.', 'The Pleiades look like a tiny dipper. Most people count six stars by eye, while binoculars show dozens. The light you see left them about 440 years ago. Nearby glows orange Aldebaran, the eye of the Bull.'), { fov: 42, con: ['Tau'], also: ['s:21421', 's:17702'] }],
    [3, 's:32349', 'sirius', L('Сириус и Зимний треугольник', 'Sirius and the Winter Triangle'), L('Сириус — самая яркая звезда ночного неба. Он вспыхивает всеми цветами, особенно низко над горизонтом: это дрожит воздух, а не звезда. Вместе с Проционом и Бетельгейзе Сириус образует почти равносторонний Зимний треугольник. До него всего 8,6 светового года.', 'Sirius is the brightest star in the night sky. Low down it flashes in every colour, but it is the air that shimmers, not the star. With Procyon and Betelgeuse it forms the nearly equilateral Winter Triangle. It is only 8.6 light-years away.'), { fov: 62, con: ['CMa'], guide: [[32349, 37279, 27989, 32349]], frame: ['s:32349', 's:37279', 's:27989'], also: ['s:37279'] }],
    [4, 'd:M31', 'andromeda', L('Кассиопея и галактика Андромеды', 'Cassiopeia and the Andromeda Galaxy'), L('Кассиопея похожа на букву W. Её острый угол указывает на Туманность Андромеды, самый далёкий объект, доступный глазу: 2,5 миллиона световых лет. В тёмном месте это слабое овальное пятнышко, в городе или при яркой Луне нужен бинокль.', 'Cassiopeia is shaped like a W. Its sharper point aims at the Andromeda Galaxy, the farthest thing most eyes can see: 2.5 million light-years. Under dark skies it is a faint oval smudge; in a city or bright moonlight, use binoculars.'), { fov: 55, con: ['Cas', 'And'], guide: [[3179, 'd:M31']], frame: ['d:M31', 's:3179'], also: ['s:3179'] }],
    [1, 's:91262', 'triangle', L('Летний треугольник', 'The Summer Triangle'), L('Вега, Денеб и Альтаир образуют большой треугольник, заметный даже в городе. Вега и Альтаир — близкие соседки Солнца, 25 и 17 световых лет. Денеб дальше примерно в сто раз и всё равно почти так же ярок: это один из сверхгигантов Галактики.', 'Vega, Deneb and Altair form a large triangle that shows even over a city. Vega and Altair are near neighbours, 25 and 17 light-years away. Deneb is about a hundred times farther and still almost as bright: it is one of the Galaxy’s supergiants.'), { fov: 75, con: ['Lyr', 'Cyg', 'Aql'], guide: [[91262, 102098, 97649, 91262]], frame: ['s:91262', 's:102098', 's:97649'], also: ['s:102098', 's:97649'] }],
    [3, 's:69673', 'arcturus', L('Арктур', 'Arcturus'), L('Продолжите дугу ручки Большого Ковша, и она приведёт к оранжевому Арктуру, а дальше к голубоватой Спике. Арктур — старый красный гигант в 25 раз шире Солнца. Солнце станет похожим через несколько миллиардов лет.', 'Follow the curve of the Plough’s handle and it leads to orange Arcturus, then on to bluish Spica. Arcturus is an ageing red giant 25 times wider than the Sun. The Sun will look much like it in several billion years.'), { fov: 75, con: ['Boo', 'UMa'], guide: [[67301, 69673, 65474]], also: ['s:65474'] }],
    [4, 's:49669', 'leo', L('Лев', 'Leo'), L('Голова Льва похожа на зеркальный вопросительный знак, а точка под ним — Регул. Регул вращается так быстро, что заметно сплюснут: один оборот занимает около 16 часов.', 'The Lion’s head looks like a backwards question mark, and the dot below it is Regulus. Regulus spins so fast, once in about 16 hours, that it is visibly flattened.'), { fov: 55, con: ['Leo'], also: ['s:57632'] }],
    [2, 's:80763', 'scorpius', L('Скорпион и Антарес', 'Scorpius and Antares'), L('Красный Антарес — сердце Скорпиона. Название значит «соперник Марса», их легко спутать. Это сверхгигант: на месте Солнца он поглотил бы орбиту Марса.', 'Red Antares is the heart of the Scorpion. Its name means “rival of Mars”, and the two are easily confused. It is a supergiant: in the Sun’s place it would swallow the orbit of Mars.'), { fov: 55, con: ['Sco'], also: ['s:85927'] }]
  ];
  season.map(s => ({ s, w: when(s[1], -14, 14) })).filter(x => x.w && x.w.t < noonT + 14.5 * 36e5 && !(dawn && dawn.id === x.s[1]))
    .sort((a, b) => a.s[0] - b.s[0]).slice(0, 4).forEach(({ s, w }) => add(s[2], s[1], w, s[3], s[4], s[5]));

  // --- Метеорный поток, если сегодня он близок к максимуму
  for (const m of CAT.showers) {
    let d = m.L - night.sunLon; d -= 360 * Math.round(d / 360);
    if (Math.abs(d) > 1.3) continue;
    const id = `r:${m.ra},${m.dec}`, w = when(id, -14, 15); if (!w) continue;
    const moon = info('Moon').phase_fraction > .6 ? L(' Яркая Луна спрячет слабые метеоры: встаньте так, чтобы её закрывало здание или дерево.', ' Bright moonlight will hide the faint ones, so stand where a building or tree blocks the Moon.') : '';
    add('shower', id, w, L(`Метеоры: ${m.n[0]}`, `Meteors: the ${m.n[1]}`),
      L(`Поток сейчас около максимума: до ${m.zhr} метеоров в час при идеальном небе, на деле заметно меньше. Все они словно вылетают из одной точки, радианта. Смотреть нужно не на неё, а немного в сторону, и дать глазам 20 минут привыкнуть к темноте.${moon} Штрихи на карте условные.`,
        `The shower is near its peak: up to ${m.zhr} meteors an hour under a perfect sky, noticeably fewer in practice. They all seem to fly from one point, the radiant. Look a little away from it and give your eyes 20 minutes to adapt.${moon} The streaks on the map are illustrative.`), { fov: 85, shower: true });
  }

  out.sort((a, b) => a.t - b.t);

  // --- Финал: та самая звезда под утро
  if (dawn) {
    const h = +dawn.id.slice(2), b = dawn.id.slice(2), w = { t: dawn.t };
    let text;
    if (b === 'Venus') text = planetText.Venus(w, true);
    else if (dawn.planet) text = L('Это самое яркое светило в этой части рассветного неба, и это планета. ', 'This is the brightest light in this part of the dawn sky, and it is a planet. ') + planetText[b](w, true);
    else {
      const ly = CAT.stars[h][2];
      text = L(`Это самое яркое светило в этой части рассветного неба, блеск ${num(magOf(dawn.id), 1)}. В отличие от планет, оно заметно мерцает.${ly ? ` Расстояние — около ${num(ly)} световых лет.` : ''}`,
        `This is the brightest light in this part of the dawn sky, magnitude ${num(magOf(dawn.id), 1)}. Unlike a planet, it twinkles.${ly ? ` It lies about ${num(ly)} light-years away.` : ''}`);
    }
    const also = ['s:65474', 's:69673', 'b:Jupiter', 'b:Mars', 's:91262'].filter(x => x !== dawn.id && altAt(x, dawnS) > 8).slice(0, 3);
    out.push({ key: 'dawn', id: dawn.id, t: dawn.t, title: b === 'Venus' ? L('Венера, утренняя звезда', 'Venus, the morning star') : name(dawn.id), text, fov: 78, also });
  }
  return { stops: out, dawn };
};
