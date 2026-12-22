// Имена, места и подписи. Каждая пара — [по-русски, in English].
window.CAT = {
  // HIP: [ru, en, расстояние в световых годах (округлённо) или 0]
  stars: {
    32349:['Сириус','Sirius',8.6],30438:['Канопус','Canopus',310],69673:['Арктур','Arcturus',37],71683:['Альфа Центавра','Alpha Centauri',4.4],
    91262:['Вега','Vega',25],24608:['Капелла','Capella',43],24436:['Ригель','Rigel',860],37279:['Процион','Procyon',11.5],7588:['Ахернар','Achernar',139],
    27989:['Бетельгейзе','Betelgeuse',550],68702:['Хадар','Hadar',390],97649:['Альтаир','Altair',17],60718:['Акрукс','Acrux',320],21421:['Альдебаран','Aldebaran',65],
    65474:['Спика','Spica',250],80763:['Антарес','Antares',550],37826:['Поллукс','Pollux',34],113368:['Фомальгаут','Fomalhaut',25],62434:['Мимоза','Mimosa',280],
    102098:['Денеб','Deneb',2600],49669:['Регул','Regulus',79],33579:['Адара','Adhara',430],36850:['Кастор','Castor',51],61084:['Гакрукс','Gacrux',89],
    85927:['Шаула','Shaula',0],25336:['Беллатрикс','Bellatrix',250],25428:['Эльнат','Elnath',134],45238:['Миаплацидус','Miaplacidus',0],26311:['Альнилам','Alnilam',0],
    109268:['Альнаир','Alnair',101],26727:['Альнитак','Alnitak',0],39953:['Регор','Regor',0],62956:['Алиот','Alioth',83],15863:['Мирфак','Mirfak',510],
    90185:['Каус Аустралис','Kaus Australis',143],54061:['Дубхе','Dubhe',123],34444:['Везен','Wezen',0],67301:['Алькаид','Alkaid',104],28360:['Менкалинан','Menkalinan',81],
    82273:['Атрия','Atria',0],31681:['Альхена','Alhena',109],100751:['Пикок','Peacock',179],11767:['Полярная звезда','Polaris',430],30324:['Мирцам','Mirzam',0],
    46390:['Альфард','Alphard',177],9884:['Хамаль','Hamal',66],50583:['Альгиеба','Algieba',130],3419:['Дифда','Diphda',96],92855:['Нунки','Nunki',228],
    677:['Альферац','Alpheratz',97],5447:['Мирах','Mirach',197],27366:['Саиф','Saiph',0],72607:['Кохаб','Kochab',131],86032:['Рас Альхаге','Rasalhague',49],
    14576:['Алголь','Algol',90],9640:['Аламак','Almach',0],57632:['Денебола','Denebola',36],76267:['Альфекка','Alphecca',75],65378:['Мицар','Mizar',83],
    100453:['Садр','Sadr',0],3179:['Шедар','Schedar',228],87833:['Этамин','Eltanin',154],25930:['Минтака','Mintaka',0],746:['Каф','Caph',55],78401:['Джубба','Dschubba',0],
    53910:['Мерак','Merak',80],72105:['Ицар','Izar',0],107315:['Эниф','Enif',0],58001:['Фекда','Phecda',83],113881:['Шеат','Scheat',196],105199:['Альдерамин','Alderamin',49],
    113963:['Маркаб','Markab',133],14135:['Менкар','Menkar',0],54872:['Зосма','Zosma',58],25985:['Арнеб','Arneb',0],59803:['Гиенах','Gienah',154],
    74785:['Зубен эль Шемали','Zubeneschamali',185],72622:['Зубен эль Генуби','Zubenelgenubi',77],77070:['Унук Эльхайя','Unukalhai',74],8903:['Шератан','Sheratan',59],
    6686:['Рукбах','Ruchbah',99],17702:['Альциона','Alcyone',440],63608:['Виндемиатрикс','Vindemiatrix',110],63125:['Сердце Карла','Cor Caroli',115],95947:['Альбирео','Albireo',0],
    61941:['Поррима','Porrima',38],36188:['Гомейса','Gomeisa',0],59774:['Мегрец','Megrez',81]
  },
  bodies: {
    Moon:['Луна','Moon'],Mercury:['Меркурий','Mercury'],Venus:['Венера','Venus'],Mars:['Марс','Mars'],Jupiter:['Юпитер','Jupiter'],
    Saturn:['Сатурн','Saturn'],Uranus:['Уран','Uranus']
  },
  tint: {Mercury:'#e8dccb',Venus:'#fffbea',Mars:'#ff9d6b',Jupiter:'#fff0d2',Saturn:'#f4dda6',Uranus:'#b6e6e4'},
  deep: {
    M31:['Туманность Андромеды','Andromeda Galaxy',10.68,41.27,3.4,1.5,'галактика','galaxy'],
    M42:['Туманность Ориона','Orion Nebula',83.82,-5.39,4,.6,'туманность','nebula'],
    M45:['Плеяды','Pleiades',56.75,24.12,1.6,.9,'рассеянное скопление','open cluster'],
    M44:['Ясли','Beehive Cluster',130.1,19.67,3.7,.7,'рассеянное скопление','open cluster'],
    M13:['Скопление Геркулеса','Hercules Cluster',250.42,36.46,5.8,.3,'шаровое скопление','globular cluster'],
    M7:['Скопление Птолемея','Ptolemy Cluster',268.45,-34.8,3.3,.7,'рассеянное скопление','open cluster'],
    NGC869:['Двойное скопление Персея','Double Cluster',34.98,57.14,4.3,.5,'рассеянное скопление','open cluster'],
    NGC5139:['Омега Центавра','Omega Centauri',201.7,-47.48,3.9,.5,'шаровое скопление','globular cluster'],
    LMC:['Большое Магелланово Облако','Large Magellanic Cloud',80.9,-69.76,.9,4,'галактика','galaxy'],
    SMC:['Малое Магелланово Облако','Small Magellanic Cloud',13.2,-72.83,2.7,2,'галактика','galaxy']
  },
  // «в созвездии …»: нужны только те, где бывают планеты и Луна
  gen: {Ari:'Овна',Tau:'Тельца',Gem:'Близнецов',Cnc:'Рака',Leo:'Льва',Vir:'Девы',Lib:'Весов',Sco:'Скорпиона',Oph:'Змееносца',Sgr:'Стрельца',Cap:'Козерога',
    Aqr:'Водолея',Psc:'Рыб',Cet:'Кита',Ori:'Ориона',Aur:'Возничего',Sex:'Секстанта',Crv:'Ворона',Sct:'Щита',Crt:'Чаши',Hya:'Гидры',Peg:'Пегаса',CMi:'Малого Пса'},
  dirs: [['север','на севере','north'],['северо-восток','на северо-востоке','north-east'],['восток','на востоке','east'],['юго-восток','на юго-востоке','south-east'],
    ['юг','на юге','south'],['юго-запад','на юго-западе','south-west'],['запад','на западе','west'],['северо-запад','на северо-западе','north-west']],
  marks: [['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'],['N','NE','E','SE','S','SW','W','NW']],
  // Метеорные потоки: долгота Солнца в максимуме, радиант (RA, Dec), зенитное часовое число
  showers: [
    {n:['Квадрантиды','Quadrantids'],L:283.15,ra:230,dec:49,zhr:80},{n:['Лириды','Lyrids'],L:32.32,ra:271,dec:34,zhr:18},
    {n:['Эта-Аквариды','Eta Aquariids'],L:45.5,ra:338,dec:-1,zhr:50},{n:['Персеиды','Perseids'],L:140,ra:48,dec:58,zhr:100},
    {n:['Ориониды','Orionids'],L:208,ra:95,dec:16,zhr:20},{n:['Леониды','Leonids'],L:235.27,ra:152,dec:22,zhr:10},
    {n:['Геминиды','Geminids'],L:262.2,ra:112,dec:33,zhr:150},{n:['Урсиды','Ursids'],L:270.7,ra:217,dec:76,zhr:10}
  ],
  cities: [
    ['Москва','Moscow',55.75,37.62,'Europe/Moscow'],['Санкт-Петербург','Saint Petersburg',59.94,30.31,'Europe/Moscow'],['Калининград','Kaliningrad',54.71,20.51,'Europe/Kaliningrad'],
    ['Мурманск','Murmansk',68.97,33.08,'Europe/Moscow'],['Нижний Новгород','Nizhny Novgorod',56.33,44,'Europe/Moscow'],['Казань','Kazan',55.8,49.11,'Europe/Moscow'],
    ['Воронеж','Voronezh',51.67,39.2,'Europe/Moscow'],['Ростов-на-Дону','Rostov-on-Don',47.23,39.72,'Europe/Moscow'],['Краснодар','Krasnodar',45.04,38.98,'Europe/Moscow'],
    ['Сочи','Sochi',43.6,39.73,'Europe/Moscow'],['Волгоград','Volgograd',48.71,44.51,'Europe/Volgograd'],['Самара','Samara',53.2,50.15,'Europe/Samara'],['Уфа','Ufa',54.74,55.97,'Asia/Yekaterinburg'],
    ['Екатеринбург','Yekaterinburg',56.84,60.61,'Asia/Yekaterinburg'],['Челябинск','Chelyabinsk',55.16,61.4,'Asia/Yekaterinburg'],['Омск','Omsk',54.99,73.37,'Asia/Omsk'],
    ['Новосибирск','Novosibirsk',55.03,82.92,'Asia/Novosibirsk'],['Красноярск','Krasnoyarsk',56.01,92.87,'Asia/Krasnoyarsk'],['Иркутск','Irkutsk',52.29,104.28,'Asia/Irkutsk'],
    ['Якутск','Yakutsk',62.03,129.73,'Asia/Yakutsk'],['Владивосток','Vladivostok',43.12,131.89,'Asia/Vladivostok'],
    ['Минск','Minsk',53.9,27.56,'Europe/Minsk'],['Киев','Kyiv',50.45,30.52,'Europe/Kiev'],['Кишинёв','Chișinău',47.01,28.86,'Europe/Chisinau'],['Рига','Riga',56.95,24.11,'Europe/Riga'],
    ['Вильнюс','Vilnius',54.69,25.28,'Europe/Vilnius'],['Таллин','Tallinn',59.44,24.75,'Europe/Tallinn'],['Тбилиси','Tbilisi',41.72,44.79,'Asia/Tbilisi'],['Ереван','Yerevan',40.18,44.51,'Asia/Yerevan'],
    ['Баку','Baku',40.41,49.87,'Asia/Baku'],['Астана','Astana',51.17,71.43,'Asia/Almaty'],['Алматы','Almaty',43.24,76.89,'Asia/Almaty'],['Ташкент','Tashkent',41.3,69.24,'Asia/Tashkent'],
    ['Бишкек','Bishkek',42.87,74.59,'Asia/Bishkek'],['Берлин','Berlin',52.52,13.4,'Europe/Berlin'],['Варшава','Warsaw',52.23,21.01,'Europe/Warsaw'],['Прага','Prague',50.08,14.44,'Europe/Prague'],
    ['Белград','Belgrade',44.79,20.45,'Europe/Belgrade'],['Париж','Paris',48.86,2.35,'Europe/Paris'],['Лондон','London',51.51,-.13,'Europe/London'],['Мадрид','Madrid',40.42,-3.7,'Europe/Madrid'],
    ['Лиссабон','Lisbon',38.72,-9.14,'Europe/Lisbon'],['Рим','Rome',41.9,12.5,'Europe/Rome'],['Хельсинки','Helsinki',60.17,24.94,'Europe/Helsinki'],['Стамбул','Istanbul',41.01,28.98,'Europe/Istanbul'],
    ['Лимасол','Limassol',34.68,33.04,'Asia/Nicosia'],['Тель-Авив','Tel Aviv',32.08,34.78,'Asia/Jerusalem'],['Дубай','Dubai',25.2,55.27,'Asia/Dubai'],['Дели','Delhi',28.61,77.21,'Asia/Kolkata'],
    ['Бангкок','Bangkok',13.76,100.5,'Asia/Bangkok'],['Пекин','Beijing',39.9,116.41,'Asia/Shanghai'],['Токио','Tokyo',35.68,139.69,'Asia/Tokyo'],['Сидней','Sydney',-33.87,151.21,'Australia/Sydney'],
    ['Кейптаун','Cape Town',-33.92,18.42,'Africa/Johannesburg'],['Нью-Йорк','New York',40.71,-74.01,'America/New_York'],['Чикаго','Chicago',41.88,-87.63,'America/Chicago'],
    ['Лос-Анджелес','Los Angeles',34.05,-118.24,'America/Los_Angeles'],['Буэнос-Айрес','Buenos Aires',-34.6,-58.38,'America/Argentina/Buenos_Aires'],['Сан-Паулу','São Paulo',-23.55,-46.63,'America/Sao_Paulo']
  ]
};
