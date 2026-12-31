#!/usr/bin/env bash
# Instala ou atualiza o Apprende na VPS. Pode rodar mais de uma vez.
#   sudo ./deploy/instalar.sh --email voce@dominio  app + proxy + HTTPS do Let's Encrypt
#   sudo ./deploy/instalar.sh                       app + proxy, só HTTP
#   sudo ./deploy/instalar.sh --sem-proxy           só o app (proxy em outra máquina ou container)
# Com Docker Compose, o app roda em container. Sem ele, o nginx da VPS entrega os arquivos.
set -euo pipefail

EMAIL=""
PROXY=1
while [ $# -gt 0 ]; do
  case "$1" in
    --email) EMAIL="${2:?Informe o e-mail depois de --email}"; shift 2 ;;
    --sem-proxy) PROXY=0; shift ;;
    *) echo "Opção desconhecida: $1" >&2; exit 2 ;;
  esac
done
erro() { echo "ERRO: $*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || erro "rode com sudo."
cd "$(dirname "$0")/.."
command -v curl >/dev/null || erro "instale o curl: apt install curl"

[ -f .env ] || cp .env.example .env
PORTA=$(sed -n 's/^APP_PORT=//p' .env); PORTA=${PORTA:-8090}
BIND=$(sed -n 's/^APP_BIND=//p' .env); BIND=${BIND:-127.0.0.1}
[[ "$PORTA" =~ ^[0-9]+$ ]] || erro "APP_PORT inválida no .env: $PORTA"
TESTE=$BIND; [ "$BIND" = 0.0.0.0 ] && TESTE=127.0.0.1

eh_app() { local h; h=$(curl -fsS --max-time 3 "http://$TESTE:$1/" 2>/dev/null) && [[ "$h" == *"<title>Apprende</title>"* ]]; }
ocupada() { [ -n "$(ss -ltnH "sport = :$1")" ]; }
# se outro programa usa a porta, escolhe a próxima livre e anota no .env
if ocupada "$PORTA" && ! eh_app "$PORTA"; then
  LIVRE=$PORTA
  while ocupada "$LIVRE"; do LIVRE=$((LIVRE + 1)); [ "$LIVRE" -lt $((PORTA + 100)) ] || erro "nenhuma porta livre perto de $PORTA."; done
  echo "Porta $PORTA em uso por outro programa; usando $LIVRE"
  PORTA=$LIVRE
  if grep -q '^APP_PORT=' .env; then sed -i "s/^APP_PORT=.*/APP_PORT=$PORTA/" .env; else echo "APP_PORT=$PORTA" >> .env; fi
fi

ESTATICO=/etc/nginx/conf.d/apprende-app.conf
if docker compose version >/dev/null 2>&1 && [ ! -f "$ESTATICO" ]; then
  echo "Subindo o app em container, em $BIND:$PORTA"
  docker compose up -d --build || erro "o container não subiu. A mensagem do Docker está acima."
else
  command -v nginx >/dev/null && [ -d /etc/nginx/conf.d ] || erro "esta VPS não tem Docker Compose nem nginx. Instale um deles: apt install nginx"
  echo "Entregando o app pelo nginx da VPS, em $BIND:$PORTA"
  ANTES=""; [ -f "$ESTATICO" ] && ANTES=$(cat "$ESTATICO")
  sed -e "s#listen 80;#listen $BIND:$PORTA;#" -e "s#root /usr/share/nginx/html;#root $PWD/public;#" deploy/app.conf > "$ESTATICO"
  chmod -R a+rX public
  if ! nginx -t; then
    if [ -n "$ANTES" ]; then printf '%s\n' "$ANTES" > "$ESTATICO"; else rm -f "$ESTATICO"; fi
    erro "o nginx recusou a configuração, que foi desfeita. Os outros sites seguem como estavam."
  fi
  if systemctl is-active --quiet nginx 2>/dev/null; then systemctl reload nginx; else nginx -s reload 2>/dev/null || systemctl start nginx 2>/dev/null || nginx; fi
fi

OK=0
for _ in $(seq 1 20); do
  if eh_app "$PORTA"; then OK=1; break; fi
  sleep 1
done
[ "$OK" = 1 ] || erro "o app não respondeu em $TESTE:$PORTA."
echo "    app respondendo"

if [ "$PROXY" = 0 ]; then
  echo "Pronto. Aponte seu proxy para http://$TESTE:$PORTA"
  exit 0
fi
[ "$TESTE" = 127.0.0.1 ] || erro "com o proxy nesta VPS, use APP_BIND=127.0.0.1 no .env."
if [ -n "$EMAIL" ]; then
  exec bash deploy/proxy.sh --porta "$PORTA" --email "$EMAIL"
fi
exec bash deploy/proxy.sh --porta "$PORTA" --sem-https
