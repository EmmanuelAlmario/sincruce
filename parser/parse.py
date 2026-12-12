"""PDF de horario (grilla «# CLASE») -> data/bloques.json. Uso: python3 parse.py carpeta_con_pdfs
Lee posiciones de palabras (pdftotext -bbox) y asigna cada palabra al día por su columna.
No guarda nombres de docentes: solo se toma el salón que sigue a la hora."""
import re, json, subprocess, sys, glob, os
from xml.etree import ElementTree as ET
DAYS = ['LUNES','MARTES','MIERCOLES','JUEVES','VIERNES','SABADO']
norm = lambda t: t.upper().replace('É','E').replace('Á','A')
TIME = re.compile(r'^\d{1,2}:\d{2}$'); ROOM = re.compile(r'^[A-Z]{3,}_?[A-Z0-9]+$')
HDR = ('CICLO','PROGRAMA','PLAN','SEMESTRE','CURSO','JORNADA')

def words(pdf):
    x = subprocess.run(['pdftotext','-bbox',pdf,'-'],capture_output=True,text=True).stdout
    x = re.sub(r'<!DOCTYPE[^>]*>','',x); x = re.sub(r'xmlns="[^"]*"','',x)
    for pg in ET.fromstring(x).iter('page'):
        yield [((w.text or ''),float(w.get('xMin')),float(w.get('yMin')),float(w.get('xMax'))) for w in pg.iter('word')]

def header(W):
    h = {}
    for k in HDR:
        l = next((w for w in W if w[0] == k), None)
        if l: h[k] = ' '.join(w[0] for w in sorted((w for w in W if abs(w[2]-l[2]) < 3 and w[1] > l[3]), key=lambda w: w[1]))
    return h

def page(W):
    h = header(W)
    hdr = {norm(w[0]): (w[1]+w[3])/2 for w in W if norm(w[0]) in DAYS}
    if len(hdr) < 5 or 'SEMESTRE' not in h: return h, []
    hy = min(w[2] for w in W if norm(w[0]) in DAYS)
    x0 = min(hdr.values()) - 60
    cols = {d: [] for d in hdr}
    for t, a, y, b in W:
        if y <= hy + 2 or (a+b)/2 < x0: continue
        cols[min(hdr, key=lambda k: abs(hdr[k]-(a+b)/2))].append((y, a, t))
    out = []
    for d, ws in cols.items():
        seg = []
        for y, a, t in sorted(ws):
            if t in ('#', '#CLASE'): seg.append([] if t == '#' else ['CLASE'])
            elif seg: seg[-1].append(t)
        for s in seg:
            if len(s) < 3 or s[0] != 'CLASE': continue
            if not s[1].isdigit():  # «CLASE PARALELA 3844 INGLES IX»
                k = next((i for i, t in enumerate(s[:4]) if t.isdigit()), None)
                if k is None: continue
                s = ['CLASE'] + s[k:]
            ti = next((i for i, t in enumerate(s) if TIME.match(t)), None)
            if ti is None: continue
            rest = [t for t in s[ti:] if t not in ('-', '–')]
            hh = [t for t in rest if TIME.match(t)][:2]
            if len(hh) < 2: continue
            after = rest[rest.index(hh[1])+1:]
            room = next((t for t in after if ROOM.match(t) and '_' in t), '')
            if not room and after[:3] and norm(' '.join(after[:3])).startswith('SALA DE SIST'): room = 'SALA DE SISTEMAS'
            out.append(dict(clase=s[1], materia=' '.join(s[2:ti]), dia=DAYS.index(d), ini=hh[0].zfill(5), fin=hh[1].zfill(5), salon=room))
    return h, out

if __name__ == '__main__':
    res, log = [], []
    for pdf in sorted(glob.glob(sys.argv[1] + '/*.pdf')):
        n = 0
        for W in words(pdf):
            h, bl = page(W)
            for b in bl:
                res.append(dict(archivo=os.path.basename(pdf), ciclo=h.get('CICLO',''), programa=h.get('PROGRAMA',''), plan=h.get('PLAN',''),
                                semestre=h.get('SEMESTRE',''), curso=h.get('CURSO',''), jornada=h.get('JORNADA',''), **b))
            n += len(bl)
        log.append((os.path.basename(pdf), n))
    json.dump(res, open(os.path.join(os.path.dirname(__file__), '..', 'data', 'bloques.json'), 'w'), ensure_ascii=False)
    print(len(res), 'bloques'); [print(n, f) for f, n in log if n == 0]
    print('archivos con datos:', sum(1 for _, n in log if n), 'de', len(log))
