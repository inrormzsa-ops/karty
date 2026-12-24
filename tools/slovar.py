#!/usr/bin/env python3
"""slovar.py ИСХОДНИК.json ПАПКА: раскладывает старые файлы словаря (ответ моста до 24.12.2026) по темам.
Папка = группа, файл = коллекция. Один вид карточки: «слово [чтение];перевод». Повторы убираются, порядок тем задан здесь."""
import json, os, re, sys

src = {f['name'][:-4]: [l.strip() for l in f['text'].splitlines() if l.strip()] for f in json.load(open(sys.argv[1]))['files']}
S = lambda n: 'Spanish_02_%02d' % n
D = lambda n: '2026-12-11_%02d_ES_RU' % n
BR = re.compile(r'\s*[\[(]([^\])]*[а-яё][^\])]*)[\])]\s*$', re.I)

def word(q): return BR.sub('', q).strip()
def norm(q): return word(q).lower().strip('.¡!¿? …')
def reading(t):
    t = re.sub('[АЕИОУЭЮЯ]', lambda m: m[0].lower() + '\u0301', t)      # «эстОй» → «эсто́й»
    return t.replace('в', 'б').replace('В', 'Б').replace('э́йя', 'э́йа').replace('э́йяс', 'э́йас')

# Чтение для слов, у которых его не было
READ = dict(x.split('=') for x in '''el sustantivo=эль сустанти́бо|el género=эль хэ́нэро|la cosa=ла ко́са|el elemento=эль элэмэ́нто|el artículo=эль арти́куло|el adjetivo=эль адхэти́бо|el demostrativo=эль дэмострати́бо|el edificio=эль эдифи́сьо|la taza=ла та́са|la regla=ла рэ́гла|la casa=ла ка́са|el objeto=эль обхэ́то|el concepto=эль консэ́пто|el sentimiento=эль сэнтимье́нто|el florero=эль флорэ́ро|el pañuelo=эль паньуэ́ло|el vaso=эль ба́со|la mesa=ла мэ́са|la ventana=ла бэнта́на|el enunciado=эль энунсья́до|la terminación=ла тэрминасьо́н|la pluma=ла плу́ма|el piso=эль пи́со|el mundo=эль му́ндо|el regalo=эль рэга́ло|el problema=эль проблэ́ма|el clima=эль кли́ма|el planeta=эль планэ́та|el programa=эль програ́ма|el sofá=эль софа́|el esquema=эль эскэ́ма|el poema=эль поэ́ма|el sistema=эль систэ́ма|el tema=эль тэ́ма|la crema=ла крэ́ма|la foto=ла фо́то|la fotografía=ла фотографи́а|la motocicleta=ла мотосиклэ́та|la radio=ла рра́дьо|el masaje=эль маса́хэ|el garaje=эль гара́хэ|el paisaje=эль пайса́хэ|el pasaje=эль паса́хэ|la mayoría=ла майори́а|el peaje=эль пэа́хэ|el potaje=эль пота́хэ|el amor=эль амо́р|el error=эль эрро́р|el olor=эль оло́р|el sabor=эль сабо́р|el terror=эль тэрро́р|la canción=ла кансьо́н|la relación=ла рэласьо́н|la traducción=ла традуксьо́н|la expresión=ла эспрэсьо́н|la prisión=ла присьо́н|la televisión=ла тэлэбисьо́н|la bondad=ла бонда́д|la verdad=ла бэрда́д|la amistad=ла амиста́д|la lealtad=ла лэальта́д|la libertad=ла либэрта́д|el resto=эль рэ́сто|el caso=эль ка́со|la forma=ла фо́рма|el diccionario=эль диксьона́рьо|el café=эль кафэ́|el champú=эль чампу́|el esquí=эль эски́|¿Y tú, de dónde eres?=и ту дэ до́ндэ э́рэс|Estoy bien, gracias=эсто́й бьен гра́сьас|Soy ruso=сой ру́со|Nos vemos=нос бэ́мос|Que tengas un buen día=кэ тэ́нгас ун буэ́н ди́а|¿Puedes repetir, por favor?=пуэ́дэс рэпэти́р пор фабо́р|Muy bien=муй бьен|Estoy un poco cansado=эсто́й ун по́ко канса́до|¿Cómo estás hoy?=ко́мо эста́с ой|¿Dónde vives?=до́ндэ би́бэс|¿Qué haces?=кэ а́сэс|Estoy aprendiendo español=эсто́й апрэндье́ндо эспаньо́ль|Bien=бьен|¿Y tú, cómo estás?=и ту ко́мо эста́с'''.split('|'))
# Правки перевода и чтения
FIX = {'la comida': ('ла коми́да', 'еда; обед'), 'la tortilla': ('ла торти́йа', 'испанский омлет с картошкой; лепёшка (в Мексике)'),
  'mil': ('миль', '1000'), 'por la tarde': ('пор ла та́рдэ', 'днём, вечером (до темноты)'), 'por la noche': ('пор ла но́чэ', 'вечером, ночью'),
  'el pasaje': ('эль паса́хэ', 'проезд, билет; проход'), '¿por qué?': ('пор кэ́', 'почему?'), 'dos mil': ('дос миль', '2000'),
  '¡buen provecho!': ('буэ́н пробэ́чо', 'Приятного аппетита!'), 'la oferta': ('ла офэ́рта', 'скидка, акция; предложение'),
  'tener suerte': ('тэнэ́р суэ́ртэ', 'везти (быть удачливым)'), 'a máquina': ('а ма́кина', 'на машине, машинным способом'),
  'el diente': ('эль дье́нтэ', 'зуб'), 'la televisión': ('ла тэлэбисьо́н', 'телевидение, телевизор')}
