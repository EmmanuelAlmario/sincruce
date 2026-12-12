"""db/sincruce.db -> web/src/datos.json: lo que necesita el navegador (sin docentes, sin PDF)."""
import sqlite3, json, os
here = os.path.dirname(__file__); db = sqlite3.connect(os.path.join(here, 'sincruce.db'))
cl = {}
for i, cod, mat, bl in db.execute("""SELECT c.id, c.codigo, c.materia_id, json_object('d',b.dia,'a',b.ini,'b',b.fin,'s',COALESCE(s.codigo,''))
    FROM clase c JOIN bloque b ON b.clase_id=c.id LEFT JOIN salon s ON s.id=b.salon_id ORDER BY c.id, b.dia, b.ini"""):
    x = json.loads(bl); e = cl.setdefault(i, dict(c=cod, m=mat, b=[])); e['b'].append([x['d'], x['a'], x['b'], x['s']])
planes = {}
for pl, prog, sem, curso, jor, cid in db.execute("""SELECT p.codigo, p.programa, g.semestre, g.curso, g.jornada, gc.clase_id FROM grupo g JOIN plan p ON p.id=g.plan_id
    JOIN grupo_clase gc ON gc.grupo_id=g.id"""):
    if cid not in cl: continue
    p = planes.setdefault(pl, dict(nombre=prog, sem={})); p['sem'].setdefault(str(sem or 0), set()).add(cid)
for p in planes.values(): p['sem'] = {k: sorted(v) for k, v in p['sem'].items()}
mats = dict(db.execute('SELECT id, etiqueta FROM materia'))
usadas = {c['m'] for c in cl.values()}
out = dict(periodo='2026-2', materias={k: v for k, v in mats.items() if k in usadas}, clases=cl, planes=planes)
json.dump(out, open(os.path.join(here, '..', 'web', 'src', 'datos.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(cl), 'clases', len(planes), 'planes', os.path.getsize(os.path.join(here, '..', 'web', 'src', 'datos.json')) // 1024, 'KB')
