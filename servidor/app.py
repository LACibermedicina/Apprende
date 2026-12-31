#!/usr/bin/env python3
"""Servidor do Apprende: entrega o app e cuida de contas, sessões e dados.

Só usa a biblioteca padrão do Python (3.8 ou mais novo) e um arquivo SQLite.
  app.py servir                    liga o servidor
  app.py criar-admin               cria uma conta de administrador (pergunta login e senha)
  app.py redefinir-senha LOGIN     troca a senha de uma conta pelo terminal
"""
import base64, getpass, gzip, hashlib, hmac, json, mimetypes, os, re, secrets, sqlite3, sys, threading, time
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PUBLICO = RAIZ / "public"
DADOS = Path(os.environ.get("APPRENDE_DADOS", RAIZ / "dados"))
BIND = os.environ.get("APPRENDE_BIND", "127.0.0.1")
PORTA = int(os.environ.get("APPRENDE_PORTA", "8090"))

DIA = 86400000
SESSAO = 7 * DIA
PAPEIS = {"Aluno": "aluno", "Professor": "professor", "Administrador": "admin"}
PREFIXO = {"Aluno": "ALU", "Professor": "PRO", "Administrador": "ADM"}
# nomes e preços iguais aos de public/data.js; o servidor nunca aceita preço vindo do navegador
TRILHAS = {"fe": ("Front-end", 0), "da": ("Dados e IA", 189), "se": ("Cibersegurança", 219), "cl": ("Nuvem e DevOps", 249)}
PLANOS = {"aprendiz": "Aprendiz", "mentorado": "Mentorado", "equipe": "Equipe"}
HORAS = ["09:00", "11:00", "14:00", "16:00", "19:00", "20:30"]
AREAS = {"aluno": {"trilhas", "vivo", "mentores", "badges"}, "professor": {"aulas", "etapas", "ganhos"}, "admin": {"pessoas", "planosadm", "vendas"}}
VAGAS = 5
BASE = 5  # missões de fábrica por trilha
PADRAO = {"price": {"aprendiz": 49, "mentorado": 129, "equipe": 399}, "perm": {"aluno": {}, "professor": {}, "admin": {}},
          "fee": 15, "cadastro": 0, "events": [], "extra": {"fe": [], "da": [], "se": [], "cl": []}, "sl": {}, "outs": {}}
CORES = [["#5b2a1a", "#d99a6c", "#e8452c"], ["#1f1b2e", "#f0c49a", "#1768c9"], ["#2a1a45", "#8a5636", "#ffc83d"], ["#c2622a", "#f3cda6", "#3fa7a0"]]

agora = lambda: int(time.time() * 1000)


class Falha(Exception):
    def __init__(self, texto, codigo=400):
        super().__init__(texto)
        self.codigo = codigo


# ---------- banco
ESQUEMA = """
CREATE TABLE IF NOT EXISTS contas(id INTEGER PRIMARY KEY AUTOINCREMENT, login TEXT NOT NULL UNIQUE COLLATE NOCASE, nome TEXT NOT NULL,
  papel TEXT NOT NULL, numero TEXT NOT NULL UNIQUE, senha TEXT NOT NULL, trocar INTEGER NOT NULL DEFAULT 0, situacao TEXT NOT NULL DEFAULT 'ativo',
  validade INTEGER NOT NULL DEFAULT 0, plano TEXT, equipe INTEGER, perfil TEXT, own TEXT NOT NULL DEFAULT '["fe"]', reg TEXT NOT NULL DEFAULT '[]', criada INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessoes(chave TEXT PRIMARY KEY, conta INTEGER NOT NULL, fim INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS progresso(conta INTEGER PRIMARY KEY, dados TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ajustes(chave TEXT PRIMARY KEY, dados TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pedidos(id INTEGER PRIMARY KEY AUTOINCREMENT, conta INTEGER NOT NULL, dados TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS registro(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, texto TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS falhas(chave TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS falhas_i ON falhas(chave, ts);
"""


@contextmanager
def banco():
    """Uma transação: grava tudo ou nada."""
    c = sqlite3.connect(DADOS / "apprende.db", timeout=15, isolation_level=None)
    c.row_factory = sqlite3.Row
    try:
        c.execute("BEGIN IMMEDIATE")
        yield c
        c.execute("COMMIT")
    except BaseException:
        if c.in_transaction:
            c.execute("ROLLBACK")
        raise
    finally:
        c.close()


def preparar():
    DADOS.mkdir(parents=True, exist_ok=True)
    os.chmod(DADOS, 0o700)
    c = sqlite3.connect(DADOS / "apprende.db", timeout=15)
    c.execute("PRAGMA journal_mode=WAL")
    c.executescript(ESQUEMA)
    c.close()
    os.chmod(DADOS / "apprende.db", 0o600)


def ler(c, k):
    r = c.execute("SELECT dados FROM ajustes WHERE chave=?", (k,)).fetchone()
    return json.loads(r[0]) if r else json.loads(json.dumps(PADRAO[k]))


def gravar(c, k, v):
    c.execute("INSERT INTO ajustes VALUES(?,?) ON CONFLICT(chave) DO UPDATE SET dados=excluded.dados", (k, json.dumps(v)))


def anotar(c, texto):
    c.execute("INSERT INTO registro(ts,texto) VALUES(?,?)", (agora(), texto[:200]))
    c.execute("DELETE FROM registro WHERE id <= (SELECT MAX(id) FROM registro) - 2000")


# ---------- senhas
_vez = threading.BoundedSemaphore(3)  # o cálculo é pesado de propósito; limita quantos rodam juntos


def _scrypt(senha, sal):
    with _vez:
        return hashlib.scrypt(senha.encode(), salt=sal, n=2 ** 15, r=8, p=2, maxmem=80 * 1024 * 1024, dklen=32)


