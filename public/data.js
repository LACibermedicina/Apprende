// Conteúdo de exemplo: trilhas, badges, pessoas e vendas
// Etapa: [título, explicação, pergunta, resposta certa, errada, errada]
const TRACKS={
fe:{n:'Front-end',d:'Do primeiro HTML a uma interface publicada.',price:0,prof:'bruna',sky:['#5fc3ee','#cfeefb'],top:['#7fd069','#92dd78'],earth:'#b8794a',leaf:'#ff8fa8',st:[
['Estrutura com HTML','HTML descreve o que cada parte da página é: título, parágrafo, botão, lista. Leitores de tela e buscadores dependem dessa estrutura.','Qual elemento é o certo para uma ação clicável, como "Salvar"?','<button>','<div>','<span>'],
['Estilo com CSS','CSS cuida da aparência. Flexbox organiza itens em uma direção; Grid organiza em linhas e colunas ao mesmo tempo.','Você precisa alinhar cartões em linhas e colunas. O que usar?','CSS Grid','position: absolute','Várias tags <br>'],
['Interação com JavaScript','JavaScript reage a eventos. Você escuta um clique com addEventListener e muda a página em resposta.','O que addEventListener("click", salvar) faz?','Chama salvar a cada clique','Chama salvar uma vez, na hora','Cria um botão chamado salvar'],
['Componentes e estado','Componentes são partes reutilizáveis da tela. O estado é o dado que muda; quando ele muda, a tela é redesenhada.','Um contador na tela deve guardar seu valor em…','Estado do componente','Um comentário no código','O nome do arquivo'],
['Publicar o projeto','Publicar é colocar os arquivos em um servidor acessível pela internet, de preferência com HTTPS e entrega automática a cada mudança.','Por que usar HTTPS no site publicado?','Criptografa os dados em trânsito','Deixa o CSS menor','Dispensa testar o site']]},
da:{n:'Dados e IA',d:'Consultar, limpar, analisar e treinar o primeiro modelo.',price:189,prof:'rafael',sky:['#25b3cf','#0b5f95','#083a6b'],top:['#b79cf5','#c8b2fa'],earth:'#6d55b0',leaf:'#4fd8d0',st:[
['Perguntas em SQL','SQL consulta bancos relacionais. SELECT escolhe colunas, WHERE filtra linhas e GROUP BY agrupa para somar ou contar.','Qual cláusula filtra linhas antes de agrupar?','WHERE','GROUP BY','ORDER BY'],
['Limpeza de dados','Antes de analisar, trate valores ausentes, duplicados e formatos diferentes. Um modelo aprende também os erros dos dados.','Há clientes repetidos na tabela. Qual o primeiro passo?','Identificar e tratar duplicados','Treinar o modelo assim mesmo','Trocar a cor do gráfico'],
['Gráficos que explicam','Linha mostra evolução no tempo; barra compara categorias; dispersão mostra relação entre duas medidas.','Vendas mês a mês durante um ano pedem um gráfico de…','Linha','Pizza','Dispersão'],
['Primeiro modelo','Separe os dados em treino e teste. O modelo aprende no treino e é avaliado em dados que nunca viu.','Por que guardar um conjunto de teste?','Medir o acerto em dados novos','Economizar memória','Deixar o treino mais lento'],
['IA generativa com critério','Modelos de linguagem podem errar com confiança. Confira fatos, proteja dados pessoais e teste com casos reais.','Qual o melhor cuidado antes de publicar uma resposta de IA?','Verificar com uma fonte confiável','Pedir que ela fale mais alto','Confiar se o texto estiver bem escrito']]},
se:{n:'Cibersegurança',d:'Pensar em riscos e proteger contas, código e redes.',price:219,prof:'lia',sky:['#140c30','#3a1a4c','#8a3340'],top:['#f2c879','#f8d791'],earth:'#b5643c',leaf:'#4fb286',st:[
['Senhas e dois fatores','Senhas longas e únicas, guardadas em um gerenciador, somadas a um segundo fator, barram a maioria das invasões de conta.','O que mais protege a conta se a senha vazar?','Segundo fator de autenticação','Trocar a foto de perfil','Usar a mesma senha em tudo'],
['Reconhecer phishing','Phishing cria urgência e imita marcas. Confira o domínio do remetente e entre no site digitando o endereço.','Chegou "sua conta será bloqueada em 1h". O que fazer?','Abrir o site oficial por conta própria','Clicar no link rapidamente','Responder com a senha'],
['Privilégio mínimo','Cada pessoa ou sistema deve ter só o acesso de que precisa. Assim, uma conta comprometida causa menos estrago.','Uma estagiária precisa ler relatórios. Que acesso dar?','Somente leitura nos relatórios','Administrador geral','Acesso ao banco inteiro'],
['Código seguro','Nunca monte consultas juntando texto do usuário. Consultas parametrizadas separam o comando dos dados.','Como evitar injeção de SQL?','Consultas parametrizadas','Esconder a mensagem de erro','Usar letras maiúsculas'],
['Resposta a incidentes','Diante de um ataque: conter, investigar, corrigir, recuperar e registrar o que foi aprendido.','Um servidor foi invadido. Qual é a primeira ação?','Isolar o servidor da rede','Apagar todos os registros','Esperar o fim de semana']]},
cl:{n:'Nuvem e DevOps',d:'Containers, entrega contínua e sistemas que aguentam o tranco.',price:249,prof:'bruna',sky:['#3f97f2','#b9dcff','#ffdfe4'],top:['#eef7ff','#ffffff'],earth:'#7fa9d6',leaf:'#3fa7a0',st:[
['O que é nuvem','Nuvem é alugar computação, armazenamento e serviços sob demanda, pagando pelo uso e ajustando a capacidade.','Qual vantagem a nuvem traz em um pico de acessos?','Aumentar a capacidade sob demanda','Nunca ter custo','Dispensar segurança'],
['Containers','Um container empacota a aplicação com suas dependências, para rodar igual no seu computador e no servidor.','Qual problema os containers ajudam a resolver?','"Na minha máquina funciona"','Falta de internet','Senha esquecida'],
['Entrega contínua','A cada mudança, um pipeline testa e publica o código automaticamente. Entregas pequenas são mais fáceis de corrigir.','O que deve acontecer se um teste falhar no pipeline?','A publicação é interrompida','O teste é apagado','Publica mesmo assim'],
['Infraestrutura como código','Descrever servidores e redes em arquivos versionados permite revisar, repetir e desfazer mudanças.','Por que versionar a infraestrutura?','Dá para revisar e reverter mudanças','Os arquivos ficam coloridos','O servidor fica mais leve'],
['Observabilidade','Registros, métricas e rastros mostram o que acontece por dentro do sistema e avisam antes do usuário reclamar.','O que indica melhor uma lentidão crescente?','Métrica de tempo de resposta','Número de reuniões','Cor do painel']]}};
const BASE=Object.fromEntries(Object.entries(TRACKS).map(([k,t])=>[k,t.st]));
const PROFS={
bruna:{n:'Bruna Tavares',a:'Front-end e nuvem',tr:['fe','cl'],price:120,bio:'Ajuda quem está montando o primeiro portfólio.',f:['#5b2a1a','#d99a6c','#e8452c',1]},
rafael:{n:'Rafael Okada',a:'Dados e IA',tr:['da'],price:150,bio:'Traduz problemas de negócio em análises simples.',f:['#1f1b2e','#f0c49a','#1768c9',0]},
lia:{n:'Lia Monteiro',a:'Cibersegurança',tr:['se'],price:160,bio:'Trabalha com defesa e resposta a incidentes.',f:['#2a1a45','#8a5636','#ffc83d',1]},
caio:{n:'Caio Duarte',a:'DevOps',tr:['cl'],price:110,bio:'Containers e entrega contínua sem mistério.',f:['#c2622a','#f3cda6','#3fa7a0',0]}};
const HOURS=['09:00','11:00','14:00','16:00','19:00','20:30'];
const PAL={a:'#e8452c',y:'#ffc83d',w:'#ffffff',b:'#2f86ea',k:'#2a1a45',g:'#54b84a',p:'#ff8fa8',t:'#34c3b8',v:'#9a7cf0',o:'#a4643a'};
const BADGES=[
['passo','Primeiro passo','Conclua sua primeira missão.',s=>s.stages>0,'...oo..,..ooo..,..ooo..,..oo...,.......,.yyyy..,.yyyyy.'],
['trinca','Trinca certeira','Acerte 3 desafios seguidos de primeira.',s=>s.best>2,'..aaa..,.awwwa.,awaaawa,awayawa,awaaawa,.awwwa.,..aaa..'],
['plateia','Na plateia','Entre em uma live.',s=>s.live>0,'.......,aaaaaaa,awwwwwa,awawwwa,awaawwa,awwwwwa,aaaaaaa'],
['voz','Mão levantada','Participe do chat de uma aula ao vivo.',s=>s.chat>0,'..y.y..,.yyyyy.,.yyyyy.,yyyyyy.,yyyyyy.,.yyyy..,..yy...'],
['front','Construtor web','Complete a trilha de Front-end.',s=>s.fe,'bbbbbbb,bwwwwwb,bwbwbwb,bbwwwbb,bwwwwwb,bbbbbbb,...b...'],
['webinar','Webinar em dia','Participe de um webinar.',s=>s.web>0,'.k...k.,kkkkkkk,kaaaaak,kwwwwwk,kwgwgwk,kwwwwwk,kkkkkkk'],
['par','Boa companhia','Agende uma mentoria individual.',s=>s.book>0,'pp...tt,pp...tt,.......,pppttt.,pppttt.,pppttt.,.......'],
['xp','Meio milhar','Chegue a 500 XP.',s=>s.xp>=500,'...y...,..yyy..,yyyyyyy,.yyyyy.,..yyy..,.yy.yy.,.y...y.'],
['dados','Mestre dos dados','Complete a trilha de Dados e IA.',s=>s.da,'.....vv,.....vv,..tt.vv,..tt.vv,pp.t.vv,ppttpvv,ppttpvv'],
['escudo','Guardiã da rede','Complete a trilha de Cibersegurança.',s=>s.se,'aaawwww,aaawwww,aaawwww,wwwaaaa,wwwaaaa,.wwaaa.,...a...'],
['sessao','Sessão cumprida','Conclua uma mentoria e libere o repasse.',s=>s.met>0,'......g,.....gg,g...gg.,gg.gg..,.ggg...,..g....,.......'],
['nuvem','Cabeça nas nuvens','Complete a trilha de Nuvem e DevOps.',s=>s.cl,'.......,..www..,.wwwww.,wwwwwww,wwwwwww,..b.b..,.b.b...']];
const ICON={mundo:'...#...,.#####.,#######,#######,.#####.,..###..,...#...',trilhas:'##...##,##...##,.#...#.,.#####.,.#...#.,##...##,##...##',vivo:'#######,#.....#,#..#..#,#..##.#,#..#..#,#.....#,#######',mentores:'..###..,..###..,..###..,.......,.#####.,#######,#######',badges:'.#####.,#######,#######,.#####.,..###..,.##.##.,.#...#.',carteira:'.......,#######,#######,.......,#######,#.....#,#######',planosadm:'...#...,..###..,.#####.,#######,.#####.,..###..,...#...',acessos:'..###..,.#...#.,.#...#.,#######,###.###,###.###,#######',painel:'###.###,###.###,###.###,.......,###.###,###.###,###.###',etapas:'...#...,...#...,...#...,#######,...#...,...#...,...#...',ganhos:'.....##,.....##,..##.##,..##.##,####.##,####.##,#######'};
const DAY=864e5,at=(d,h,m=0)=>{const x=new Date();x.setDate(x.getDate()+d);x.setHours(h,m,0,0);return +x};
// ---------- pacotes, perfis e permissões
const PLANS={livre:{n:'Explorador',d:'Para conhecer a plataforma.',inc:['Trilha de Front-end completa','Primeira missão das outras trilhas','Lives gratuitas']},
aprendiz:{n:'Aprendiz',d:'Para estudar no seu ritmo.',inc:['As 4 trilhas completas','Todos os webinars incluídos','Circuito completo de badges']},
mentorado:{n:'Mentorado',d:'Para avançar com acompanhamento.',inc:['Tudo do Aprendiz','1 mentoria individual por mês','Escolha de qualquer mentor']},
equipe:{n:'Equipe',d:'Para turmas e empresas.',inc:['Tudo do Mentorado para o titular','5 credenciais para a equipe','Trilhas e webinars para todos']}};
const RANK=['livre','aprendiz','mentorado','equipe'],SEATS=5;
const PERMS={aluno:[['trilhas','Trilhas e mundo'],['vivo','Lives e webinars'],['mentores','Agendar mentorias'],['badges','Circuito de badges']],professor:[['aulas','Agendar e apresentar aulas'],['etapas','Criar missões'],['ganhos','Ver ganhos e sacar']],admin:[['pessoas','Pessoas e credenciais'],['planosadm','Preços dos pacotes'],['vendas','Vendas e reembolsos']]};
const ROLE={Aluno:'aluno',Professor:'professor',Administrador:'admin'},PRE={Aluno:'ALU',Professor:'PRO',Administrador:'ADM'};
const PF=['xp','streak','best','live','web','chat','met','done','own','reg','got','ms','shirt'];
const blank=()=>({xp:0,streak:0,best:0,live:0,web:0,chat:0,met:0,done:{fe:0,da:0,se:0,cl:0},own:['fe'],reg:[],got:[],ms:{},shirt:'#e8452c'});
function seed(){const o=(id,uid,kind,ref,t,prof,val,ago,st,m='Pix')=>({id,uid,kind,ref,t,prof,val,fee:kind=='plano'?100:15,ts:Date.now()-ago*DAY,st,m});
const plan=(id,ago,ano)=>({id,ano:!!ano,ts:Date.now()-ago*DAY,ate:Date.now()+((ano?365:30)-ago)*DAY,cred:id=='aprendiz'?0:1}),us=[['Você','Aluno','','ativo','246810'],['Marina Alves','Aluno','','ativo','318420',plan('aprendiz',10)],['João Pedro Lima','Aluno','','ativo','905117'],['Aisha Nunes','Aluno','','ativo','662039',plan('equipe',12)],['Tomás Rocha','Aluno','','ativo','471586'],['Davi Moura','Aluno','','ativo','830264',plan('mentorado',9,1)],['Bruna Tavares','Professor','bruna','ativo','135791'],['Rafael Okada','Professor','rafael','ativo','280645'],['Lia Monteiro','Professor','lia','ativo','594173'],['Caio Duarte','Professor','caio','pendente','716302'],['Helena Prado','Administrador','','ativo','975310']],ct={};
const orders=[o('1042',1,'trilha','cl','Trilha Nuvem e DevOps','bruna',249,12,'liberado','Cartão'),o('1043',2,'mentoria','','Mentoria com Bruna Tavares','bruna',120,9,'liberado'),o('1044',3,'plano','equipe','Assinatura Equipe, mensal','',399,12,'liberado','Cartão'),o('1045',1,'plano','aprendiz','Assinatura Aprendiz, mensal','',49,10,'liberado','Cartão'),o('1046',5,'plano','mentorado','Assinatura Mentorado, anual','',1290,9,'liberado','Cartão'),o('1047',4,'trilha','da','Trilha Dados e IA','rafael',189,8,'liberado'),o('1048',4,'mentoria','','Mentoria com Lia Monteiro','lia',160,5,'liberado'),o('1049',1,'mentoria','','Mentoria com Bruna Tavares','bruna',120,2,'retido'),o('1050',2,'trilha','se','Trilha Cibersegurança','lia',219,2,'analise','Cartão'),o('1051',4,'trilha','cl','Trilha Nuvem e DevOps','bruna',249,1,'retido','Cartão')];
const pf={};us.forEach((u,i)=>{if(u[1]=='Aluno')pf[i]=blank()});Object.assign(pf[0],{xp:100,streak:2,best:2,got:['passo']});pf[0].done.fe=2;pf[1].own.push('cl');pf[4].own.push('da','cl');pf[2].own.push('se');
return{v:2,uid:null,tr:'fe',pf,fee:15,outs:{},sl:{bruna:['11:00','14:00','19:00','20:30']},extra:{fe:[],da:[],se:[],cl:[]},px:{},price:{aprendiz:49,mentorado:129,equipe:399},perm:{aluno:{},professor:{},admin:{}},log:[],
users:us.map(([n,r,p,s,code,pl])=>{ct[r]=(ct[r]||0)+1;return{n,r,p,s,id:PRE[r]+'-'+String(ct[r]).padStart(4,'0'),code,exp:0,tries:0,plan:pl||null}}),
events:[
{id:'e1',k:'live',t:'Seu primeiro componente, ao vivo',prof:'bruna',ts:0,price:0,now:1},
{id:'e2',k:'webinar',t:'Carreira em dados: por onde começar',prof:'rafael',ts:at(1,19),price:0},
{id:'e3',k:'live',t:'Caça ao phishing com e-mails reais',prof:'lia',ts:at(2,20),price:0},
{id:'e4',k:'webinar',t:'Do commit ao deploy em 60 minutos',prof:'bruna',ts:at(4,19,30),price:39},
{id:'e5',k:'webinar',t:'Montando um plano de resposta a incidentes',prof:'lia',ts:at(6,18),price:49}],
orders}}
const SLIDES=[['Por que dividir a tela','Partes pequenas','Fáceis de testar','Fáceis de reusar'],['Anatomia','Entrada: propriedades','Memória: estado','Saída: interface'],['Mão na massa','function Cartao(p) {','  return p.titulo','}'],['Próximo desafio','Crie um botão','Conte os cliques','Mostre na tela']];
const CAPS=['Vamos começar dividindo essa tela em partes.','Cada componente recebe dados e devolve interface.','Repare: o estado muda e a tela acompanha.','Agora é com vocês: façam o contador.'];
const TALK=['Marina: cheguei! dá para rever depois?','João Pedro: o que acontece se o estado não mudar?','Aisha: consegui rodar aqui','Tomás: qual a diferença entre propriedade e estado?','Davi: esse exemplo ajudou muito','Marina: pode mostrar o código de novo?','Aisha: já estou no desafio'];
