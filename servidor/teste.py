#!/usr/bin/env python3
"""Testes do servidor: contas, senhas, permissões e pedidos. Rode: python3 servidor/teste.py"""
import http.client, json, os, sys, tempfile, threading, unittest
from http.server import ThreadingHTTPServer

os.environ["APPRENDE_DADOS"] = tempfile.mkdtemp()
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import app  # noqa: E402

SENHA = "uma senha bem longa"
FUTURO = app.agora() + app.DIA


class Cliente:
    def __init__(self):
        self.c, self.ip = "", "10.0.0.1"

    def req(self, metodo, rota, corpo=None, **h):
        k = http.client.HTTPConnection("127.0.0.1", PORTA, timeout=20)
        cab = {"Host": "x.pro", "Origin": "https://x.pro", "X-Forwarded-Proto": "https", "X-Real-IP": self.ip, "Content-Type": "application/json", "Cookie": self.c, **{a.replace("_", "-"): b for a, b in h.items()}}
        k.request(metodo, rota, json.dumps(corpo) if corpo is not None else None, cab)
        r = k.getresponse()
        self.cab, t = r.headers, r.read()
        k.close()
        if r.headers.get("Set-Cookie"):
            self.c = r.headers["Set-Cookie"].split(";")[0]
        return r.status, json.loads(t) if "json" in r.headers["Content-Type"] else t

    def entrar(self, login, senha=SENHA):
        return self.req("POST", "/api/entrar", {"login": login, "senha": senha})

    def a(self, _a, prog=None, **p):
        return self.req("POST", "/api/acao", {"a": _a, "p": p, "prog": prog})


def nova(login, papel):
    with app.banco() as c:
        return app.criar_conta(c, login, "Pessoa " + login, papel, SENHA, False)


