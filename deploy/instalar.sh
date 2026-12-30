#!/usr/bin/env bash
# Instala ou atualiza o Apprende na VPS. Pode rodar mais de uma vez.
#   sudo ./deploy/instalar.sh                      app + proxy nginx (HTTP)
#   sudo ./deploy/instalar.sh --email voce@dominio  idem, com HTTPS do Let's Encrypt
#   sudo ./deploy/instalar.sh --sem-proxy           só o app (proxy em outra máquina, Caddy, Traefik)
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
docker compose version >/dev/null 2>&1 || erro "Docker com Compose não encontrado. Veja https://docs.docker.com/engine/install/"

[ -f .env ] || cp .env.example .env
PORTA=$(sed -n 's/^APP_PORT=//p' .env); PORTA=${PORTA:-8090}
BIND=$(sed -n 's/^APP_BIND=//p' .env); BIND=${BIND:-127.0.0.1}
[[ "$PORTA" =~ ^[0-9]+$ ]] || erro "APP_PORT inválida no .env: $PORTA"

echo "Subindo o app em $BIND:$PORTA"
docker compose up -d --build || erro "o app não subiu. Se a porta $PORTA está em uso, troque APP_PORT no .env."
TESTE=$BIND; [ "$BIND" = 0.0.0.0 ] && TESTE=127.0.0.1
OK=0
for _ in $(seq 1 20); do
  if curl -fsS "http://$TESTE:$PORTA/saude" >/dev/null 2>&1; then OK=1; break; fi
  sleep 1
done
[ "$OK" = 1 ] || { docker compose logs --tail 30; erro "o app não respondeu."; }
echo "    app respondendo"

if [ "$PROXY" = 0 ]; then
  echo "Pronto. Aponte seu proxy para http://$TESTE:$PORTA"
  exit 0
fi

[ "$BIND" = 127.0.0.1 ] || [ "$BIND" = 0.0.0.0 ] || erro "com o proxy nesta VPS, use APP_BIND=127.0.0.1 no .env."
if [ -n "$EMAIL" ]; then
  exec bash deploy/proxy.sh --porta "$PORTA" --email "$EMAIL"
fi
exec bash deploy/proxy.sh --porta "$PORTA" --sem-https
