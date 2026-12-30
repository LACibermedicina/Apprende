#!/usr/bin/env bash
# Instala ou atualiza o Apprende na VPS. Pode rodar mais de uma vez.
#   sudo ./deploy/instalar.sh                      app + proxy nginx (HTTP)
#   sudo ./deploy/instalar.sh --email voce@dominio  idem, com HTTPS do Let's Encrypt
#   sudo ./deploy/instalar.sh --sem-proxy           só o app (proxy em outra máquina, Caddy, Traefik)
set -euo pipefail

DOMINIO=apprende.m3d.pro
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

echo "1/3 Subindo o app em $BIND:$PORTA"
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

echo "2/3 Configurando o proxy de $DOMINIO"
command -v nginx >/dev/null || erro "nginx não encontrado. Instale com: apt install nginx. Com outro proxy, use --sem-proxy."
[ "$BIND" = 127.0.0.1 ] || [ "$BIND" = 0.0.0.0 ] || erro "com o proxy nesta VPS, use APP_BIND=127.0.0.1 no .env."
if [ -d /etc/nginx/sites-available ]; then
  ARQ=/etc/nginx/sites-available/$DOMINIO.conf; LINK=/etc/nginx/sites-enabled/$DOMINIO.conf
else
  ARQ=/etc/nginx/conf.d/$DOMINIO.conf; LINK=""
fi
OUTRO=$(grep -RlsE "server_name[^;]*[[:space:]]$DOMINIO([[:space:];])" /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null | grep -vxF -e "$ARQ" -e "${LINK:-$ARQ}" || true)
[ -z "$OUTRO" ] || erro "$DOMINIO já está configurado em: $OUTRO. Nada foi alterado no nginx."
if [ -f "$ARQ" ]; then
  # preserva o HTTPS que o certbot já escreveu; só acerta a porta
  cp "$ARQ" "$ARQ.anterior"
  sed -i -E "s#proxy_pass http://127\.0\.0\.1:[0-9]+;#proxy_pass http://127.0.0.1:$PORTA;#" "$ARQ"
  NOVO=0
else
  sed "s/__PORTA__/$PORTA/" deploy/nginx-proxy.conf > "$ARQ"
  # VPS sem IPv6: o nginx não aceita a linha listen [::]
  [ -s /proc/net/if_inet6 ] || sed -i '/listen \[::\]/d' "$ARQ"
  NOVO=1
fi
[ -z "$LINK" ] || ln -sfn "$ARQ" "$LINK"
if ! nginx -t; then
  if [ "$NOVO" = 1 ]; then rm -f "$ARQ" ${LINK:+"$LINK"}; else mv "$ARQ.anterior" "$ARQ"; fi
  erro "o nginx recusou a configuração, que foi desfeita. Os outros sites seguem como estavam."
fi
rm -f "$ARQ.anterior"
if command -v systemctl >/dev/null && systemctl is-active --quiet nginx; then systemctl reload nginx; else nginx -s reload; fi

echo "3/3 HTTPS"
if [ -n "$EMAIL" ]; then
  command -v certbot >/dev/null || erro "certbot não encontrado. Instale com: apt install certbot python3-certbot-nginx"
  getent hosts "$DOMINIO" >/dev/null || erro "o DNS de $DOMINIO ainda não responde. Crie o registro A e rode de novo."
  certbot --nginx -d "$DOMINIO" -m "$EMAIL" --agree-tos --redirect --non-interactive --keep-until-expiring
  echo "Pronto: https://$DOMINIO"
else
  echo "Pronto em HTTP. Para HTTPS: sudo ./deploy/instalar.sh --email voce@dominio"
fi