class T(unittest.TestCase):
    def setUp(self):
        with app.banco() as c:
            for t in ("contas", "sessoes", "progresso", "ajustes", "pedidos", "registro", "falhas"):
                c.execute("DELETE FROM " + t)
        self.adm, self.alu, self.pro = Cliente(), Cliente(), Cliente()
        self.ids = {n: nova(n, p) for n, p in (("chefe", "Administrador"), ("ana", "Aluno"), ("beto", "Professor"), ("caio", "Aluno"))}
        for c, n in ((self.adm, "chefe"), (self.alu, "ana"), (self.pro, "beto")):
            self.assertEqual(c.entrar(n)[0], 200)

    def test_entrada(self):
        x = Cliente()
        self.assertNotIn("estado", x.req("GET", "/api/estado")[1])
        self.assertEqual(x.entrar("ana", "errada")[0], 401)
        self.assertEqual(x.entrar("ana", "errada")[1], x.entrar("ninguem", "errada")[1])
        self.assertEqual(x.entrar("ANA ")[0], 200)
        self.assertIn("HttpOnly", x.cab["Set-Cookie"])
        self.assertIn("Secure", x.cab["Set-Cookie"])
        velho = x.c
        x.req("POST", "/api/sair", {})
        x.c = velho
        self.assertEqual(x.a("reembolso", id="1001")[0], 401)

    def test_bloqueio(self):
        x = Cliente()
        for _ in range(5):
            self.assertEqual(x.entrar("caio", "errada")[0], 401)
        self.assertEqual(x.entrar("caio")[0], 429)
        s = self.adm.a("nova-senha", conta=self.ids["caio"])[1]["saida"]["senha"]
        self.assertIn("trocar", x.entrar("caio", s)[1])

    def test_origem_e_https(self):
        self.assertEqual(self.alu.req("POST", "/api/sair", {}, Origin="https://mal.com")[0], 403)
        self.assertEqual(self.alu.req("POST", "/api/sair", {}, Content_Type="text/plain")[0], 403)
        self.assertEqual(Cliente().req("POST", "/api/entrar", {"login": "ana", "senha": SENHA}, X_Forwarded_Proto="http")[0], 403)

    def test_senha_guardada_cifrada(self):
        with app.banco() as c:
            h = [r[0] for r in c.execute("SELECT senha FROM contas")]
        self.assertEqual(len(set(h)), 4)
        self.assertFalse(any(SENHA in x for x in h))
        self.assertNotIn("s1$", json.dumps(self.adm.req("GET", "/api/estado")[1]))

    def test_senha_temporaria(self):
        r = self.adm.a("criar-conta", nome="Dora", login="dora@x.com", papel="Aluno", dias=0)[1]["saida"]
        d = Cliente()
        self.assertNotIn("estado", d.entrar("dora@x.com", r["senha"])[1])
        self.assertEqual(d.a("comprar", kind="plano", ref="equipe")[0], 403)
        self.assertEqual(d.a("senha", atual=r["senha"], nova="curta")[0], 400)
        self.assertEqual(d.a("senha", atual="errada", nova=SENHA)[0], 400)
        self.assertIn("estado", d.a("senha", atual=r["senha"], nova=SENHA)[1])

    def test_trocar_senha_derruba_outras_sessoes(self):
        b = Cliente()
        b.entrar("ana")
        self.assertEqual(self.alu.a("senha", atual=SENHA, nova="outra senha longa")[0], 200)
        self.assertEqual(b.a("progresso")[0], 401)
        self.assertEqual(self.alu.a("progresso")[0], 200)

    def test_papeis(self):
        for a in ("criar-conta", "nova-senha", "situacao", "papel", "confirmar", "preco", "permissao", "devolver", "cadastro", "comissao"):
            for c in (self.alu, self.pro):
                self.assertEqual(c.a(a, conta=self.ids["caio"], id="1001")[0], 403, a)
        self.assertEqual(self.alu.a("agendar")[0], 403)
        self.assertEqual(self.adm.a("papel", conta=self.ids["chefe"], papel="Aluno")[0], 403)
        self.assertEqual(self.adm.a("papel", conta=self.ids["ana"], papel="Professor")[1]["estado"]["eu"], self.ids["chefe"])
        self.assertEqual(self.alu.a("horario", h="09:00")[0], 200)

    def test_suspensao_e_validade(self):
        self.adm.a("situacao", conta=self.ids["ana"])
        self.assertEqual(self.alu.a("progresso")[0], 401)
        self.assertEqual(self.alu.entrar("ana")[0], 403)
        with app.banco() as c:
            c.execute("UPDATE contas SET validade=1 WHERE id=?", (self.ids["beto"],))
        self.assertEqual(self.pro.a("saque")[0], 401)

    def test_privacidade(self):
        s = json.dumps(self.alu.req("GET", "/api/estado")[1])
        self.assertNotIn("caio", s)
        self.assertNotIn('"login": "beto"', s)
        self.assertNotIn("chefe", s)
        self.assertNotIn("caio", json.dumps(self.pro.req("GET", "/api/estado")[1]))

    def test_area_desligada(self):
        self.adm.a("permissao", papel="aluno", area="mentores", ligada=False)
        self.assertEqual(self.alu.a("comprar", kind="mentoria", prof=self.ids["beto"], slot="sexta, 09:00")[0], 403)

    def test_pedido_so_libera_apos_confirmar(self):
        r = self.alu.a("comprar", kind="trilha", ref="da", val=1)[1]["estado"]
        self.assertEqual((r["orders"][0]["st"], r["orders"][0]["val"], r["pf"]["own"]), ("pendente", 189, ["fe"]))
        i = r["orders"][0]["id"]
        self.assertEqual(self.alu.a("comprar", kind="trilha", ref="da")[0], 400)
        c = Cliente()
        c.entrar("caio")
        self.assertEqual(c.a("desistir", id=i)[0], 404)
        self.assertEqual(self.adm.a("confirmar", id=i)[0], 200)
        self.assertEqual(self.adm.a("confirmar", id=i)[0], 400)
        self.assertIn("da", self.alu.req("GET", "/api/estado")[1]["estado"]["pf"]["own"])
        self.alu.a("reembolso", id=i)
        self.adm.a("devolver", id=i, aceita=True)
        self.assertNotIn("da", self.alu.req("GET", "/api/estado")[1]["estado"]["pf"]["own"])

    def test_progresso_nao_burla(self):
        p = {"done": {"fe": 5, "da": 5}, "xp": 99999, "own": ["fe", "da"], "plan": {"id": "equipe"}, "got": ["<b>"], "shirt": "url(x)", "ms": {"fe3": 2, "zz": 1}}
        f = self.alu.a("progresso", prog=p)[1]["estado"]["pf"]
        self.assertEqual((f["done"]["da"], f["xp"], f["own"], f["got"], f["shirt"], f["ms"]), (1, 300, ["fe"], [], "#e8452c", {"fe3": 2}))
        self.assertEqual(self.alu.a("progresso", prog={"done": {"fe": 1}, "xp": 10})[1]["estado"]["pf"]["done"]["fe"], 5)
        self.assertEqual(self.alu.a("progresso", prog={"done": [1], "ms": 3, "got": 7, "xp": "a"})[0], 200)

    def test_mentoria_e_repasse(self):
        i = self.ids["beto"]
        s = "sexta-feira, 2 de jan., 09:00"
        o = self.alu.a("comprar", kind="mentoria", prof=i, slot=s)[1]["estado"]["orders"][0]
        c = Cliente()
        c.entrar("caio")
        self.assertEqual(c.a("comprar", kind="mentoria", prof=i, slot=s)[0], 400)
        self.assertEqual(self.alu.a("aconteceu", id=o["id"])[0], 400)
        self.adm.a("confirmar", id=o["id"])
        self.assertEqual(self.pro.a("saque")[0], 400)
        self.assertEqual(self.alu.a("aconteceu", id=o["id"])[0], 200)
        self.assertEqual(self.pro.a("saque")[1]["estado"]["outs"], {f"u{i}": 85.0})
        self.assertEqual(self.pro.a("saque")[0], 400)

    def test_equipe(self):
        self.assertEqual(self.alu.a("convidar", nome="Eva", login="eva")[0], 403)
        o = self.alu.a("comprar", kind="plano", ref="equipe")[1]["estado"]["orders"][0]
        self.adm.a("confirmar", id=o["id"])
        r = self.alu.a("convidar", nome="Eva", login="eva")[1]["saida"]
        e = Cliente()
        e.entrar("eva", r["senha"])
        self.assertEqual(e.a("senha", atual=r["senha"], nova=SENHA)[1]["estado"]["pf"]["own"], ["fe"])
        self.assertEqual(e.a("progresso", prog={"done": {"da": 4}, "xp": 0})[1]["estado"]["pf"]["done"]["da"], 4)
        self.assertEqual(self.alu.a("tirar", conta=self.ids["caio"])[0], 403)

    def test_aulas_e_missoes(self):
        e = self.pro.a("agendar", t="Aula <b>", k="live", ts=FUTURO, price=0)[1]["estado"]["events"][0]
        self.assertEqual(self.alu.a("comprar", kind="live", ref=e["id"])[1]["estado"]["pf"]["reg"], [e["id"]])
        self.assertEqual(self.pro.a("missao", k="fe", x=["a", "b", "c", "d", "e", "e"])[0], 400)
        self.assertEqual(self.pro.a("missao", k="fe", x=["a", "b", "c", "d", "e", "f"])[0], 200)
        self.assertEqual(self.pro.a("encerrar", ref=e["id"])[0], 200)

    def test_cadastro(self):
        d = {"nome": "Rui", "login": "rui", "senha": SENHA, "papel": "Administrador"}
        x = Cliente()
        self.assertEqual(x.req("POST", "/api/cadastrar", d)[0], 403)
        self.adm.a("cadastro", ligado=True)
        self.assertEqual(x.req("POST", "/api/cadastrar", d)[1]["estado"]["users"][0]["r"], "Aluno")
        self.assertEqual(x.req("POST", "/api/cadastrar", d)[0], 400)

    def test_lixo(self):
        for corpo in ([], "x", {"a": []}, {"a": "comprar", "p": 3}, {"a": "comprar", "p": {"kind": {}}}, {"a": "reembolso", "p": {"id": "9" * 11}}, {"a": "tirar", "p": {"conta": "x"}}):
            self.assertIn(self.alu.req("POST", "/api/acao", corpo)[0], (400, 403, 404), corpo)
        for rota in ("/../servidor/app.py", "/dados/apprende.db", "/.env", "/%2e%2e/README.md"):
            self.assertEqual(self.alu.req("GET", rota)[0], 404)
        s, b = self.alu.req("GET", "/")
        self.assertIn(b"apprende-servidor", b)


app.preparar()
app.FALSA = app.cifrar("x")
app.Pedido.arquivos = app.carregar()
srv = ThreadingHTTPServer(("127.0.0.1", 0), app.Pedido)
srv.daemon_threads = True
PORTA = srv.server_port
threading.Thread(target=srv.serve_forever, daemon=True).start()
unittest.main()
