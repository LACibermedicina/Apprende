<img src="public/marca/icone.svg" width="96" alt="">

# Apprende

Mentorias, lives e trilhas de tecnologia em um mundo de blocos. Endereço previsto: `apprende.m3d.pro`.

> **Estado atual.** Contas, senhas, papéis, permissões, progresso e pedidos são reais e ficam no servidor. Ainda não há cobrança automática (o administrador confirma cada pagamento) nem vídeo ao vivo (a sala é um exemplo).

## Instalar na VPS

Precisa de nginx (ou Caddy) e git. Com Docker Compose, o app roda em container; sem ele, vira um serviço do sistema com o Python 3 da VPS. O registro **A** de `apprende` já deve apontar para a VPS.

```bash
sudo git clone https://github.com/LACibermedicina/Apprende.git /opt/apprende
cd /opt/apprende
sudo ./deploy/instalar.sh --email seu-email@dominio
```

O script sobe o app em `127.0.0.1:8090` (ou na próxima porta livre), cria o proxy de `apprende.m3d.pro` no nginx e emite o certificado com o certbot. Ele não mexe nos outros sites: se o domínio já estiver configurado ou o nginx recusar o arquivo, ele para e avisa.

Sem `--email`, a instalação fica só em HTTP. Com `--email`, você aceita os termos do Let's Encrypt.

### O app já está instalado e falta só o subdomínio

```bash
curl -fsSL https://raw.githubusercontent.com/LACibermedicina/Apprende/main/deploy/proxy.sh -o /tmp/proxy.sh
sudo bash /tmp/proxy.sh
```

Ele acha a porta do Apprende e configura o nginx ou o Caddy da VPS. Se a VPS nunca emitiu um certificado, acrescente `--email seu-email@dominio`.

### Outros proxies

- **Caddy:** use `deploy/Caddyfile.exemplo` e rode o script com `--sem-proxy`.
- **Proxy em outra máquina:** copie `.env.example` para `.env`, ponha em `APP_BIND` o IP da rede privada da VPS e rode com `--sem-proxy`. Libere a porta no firewall só para o IP do proxy.
- **Porta ocupada:** mude `APP_PORT` no `.env` e rode o script de novo.

## Atualizar

```bash
cd /opt/apprende && sudo git pull --ff-only && sudo ./deploy/instalar.sh --email seu-email@dominio
```

Para atualizar sozinho a cada push na `main`, em *Settings > Secrets and variables > Actions*:

| Tipo | Nome | Valor |
|---|---|---|
| Secret | `VPS_HOST` | IP ou nome da VPS |
| Secret | `VPS_USUARIO` | usuário que pode usar `sudo` sem senha para `git` e `instalar.sh` |
| Secret | `VPS_CHAVE` | chave SSH privada criada só para isto |
| Secret | `VPS_KNOWN_HOSTS` | saída de `ssh-keyscan IP_DA_VPS`, conferida |
| Secret | `VPS_PORTA` | opcional, se não for 22 |
| Variable | `PUBLICAR_NA_VPS` | `sim` |

## Contas e senhas

- A primeira conta de administrador é criada no fim da instalação, com o login e a senha que você digitar no terminal.
- O administrador cria as outras contas em **Pessoas**. Cada pessoa recebe uma senha temporária e cria a própria no primeiro acesso.
- O cadastro aberto de alunos vem desligado. Ligue em **Acessos**.
- As senhas são guardadas só como resumo scrypt. Cinco erros seguidos bloqueiam o login por 15 minutos.
- O login só funciona por HTTPS.

Esqueceu a senha de administrador? No terminal da VPS:

```bash
cd /opt/apprende
# com Docker
sudo docker compose exec app python servidor/app.py redefinir-senha SEU_LOGIN
# sem Docker
sudo runuser -u apprende -- env APPRENDE_DADOS=/var/lib/apprende python3 servidor/app.py redefinir-senha SEU_LOGIN
```

**Cópia de segurança:** os dados ficam no volume `apprende_dados` (Docker) ou em `/var/lib/apprende`. Inclua esse lugar no backup da VPS.

## Pastas

- `public/`: o app. `data.js` tem trilhas, pacotes e dados de exemplo; `maps.js`, os cenários e missões; `world.js`, as cenas 3D; `app.js`, telas e regras.
- `public/marca/`: logo, símbolo e ícones.
- `servidor/`: contas, sessões, permissões e pedidos (`app.py`) e seus testes (`teste.py`).
- `deploy/`: instalação, serviço e proxy.

Para ver no computador: `docker compose up --build` e abra `http://localhost:8090`.

## Licenças de terceiros

Three.js r128 (MIT) e as fontes Baloo 2 e Nunito (OFL). Os textos estão junto dos arquivos.