def cifrar(senha):
    sal = secrets.token_bytes(16)
    return "s1$" + base64.b64encode(sal).decode() + "$" + base64.b64encode(_scrypt(senha, sal)).decode()


def confere(senha, guardada):
    _, sal, h = guardada.split("$")
    return hmac.compare_digest(_scrypt(senha, base64.b64decode(sal)), base64.b64decode(h))


FALSA = None  # usada quando o login não existe, para a resposta levar o mesmo tempo
COMUNS = {"1234567890", "0123456789", "senha12345", "senha123456", "password123", "qwertyuiop", "1q2w3e4r5t", "apprende123", "apprende2026", "mudar12345"}


def validar_senha(senha, login, nome):
    if not isinstance(senha, str) or len(senha) < 10:
        raise Falha("A senha precisa ter pelo menos 10 caracteres.")
    if len(senha) > 128:
        raise Falha("A senha pode ter até 128 caracteres.")
    s = senha.lower()
    if s in COMUNS or len(set(s)) < 4 or s in (login.lower(), nome.lower()):
        raise Falha("Essa senha é fácil de adivinhar. Escolha outra.")


def senha_temporaria():
    letras = "abcdefghjkmnpqrstuvwxyz23456789"
    return "-".join("".join(secrets.choice(letras) for _ in range(4)) for _ in range(3))


def validar_login(v):
    v = texto(v, 80, "o login").lower()
    if not re.fullmatch(r"[a-z0-9][a-z0-9._+\-]{2,}(@[a-z0-9.\-]+\.[a-z]{2,})?", v):
        raise Falha("O login deve ser um e-mail ou ter 3 ou mais letras, números, ponto, hífen ou sublinhado.")
    return v


def texto(v, maximo, nome="o campo"):
    v = " ".join(v.split()) if isinstance(v, str) else ""
    if not v:
        raise Falha(f"Preencha {nome}.")
    if len(v) > maximo:
        raise Falha(f"O texto de {nome} passou de {maximo} caracteres.")
    return v


def inteiro(v, a, b):
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not a <= v <= b:
        raise Falha(f"Informe um número entre {a} e {b}.")
    return int(v)


def escolha(v, opcoes):
    if not isinstance(v, str) or v not in opcoes:
        raise Falha("Opção inválida.")
    return v


# ---------- contas
def conta(c, i):
    r = c.execute("SELECT * FROM contas WHERE id=?", (i if isinstance(i, int) else -1,)).fetchone()
    if not r:
        raise Falha("Conta não encontrada.", 404)
    return r


def criar_conta(c, login, nome, papel, senha, trocar, validade=0, equipe=None):
    login = validar_login(login)
    if c.execute("SELECT 1 FROM contas WHERE login=?", (login,)).fetchone():
        raise Falha("Esse login já está em uso.")
    n = max([int(r[0][4:]) for r in c.execute("SELECT numero FROM contas WHERE papel=? OR numero LIKE ?", (papel, PREFIXO[papel] + "-%")) if r[0].startswith(PREFIXO[papel])] or [0]) + 1
    numero = f"{PREFIXO[papel]}-{n:04d}"
    i = c.execute("INSERT INTO contas(login,nome,papel,numero,senha,trocar,validade,equipe,criada) VALUES(?,?,?,?,?,?,?,?,?)",
                  (login, nome, papel, numero, cifrar(senha), int(trocar), validade, equipe, agora())).lastrowid
    anotar(c, f"Conta {numero} criada para {nome}")
    return i


