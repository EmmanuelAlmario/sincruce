#!/bin/sh
# Sirve web/ (sitio estático autocontenido). Abre http://localhost:4800/
cd "$(dirname "$0")/web" && python3 -m http.server 4800
