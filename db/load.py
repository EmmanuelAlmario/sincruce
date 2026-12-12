"""data/bloques.json -> db/sincruce.db (+ web/datos.json). Normaliza periodo, plan, materia y salón."""
import json, re, sqlite3, os, unicodedata, collections
here = os.path.dirname(__file__); root = os.path.join(here, '..')
quita = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn')
mins = lambda h: int(h[:2]) * 60 + int(h[3:])
SALON = re.compile(r'\b([A-Z]{3,}_[A-Z0-9]+)\b')

def periodo(c): return '2026-2' if re.match(r'^(2663|2026-2)', c.strip()) else c.strip()
def materia(n):
    n = SALON.sub('', quita(n).upper()); n = re.sub(r'[^A-Z0-9 ]+', ' ', n)
    return re.sub(r'\s+', ' ', n).strip()
def plan(b):
    p = re.sub(r'\s+', '', b['plan']).upper()
    return p if re.fullmatch(r'[A-Z0-9]{3,}(_[A-Z0-9]+)?', p) and not p.startswith('EGRESADOS') else 'SIN_PLAN'
def semestre(s):
    m = re.search(r'(\d+)', s); return int(m.group(1)) if m else None

def main():
    bl = json.load(open(os.path.join(root, 'data', 'bloques.json')))
    dbp = os.path.join(here, 'sincruce.db')
    if os.path.exists(dbp): os.remove(dbp)
    db = sqlite3.connect(dbp); db.executescript(open(os.path.join(here, 'schema.sql')).read())
    ids = {}
    def get(tabla, clave, cols):
        if (tabla, clave) not in ids:
            ids[(tabla, clave)] = db.execute(f'INSERT INTO {tabla}({",".join(cols)}) VALUES({",".join("?"*len(cols))})', clave).lastrowid
        return ids[(tabla, clave)]
    def mat_id(m, e):  # la clave es el nombre sin tildes; la etiqueta se corrige abajo si otra aparición trae tildes
        if ('mat', m) not in ids: ids[('mat', m)] = get('materia', (m, e), ['nombre', 'etiqueta'])
        return ids[('mat', m)]
    malos = 0; vistos = set()
    for b in bl:
        ini, fin = mins(b['ini']), mins(b['fin'])
        if fin <= ini: malos += 1; continue
        etq = re.sub(r'\s+', ' ', SALON.sub('', b['materia'])).strip(); mat = materia(b['materia']); sal = b['salon'] or (SALON.search(b['materia'].upper()) or [None, ''])[1]
        if not mat: malos += 1; continue
        if not quita(etq) == etq: db.execute('UPDATE materia SET etiqueta=? WHERE nombre=?', (etq, mat))
        pid = get('periodo', (periodo(b['ciclo']),), ['codigo'])
        if ('pl', plan(b)) not in ids: ids[('pl', plan(b))] = get('plan', (plan(b), re.sub(r'\s+', ' ', b['programa']).strip()), ['codigo', 'programa'])
        plid = ids[('pl', plan(b))]
        # el mismo plan puede aparecer con otro nombre de programa: se queda el primero
        g = get('grupo', (pid, plid, semestre(b['semestre']), b['curso'].strip(), quita(b['jornada']).upper().split('–')[0].strip()), ['periodo_id', 'plan_id', 'semestre', 'curso', 'jornada'])
        # una clase se identifica por (periodo, código) y se comparte entre grupos; si el PDF la nombra distinto, gana el primer nombre
        if ('cl', pid, b['clase']) not in ids: ids[('cl', pid, b['clase'])] = get('clase', (pid, b['clase'], mat_id(mat, etq)), ['periodo_id', 'codigo', 'materia_id'])
        c = ids[('cl', pid, b['clase'])]
        db.execute('INSERT OR IGNORE INTO grupo_clase VALUES(?,?)', (g, c))
        sid = get('salon', (sal, re.split(r'_', sal)[0]), ['codigo', 'sede']) if sal else None
        k = (c, b['dia'], ini)
        if k in vistos: continue
        vistos.add(k); db.execute('INSERT INTO bloque(clase_id,dia,ini,fin,salon_id) VALUES(?,?,?,?,?)', (c, b['dia'], ini, fin, sid))
    db.commit()
    # --- comprobaciones
    n = lambda q: db.execute(q).fetchone()[0]
    assert n('SELECT COUNT(*) FROM bloque WHERE fin<=ini') == 0
    sw = db.execute("""SELECT b.dia,b.ini,b.fin,s.codigo FROM bloque b JOIN clase c ON c.id=b.clase_id JOIN grupo_clase gc ON gc.clase_id=c.id JOIN grupo g ON g.id=gc.grupo_id
        JOIN materia m ON m.id=c.materia_id JOIN salon s ON s.id=b.salon_id JOIN plan p ON p.id=g.plan_id
        WHERE g.curso='142' AND m.nombre='PRECALCULO' AND p.codigo='TDSOF_2022' ORDER BY b.dia""").fetchall()
    assert sw == [(0, 420, 510, 'ADPSB_D401'), (2, 645, 735, 'AULSB_C301')], sw
    print({t: n(f'SELECT COUNT(*) FROM {t}') for t in ('periodo', 'plan', 'grupo', 'materia', 'salon', 'clase', 'bloque')}, 'descartados', malos)
    print('clases compartidas por más de un grupo:', n('SELECT COUNT(*) FROM (SELECT clase_id FROM grupo_clase GROUP BY clase_id HAVING COUNT(*)>1)'))
    print('clases sin ningún bloque:', n('SELECT COUNT(*) FROM clase WHERE id NOT IN (SELECT clase_id FROM bloque)'))
    print('bloques sin salón:', n('SELECT COUNT(*) FROM bloque WHERE salon_id IS NULL'))

if __name__ == '__main__': main()
