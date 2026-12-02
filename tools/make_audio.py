# Қазақша аудиогид: tools/texts.json → assets/audio/<хэш>.mp3 (edge-tts, kk-KZ-AigulNeural) + js/audio-keys.js
# 1) osascript -l JavaScript tools/collect_texts.js "$(pwd)"   2) python3 tools/make_audio.py
import asyncio, json, os, re
import edge_tts
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE = 'kk-KZ-AigulNeural'
# жазылуы → айтылуы (формулалар мен ағылшын терминдері сөзбен оқылады)
RULES = [
  ('KazLLM', 'Қаз эл-эл-эм'), ('LLM', 'эл-эл-эм'), ('alem.cloud', 'әлем клауд'), ('alem.ai', 'әлем эй-ай'), ('NVIDIA', 'Энвидиа'), ('ENIAC', 'Эниак'), ('Astana Hub', 'Астана хаб'),
  ('KazSat', 'ҚазСат'), ('Wi-Fi', 'вай-фай'), ('GPS', 'джи-пи-эс'), ('IoT', 'заттар интернеті'), ('PIN-код', 'пин-код'), ('PIN', 'пин'), ('FM ', 'эф-эм '), ('ISSAI', 'Иссай'),
  ('1011₂', 'бір нөл бір бір'), ('2⁵', 'екінің бесінші дәрежесі'), ('2⁸', 'екінің сегізінші дәрежесі'), ('10⁴', 'онның төртінші дәрежесі'), ('26³', 'жиырма алтының кубы'),
  ('d ≈ 3,57 · √h', 'дэ шамамен үш бүтін жүзден елу жеті көбейту аш-тың квадрат түбірі'), ('(h — метрмен, d — километрмен)', ''), ('√400', 'төрт жүздің түбірі'),
  ('(x + k) mod n', 'икс қосу ка, эн-ге бөлгендегі қалдық'), ('mod 42', 'қырық екіге бөлгендегі қалдық'), ('s = 0; i', 'эс тең нөл; и'), ('s = s + i', 'эс тең эс қосу и'), (' s неге', ' эс неге'),
  ('(1 байт = 8 бит)', 'Бір байт сегіз битке тең.'), ('(1 ГБ = 1024 МБ)', 'Бір гигабайт бір мың жиырма төрт мегабайтқа тең.'), ('(π ≈ 3,14)', 'Пи шамамен үш бүтін жүзден он төрт.'), ('π ≈ 3,14', 'пи шамамен үш бүтін жүзден он төрт'),
  ('(100 000 000 Гц)', ''), ('300 000 000 м/с', 'секундына үш жүз миллион метр'), ('200 000 км/с', 'секундына екі жүз мың километр'), ('300 000 км/с', 'секундына үш жүз мың километр'),
  ('100 Мбит/с', 'секундына жүз мегабит'), ('Мбит/с', 'мегабит секундына'), ('кВт·сағ', 'киловатт-сағат'), ('3 кВт', 'үш киловатт'), ('кВт', 'киловатт'), ('МВт', 'мегаватт'), ('МГц', 'мегагерц'),
  ('600 МБ', 'алты жүз мегабайт'), ('4 МБ', 'төрт мегабайт'), ('32 ГБ', 'отыз екі гигабайт'), (' МБ', ' мегабайт'), (' ГБ', ' гигабайт'), ('км/мин', 'километр минутына'), ('айн/мин', 'айналым минутына'),
  ('−28 м', 'минус жиырма сегіз метр'), ('+22 м', 'плюс жиырма екі метр'), ('°C', 'градус'), ('53°', 'елу үш градус'), ('90°', 'тоқсан градус'), ('1°', 'бір градус'), ('1 : 500', 'бірдің бес жүзге'),
  ('371,5 м', 'үш жүз жетпіс бір жарым метр'), ('1,5 токенге', 'бір жарым токенге'), ('x жүгі', 'икс жүгі'), ('x неше', 'икс неше'), ('x?', 'икс?'), ('≈', 'шамамен'), ('·', ' көбейту '), (' = ', ' тең '), (' : ', ' бөлу '), ('%', ' пайыз'),
]
def speak(t):
    for a, b in RULES: t = t.replace(a, b)
    t = re.sub(r'(\d) км\b', r'\1 километр', t); t = re.sub(r'(\d) см\b', r'\1 сантиметр', t); t = re.sub(r'(\d) м\b', r'\1 метр', t); t = re.sub(r'(\d) г\b', r'\1 грамм', t); t = re.sub(r'(\d) кг\b', r'\1 килограмм', t)
    return re.sub(r'\s+', ' ', t).strip()

def key(t):
    h = 0x811c9dc5
    for b in t.strip().encode('utf-8'): h ^= b; h = (h * 0x01000193) & 0xffffffff
    return '%08x' % h
async def one(t, path):
    for n in range(4):
        try:
            await edge_tts.Communicate(speak(t), VOICE, rate='-4%').save(path)
            if os.path.getsize(path) > 1000: return True
        except Exception as e: print('  қате:', e); await asyncio.sleep(2 + n * 3)
    return False
async def main():
    texts = json.load(open(os.path.join(ROOT, 'tools/texts.json'), encoding='utf-8'))
    d = os.path.join(ROOT, 'assets/audio'); os.makedirs(d, exist_ok=True)
    keys = {}
    for i, t in enumerate(dict.fromkeys(texts)):
        k = key(t); p = os.path.join(d, k + '.mp3')
        if not (os.path.exists(p) and os.path.getsize(p) > 1000):
            ok = await one(t, p); print(i, k, 'OK' if ok else 'FAIL', t[:50], flush=True)
            if not ok: continue
        keys[k] = 1
    open(os.path.join(ROOT, 'js/audio-keys.js'), 'w').write('window.AUDIO_KEYS=' + json.dumps(keys) + ';\n')
    print('барлығы:', len(keys))
asyncio.run(main())
