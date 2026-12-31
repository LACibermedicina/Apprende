<img src="public/marca/icone.svg" width="96" alt="">

# Apprende

Mentorias, lives e trilhas de tecnologia em um mundo de blocos. Endereço previsto: `apprende.m3d.pro`.

> **Estado atual: protótipo.** Login, permissões, pagamentos, assinaturas e aulas ao vivo são simulados no navegador de cada pessoa. Não há servidor de dados, e os códigos de acesso de teste aparecem no código. Não use dados reais.

## Instalar na VPS

Precisa de nginx (ou Caddy) e git. Com Docker Compose, o app roda em container; sem ele, o próprio nginx entrega os arquivos. O registro **A** de `apprende` já deve apontar para a VPS.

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
| Secret | `VPS_USUARIO` | usuário com acesso ao Docker e dono de `/opt/apprende` |
| Secret | `VPS_CHAVE` | chave SSH privada criada só para isto |
| Secret | `VPS_KNOWN_HOSTS` | saída de `ssh-keyscan IP_DA_VPS`, conferida |
| Secret | `VPS_PORTA` | opcional, se não for 22 |
| Variable | `PUBLICAR_NA_VPS` | `sim` |

## Pastas

- `public/`: o app. `data.js` tem trilhas, pacotes e dados de exemplo; `maps.js`, os cenários e missões; `world.js`, as cenas 3D; `app.js`, telas e regras.
- `public/marca/`: logo, símbolo e ícones.
- `deploy/`: nginx do container, proxy e instalação.

Para ver no computador: `docker compose up --build` e abra `http://localhost:8090`.

## Licenças de terceiros

Three.js r128 (MIT) e as fontes Baloo 2 e Nunito (OFL). Os textos estão junto dos arquivos.
