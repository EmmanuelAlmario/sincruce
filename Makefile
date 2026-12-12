# make datos: PDFs -> bloques.json -> sincruce.db -> web/datos.json ; make test: comprobaciones
PDFS ?= pdfs
datos:
	python3 -I parser/parse.py $(PDFS) && python3 -I db/load.py && python3 -I db/export.py
test:
	node solver/solver.test.mjs && python3 -I db/load.py >/dev/null && echo "ok · carga y dato de Software verificados"
serve:
	./serve.sh

test-api:
	cd api && mvn -q -B test
