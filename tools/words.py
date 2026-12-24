#!/usr/bin/env python3
"""words.py: забирает словарь у моста и пишет words.json, запас, с которого приложение открывается сразу. Запускать после больших правок на Диске."""
import json, os, re, time, urllib.request
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
u = re.search(r"const BRIDGE = '([^']+)'", open(R + '/index.html').read())[1]
j = json.load(urllib.request.urlopen(u, timeout=120))
assert j.get('ok') and len(j['files']) >= 10, 'мост отдал мало файлов, words.json не трогаю'
j['files'].sort(key=lambda f: (f['path'], f['name'])); j['gen'] = int(time.time() * 1000)
json.dump(j, open(R + '/words.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(j['files']), 'файлов', sum(len([l for l in f['text'].splitlines() if l.strip()]) for f in j['files']), 'карточек')
