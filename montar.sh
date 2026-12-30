#!/bin/sh
# Monta Facilitador.zip: a extensao mais uma copia da tela
set -e
cd "$(dirname "$0")"; D=$(mktemp -d); cp -r extensao "$D/Facilitador"; T="$D/Facilitador/tela"; mkdir "$T"
cp -r tela.js tela.css config.js supabase.js fotos "$T"; cp extensao/icone.png "$T"
sed -e 's#extensao/icone.png#icone.png#' -e 's#<script src="config.js">#<script src="../ponte.js"></script>\n&#' index.html > "$T/index.html"
rm -f Facilitador.zip; Z="$PWD/Facilitador.zip"; (cd "$D/Facilitador" && zip -qr "$Z" .); rm -rf "$D"
