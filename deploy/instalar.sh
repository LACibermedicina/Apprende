#!/usr/bin/env bash
# Instala ou atualiza o Apprende na VPS. Pode rodar mais de uma vez.
#   sudo ./deploy/instalar.sh --email voce@dominio  app + proxy + HTTPS do Let's Encrypt
#   sudo ./deploy/instalar.sh                       app + proxy, só HTTP
#   sudo ./deploy/instalar.sh --sem-proxy           só o app (proxy em outra máquina ou container)
# Com Docker Compose, o app roda em container. Sem ele, roda como serviço do sistema com o Python da VPS.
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

ANTIGO=/etc/nginx/conf.d/apprende-app.conf   # versão anterior, sem servidor de contas
SERVICO=/etc/systemd/system/apprende.service
if docker compose version >/dev/null 2>&1 && [ ! -f "$ANTIGO" ] && [ ! -f "$SERVICO" ]; then
  MODO=docker
  echo "Subindo o app em container, em $BIND:$PORTA"
  docker compose up -d --build || erro "o container não subiu. A mensagem do Docker está acima."
else
  MODO=servico
  command -v systemctl >/dev/null || erro "esta VPS não tem Docker Compose nem systemd."
  PY=$(command -v python3) || erro "instale o Python: apt install python3"
  "$PY" -c 'import sys, sqlite3, hashlib; hashlib.scrypt; sys.exit(sys.version_info < (3, 8))' || erro "é preciso Python 3.8 ou mais novo."
  echo "Subindo o app como serviço, em $BIND:$PORTA"
  id apprende >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin apprende
  chmod -R a+rX public servidor
  sed -e "s#__PASTA__#$PWD#g" -e "s#__PYTHON__#$PY#" -e "s#__BIND__#$BIND#" -e "s#__PORTA__#$PORTA#" deploy/apprende.service > "$SERVICO"
  if [ -f "$ANTIGO" ]; then
    rm -f "$ANTIGO"
    nginx -t && systemctl reload nginx
    sleep 1
  fi
  systemctl daemon-reload
  systemctl enable apprende >/dev/null 2>&1
  systemctl restart apprende || { journalctl -u apprende -n 20 --no-pager; erro "o serviço não subiu."; }
fi
app() {
  if [ "$MODO" = docker ]; then
    if [ "$1" = tem-admin ]; then docker compose exec -T app python /app/servidor/app.py "$@"; else docker compose exec app python /app/servidor/app.py "$@"; fi
  else
    runuser -u apprende -- env APPRENDE_DADOS=/var/lib/apprende "$PY" servidor/app.py "$@"
  fi
}

OK=0
for _ in $(seq 1 20); do
  if eh_app "$PORTA"; then OK=1; break; fi
  sleep 1
done
[ "$OK" = 1 ] || erro "o app não respondeu em $TESTE:$PORTA."
echo "    app respondendo"

if [ "$PROXY" = 0 ]; then
  echo "Aponte seu proxy para http://$TESTE:$PORTA"
else
  [ "$TESTE" = 127.0.0.1 ] || erro "com o proxy nesta VPS, use APP_BIND=127.0.0.1 no .env."
  if [ -n "$EMAIL" ]; then
    bash deploy/proxy.sh --porta "$PORTA" --email "$EMAIL"
  else
    bash deploy/proxy.sh --porta "$PORTA" --sem-https
  fi
fi

# a primeira conta de administrador nasce aqui, com a senha que você digitar
if ! app tem-admin </dev/null >/dev/null 2>&1; then
  if { : </dev/tty; } 2>/dev/null; then
    echo
    echo "Crie a conta de administrador do site."
    app criar-admin </dev/tty
  else
    echo "Falta a conta de administrador. Rode: sudo ./deploy/instalar.sh"
  fi
fi