def perfil(u):
    p = json.loads(u["perfil"]) if u["perfil"] else {}
    return {"n": u["nome"], "a": p.get("a", "Tecnologia"), "bio": p.get("bio", "Mentoria individual em tecnologia."), "price": p.get("price", 100),
            "tr": list(TRILHAS), "f": CORES[u["id"] % 4] + [u["id"] // 4 % 2]}


def situacao(u):
    if u["situacao"] != "ativo":
        return u["situacao"]
    return "vencido" if u["validade"] and u["validade"] < agora() else "ativo"


def plano_de(c, u):
    """Pacote em vigor: o próprio ou, para membros, o da equipe."""
    dono = u if u["equipe"] is None else conta(c, u["equipe"])
    p = json.loads(dono["plano"]) if dono["plano"] else None
    if not p or p["ate"] < agora() or (u["equipe"] is not None and p["id"] != "equipe"):
        return "livre"
    return p["id"] if u["equipe"] is None else "aprendiz"


def pode(c, u, area):
    papel = PAPEIS[u["papel"]]
    if area not in AREAS[papel] or ler(c, "perm")[papel].get(area) == 0:
        raise Falha("Seu perfil não tem acesso a esta área.", 403)


# ---------- pedidos
def pedidos(c, onde="1", args=()):
    return [{**json.loads(r["dados"]), "id": str(1000 + r["id"]), "conta": r["conta"]} for r in c.execute(f"SELECT * FROM pedidos WHERE {onde} ORDER BY id", args)]


def salvar_pedido(c, o):
    d = {k: v for k, v in o.items() if k not in ("id", "conta")}
    c.execute("UPDATE pedidos SET dados=? WHERE id=?", (json.dumps(d), int(o["id"]) - 1000))


def novo_pedido(c, u, **d):
    d = {"fee": 100 if d["kind"] == "plano" or not d["prof"] else ler(c, "fee"), "ts": agora(), "m": "Combinado", **d}
    c.execute("INSERT INTO pedidos(conta,dados) VALUES(?,?)", (u["id"], json.dumps(d)))


def pedido(c, i):
    r = pedidos(c, "id=?", (int(i) - 1000,)) if isinstance(i, str) and i.isdigit() and len(i) < 12 else None
    if not r:
        raise Falha("Pedido não encontrado.", 404)
    return r[0]


def meu_pedido(c, u, i):
    o = pedido(c, i)
    if o["conta"] != u["id"]:
        raise Falha("Pedido não encontrado.", 404)
    return o


# ---------- progresso do aluno
def salvar_progresso(c, u, p):
    if not isinstance(p, dict) or u["papel"] != "Aluno":
        return
    extra = ler(c, "extra")
    livre = plano_de(c, u) != "livre"
    own = json.loads(u["own"])
    num = lambda v, m: max(0, min(m, int(v))) if isinstance(v, (int, float)) and not isinstance(v, bool) and v == v else 0
    sub = lambda k: p.get(k) if isinstance(p.get(k), dict) else {}
    feito = {k: num(sub("done").get(k), BASE + len(extra[k]) if livre or k in own else 1) for k in TRILHAS}
    limpo = {"done": feito, "xp": num(p.get("xp"), 50 * sum(feito.values())), **{k: num(p.get(k), 100000) for k in ("streak", "best", "live", "web", "chat", "met")},
             "got": [x for x in (p.get("got") if isinstance(p.get("got"), list) else []) if isinstance(x, str) and re.fullmatch("[a-z]{1,12}", x)][:40],
             "ms": {k: num(v, 3) for k, v in list(sub("ms").items())[:60] if re.fullmatch(r"(fe|da|se|cl)\d{1,2}", k)},
             "shirt": p.get("shirt") if isinstance(p.get("shirt"), str) and re.fullmatch("#[0-9a-f]{6}", p["shirt"]) else "#e8452c"}
    # nunca volta atrás: outra aba ou aparelho pode mandar dados antigos
    v = c.execute("SELECT dados FROM progresso WHERE conta=?", (u["id"],)).fetchone()
    if v:
        v = json.loads(v[0])
        for k in ("xp", "best", "live", "web", "chat", "met"):
            limpo[k] = max(limpo[k], v[k])
        limpo["done"] = {k: max(feito[k], v["done"][k]) for k in TRILHAS}
        limpo["got"] = v["got"] + [x for x in limpo["got"] if x not in v["got"]]
    c.execute("INSERT INTO progresso VALUES(?,?) ON CONFLICT(conta) DO UPDATE SET dados=excluded.dados", (u["id"], json.dumps(limpo)))


# ---------- o que cada perfil enxerga
def estado(c, u):
    papel = PAPEIS[u["papel"]]
    todas = {r["id"]: r for r in c.execute("SELECT * FROM contas")}

    def ficha(r, completa):
        d = {"sid": r["id"], "n": r["nome"], "r": r["papel"], "p": f"u{r['id']}" if r["papel"] == "Professor" else "", "s": situacao(r), "id": r["numero"], "exp": 0, "tries": 0, "plan": None, "team": None}
        if completa:
            d.update(login=r["login"], exp=r["validade"], team=r["equipe"], plan=json.loads(r["plano"]) if r["plano"] else None, novo=r["trocar"])
        return d

    if papel == "admin":
        ped = pedidos(c)
        gente = [ficha(r, True) for r in todas.values()]
    else:
        minha = f"u{u['id']}"
        ped = pedidos(c, "conta=?", (u["id"],)) if papel == "aluno" else [o for o in pedidos(c) if o["prof"] == minha and o["st"] not in ("pendente", "cancelado")]
        gente = [ficha(u, True)]
        nomes = {o["conta"] for o in ped}
        for r in todas.values():
            if r["id"] == u["id"]:
                continue
            if r["equipe"] == u["id"]:
                gente.append(ficha(r, True))
            elif r["papel"] == "Professor" or r["id"] in nomes:
                gente.append(ficha(r, False))
            elif r["id"] == u["equipe"]:
                p = json.loads(r["plano"]) if r["plano"] else None
                gente.append({**ficha(r, False), "plan": p and {"id": p["id"], "ate": p["ate"]}})
    ev = ler(c, "events")
    r = c.execute("SELECT dados FROM progresso WHERE conta=?", (u["id"],)).fetchone()
    ocup = [{"p": o["prof"], "slot": o["slot"]} for o in pedidos(c) if o["kind"] == "mentoria" and o["st"] in ("pendente", "retido", "analise")]
    s = {"eu": u["id"], "users": gente, "orders": ped, "events": ev, "extra": ler(c, "extra"), "price": ler(c, "price"), "perm": ler(c, "perm"), "fee": ler(c, "fee"),
         "sl": ler(c, "sl"), "px": {f"u{x['id']}": perfil(x) for x in todas.values() if x["papel"] == "Professor"}, "ocup": ocup if papel == "aluno" else [],
         "outs": {k: v for k, v in ler(c, "outs").items() if papel == "admin" or k == f"u{u['id']}"}, "cadastro": ler(c, "cadastro"),
         "log": [{"ts": x["ts"], "t": x["texto"]} for x in c.execute("SELECT ts,texto FROM registro ORDER BY id DESC LIMIT 60")] if papel == "admin" else [],
         "pf": {**(json.loads(r[0]) if r else {}), "own": json.loads(u["own"]), "reg": json.loads(u["reg"])}}
    return s


# ---------- ações
ACOES = {}


def acao(nome, papeis, area=None):
    def d(f):
        ACOES[nome] = (f, papeis, area)
        return f
    return d


@acao("progresso", ("aluno",))
def _(c, u, d): pass


@acao("senha", ("aluno", "professor", "admin"))
def _(c, u, d):
    atual = d.get("atual")
    limite(c, f"c{u['id']}", 5)
    if not isinstance(atual, str) or len(atual) > 128 or not confere(atual, u["senha"]):
        errou(c, f"c{u['id']}")
        return {"_erro": "A senha atual não confere."}
    validar_senha(d.get("nova"), u["login"], u["nome"])
    if d["nova"] == atual:
        raise Falha("A senha nova precisa ser diferente da atual.")
    c.execute("UPDATE contas SET senha=?, trocar=0 WHERE id=?", (cifrar(d["nova"]), u["id"]))
    c.execute("DELETE FROM sessoes WHERE conta=? AND chave<>?", (u["id"], d["_sessao"]))
    anotar(c, f"{u['numero']} trocou a própria senha")


@acao("comprar", ("aluno",))
def _(c, u, d):
    """Cria um pedido. Nada é liberado até um administrador confirmar o pagamento."""
    tipo = escolha(d.get("kind"), ("trilha", "plano", "webinar", "live", "mentoria"))
    aberto = [o for o in pedidos(c, "conta=?", (u["id"],)) if o["st"] == "pendente"]
    if len(aberto) >= 5:
        raise Falha("Você já tem 5 pedidos aguardando pagamento.")
    if tipo == "trilha":
        pode(c, u, "trilhas")
        k = escolha(d.get("ref"), TRILHAS)
        if not TRILHAS[k][1] or k in json.loads(u["own"]):
            raise Falha("Essa trilha já está liberada para você.")
        item = dict(kind=tipo, ref=k, t="Trilha " + TRILHAS[k][0], prof="", val=TRILHAS[k][1])
    elif tipo == "plano":
        if u["equipe"] is not None:
            raise Falha("Seu acesso vem da equipe. Saia dela para assinar.")
        k = escolha(d.get("ref"), PLANOS)
        ano = bool(d.get("ano"))
        item = dict(kind=tipo, ref=k, ano=ano, t=f"Assinatura {PLANOS[k]}, {'anual' if ano else 'mensal'}", prof="", val=ler(c, "price")[k] * (10 if ano else 1))
    elif tipo == "mentoria":
        pode(c, u, "mentores")
        p = conta(c, d.get("prof"))
        if p["papel"] != "Professor" or situacao(p) != "ativo":
            raise Falha("Esse professor não está disponível.")
        slot = texto(d.get("slot"), 60, "o horário")
        chave = f"u{p['id']}"
        if slot[-5:] not in ler(c, "sl").get(chave, HORAS):
            raise Falha("Esse horário não está mais aberto.")
        if any(o["prof"] == chave and o.get("slot") == slot and o["st"] in ("pendente", "retido", "analise") for o in pedidos(c)):
            raise Falha("Esse horário acabou de ser reservado. Escolha outro.")
        item = dict(kind=tipo, ref="", t="Mentoria com " + p["nome"], prof=chave, val=perfil(p)["price"], slot=slot)
        pl = json.loads(u["plano"]) if u["plano"] else None
        if plano_de(c, u) in ("mentorado", "equipe") and pl and pl.get("cred"):
            pl["cred"] = 0
            c.execute("UPDATE contas SET plano=? WHERE id=?", (json.dumps(pl), u["id"]))
            return novo_pedido(c, u, **{**item, "val": 0, "m": "Pacote", "st": "retido"})
    else:
        pode(c, u, "vivo")
        e = evento(c, d.get("ref"))
        if e["id"] in json.loads(u["reg"]):
            raise Falha("Você já tem vaga nessa aula.")
        if not e["price"] or plano_de(c, u) != "livre":
            return registrar(c, u["id"], e["id"])
        item = dict(kind=e["k"], ref=e["id"], t=e["t"], prof=e["prof"], val=e["price"])
    if any(o["kind"] == item["kind"] and o["ref"] == item["ref"] and item["kind"] != "mentoria" for o in aberto):
        raise Falha("Você já fez esse pedido. Ele aguarda a confirmação do pagamento.")
    novo_pedido(c, u, **item, st="pendente")


def evento(c, i):
    e = next((e for e in ler(c, "events") if e["id"] == i), None)
    if not e:
        raise Falha("Essa aula não está mais na agenda.", 404)
    return e


def registrar(c, i, ref, tira=False):
    r = [x for x in json.loads(conta(c, i)["reg"]) if x != ref]
    c.execute("UPDATE contas SET reg=? WHERE id=?", (json.dumps(r if tira else r + [ref]), i))


@acao("desistir", ("aluno",))
def _(c, u, d):
    o = meu_pedido(c, u, d.get("id"))
    if o["st"] != "pendente":
        raise Falha("Esse pedido não pode mais ser cancelado.")
    o["st"] = "cancelado"
    salvar_pedido(c, o)


@acao("reembolso", ("aluno",))
def _(c, u, d):
    o = meu_pedido(c, u, d.get("id"))
    if o["st"] != "retido" or not o["val"]:
        raise Falha("Esse pedido não aceita reembolso.")
    if o["kind"] in ("trilha", "plano") and o["ts"] < agora() - 7 * DIA:
        raise Falha("O prazo de 7 dias para reembolso terminou.")
    o["st"] = "analise"
    salvar_pedido(c, o)


@acao("aconteceu", ("aluno",))
def _(c, u, d):
    o = meu_pedido(c, u, d.get("id"))
    if o["kind"] != "mentoria" or o["st"] != "retido":
        raise Falha("Essa mentoria não está em aberto.")
    o["st"] = "liberado"
    salvar_pedido(c, o)


@acao("assistiu", ("aluno",), "vivo")
def _(c, u, d):
    for o in pedidos(c, "conta=?", (u["id"],)):
        if o["ref"] and o["ref"] == d.get("ref") and o["kind"] in ("live", "webinar") and o["st"] == "retido":
            o["st"] = "liberado"
            salvar_pedido(c, o)


@acao("renovacao", ("aluno",))
def _(c, u, d):
    p = json.loads(u["plano"]) if u["plano"] else None
    if not p:
        raise Falha("Você não tem uma assinatura.")
    p.pop("fim", None)
    if not d.get("manter"):
        p["fim"] = 1
    c.execute("UPDATE contas SET plano=? WHERE id=?", (json.dumps(p), u["id"]))
    anotar(c, f"{u['numero']} {'manteve' if d.get('manter') else 'cancelou'} a renovação")


@acao("convidar", ("aluno",))
def _(c, u, d):
    if u["equipe"] is not None or plano_de(c, u) != "equipe":
        raise Falha("Convites fazem parte do pacote Equipe.", 403)
    if c.execute("SELECT COUNT(*) FROM contas WHERE equipe=?", (u["id"],)).fetchone()[0] >= VAGAS:
        raise Falha(f"Sua equipe já usa as {VAGAS} contas.")
    s = senha_temporaria()
    criar_conta(c, d.get("login"), texto(d.get("nome"), 40, "o nome"), "Aluno", s, True, equipe=u["id"])
    return {"senha": s, "login": validar_login(d.get("login"))}


@acao("tirar", ("aluno",))
def _(c, u, d):
    m = conta(c, d.get("conta"))
    if m["equipe"] != u["id"]:
        raise Falha("Essa pessoa não está na sua equipe.", 403)
    c.execute("UPDATE contas SET equipe=NULL WHERE id=?", (m["id"],))
    anotar(c, f"{m['numero']} saiu da equipe de {u['nome']}")


# professor
@acao("perfil", ("professor",))
def _(c, u, d):
    p = {"a": texto(d.get("a"), 60, "a área"), "bio": texto(d.get("bio"), 160, "a apresentação"), "price": inteiro(d.get("price"), 0, 5000)}
    c.execute("UPDATE contas SET perfil=? WHERE id=?", (json.dumps(p), u["id"]))


@acao("horario", ("professor",))
def _(c, u, d):
    h, sl, k = escolha(d.get("h"), HORAS), ler(c, "sl"), f"u{u['id']}"
    l = sl.get(k, HORAS)
    sl[k] = [x for x in l if x != h] if h in l else l + [h]
    gravar(c, "sl", sl)


@acao("agendar", ("professor",), "aulas")
def _(c, u, d):
    ev, k = ler(c, "events"), f"u{u['id']}"
    if len([e for e in ev if e["prof"] == k]) >= 40:
        raise Falha("Você já tem 40 aulas na agenda.")
    ts = inteiro(d.get("ts"), 0, 4e12)
    if ts < agora():
        raise Falha("Escolha uma data futura.")
    ev.append({"id": "e" + secrets.token_hex(6), "k": escolha(d.get("k"), ("live", "webinar")), "t": texto(d.get("t"), 70, "o título"), "prof": k, "ts": ts, "price": inteiro(d.get("price"), 0, 5000)})
    gravar(c, "events", ev)


@acao("encerrar", ("professor",), "aulas")
def _(c, u, d):
    e = evento(c, d.get("ref"))
    if e["prof"] != f"u{u['id']}":
        raise Falha("Essa aula é de outro professor.", 403)
    gravar(c, "events", [x for x in ler(c, "events") if x["id"] != e["id"]])
    for o in pedidos(c):
        if o["ref"] == e["id"] and o["st"] in ("retido", "pendente"):
            o["st"] = "liberado" if o["st"] == "retido" else "cancelado"
            salvar_pedido(c, o)


@acao("missao", ("professor",), "etapas")
def _(c, u, d):
    k, ex, x = escolha(d.get("k"), TRILHAS), ler(c, "extra"), d.get("x")
    if not isinstance(x, list) or len(x) != 6:
        raise Falha("Preencha todos os campos.")
    x = [texto(v, m, "todos os campos") for v, m in zip(x, (40, 400, 140, 70, 70, 70))]
    if len(set(x[3:])) < 3:
        raise Falha("As três respostas precisam ser diferentes.")
    if len(ex[k]) >= 5:
        raise Falha("Limite de 5 missões extras por trilha.")
    ex[k].append(x + [f"u{u['id']}"])
    gravar(c, "extra", ex)


@acao("tirar-missao", ("professor",), "etapas")
def _(c, u, d):
    k, ex = escolha(d.get("k"), TRILHAS), ler(c, "extra")
    i = inteiro(d.get("i"), 0, 4)
    if i >= len(ex[k]) or ex[k][i][6] != f"u{u['id']}":
        raise Falha("Essa missão é de outro professor.", 403)
    ex[k].pop(i)
    gravar(c, "extra", ex)


@acao("saque", ("professor",), "ganhos")
def _(c, u, d):
    k, outs = f"u{u['id']}", ler(c, "outs")
    livre = round(sum(o["val"] * (100 - o["fee"]) / 100 for o in pedidos(c) if o["prof"] == k and o["st"] == "liberado") - outs.get(k, 0), 2)
    if livre <= 0:
        raise Falha("Não há valor disponível para saque.")
    outs[k] = round(outs.get(k, 0) + livre, 2)
    gravar(c, "outs", outs)
    anotar(c, f"{u['numero']} pediu saque de R$ {livre:.2f}".replace(".", ","))


# administrador
def outra(c, u, d):
    x = conta(c, d.get("conta"))
    if x["id"] == u["id"]:
        raise Falha("Outra pessoa administradora precisa mudar a sua conta.", 403)
    return x


@acao("criar-conta", ("admin",), "pessoas")
def _(c, u, d):
    s, dias = senha_temporaria(), escolha(str(d.get("dias", 0)), ("0", "7", "30", "90"))
    i = criar_conta(c, d.get("login"), texto(d.get("nome"), 40, "o nome"), escolha(d.get("papel"), PAPEIS), s, True, agora() + int(dias) * DIA if dias != "0" else 0)
    return {"senha": s, "conta": i}


@acao("nova-senha", ("admin",), "pessoas")
def _(c, u, d):
    x, s = outra(c, u, d), senha_temporaria()
    c.execute("UPDATE contas SET senha=?, trocar=1 WHERE id=?", (cifrar(s), x["id"]))
    c.execute("DELETE FROM sessoes WHERE conta=?", (x["id"],))
    c.execute("DELETE FROM falhas WHERE chave=?", ("l" + x["login"].lower(),))
    anotar(c, f"{u['numero']} redefiniu a senha de {x['numero']}")
    return {"senha": s, "conta": x["id"]}


@acao("situacao", ("admin",), "pessoas")
def _(c, u, d):
    x = outra(c, u, d)
    s = "suspenso" if x["situacao"] == "ativo" else "ativo"
    c.execute("UPDATE contas SET situacao=? WHERE id=?", (s, x["id"]))
    if s != "ativo":
        c.execute("DELETE FROM sessoes WHERE conta=?", (x["id"],))
    anotar(c, f"{x['numero']}: {x['situacao']} para {s}")


@acao("papel", ("admin",), "pessoas")
def _(c, u, d):
    x, p = outra(c, u, d), escolha(d.get("papel"), PAPEIS)
    c.execute("UPDATE contas SET papel=? WHERE id=?", (p, x["id"]))
    anotar(c, f"{x['numero']}: papel {x['papel']} para {p}")


@acao("validade", ("admin",), "pessoas")
def _(c, u, d):
    x, dias = outra(c, u, d), int(escolha(str(d.get("dias")), ("0", "7", "30", "90")))
    c.execute("UPDATE contas SET validade=? WHERE id=?", (agora() + dias * DIA if dias else 0, x["id"]))
    anotar(c, f"Validade de {x['numero']} alterada")


@acao("permissao", ("admin",))
def _(c, u, d):
    r = escolha(d.get("papel"), AREAS)
    k, perm = escolha(d.get("area"), AREAS[r]), ler(c, "perm")
    perm[r][k] = 1 if d.get("ligada") else 0
    gravar(c, "perm", perm)
    anotar(c, f"{k} {'liberado' if d.get('ligada') else 'bloqueado'} para {r}")


@acao("cadastro", ("admin",))
def _(c, u, d):
    gravar(c, "cadastro", 1 if d.get("ligado") else 0)
    anotar(c, f"Cadastro aberto {'ligado' if d.get('ligado') else 'desligado'}")


@acao("preco", ("admin",), "planosadm")
def _(c, u, d):
    k, p = escolha(d.get("id"), PLANOS), ler(c, "price")
    p[k] = inteiro(d.get("valor"), 1, 9999)
    gravar(c, "price", p)
    anotar(c, f"Preço de {PLANOS[k]}: R$ {p[k]}")


@acao("comissao", ("admin",), "vendas")
def _(c, u, d):
    gravar(c, "fee", inteiro(d.get("valor"), 5, 30))
    anotar(c, f"Comissão: {d['valor']}%")


@acao("confirmar", ("admin",), "vendas")
def _(c, u, d):
    """Pagamento recebido: libera o que foi comprado."""
    o = pedido(c, d.get("id"))
    if o["st"] != "pendente":
        raise Falha("Esse pedido já foi tratado.")
    x = conta(c, o["conta"])
    o["st"], o["ts"] = "retido", agora()
    if o["kind"] == "trilha":
        c.execute("UPDATE contas SET own=? WHERE id=?", (json.dumps(sorted(set(json.loads(x["own"])) | {o["ref"]})), x["id"]))
    elif o["kind"] == "plano":
        c.execute("UPDATE contas SET plano=? WHERE id=?", (json.dumps({"id": o["ref"], "ano": bool(o.get("ano")), "ts": agora(), "ate": agora() + (365 if o.get("ano") else 30) * DIA, "cred": 0 if o["ref"] == "aprendiz" else 1}), x["id"]))
    elif o["kind"] in ("live", "webinar"):
        registrar(c, x["id"], o["ref"])
    salvar_pedido(c, o)
    anotar(c, f"{u['numero']} confirmou o pagamento do pedido {o['id']}")


@acao("recusar", ("admin",), "vendas")
def _(c, u, d):
    o = pedido(c, d.get("id"))
    if o["st"] != "pendente":
        raise Falha("Esse pedido já foi tratado.")
    o["st"] = "cancelado"
    salvar_pedido(c, o)
    anotar(c, f"{u['numero']} cancelou o pedido {o['id']}")


@acao("devolver", ("admin",), "vendas")
def _(c, u, d):
    o = pedido(c, d.get("id"))
    if o["st"] != "analise":
        raise Falha("Esse pedido não está em análise.")
    if not d.get("aceita"):
        o["st"] = "retido"
        return salvar_pedido(c, o)
    x = conta(c, o["conta"])
    o["st"] = "reembolsado"
    if o["kind"] == "trilha":
        c.execute("UPDATE contas SET own=? WHERE id=?", (json.dumps([k for k in json.loads(x["own"]) if k != o["ref"]]), x["id"]))
    elif o["kind"] == "plano":
        c.execute("UPDATE contas SET plano=NULL WHERE id=?", (x["id"],))
    elif o["kind"] in ("live", "webinar"):
        registrar(c, x["id"], o["ref"], True)
    salvar_pedido(c, o)
    anotar(c, f"{u['numero']} reembolsou o pedido {o['id']}")


# ---------- entrada
def limite(c, chave, maximo, janela=15 * 60000):
    c.execute("DELETE FROM falhas WHERE ts<?", (agora() - 3600000,))
    if c.execute("SELECT COUNT(*) FROM falhas WHERE chave=? AND ts>?", (chave, agora() - janela)).fetchone()[0] >= maximo:
        raise Falha("Muitas tentativas. Espere 15 minutos e tente de novo.", 429)


def errou(c, chave):
    c.execute("INSERT INTO falhas VALUES(?,?)", (chave, agora()))


def abrir_sessao(c, i):
    t = secrets.token_urlsafe(32)
    c.execute("DELETE FROM sessoes WHERE fim<?", (agora(),))
    c.execute("INSERT INTO sessoes VALUES(?,?,?)", (hashlib.sha256(t.encode()).hexdigest(), i, agora() + SESSAO))
    return t


def entrar(d, ip):
    login, senha = d.get("login"), d.get("senha")
    if not isinstance(login, str) or not isinstance(senha, str) or len(login) > 80 or len(senha) > 128:
        raise Falha("Login ou senha não confere.", 401)
    login = login.strip().lower()
    # a tentativa é contada antes de conferir a senha, para pedidos simultâneos não passarem do limite
    with banco() as c:
        limite(c, "l" + login, 5)
        limite(c, "i" + ip, 40)
        errou(c, "l" + login)
        errou(c, "i" + ip)
        u = c.execute("SELECT * FROM contas WHERE login=?", (login,)).fetchone()
    certo = confere(senha, u["senha"] if u else FALSA) and u is not None
    with banco() as c:
        if not certo:
            anotar(c, f"Senha errada para {u['numero']}" if u else "Tentativa com login inexistente")
        else:
            u = conta(c, u["id"])
            s = situacao(u)
            c.execute("DELETE FROM falhas WHERE chave=?", ("l" + login,))
            c.execute("DELETE FROM falhas WHERE rowid=(SELECT MAX(rowid) FROM falhas WHERE chave=?)", ("i" + ip,))
            if s == "ativo":
                anotar(c, f"{u['numero']} entrou")
                return abrir_sessao(c, u["id"])
    if not certo:
        raise Falha("Login ou senha não confere.", 401)
    raise Falha({"suspenso": "Esta conta está suspensa.", "vencido": "O acesso desta conta venceu. Peça uma renovação."}[s], 403)


def cadastrar(d, ip):
    nome = texto(d.get("nome"), 40, "o nome")
    login = validar_login(d.get("login"))
    validar_senha(d.get("senha"), login, nome)
    with banco() as c:
        if not ler(c, "cadastro"):
            raise Falha("O cadastro está fechado. Peça uma conta ao administrador.", 403)
        limite(c, "n" + ip, 5, 3600000)
        errou(c, "n" + ip)
    with banco() as c:
        return abrir_sessao(c, criar_conta(c, login, nome, "Aluno", d["senha"], False))


# ---------- arquivos do app, lidos uma vez na partida
def carregar():
    arq = {}
    for f in PUBLICO.rglob("*"):
        if not f.is_file() or f.name.startswith("."):
            continue
        b, rel = f.read_bytes(), f.relative_to(PUBLICO).as_posix()
        if rel == "index.html":
            b = b.replace(b"<head>", b'<head><meta name="apprende-servidor" content="1">', 1)
        t = {".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".js": "text/javascript", ".svg": "image/svg+xml"}.get(f.suffix) or mimetypes.guess_type(f.name)[0] or "application/octet-stream"
        if t.startswith("text/") or f.suffix in (".svg", ".webmanifest"):
            t += "; charset=utf-8"
            z = gzip.compress(b, 6)
        else:
            z = None
        arq["/" + rel] = (b, z, t, '"' + hashlib.sha256(b).hexdigest()[:20] + '"', "public, max-age=2592000" if rel.startswith(("vendor/", "fonts/")) else "no-cache")
    arq["/"] = arq["/index.html"]
    return arq


class Pedido(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "Apprende"
    sys_version = ""
    timeout = 20
    arquivos = {}

    def log_message(self, *a):
        pass

    def cabecalhos(self, codigo, tipo, tam, extra=()):
        self.send_response(codigo)
        for k, v in (("Content-Type", tipo), ("Content-Length", str(tam)), ("X-Content-Type-Options", "nosniff"), ("Referrer-Policy", "strict-origin-when-cross-origin"),
                     ("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"), *extra):
            self.send_header(k, v)
        self.end_headers()

    def json(self, codigo, d, extra=()):
        b = json.dumps(d, ensure_ascii=False).encode()
        self.cabecalhos(codigo, "application/json; charset=utf-8", len(b), (("Cache-Control", "no-store"), *extra))
        if self.command != "HEAD":
            self.wfile.write(b)

    def seguro(self):
        return self.headers.get("X-Forwarded-Proto", "").split(",")[0].strip() == "https"

    def local(self):
        return re.fullmatch(r"(localhost|127\.0\.0\.1)(:\d+)?", self.headers.get("Host", "")) is not None

    def ip(self):
        # só o proxy desta máquina alcança a porta, então o cabeçalho dele é confiável
        return (self.headers.get("X-Real-IP") or self.headers.get("X-Forwarded-For", "").split(",")[-1] or self.client_address[0]).strip()[:60]

    def ficha(self):
        m = re.search(r"(?:^|;\s*)apprende_sessao=([\w\-]{20,80})(?:;|$)", self.headers.get("Cookie", ""))
        return m and hashlib.sha256(m[1].encode()).hexdigest()

    def biscoito(self, t, idade):
        return (("Set-Cookie", f"apprende_sessao={t}; Path=/; HttpOnly; SameSite=Lax; Max-Age={idade}" + ("; Secure" if self.seguro() else "")),)

    def quem(self, c):
        k = self.ficha()
        r = c.execute("SELECT conta FROM sessoes WHERE chave=? AND fim>?", (k, agora())).fetchone() if k else None
        u = conta(c, r[0]) if r else None
        return u if u and situacao(u) == "ativo" else None

    def resposta(self, c, u, mais=None):
        d = {"cadastro": ler(c, "cadastro"), **(mais or {})}
        if u is not None and u["trocar"]:
            d["trocar"] = {"n": u["nome"], "login": u["login"]}
        elif u is not None:
            d["estado"] = estado(c, u)
        return d

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        rota = self.path.split("?")[0]
        if rota == "/saude":
            return self.json(200, {"ok": True})
        if rota == "/api/estado":
            with banco() as c:
                d = self.resposta(c, self.quem(c))
            return self.json(200, d)
        a = self.arquivos.get(rota)
        if not a:
            return self.json(404, {"erro": "Não encontrado."})
        b, z, t, tag, cache = a
        extra = [("ETag", tag), ("Cache-Control", cache), ("Vary", "Accept-Encoding")]
        if tag in self.headers.get("If-None-Match", ""):
            return self.cabecalhos(304, t, 0, extra)
        if z and "gzip" in self.headers.get("Accept-Encoding", ""):
            b = z
            extra.append(("Content-Encoding", "gzip"))
        self.cabecalhos(200, t, len(b), extra)
        if self.command != "HEAD":
            self.wfile.write(b)

    def do_POST(self):
        try:
            n = self.headers.get("Content-Length", "")
            if not n.isdigit() or int(n) > 64000:
                self.close_connection = True
                raise Falha("Pedido inválido.", 413)
            corpo = self.rfile.read(int(n))
            # só a própria página pode enviar
            if self.headers.get("Content-Type", "").split(";")[0] != "application/json" or re.sub("^https?://", "", self.headers.get("Origin", "")) != self.headers.get("Host"):
                raise Falha("Origem não permitida.", 403)
            if not self.seguro() and not self.local():
                raise Falha("Abra o endereço com https para entrar com segurança.", 403)
            try:
                d = json.loads(corpo)
            except ValueError:
                d = None
            if not isinstance(d, dict):
                raise Falha("Pedido inválido.")
            self.rotas(self.path, d)
        except Falha as e:
            self.json(e.codigo, {"erro": str(e)})
        except (BrokenPipeError, ConnectionError, TimeoutError):
            self.close_connection = True
        except Exception as e:  # noqa: BLE001 - nunca mostra detalhe interno a quem está do outro lado
            print("ERRO", self.path, type(e).__name__, e, file=sys.stderr, flush=True)
            self.json(500, {"erro": "Algo falhou no servidor. Tente de novo."})

    def rotas(self, rota, d):
        if rota in ("/api/entrar", "/api/cadastrar"):
            t = (entrar if rota == "/api/entrar" else cadastrar)(d, self.ip())
            with banco() as c:
                u = conta(c, c.execute("SELECT conta FROM sessoes WHERE chave=?", (hashlib.sha256(t.encode()).hexdigest(),)).fetchone()[0])
                r = self.resposta(c, u)
            return self.json(200, r, self.biscoito(t, SESSAO // 1000))
        if rota == "/api/sair":
            with banco() as c:
                c.execute("DELETE FROM sessoes WHERE chave=?", (self.ficha() or "",))
                r = self.resposta(c, None)
            return self.json(200, r, self.biscoito("", 0))
        if rota != "/api/acao":
            raise Falha("Não encontrado.", 404)
        with banco() as c:
            u = self.quem(c)
            if u is None:
                raise Falha("Sua sessão terminou. Entre de novo.", 401)
            f, papeis, area = ACOES.get(d.get("a") if isinstance(d.get("a"), str) else "", (None, (), None))
            if not f:
                raise Falha("Ação desconhecida.", 404)
            if u["trocar"] and d["a"] != "senha":
                raise Falha("Troque a senha temporária para continuar.", 403)
            if PAPEIS[u["papel"]] not in papeis:
                raise Falha("Seu perfil não pode fazer isso.", 403)
            if area:
                pode(c, u, area)
            p = d.get("p") if isinstance(d.get("p"), dict) else {}
            p["_sessao"] = self.ficha()
            salvar_progresso(c, u, d.get("prog"))
            saida = f(c, u, p)
            r = self.resposta(c, conta(c, u["id"]), {"saida": saida})
        if saida and "_erro" in saida:
            raise Falha(saida["_erro"])
        self.json(200, r)


# ---------- terminal
def pedir_senha(login, nome):
    while True:
        s = getpass.getpass("Senha (não aparece ao digitar): ")
        try:
            validar_senha(s, login, nome)
        except Falha as e:
            print(e)
            continue
        if getpass.getpass("Repita a senha: ") == s:
            return s
        print("As senhas não são iguais.")


def principal():
    global FALSA
    cmd = sys.argv[1] if len(sys.argv) > 1 else "servir"
    preparar()
    if cmd == "tem-admin":
        with banco() as c:
            sys.exit(0 if c.execute("SELECT 1 FROM contas WHERE papel='Administrador' AND situacao='ativo'").fetchone() else 1)
    if cmd == "criar-admin":
        try:
            nome, login = texto(input("Seu nome: "), 40, "o nome"), validar_login(input("Login (e-mail ou nome de usuário): "))
            s = pedir_senha(login, nome)
            with banco() as c:
                criar_conta(c, login, nome, "Administrador", s, False)
        except Falha as e:
            sys.exit(f"ERRO: {e}")
        print(f"Conta de administrador criada. Entre no site com o login {login}.")
    elif cmd == "redefinir-senha" and len(sys.argv) == 3:
        with banco() as c:
            u = c.execute("SELECT * FROM contas WHERE login=?", (sys.argv[2].lower(),)).fetchone()
        if not u:
            sys.exit("ERRO: login não encontrado.")
        s = pedir_senha(u["login"], u["nome"])
        with banco() as c:
            c.execute("UPDATE contas SET senha=?, trocar=0 WHERE id=?", (cifrar(s), u["id"]))
            c.execute("DELETE FROM sessoes WHERE conta=?", (u["id"],))
            c.execute("DELETE FROM falhas WHERE chave=?", ("l" + u["login"],))
            anotar(c, f"Senha de {u['numero']} redefinida pelo terminal")
        print("Senha trocada.")
    elif cmd == "servir":
        FALSA = cifrar(secrets.token_hex(8))
        Pedido.arquivos = carregar()
        ThreadingHTTPServer.daemon_threads = True
        print(f"Apprende em http://{BIND}:{PORTA}", flush=True)
        ThreadingHTTPServer((BIND, PORTA), Pedido).serve_forever()
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    principal()