# Лишнее: склейки нескольких карточек, имя
DROP = lambda q, a: 'mañana / por la noche' in q or 'mañana / noche' in q or q.startswith(('temprano / tarde', 'ir al trabajo / a la', 'Me llamo Stas'))

def cards(name, *cut):
    out = []
    L = src[name]
    for l in (L[slice(*cut)] if cut else L):
        sep = ';' if ';' in l and ' — ' not in l.split(';')[0] else ' — '
        q, a = l.split(sep, 1); q, a = q.strip(), a.strip()
        if DROP(q, a): continue
        m = BR.search(q); w = word(q); r = reading(m[1]) if m else READ.get(w)
        if w.lower() in FIX: r, a = FIX[w.lower()]
        out.append((w, r, a))
    return out
def pick(name, *words):
    c = {norm(w): (w, r, a) for w, r, a in cards(name)}
    return [c[norm(w)] for w in words]

d7 = cards(D(7)); hora = [c for c in d7 if c[0].startswith(('¿Qué hora', 'Son las', 'Es la', 'A las'))]
rut_f = [c for c in d7 if c not in hora and (c[0][0].isupper() or c[0][0] == '¿')]
rut_w = [c for c in d7 if c not in hora and c not in rut_f]
d5, d6, d8 = cards(D(5)), cards(D(6)), cards(D(8))
P6 = ('despertarse','levantarse','lavarse','ducharse','cepillarse los dientes','vestirse','salir de casa','estudiar','volver a casa','hacer la tarea','pasear','hacer deporte','ver la televisión','leer un libro','acostarse','por la mañana')
food15 = cards(S(15), 0, 19)
TREE = [  # порядок важен: слово остаётся в первой теме, где встретилось
 ('01 Основы', [('Приветствия', cards(S(13))), ('Разговор', cards(D(3), 11, 25) + [c for c in d6 if c[0] in ('por favor', '¡Gracias!')]), ('Местоимения и связки', cards(S(12)))]),
 ('02 Глаголы', [('Глаголы 1', cards(S(1))), ('Глаголы 2', cards(S(2)) + pick(D(8), 'dibujar', 'compartir', 'recibir') + pick(D(2), 'cocinar', 'descansar', 'trabajar')),
   ('Ser и estar', cards(D(1), 0, 12)), ('Tener', cards('Tener_ES_RU')), ('Неправильные глаголы', cards('Irregular_verbs_01'))]),
 ('03 Числа и время', [('Числа 0-20', cards('Numeros_ES_RU', 0, 21)), ('Числа от 21', cards('Numeros_ES_RU', 21, None) + cards(D(1), 12, 24)), ('Порядок и доли', cards(S(3), 30, None)),
   ('Дни и месяцы', cards(S(4))), ('Который час', hora + pick('A_ES_RU_01', 'A la una', 'A las dos', 'A las siete', 'A las ocho y media', '¿A qué hora?'))]),
 ('04 Дом', [('Мебель и вещи', cards(D(1), 24, None) + cards(D(2), 0, 9)), ('Комнаты', cards(D(2), 29, None) + cards(D(3), 0, 11)), ('Быт', cards(S(15), 19, None) + pick(D(8), 'las escaleras', 'subir las escaleras')),
   ('Описание дома', cards(D(2), 9, 19)), ('Где находится', cards(D(2), 19, 26) + cards('A_ES_RU_03') + pick(D(8), 'cerca de aquí'))]),
 ('05 Еда', [('Фрукты и овощи', cards(D(3), 25, None) + cards(D(4), 0, 16)), ('Блюда и продукты', cards(D(4), 16, None)), ('Напитки, сладкое, посуда', d5[:16]),
   ('Продукты и кафе', food15), ('Говорим о еде', d5[16:] + d6[2:14])]),
 ('06 Распорядок дня', [('Действия', pick(D(6), *P6) + rut_w + pick(D(8), 'tarde')), ('Фразы', rut_f + pick(D(8), 'Normalmente me levanto a las siete', 'Desayuno a las ocho'))]),
 ('07 Люди и здоровье', [('Семья и люди', cards(S(5))), ('Тело и здоровье', cards(S(6)))]),
 ('08 Город и дорога', [('Город', cards(S(7))), ('Транспорт и направления', cards(S(8)))]),
 ('09 Покупки', [('Покупки и одежда', cards(S(9)))]),
 ('10 Описания и природа', [('Цвета и качества', cards(S(10))), ('Погода и природа', cards(S(11)) + cards('Pogoda_ES_RU'))]),
 ('11 Учёба и работа', [('Учёба и работа', cards(S(14)) + pick(D(8), 'cartas', 'los mensajes'))]),
 ('12 Выражения', [('Устойчивые выражения', d8[3:18]), ('Предлог A, фразы', cards('A_ES_RU_01')), ('Предлог A, выражения', cards('A_ES_RU_02'))]),
 ('13 Род существительных', [('Мужской и женский 1', cards('Spanish_words_01')), ('Мужской и женский 2', cards('Spanish_words_02')), ('Мужской и женский 3', cards('Spanish_words_03'))]),
]
seen, n, dup, noread = {}, 0, 0, []
for g, fs in TREE:
    os.makedirs(f'{sys.argv[2]}/{g}', exist_ok=True)
    for i, (name, cs) in enumerate(fs, 1):
        out = []
        for w, r, a in cs:
            k = norm(w)
            if k in seen: dup += 1; continue
            seen[k] = 1; out.append(f'{w} [{r}];{a}' if r else f'{w};{a}')
            if not r: noread.append(w)
        n += len(out)
        open(f'{sys.argv[2]}/{g}/{i} {name}.txt', 'w').write('\n'.join(out) + '\n')
        print(len(out), g, '/', name)
print('карточек', n, 'повторов убрано', dup, 'без чтения', noread)
lost = {(norm(l.split(';')[0].split(' — ')[0]), f) for f, L in src.items() if f != 'Tener_RU_ES' for l in L} 
print('не попали', sorted(x for x in lost if x[0] not in seen))
