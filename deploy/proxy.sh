#!/usr/bin/env bash
# Liga apprende.m3d.pro ao Apprende já instalado nesta VPS. Não mexe no app nem nos outros sites.
#   sudo bash proxy.sh                     descobre a porta sozinho
#   sudo bash proxy.sh --porta 8090        informa a porta do app
#   sudo bash proxy.sh --email voce@dominio  e-mail do certificado HTTPS (Let's Encrypt)
#   sudo bash proxy.sh --sem-https         só HTTP
set -euo pipefail

DOMINIO=apprende.m3d.pro
PORTA=""
EMAIL=""
HTTPS=1
while [ $# -gt 0 ]; do
  case "$1" in
    --porta) PORTA="${2:?Informe a porta depois de --porta}"; shift 2 ;;
    --email) EMAIL="${2:?Informe o e-mail depois de --email}"; shift 2 ;;
    --sem-https) HTTPS=0; shift ;;
    *) echo "Opção desconhecida: $1" >&2; exit 2 ;;
  esac
done
erro() { echo "ERRO: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || erro "rode com sudo."
command -v curl >/dev/null || erro "instale o curl: apt install curl"

echo "1/3 Procurando o Apprende"
mostra_app() { local html; html=$(curl -fsS --max-time "$2" "$1" 2>/dev/null) && [[ "$html" == *"<title>Apprende</title>"* ]]; }
eh_app() { mostra_app "http://127.0.0.1:$1/" 3; }
if [ -n "$PORTA" ]; then
  [[ "$PORTA" =~ ^[0-9]+$ ]] || erro "porta inválida: $PORTA"
  eh_app "$PORTA" || erro "o Apprende não respondeu em 127.0.0.1:$PORTA."
else
  for p in 8090 $(ss -ltnH | awk '{print $4}' | sed 's/.*://' | sort -un | grep -vxE '22|25|53|80|443|3306|5432|6379|27017'); do
    if eh_app "$p"; then PORTA=$p; break; fi
  done
  [ -n "$PORTA" ] || erro "o Apprende não está respondendo em nenhuma porta desta VPS. Instale o app primeiro: veja o README, seção Instalar na VPS."
fi
echo "    encontrado em 127.0.0.1:$PORTA"

echo "2/3 Configurando o proxy"
QUEM=$(ss -ltnpH '( sport = :80 or sport = :443 )' | grep -oE '"[^"]+"' | tr -d '"' | sort -u | tr '\n' ' ' || true)
case " $QUEM" in
  *" nginx "*) TIPO=nginx ;;
  *" caddy "*) TIPO=caddy ;;
  " ") if command -v nginx >/dev/null; then TIPO=nginx; else erro "nenhum servidor web nas portas 80 e 443. Instale o nginx (apt install nginx) e rode de novo."; fi ;;
  *) echo "As portas 80 e 443 são atendidas por: $QUEM" >&2
     if command -v docker >/dev/null; then docker ps --format '  {{.Names}}  {{.Image}}  {{.Ports}}' 2>/dev/null | grep -E ':(80|443)->' >&2 || true; fi
     erro "este proxy precisa de configuração própria. Nada foi alterado." ;;
esac

if [ "$TIPO" = caddy ]; then
  ARQ=/etc/caddy/Caddyfile
  [ -f "$ARQ" ] || erro "Caddy em uso, mas $ARQ não existe. Nada foi alterado."
  grep -qF "$DOMINIO" "$ARQ" && erro "$DOMINIO já aparece em $ARQ. Nada foi alterado."
  cp -p "$ARQ" "$ARQ.antes-apprende"
  printf '\n%s {\n\treverse_proxy 127.0.0.1:%s\n}\n' "$DOMINIO" "$PORTA" >> "$ARQ"
  if ! caddy validate --config "$ARQ" --adapter caddyfile >/dev/null 2>&1 || ! systemctl reload caddy; then
    cp -p "$ARQ.antes-apprende" "$ARQ"
    erro "o Caddy recusou a configuração, que foi desfeita."
  fi
  echo "3/3 HTTPS: o Caddy emite o certificado sozinho"
  echo "Pronto: https://$DOMINIO (pode levar um minuto)"
  exit 0
