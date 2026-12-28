# Refaz os intermediários de algumas cenas, das poses-chave até a folha final. uso: bash arte/refazer.sh <pasta do site> <cenas...>
set -e; cd "$(dirname "$0")/.."; site="$1"; shift
for t in 1 2; do
  python arte/entremeios.py "$site/arte" $t "$@"
  (cd "$site" && CONC=6 LIMITE_MS=420000 node arte/gerar.mjs arte/lote-ent-$t.json 2>/dev/null)
done