fi

if ! command -v nginx >/dev/null || [ ! -d /etc/nginx ]; then erro "o nginx desta VPS roda dentro de um container e precisa de configuração própria. Nada foi alterado."; fi
if [ -d /etc/nginx/sites-available ]; then
  ARQ=/etc/nginx/sites-available/$DOMINIO.conf; LINK=/etc/nginx/sites-enabled/$DOMINIO.conf
else
  ARQ=/etc/nginx/conf.d/$DOMINIO.conf; LINK=""
fi
OUTRO=$(grep -RlsE "server_name[^;]*[[:space:]]$DOMINIO([[:space:];])" /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null | grep -vxF -e "$ARQ" -e "${LINK:-$ARQ}" || true)
[ -z "$OUTRO" ] || erro "$DOMINIO já está configurado em: $OUTRO. Nada foi alterado no nginx."
if [ -f "$ARQ" ]; then
  # preserva o HTTPS que o certbot já escreveu; só acerta a porta
  cp -p "$ARQ" "$ARQ.anterior"
  sed -i -E "s#proxy_pass http://127\.0\.0\.1:[0-9]+;#proxy_pass http://127.0.0.1:$PORTA;#" "$ARQ"
  NOVO=0
else
  sed "s/__PORTA__/$PORTA/" > "$ARQ" <<'NGINX'
# Proxy reverso de apprende.m3d.pro. O certbot acrescenta o HTTPS neste arquivo.
map $http_upgrade $apprende_conexao {
    default upgrade;
    ''      '';
}

server {
    listen 80;
    listen [::]:80;
    server_name apprende.m3d.pro;

    access_log /var/log/nginx/apprende.access.log;
    error_log  /var/log/nginx/apprende.error.log;

    location / {
        proxy_pass http://127.0.0.1:__PORTA__;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        # pronto para chat e salas ao vivo (WebSocket)
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $apprende_conexao;
        proxy_read_timeout 300s;
    }
}
NGINX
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
if [[ " $QUEM" != *" nginx "* ]]; then
  # nada atendia as portas 80 e 443: liga o nginx
  systemctl start nginx 2>/dev/null || nginx
elif systemctl is-active --quiet nginx 2>/dev/null; then
  systemctl reload nginx
else
  nginx -s reload
fi
sleep 1
curl -sL -o /dev/null --max-time 5 -H "Host: $DOMINIO" http://127.0.0.1/ || erro "o nginx não respondeu na porta 80."
echo "    nginx encaminhando $DOMINIO para a porta $PORTA"

echo "3/3 HTTPS"
if [ "$HTTPS" = 0 ]; then echo "Pronto em HTTP: http://$DOMINIO"; exit 0; fi
if ! certbot plugins 2>/dev/null | grep -q nginx; then
  if command -v apt-get >/dev/null; then
    echo "    instalando o certbot"
    { apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq certbot python3-certbot-nginx; } >/dev/null || erro "não consegui instalar o certbot. O proxy já funciona em HTTP."
  else
    erro "falta o certbot com o plugin do nginx. O proxy já funciona em HTTP; instale e rode de novo."
  fi
fi
CONTA=()
if [ -n "$EMAIL" ]; then
  CONTA=(-m "$EMAIL" --agree-tos)
elif [ -z "$(ls -A /etc/letsencrypt/accounts/acme-v02.api.letsencrypt.org/directory 2>/dev/null)" ]; then
  erro "esta VPS ainda não tem conta no Let's Encrypt. O proxy já funciona em HTTP; rode de novo com --email voce@dominio."
fi
certbot --nginx -d "$DOMINIO" "${CONTA[@]}" --redirect --non-interactive --keep-until-expiring
if mostra_app "https://$DOMINIO/" 10; then
  echo "Pronto: https://$DOMINIO"
else
  erro "o certificado saiu, mas https://$DOMINIO não mostrou o Apprende. Confira se a porta 443 está liberada no firewall."
fi
