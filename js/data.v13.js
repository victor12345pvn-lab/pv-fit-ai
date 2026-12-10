/* PV FIT AI — base de dados estática (exercícios, alimentos, divisões, refeições). */
(function (root) {
  const D = {};

  /* ---------- Grupos musculares ---------- */
  D.MUSCLES = {
    chest_up: 'Peitoral superior', chest: 'Peitoral médio/inferior', delt_front: 'Deltoide anterior',
    delt_side: 'Deltoide lateral', delt_rear: 'Deltoide posterior', biceps: 'Bíceps', triceps: 'Tríceps',
    forearm: 'Antebraço', abs: 'Abdômen', obliques: 'Oblíquos', traps: 'Trapézio', lats: 'Grande dorsal',
    midback: 'Meio das costas', lowback: 'Lombar', glutes: 'Glúteos', quads: 'Quadríceps',
    hams: 'Posteriores de coxa', adductors: 'Adutores', calves: 'Panturrilhas'
  };
  /* Faixas semanais de séries (referência prática de hipertrofia ~10–20 séries/semana). */
  D.VOLUME_TARGET = {
    lats: [14, 22], delt_side: [12, 20], chest_up: [10, 18], abs: [12, 20], delt_rear: [8, 16],
    chest: [3, 10], default: [8, 14], forearm: [0, 8], traps: [4, 12], lowback: [0, 8], adductors: [2, 10], obliques: [4, 14]
  };
  D.PRIORITY = ['lats', 'delt_side', 'delt_rear', 'chest_up', 'abs', 'obliques'];
  /* Focos estéticos/funcionais: o usuário escolhe 1 a 3; os músculos prioritários recebem mais volume no programa. */
  D.FOCUS = {
    shapev: { split: 'hibrido', n: 'Shape em V', i: 'shape', d: 'Costas largas, ombros, peitoral superior e cintura fina', prio: ['lats', 'delt_side', 'delt_rear', 'chest_up', 'abs', 'obliques'] },
    pernas: { split: 'pernas', n: 'Pernas fortes', i: 'activity', d: 'Quadríceps, posteriores e panturrilhas', prio: ['quads', 'hams', 'glutes', 'calves'] },
    gluteos: { split: 'pernas', n: 'Glúteos e posterior', i: 'activity', d: 'Glúteos redondos e posteriores de coxa', prio: ['glutes', 'hams', 'adductors', 'abs'] },
    bracos: { split: 'abcde', n: 'Braços grandes', i: 'dumbbell', d: 'Bíceps, tríceps e antebraço', prio: ['biceps', 'triceps', 'forearm', 'delt_side'] },
    peitoral: { split: 'hibrido', n: 'Peitoral cheio', i: 'dumbbell', d: 'Peitoral superior e médio', prio: ['chest_up', 'chest', 'delt_front', 'triceps'] },
    costas: { split: 'hibrido', n: 'Costas largas e grossas', i: 'dumbbell', d: 'Dorsais, meio das costas e trapézio', prio: ['lats', 'midback', 'traps', 'delt_rear'] },
    ombros: { split: 'hibrido', n: 'Ombros 3D', i: 'dumbbell', d: 'Deltoides anterior, lateral e posterior', prio: ['delt_side', 'delt_rear', 'delt_front', 'traps'] },
    abdomen: { split: 'hibrido', n: 'Abdômen definido', i: 'abs', d: 'Abdômen e oblíquos fortes (a definição vem com a perda de gordura)', prio: ['abs', 'obliques'] },
    forca: { split: 'ul', n: 'Força', i: 'zap', d: 'Agachamento, supino e terra mais pesados', prio: ['quads', 'chest', 'hams', 'glutes', 'lowback'] },
    emagrecer: { split: 'ul', n: 'Emagrecimento', i: 'flame', d: 'Perder gordura mantendo músculo, com mais cardio', prio: ['glutes', 'quads', 'abs'] },
    equilibrado: { split: 'ul', n: 'Corpo equilibrado', i: 'target', d: 'Desenvolvimento por igual, sem prioridade', prio: [] },
    saude: { split: 'fullbody', n: 'Saúde e postura', i: 'heart', d: 'Core, costas e glúteos fortes para o dia a dia', prio: ['abs', 'midback', 'glutes', 'delt_rear'] }
  };

  /* ---------- Exercícios ----------
     eq: barra | halter | maquina | polia | smith | peso | barra_fixa
     inc: incremento sugerido de carga (kg). bw: peso corporal (carga = adicional). uni: unilateral. iso: isometria (seg). */
  const X = [];
  function E(id, n, eq, prim, sec, inc, o, steps, errs, breath, alts) {
    X.push(Object.assign({ id, n, eq, prim, sec, inc, steps, errs, breath, alts }, o || {}));
  }
  const BR_PUSH = 'Inspire na descida (fase excêntrica) e expire ao empurrar, sem prender o ar por muito tempo.';
  const BR_PULL = 'Expire ao puxar/contrair e inspire ao retornar controlando o peso.';
  const BR_LEG = 'Inspire e trave o abdômen (bracing) antes de descer; expire após passar o ponto mais difícil da subida.';

  // PEITO
  E('supino_incl_barra', 'Supino inclinado com barra', 'barra', ['chest_up'], ['delt_front', 'triceps'], 2.5, { c: 1 },
    ['Banco a 30–40°, escápulas retraídas e deprimidas, pés firmes.', 'Pegada um pouco mais larga que os ombros.', 'Desça a barra controlando até a parte alta do peito (abaixo da clavícula).', 'Empurre para cima e levemente para trás até estender os cotovelos.'],
    ['Banco muito inclinado (vira exercício de ombro).', 'Tirar o quadril do banco.', 'Cotovelos totalmente abertos a 90° do tronco.', 'Quicar a barra no peito.'], BR_PUSH, ['supino_incl_halter', 'supino_incl_smith']);
  E('supino_incl_halter', 'Supino inclinado com halteres', 'halter', ['chest_up'], ['delt_front', 'triceps'], 2, { c: 1 },
    ['Banco a 30–40°, halteres na linha do peito, escápulas encaixadas.', 'Desça até sentir alongamento no peitoral, cotovelos ~45–60° do tronco.', 'Empurre aproximando os halteres no topo sem bater.'],
    ['Amplitude curta.', 'Perder a retração das escápulas no topo.', 'Halteres descendo na linha do pescoço.'], BR_PUSH, ['supino_incl_barra', 'supino_incl_smith']);
  E('supino_incl_smith', 'Supino inclinado no Smith', 'smith', ['chest_up'], ['delt_front', 'triceps'], 2.5, { c: 1 },
    ['Posicione o banco para a barra tocar a parte alta do peito.', 'Escápulas retraídas, destrave e desça controlando.', 'Empurre até quase estender os cotovelos.'],
    ['Banco mal posicionado (barra no pescoço ou no meio do peito).', 'Descer rápido demais.'], BR_PUSH, ['supino_incl_halter', 'supino_incl_barra']);
  E('supino_reto_barra', 'Supino reto com barra', 'barra', ['chest'], ['delt_front', 'triceps'], 2.5, { c: 1 },
    ['Escápulas retraídas, leve arco torácico, pés firmes no chão.', 'Desça a barra até a linha dos mamilos com cotovelos ~45–70°.', 'Empurre em leve diagonal para cima.'],
    ['Cotovelos a 90° (estresse no ombro).', 'Glúteo saindo do banco.', 'Punhos dobrados para trás.'], BR_PUSH, ['supino_maquina', 'supino_reto_halter']);
  E('supino_reto_halter', 'Supino reto com halteres', 'halter', ['chest'], ['delt_front', 'triceps'], 2, { c: 1 },
    ['Deite com os halteres apoiados nas coxas e leve-os à posição inicial.', 'Desça com controle até alongar o peitoral.', 'Empurre aproximando os halteres.'],
    ['Amplitude parcial.', 'Ombros projetados à frente no topo.'], BR_PUSH, ['supino_maquina', 'supino_reto_barra']);
  E('supino_maquina', 'Supino reto na máquina', 'maquina', ['chest'], ['delt_front', 'triceps'], 2.5, { c: 1 },
    ['Ajuste o banco para as pegadas ficarem na linha do meio do peito.', 'Escápulas encaixadas no encosto.', 'Empurre sem travar os cotovelos e volte devagar.'],
    ['Banco alto demais.', 'Ombros desencaixando do encosto.'], BR_PUSH, ['supino_reto_halter', 'supino_reto_barra']);
  E('crossover_baixo', 'Crossover de baixo para cima', 'polia', ['chest_up'], ['delt_front'], 2.5, {},
    ['Polias na altura mais baixa, um passo à frente.', 'Cotovelos levemente flexionados e fixos.', 'Leve as mãos para cima e para o centro, na altura do queixo.', 'Retorne alongando o peitoral.'],
    ['Transformar em rosca (flexionar o cotovelo).', 'Usar impulso do tronco.'], BR_PULL, ['crucifixo_incl_halter', 'peck_deck']);
  E('crucifixo_incl_halter', 'Crucifixo inclinado com halteres', 'halter', ['chest_up'], ['delt_front'], 2, {},
    ['Banco a 30°, halteres acima do peito, cotovelos levemente flexionados.', 'Abra em arco até sentir alongamento.', 'Feche o arco contraindo o peitoral.'],
    ['Descer demais com carga alta.', 'Esticar totalmente os cotovelos.'], BR_PUSH, ['crossover_baixo', 'peck_deck']);
  E('peck_deck', 'Voador (peck deck)', 'maquina', ['chest'], ['delt_front'], 2.5, {},
    ['Ajuste o banco para as mãos ficarem na linha do peito.', 'Feche os braços contraindo o peitoral 1 s.', 'Volte devagar até alongar.'],
    ['Ombros subindo.', 'Amplitude curta na volta.'], BR_PULL, ['crossover_baixo', 'crucifixo_incl_halter']);
  E('paralelas', 'Mergulho nas paralelas (tronco inclinado)', 'peso', ['chest'], ['triceps', 'delt_front'], 2.5, { c: 1, bw: 1 },
    ['Braços estendidos, tronco levemente à frente.', 'Desça até ~90° de flexão do cotovelo.', 'Empurre para cima sem travar.'],
    ['Descer demais (estresse no ombro).', 'Ombros subindo para as orelhas.'], BR_PUSH, ['supino_maquina', 'flexao']);
  E('flexao', 'Flexão de braço', 'peso', ['chest'], ['triceps', 'delt_front', 'abs'], 0, { c: 1, bw: 1 },
    ['Mãos um pouco além da largura dos ombros, corpo em linha reta.', 'Desça até o peito quase tocar o chão.', 'Empurre mantendo o abdômen firme.'],
    ['Quadril caindo.', 'Cotovelos totalmente abertos.'], BR_PUSH, ['supino_reto_halter']);

  // COSTAS
  E('barra_fixa', 'Barra fixa pronada', 'barra_fixa', ['lats'], ['biceps', 'midback'], 2.5, { c: 1, bw: 1 },
    ['Pegada pronada um pouco mais larga que os ombros.', 'Inicie deprimindo as escápulas.', 'Puxe levando o peito em direção à barra, cotovelos para baixo.', 'Desça até estender os braços com controle.'],
    ['Balançar o corpo (kipping).', 'Meia repetição.', 'Puxar com o pescoço/queixo.'], BR_PULL, ['graviton', 'puxada_aberta']);
  E('graviton', 'Barra fixa assistida (graviton)', 'maquina', ['lats'], ['biceps', 'midback'], 2.5, { c: 1 },
    ['Ajuste o contrapeso (mais peso = mais ajuda).', 'Mesma técnica da barra fixa.', 'Progrida reduzindo a assistência.'],
    ['Usar assistência demais e não progredir.'], BR_PULL, ['barra_fixa', 'puxada_aberta']);
  E('puxada_aberta', 'Puxada alta pegada aberta', 'polia', ['lats'], ['biceps', 'midback'], 2.5, { c: 1 },
    ['Coxas presas, tronco levemente inclinado para trás.', 'Puxe a barra até a parte alta do peito levando os cotovelos para baixo e para trás.', 'Volte até alongar as dorsais.'],
    ['Puxar atrás da nuca.', 'Jogar o tronco para trás para roubar.', 'Não alongar em cima.'], BR_PULL, ['barra_fixa', 'puxada_neutra']);
  E('puxada_neutra', 'Puxada alta pegada neutra (triângulo)', 'polia', ['lats'], ['biceps', 'midback'], 2.5, { c: 1 },
    ['Pegada neutra, peito alto.', 'Puxe o triângulo em direção ao esterno com cotovelos rentes ao corpo.', 'Retorne alongando.'],
    ['Encolher os ombros.', 'Amplitude curta.'], BR_PULL, ['puxada_aberta', 'barra_fixa']);
  E('puxada_unilateral', 'Puxada unilateral na polia (ajoelhado)', 'polia', ['lats'], ['biceps'], 2.5, { uni: 1 },
    ['Ajoelhado de lado para a polia alta, pegada na alça.', 'Puxe o cotovelo em direção ao quadril, em arco.', 'Volte alongando a lateral do tronco.'],
    ['Girar o tronco.', 'Puxar com o bíceps.'], BR_PULL, ['puxada_neutra', 'remada_unilateral_halter']);
  E('remada_curvada', 'Remada curvada com barra', 'barra', ['midback', 'lats'], ['lowback', 'biceps', 'delt_rear'], 2.5, { c: 1 },
    ['Quadril para trás, tronco ~45°, coluna neutra.', 'Puxe a barra em direção ao umbigo.', 'Desça controlando sem perder a postura.'],
    ['Arredondar a lombar.', 'Levantar o tronco a cada repetição.'], BR_PULL, ['remada_cavalinho', 'remada_maquina']);
  E('remada_cavalinho', 'Remada cavalinho com apoio de peito', 'maquina', ['midback', 'lats'], ['biceps', 'delt_rear'], 2.5, { c: 1 },
    ['Peito apoiado, pegada neutra ou pronada.', 'Puxe levando os cotovelos para trás e junte as escápulas.', 'Retorne alongando.'],
    ['Tirar o peito do apoio.', 'Amplitude curta.'], BR_PULL, ['remada_maquina', 'remada_curvada', 'remada_unilateral_halter']);
  E('remada_baixa', 'Remada baixa sentada (triângulo)', 'polia', ['lats', 'midback'], ['biceps'], 2.5, { c: 1 },
    ['Joelhos levemente flexionados, coluna neutra.', 'Puxe o triângulo até o abdômen, cotovelos rentes.', 'Volte deixando as escápulas se afastarem, sem curvar a lombar.'],
    ['Balançar o tronco.', 'Encolher os ombros.'], BR_PULL, ['remada_maquina', 'remada_unilateral_halter']);
  E('remada_unilateral_halter', 'Remada unilateral com halter (serrote)', 'halter', ['lats'], ['midback', 'biceps'], 2, { uni: 1 },
    ['Joelho e mão apoiados no banco, coluna neutra.', 'Puxe o halter em direção ao quadril.', 'Desça alongando a dorsal.'],
    ['Girar o tronco.', 'Puxar em direção ao peito (vira trapézio).'], BR_PULL, ['remada_baixa', 'remada_maquina']);
  E('remada_maquina', 'Remada articulada (máquina)', 'maquina', ['midback', 'lats'], ['biceps', 'delt_rear'], 2.5, { c: 1 },
    ['Peito no apoio, pegada neutra.', 'Puxe com os cotovelos e contraia 1 s.', 'Volte controlando.'],
    ['Usar impulso.'], BR_PULL, ['remada_cavalinho', 'remada_baixa']);
  E('pulldown_braco_estendido', 'Pulldown com braços estendidos', 'polia', ['lats'], [], 2.5, {},
    ['Polia alta com barra reta ou corda, quadril levemente flexionado.', 'Braços quase estendidos, leve a barra até as coxas em arco.', 'Volte até sentir alongamento das dorsais.'],
    ['Flexionar os cotovelos (vira tríceps).', 'Balançar o tronco.'], BR_PULL, ['puxada_unilateral', 'puxada_neutra']);

  // OMBROS
  E('desenv_halter', 'Desenvolvimento com halteres sentado', 'halter', ['delt_front'], ['delt_side', 'triceps'], 2, { c: 1 },
    ['Banco a ~80°, halteres na altura das orelhas.', 'Empurre para cima sem bater os halteres.', 'Desça até ~90° de cotovelo.'],
    ['Arquear muito a lombar.', 'Descer pouco.'], BR_PUSH, ['desenv_maquina', 'desenv_smith']);
  E('desenv_maquina', 'Desenvolvimento na máquina', 'maquina', ['delt_front'], ['delt_side', 'triceps'], 2.5, { c: 1 },
    ['Ajuste o banco para as pegadas ficarem na altura dos ombros.', 'Empurre sem travar e desça devagar.'],
    ['Banco baixo demais.', 'Tirar as costas do encosto.'], BR_PUSH, ['desenv_halter', 'desenv_smith']);
  E('desenv_smith', 'Desenvolvimento no Smith', 'smith', ['delt_front'], ['delt_side', 'triceps'], 2.5, { c: 1 },
    ['Banco a ~80° com a barra passando à frente do rosto.', 'Desça até o queixo e empurre.'],
    ['Descer atrás da nuca.'], BR_PUSH, ['desenv_halter', 'desenv_maquina']);
  E('elev_lateral_halter', 'Elevação lateral com halteres', 'halter', ['delt_side'], ['traps'], 1, {},
    ['Em pé, tronco levemente à frente, cotovelos um pouco flexionados.', 'Eleve os braços pela lateral até a linha dos ombros, liderando com os cotovelos.', 'Desça em 2–3 s.'],
    ['Usar impulso do corpo.', 'Subir acima dos ombros encolhendo o trapézio.', 'Carga alta com amplitude curta.'], 'Expire ao subir e inspire na descida.', ['elev_lateral_polia', 'elev_lateral_maquina']);
  E('elev_lateral_polia', 'Elevação lateral unilateral na polia', 'polia', ['delt_side'], ['traps'], 1.25, { uni: 1 },
    ['Polia baixa, cabo passando pela frente do corpo.', 'Eleve o braço pela lateral até a linha do ombro.', 'Desça devagar mantendo a tensão.'],
    ['Girar o tronco.', 'Encolher o ombro.'], 'Expire ao subir e inspire na descida.', ['elev_lateral_halter', 'elev_lateral_maquina']);
  E('elev_lateral_maquina', 'Elevação lateral na máquina', 'maquina', ['delt_side'], ['traps'], 2.5, {},
    ['Ajuste o banco para o eixo da máquina ficar alinhado ao ombro.', 'Eleve pelos cotovelos até a linha dos ombros.', 'Desça controlando.'],
    ['Banco desalinhado.', 'Encolher os ombros.'], 'Expire ao subir e inspire na descida.', ['elev_lateral_halter', 'elev_lateral_polia']);
  E('crucifixo_inverso_maquina', 'Crucifixo inverso no peck deck', 'maquina', ['delt_rear'], ['midback'], 2.5, {},
    ['Peito no encosto, pegadas na altura dos ombros.', 'Abra os braços para trás mantendo os cotovelos levemente flexionados.', 'Volte devagar.'],
    ['Juntar as escápulas com força (vira romboide).', 'Usar impulso.'], BR_PULL, ['crucifixo_inverso_halter', 'face_pull']);
  E('crucifixo_inverso_halter', 'Crucifixo inverso com halteres (inclinado)', 'halter', ['delt_rear'], ['midback'], 1, {},
    ['Peito apoiado em banco inclinado ou tronco inclinado à frente.', 'Abra os braços em arco até a linha dos ombros.', 'Desça devagar.'],
    ['Carga alta com balanço.'], BR_PULL, ['crucifixo_inverso_maquina', 'face_pull']);
  E('face_pull', 'Face pull na polia (corda)', 'polia', ['delt_rear'], ['midback', 'traps'], 2.5, {},
    ['Polia na altura do rosto, pegada na corda.', 'Puxe em direção à testa abrindo a corda e girando os ombros para fora.', 'Retorne controlando.'],
    ['Puxar baixo demais.', 'Inclinar o tronco para trás.'], BR_PULL, ['crucifixo_inverso_maquina', 'crucifixo_inverso_halter']);

  // BRAÇOS
  E('rosca_barra_w', 'Rosca direta com barra W', 'barra', ['biceps'], ['forearm'], 2, {},
    ['Em pé, cotovelos junto ao tronco.', 'Flexione até a contração máxima sem levar os cotovelos à frente.', 'Desça até estender.'],
    ['Balançar o tronco.', 'Não estender completamente.'], 'Expire ao subir e inspire na descida.', ['rosca_polia', 'rosca_inclinada']);
  E('rosca_inclinada', 'Rosca alternada no banco inclinado', 'halter', ['biceps'], ['forearm'], 1, {},
    ['Banco a ~45°, braços pendurados atrás da linha do tronco.', 'Flexione supinando o punho.', 'Desça até alongar o bíceps.'],
    ['Levar o cotovelo à frente.'], 'Expire ao subir e inspire na descida.', ['rosca_barra_w', 'rosca_polia']);
  E('rosca_martelo', 'Rosca martelo', 'halter', ['biceps', 'forearm'], [], 1, {},
    ['Pegada neutra, cotovelos fixos.', 'Flexione até a altura do ombro.', 'Desça controlando.'],
    ['Balançar o corpo.'], 'Expire ao subir e inspire na descida.', ['rosca_polia']);
  E('rosca_polia', 'Rosca na polia baixa', 'polia', ['biceps'], ['forearm'], 2.5, {},
    ['Polia baixa com barra, cotovelos junto ao corpo.', 'Flexione e contraia 1 s.', 'Desça mantendo a tensão.'],
    ['Cotovelos para frente.'], 'Expire ao subir e inspire na descida.', ['rosca_barra_w', 'rosca_inclinada']);
  E('triceps_testa', 'Tríceps testa com barra W', 'barra', ['triceps'], [], 2, {},
    ['Deitado, barra acima da testa, braços levemente inclinados para trás.', 'Flexione os cotovelos levando a barra atrás da cabeça.', 'Estenda sem abrir os cotovelos.'],
    ['Abrir os cotovelos.', 'Mover os ombros.'], 'Inspire na descida e expire ao estender.', ['triceps_overhead_polia', 'triceps_corda']);
  E('triceps_corda', 'Tríceps na polia com corda', 'polia', ['triceps'], [], 2.5, {},
    ['Cotovelos fixos ao lado do tronco.', 'Estenda abrindo a corda no final.', 'Volte até ~90°.'],
    ['Cotovelos subindo.', 'Inclinar o tronco sobre a corda.'], 'Expire ao estender e inspire ao voltar.', ['triceps_barra_polia', 'triceps_testa']);
  E('triceps_overhead_polia', 'Tríceps francês na polia (acima da cabeça)', 'polia', ['triceps'], [], 2.5, {},
    ['De costas para a polia, corda atrás da cabeça.', 'Estenda os cotovelos para frente/cima.', 'Volte alongando o tríceps.'],
    ['Abrir muito os cotovelos.', 'Arquear a lombar.'], 'Expire ao estender e inspire ao voltar.', ['triceps_testa', 'triceps_frances_halter']);
  E('triceps_barra_polia', 'Tríceps na polia com barra reta', 'polia', ['triceps'], [], 2.5, {},
    ['Cotovelos fixos, punhos neutros.', 'Estenda até travar levemente.', 'Volte devagar.'],
    ['Usar o peso do corpo.'], 'Expire ao estender e inspire ao voltar.', ['triceps_corda']);
  E('triceps_frances_halter', 'Tríceps francês com halter', 'halter', ['triceps'], [], 2, {},
    ['Sentado, halter seguro com as duas mãos acima da cabeça.', 'Desça atrás da cabeça e estenda.'],
    ['Abrir os cotovelos.'], 'Expire ao estender e inspire ao voltar.', ['triceps_overhead_polia']);

  // PERNAS
  E('agachamento_livre', 'Agachamento livre com barra', 'barra', ['quads', 'glutes'], ['adductors', 'lowback'], 2.5, { c: 1 },
    ['Barra no trapézio, pés na largura dos ombros, pontas levemente para fora.', 'Faça o bracing e desça sentando entre os calcanhares.', 'Joelhos acompanhando a linha dos pés.', 'Suba empurrando o chão com o pé inteiro.'],
    ['Joelhos caindo para dentro.', 'Calcanhar saindo do chão.', 'Arredondar a lombar no fundo.'], BR_LEG, ['hack', 'smith_agachamento', 'goblet']);
  E('hack', 'Agachamento hack (máquina)', 'maquina', ['quads'], ['glutes', 'adductors'], 5, { c: 1 },
    ['Costas apoiadas, pés na plataforma na largura do quadril.', 'Desça o máximo que conseguir mantendo a lombar apoiada.', 'Suba sem travar os joelhos.'],
    ['Amplitude curta.', 'Tirar o quadril do encosto.'], BR_LEG, ['agachamento_livre', 'leg_press']);
  E('smith_agachamento', 'Agachamento no Smith', 'smith', ['quads', 'glutes'], ['adductors'], 2.5, { c: 1 },
    ['Pés levemente à frente da barra.', 'Desça controlando até coxas paralelas ou mais.', 'Suba empurrando o chão.'],
    ['Pés muito atrás.', 'Meia repetição.'], BR_LEG, ['hack', 'agachamento_livre']);
  E('goblet', 'Agachamento goblet com halter', 'halter', ['quads', 'glutes'], ['adductors', 'abs'], 2, { c: 1 },
    ['Segure o halter junto ao peito.', 'Desça entre os joelhos com o tronco ereto.', 'Suba empurrando o chão.'],
    ['Joelhos para dentro.', 'Tronco caindo à frente.'], BR_LEG, ['agachamento_livre', 'bulgaro']);
  E('leg_press', 'Leg press 45°', 'maquina', ['quads'], ['glutes', 'adductors'], 10, { c: 1 },
    ['Pés na largura do quadril no meio da plataforma.', 'Desça até ~90° de joelho ou mais, sem o quadril descolar do banco.', 'Empurre sem travar os joelhos.'],
    ['Quadril descolando (retroversão).', 'Travar os joelhos no topo.'], BR_LEG, ['hack', 'agachamento_livre']);
  E('extensora', 'Cadeira extensora', 'maquina', ['quads'], [], 2.5, {},
    ['Eixo da máquina alinhado ao joelho.', 'Estenda as pernas e segure 1 s.', 'Desça em 2–3 s.'],
    ['Tirar o quadril do banco.', 'Descer rápido.'], 'Expire ao estender e inspire ao descer.', ['bulgaro', 'leg_press']);
  E('bulgaro', 'Agachamento búlgaro com halteres', 'halter', ['quads', 'glutes'], ['adductors'], 2, { c: 1, uni: 1 },
    ['Pé de trás apoiado no banco, pé da frente a ~1 passo.', 'Desça verticalmente até o joelho de trás quase tocar o chão.', 'Suba empurrando com o pé da frente.'],
    ['Passo curto demais (joelho muito à frente).', 'Perder o equilíbrio por pressa.'], BR_LEG, ['afundo', 'leg_press']);
  E('afundo', 'Afundo caminhando com halteres', 'halter', ['quads', 'glutes'], ['adductors', 'hams'], 2, { c: 1, uni: 1 },
    ['Passo largo à frente, desça até ~90° nos dois joelhos.', 'Empurre e avance com a outra perna.'],
    ['Passos curtos.', 'Joelho para dentro.'], BR_LEG, ['bulgaro']);
  E('rdl', 'Levantamento terra romeno (barra)', 'barra', ['hams', 'glutes'], ['lowback', 'forearm'], 2.5, { c: 1 },
    ['Barra próxima às pernas, joelhos levemente flexionados.', 'Leve o quadril para trás mantendo a coluna neutra.', 'Desça até alongar os posteriores (geralmente abaixo do joelho).', 'Suba contraindo glúteos.'],
    ['Arredondar a coluna.', 'Barra longe das pernas.', 'Flexionar demais os joelhos (vira agachamento).'], BR_LEG, ['stiff_halter', 'mesa_flexora']);
  E('stiff_halter', 'Stiff com halteres', 'halter', ['hams', 'glutes'], ['lowback'], 2, { c: 1 },
    ['Halteres à frente das coxas, joelhos levemente flexionados.', 'Quadril para trás até alongar os posteriores.', 'Suba contraindo glúteos.'],
    ['Arredondar a lombar.'], BR_LEG, ['rdl', 'mesa_flexora']);
  E('mesa_flexora', 'Mesa flexora', 'maquina', ['hams'], ['calves'], 2.5, {},
    ['Deitado, eixo da máquina alinhado ao joelho.', 'Flexione até ~90° ou mais, sem tirar o quadril.', 'Desça em 2–3 s.'],
    ['Quadril subindo.', 'Descer rápido.'], 'Expire ao flexionar e inspire ao descer.', ['cadeira_flexora', 'stiff_halter', 'flexora_halter']);
  E('cadeira_flexora', 'Cadeira flexora', 'maquina', ['hams'], ['calves'], 2.5, {},
    ['Sentado, coxa travada, eixo alinhado ao joelho.', 'Flexione o máximo possível.', 'Volte devagar.'],
    ['Coxa solta.', 'Amplitude curta.'], 'Expire ao flexionar e inspire ao voltar.', ['mesa_flexora', 'stiff_halter', 'flexora_halter']);
  E('flexora_halter', 'Flexora deitado com halter', 'halter', ['hams'], ['calves'], 1, {},
    ['Deitado de bruços no banco, halter preso entre os pés.', 'Flexione os joelhos levando o halter em direção ao glúteo.', 'Desça devagar.'],
    ['Halter mal preso.', 'Quadril subindo.'], 'Expire ao flexionar e inspire ao descer.', ['mesa_flexora', 'stiff_halter']);
  E('hip_thrust', 'Elevação pélvica (hip thrust) com barra', 'barra', ['glutes'], ['hams'], 5, { c: 1 },
    ['Escápulas no banco, barra no quadril com proteção.', 'Pés firmes, canelas verticais no topo.', 'Eleve o quadril até alinhar com o tronco e contraia 1 s.'],
    ['Hiperestender a lombar.', 'Pés longe demais.'], 'Expire ao subir e inspire ao descer.', ['bulgaro', 'stiff_halter']);
  E('adutora', 'Cadeira adutora', 'maquina', ['adductors'], [], 2.5, {},
    ['Ajuste a amplitude confortável.', 'Feche as pernas contraindo.', 'Volte devagar.'],
    ['Amplitude excessiva com carga alta.'], 'Expire ao fechar e inspire ao abrir.', ['goblet']);
  E('panturrilha_pe', 'Panturrilha em pé (máquina)', 'maquina', ['calves'], [], 5, {},
    ['Ponta dos pés na plataforma, joelhos quase estendidos.', 'Desça alongando 1–2 s.', 'Suba ao máximo e segure 1 s.'],
    ['Repetições rápidas e curtas.'], 'Respiração contínua e controlada.', ['panturrilha_leg', 'panturrilha_halter']);
  E('panturrilha_sentado', 'Panturrilha sentado', 'maquina', ['calves'], [], 2.5, {},
    ['Joelhos a 90°, ponta dos pés na plataforma.', 'Desça alongando e suba ao máximo.'],
    ['Amplitude curta.'], 'Respiração contínua e controlada.', ['panturrilha_pe', 'panturrilha_leg']);
  E('panturrilha_leg', 'Panturrilha no leg press', 'maquina', ['calves'], [], 10, {},
    ['Ponta dos pés na borda da plataforma, joelhos estendidos sem travar.', 'Empurre com a ponta dos pés e volte alongando.'],
    ['Joelhos flexionando.'], 'Respiração contínua e controlada.', ['panturrilha_pe']);
  E('panturrilha_halter', 'Panturrilha unilateral com halter', 'halter', ['calves'], [], 2, { uni: 1 },
    ['Em um degrau, segure o halter do lado da perna que trabalha.', 'Desça alongando e suba ao máximo.'],
    ['Pressa.'], 'Respiração contínua e controlada.', ['panturrilha_pe']);

  // CORE
  E('abd_polia', 'Abdominal ajoelhado na polia', 'polia', ['abs'], ['obliques'], 2.5, {},
    ['Ajoelhado, corda junto à cabeça.', 'Flexione a coluna levando as costelas em direção à pelve.', 'Volte alongando o abdômen.'],
    ['Puxar com os braços.', 'Flexionar só o quadril.'], 'Expire forte ao flexionar e inspire ao voltar.', ['elev_pernas_banco', 'abd_solo']);
  E('elev_pernas', 'Elevação de pernas suspenso na barra', 'barra_fixa', ['abs'], ['obliques'], 0, { bw: 1 },
    ['Suspenso na barra, sem balançar.', 'Eleve as pernas (ou joelhos) enrolando a pelve.', 'Desça devagar.'],
    ['Balançar.', 'Só flexionar o quadril sem enrolar a pelve.'], 'Expire ao subir e inspire ao descer.', ['elev_pernas_banco', 'abd_solo']);
  E('elev_pernas_banco', 'Elevação de pernas na paralela (cadeira do capitão)', 'peso', ['abs'], ['obliques'], 0, { bw: 1 },
    ['Antebraços apoiados, costas no encosto.', 'Eleve os joelhos enrolando a pelve.', 'Desça devagar.'],
    ['Balanço.'], 'Expire ao subir e inspire ao descer.', ['elev_pernas', 'abd_solo']);
  E('abd_solo', 'Abdominal supra no solo', 'peso', ['abs'], [], 0, { bw: 1 },
    ['Deitado, joelhos flexionados.', 'Enrole a coluna tirando as escápulas do chão.', 'Volte devagar.'],
    ['Puxar o pescoço.'], 'Expire ao subir.', ['abd_polia']);
  E('ab_wheel', 'Roda abdominal (ab wheel)', 'peso', ['abs'], ['obliques', 'lats'], 0, { bw: 1 },
    ['Ajoelhado, braços estendidos na roda.', 'Role à frente mantendo a pelve encaixada.', 'Volte contraindo o abdômen.'],
    ['Lombar afundando.', 'Ir além do que consegue controlar.'], 'Inspire ao ir e expire ao voltar.', ['prancha', 'abd_polia']);
  E('prancha', 'Prancha isométrica', 'peso', ['abs'], ['obliques'], 0, { bw: 1, iso: 1 },
    ['Antebraços no chão, corpo em linha reta.', 'Contraia glúteos e abdômen.', 'Registre as "reps" em segundos.'],
    ['Quadril alto ou caído.'], 'Respiração curta e contínua, sem prender o ar.', ['ab_wheel']);
  E('pallof', 'Pallof press na polia', 'polia', ['obliques'], ['abs'], 1.25, { uni: 1 },
    ['De lado para a polia na altura do peito.', 'Empurre as mãos à frente resistindo à rotação.', 'Segure 2 s e volte.'],
    ['Girar o tronco.'], 'Expire ao empurrar.', ['prancha']);
  E('abd_infra', 'Abdominal infra (reverse crunch) no banco', 'peso', ['abs'], ['obliques'], 0, { bw: 1 },
    ['Deitado no banco, segure atrás da cabeça.', 'Leve os joelhos ao peito tirando o quadril do banco (enrole a pelve).', 'Desça devagar sem deixar as pernas caírem.'],
    ['Usar impulso das pernas.', 'Não tirar o quadril do banco.'], 'Expire ao enrolar e inspire ao descer.', ['elev_pernas_banco', 'elev_pernas_solo']);
  E('elev_pernas_solo', 'Elevação de pernas deitado', 'peso', ['abs'], [], 0, { bw: 1 },
    ['Deitado, mãos sob o quadril, lombar colada no chão.', 'Eleve as pernas quase estendidas até 90°.', 'Desça até quase tocar o chão sem tirar a lombar.'],
    ['Lombar descolando do chão.'], 'Expire ao subir e inspire ao descer.', ['abd_infra', 'elev_pernas_banco']);
  E('abd_declinado', 'Abdominal no banco declinado (com anilha)', 'peso', ['abs'], ['obliques'], 2.5, {},
    ['Pés presos no banco declinado, anilha no peito.', 'Enrole a coluna até o tronco ficar a ~60°.', 'Volte devagar sem encostar totalmente.'],
    ['Subir com a lombar reta (vira flexão de quadril).', 'Puxar o pescoço.'], 'Expire forte ao subir e inspire ao descer.', ['abd_polia', 'abd_maquina']);
  E('abd_maquina', 'Abdominal na máquina', 'maquina', ['abs'], [], 2.5, {},
    ['Ajuste o banco para o eixo na altura do umbigo.', 'Flexione o tronco levando as costelas à pelve.', 'Volte devagar alongando.'],
    ['Empurrar com os braços.', 'Carga alta com amplitude curta.'], 'Expire ao flexionar e inspire ao voltar.', ['abd_polia', 'abd_declinado']);
  E('rotacao_polia', 'Rotação de tronco na polia (woodchopper)', 'polia', ['obliques'], ['abs'], 1.25, { uni: 1 },
    ['Polia alta, de lado, braços estendidos.', 'Puxe na diagonal até o quadril oposto girando o tronco com o abdômen.', 'Volte controlando.'],
    ['Puxar só com os braços.', 'Girar a lombar com carga excessiva.'], 'Expire ao puxar e inspire ao voltar.', ['pallof', 'prancha_lateral']);
  E('prancha_lateral', 'Prancha lateral', 'peso', ['obliques'], ['abs'], 0, { bw: 1, iso: 1 },
    ['Apoie o antebraço sob o ombro e os pés empilhados.', 'Eleve o quadril alinhando o corpo.', 'Registre as "reps" em segundos (cada lado).'],
    ['Quadril caindo.', 'Tronco girando para frente.'], 'Respiração curta e contínua.', ['pallof', 'prancha']);
  E('abd_bicicleta', 'Abdominal bicicleta', 'peso', ['obliques'], ['abs'], 0, { bw: 1 },
    ['Deitado, mãos ao lado da cabeça, pernas suspensas.', 'Leve o cotovelo em direção ao joelho oposto enquanto estende a outra perna.', 'Alterne devagar (cada lado = 1 rep).'],
    ['Puxar o pescoço.', 'Fazer rápido sem girar o tronco.'], 'Expire a cada rotação.', ['rotacao_polia', 'abd_solo']);
  E('dead_bug', 'Dead bug', 'peso', ['abs'], ['obliques'], 0, { bw: 1 },
    ['Deitado, braços para cima e joelhos a 90°, lombar colada no chão.', 'Estenda braço e perna opostos devagar.', 'Volte e alterne (cada lado = 1 rep).'],
    ['Lombar descolando.', 'Pressa.'], 'Expire longo ao estender.', ['prancha', 'abd_infra']);
  E('abd_canivete', 'Abdominal canivete (V-up)', 'peso', ['abs'], ['obliques'], 0, { bw: 1 },
    ['Deitado com braços e pernas estendidos.', 'Suba tronco e pernas ao mesmo tempo tentando tocar os pés.', 'Desça controlando.'],
    ['Balançar.', 'Dobrar demais os joelhos.'], 'Expire ao subir.', ['abd_infra', 'abd_solo']);
  E('vacuum', 'Vacuum abdominal (transverso)', 'peso', ['abs'], [], 0, { bw: 1, iso: 1 },
    ['Em pé ou de quatro apoios, solte todo o ar.', 'Puxe o umbigo para dentro e para cima e segure.', 'Registre as "reps" em segundos.'],
    ['Prender a respiração com o abdômen solto.'], 'Segure sem ar 10–20 s, respire e repita.', ['prancha']);

  D.EXERCISES = X;
  D.EX = {};
  X.forEach(e => { D.EX[e.id] = e; });
  D.EQUIP = {
    full: { n: 'Academia completa', allow: ['barra', 'halter', 'maquina', 'polia', 'smith', 'peso', 'barra_fixa'] },
    basic: { n: 'Academia básica', allow: ['barra', 'halter', 'polia', 'peso', 'barra_fixa'] },
    home: { n: 'Casa / condomínio', allow: ['halter', 'peso', 'barra_fixa'] }
  };
  /* Exercícios a evitar por restrição (substituídos por alternativas permitidas). */
  D.RESTRICT = {
    ombro: { n: 'Ombro', avoid: ['paralelas', 'supino_reto_barra', 'desenv_smith', 'triceps_testa', 'remada_curvada'] },
    lombar: { n: 'Lombar', avoid: ['agachamento_livre', 'remada_curvada', 'rdl', 'smith_agachamento', 'ab_wheel'] },
    joelho: { n: 'Joelho', avoid: ['agachamento_livre', 'bulgaro', 'afundo', 'hack', 'extensora'] }
  };

  /* ---------- Divisões de treino ----------
     [exercício, séries, repetições, descanso(s), RIR alvo] */
  const DAYS = {
    UA: { n: 'Upper A', f: 'Força e largura', ex: [['supino_incl_barra', 4, '6-8', 150, 2], ['barra_fixa', 4, '6-10', 150, 2], ['desenv_halter', 3, '8-10', 120, 2], ['remada_cavalinho', 3, '8-10', 120, 2], ['elev_lateral_halter', 4, '12-15', 60, 1], ['rosca_barra_w', 3, '8-10', 75, 1], ['triceps_testa', 3, '10-12', 75, 1]] },
    LA: { n: 'Lower A', f: 'Quadríceps e core', ex: [['agachamento_livre', 4, '6-8', 180, 2], ['leg_press', 3, '10-12', 120, 2], ['extensora', 3, '12-15', 75, 1], ['stiff_halter', 3, '8-10', 120, 2], ['mesa_flexora', 3, '10-12', 75, 1], ['panturrilha_pe', 4, '10-15', 60, 1], ['abd_polia', 3, '10-15', 60, 1], ['elev_pernas', 3, '10-15', 60, 1]] },
    PU: { n: 'Push', f: 'Peitoral superior e ombros', ex: [['supino_incl_halter', 4, '8-12', 120, 2], ['supino_maquina', 3, '8-12', 105, 2], ['crossover_baixo', 3, '12-15', 60, 1], ['elev_lateral_polia', 4, '12-15', 60, 1], ['desenv_maquina', 3, '10-12', 90, 2], ['triceps_corda', 3, '10-15', 60, 1], ['triceps_overhead_polia', 3, '10-12', 60, 1]] },
    PL: { n: 'Pull', f: 'Largura das costas e deltoide posterior', ex: [['puxada_aberta', 4, '8-12', 120, 2], ['puxada_unilateral', 3, '10-12', 75, 1], ['remada_baixa', 3, '8-12', 105, 2], ['pulldown_braco_estendido', 3, '12-15', 60, 1], ['crucifixo_inverso_maquina', 4, '12-20', 60, 1], ['face_pull', 3, '15-20', 60, 1], ['rosca_inclinada', 3, '10-12', 60, 1], ['rosca_martelo', 2, '10-12', 60, 1]] },
    LB: { n: 'Lower B', f: 'Posteriores, glúteos, core e laterais', ex: [['rdl', 4, '6-8', 150, 2], ['bulgaro', 3, '8-10', 90, 2], ['hip_thrust', 3, '8-12', 105, 2], ['cadeira_flexora', 3, '10-12', 75, 1], ['panturrilha_sentado', 4, '12-20', 60, 1], ['elev_lateral_maquina', 3, '15-20', 45, 1], ['ab_wheel', 3, '8-12', 60, 1], ['pallof', 3, '10-12', 45, 1]] },
    UB: { n: 'Upper B', f: 'Hipertrofia e ombros', ex: [['supino_incl_halter', 4, '8-12', 120, 2], ['puxada_aberta', 4, '8-12', 120, 2], ['desenv_maquina', 3, '10-12', 90, 2], ['remada_baixa', 3, '8-12', 105, 2], ['elev_lateral_polia', 4, '12-15', 60, 1], ['crucifixo_inverso_maquina', 3, '12-20', 60, 1], ['triceps_corda', 3, '10-15', 60, 1], ['rosca_inclinada', 3, '10-12', 60, 1]] },
    LG: { n: 'Legs', f: 'Pernas completas', ex: [['agachamento_livre', 4, '6-8', 180, 2], ['rdl', 3, '8-10', 150, 2], ['leg_press', 3, '10-12', 120, 2], ['mesa_flexora', 3, '10-12', 75, 1], ['extensora', 3, '12-15', 75, 1], ['panturrilha_pe', 4, '10-15', 60, 1], ['abd_polia', 3, '10-15', 60, 1]] },
    P2: { n: 'Push 2', f: 'Força de empurrar', ex: [['supino_incl_barra', 4, '6-8', 150, 2], ['desenv_halter', 3, '8-10', 120, 2], ['peck_deck', 3, '12-15', 60, 1], ['elev_lateral_halter', 4, '12-20', 60, 1], ['paralelas', 3, '8-12', 90, 2], ['triceps_barra_polia', 3, '10-12', 60, 1]] },
    L2: { n: 'Pull 2', f: 'Espessura e bíceps', ex: [['barra_fixa', 4, '6-10', 150, 2], ['remada_curvada', 3, '8-10', 120, 2], ['puxada_neutra', 3, '10-12', 90, 1], ['crucifixo_inverso_halter', 3, '15-20', 60, 1], ['rosca_barra_w', 3, '8-10', 75, 1], ['rosca_polia', 2, '12-15', 60, 1]] },
    G2: { n: 'Legs 2', f: 'Posteriores e glúteos', ex: [['hack', 4, '8-10', 150, 2], ['stiff_halter', 3, '8-10', 120, 2], ['bulgaro', 3, '8-10', 90, 2], ['cadeira_flexora', 3, '10-12', 75, 1], ['panturrilha_sentado', 4, '12-20', 60, 1], ['elev_pernas', 3, '10-15', 60, 1]] },
    A3: { n: 'A', f: 'Peito, ombros e tríceps', ex: [['supino_incl_barra', 4, '6-8', 150, 2], ['supino_maquina', 3, '8-12', 105, 2], ['crossover_baixo', 3, '12-15', 60, 1], ['desenv_halter', 3, '8-10', 120, 2], ['elev_lateral_halter', 4, '12-15', 60, 1], ['triceps_corda', 3, '10-15', 60, 1], ['triceps_overhead_polia', 3, '10-12', 60, 1]] },
    B3: { n: 'B', f: 'Costas, bíceps e posterior de ombro', ex: [['barra_fixa', 4, '6-10', 150, 2], ['remada_cavalinho', 3, '8-10', 120, 2], ['puxada_unilateral', 3, '10-12', 75, 1], ['pulldown_braco_estendido', 3, '12-15', 60, 1], ['crucifixo_inverso_maquina', 3, '15-20', 60, 1], ['rosca_barra_w', 3, '8-10', 75, 1], ['rosca_martelo', 3, '10-12', 60, 1]] },
    C3: { n: 'C', f: 'Pernas e abdômen', ex: [['agachamento_livre', 4, '6-8', 180, 2], ['leg_press', 3, '10-12', 120, 2], ['rdl', 3, '8-10', 150, 2], ['extensora', 3, '12-15', 75, 1], ['mesa_flexora', 3, '10-12', 75, 1], ['panturrilha_pe', 4, '10-15', 60, 1], ['abd_polia', 3, '10-15', 60, 1], ['elev_pernas', 3, '10-15', 60, 1]] },
    A4: { n: 'A', f: 'Peito e tríceps', ex: [['supino_incl_barra', 4, '6-8', 150, 2], ['supino_incl_halter', 3, '8-12', 105, 2], ['supino_maquina', 3, '8-12', 105, 2], ['crossover_baixo', 3, '12-15', 60, 1], ['triceps_testa', 3, '10-12', 75, 1], ['triceps_corda', 3, '10-15', 60, 1]] },
    B4: { n: 'B', f: 'Costas e bíceps', ex: [['barra_fixa', 4, '6-10', 150, 2], ['remada_cavalinho', 3, '8-10', 120, 2], ['puxada_aberta', 3, '8-12', 105, 2], ['pulldown_braco_estendido', 3, '12-15', 60, 1], ['rosca_barra_w', 3, '8-10', 75, 1], ['rosca_inclinada', 3, '10-12', 60, 1]] },
    C4: { n: 'C', f: 'Ombros e abdômen', ex: [['desenv_halter', 4, '8-10', 120, 2], ['elev_lateral_halter', 4, '12-15', 60, 1], ['elev_lateral_polia', 3, '12-15', 60, 1], ['crucifixo_inverso_maquina', 4, '12-20', 60, 1], ['face_pull', 3, '15-20', 60, 1], ['abd_polia', 3, '10-15', 60, 1], ['elev_pernas', 3, '10-15', 60, 1], ['pallof', 3, '10-12', 45, 1]] },
    D4: { n: 'D', f: 'Pernas', ex: [['agachamento_livre', 4, '6-8', 180, 2], ['rdl', 3, '8-10', 150, 2], ['leg_press', 3, '10-12', 120, 2], ['extensora', 3, '12-15', 75, 1], ['mesa_flexora', 3, '10-12', 75, 1], ['hip_thrust', 3, '8-12', 105, 2], ['panturrilha_pe', 4, '10-15', 60, 1]] },
    A5: { n: 'A', f: 'Peito', ex: [['supino_incl_barra', 4, '6-8', 150, 2], ['supino_incl_halter', 3, '8-12', 105, 2], ['supino_maquina', 3, '8-12', 105, 2], ['crossover_baixo', 3, '12-15', 60, 1], ['peck_deck', 3, '12-15', 60, 1]] },
    B5: { n: 'B', f: 'Costas', ex: [['barra_fixa', 4, '6-10', 150, 2], ['remada_cavalinho', 3, '8-10', 120, 2], ['puxada_aberta', 3, '8-12', 105, 2], ['puxada_unilateral', 3, '10-12', 75, 1], ['pulldown_braco_estendido', 3, '12-15', 60, 1], ['remada_baixa', 3, '10-12', 90, 1]] },
    C5: { n: 'C', f: 'Ombros', ex: [['desenv_halter', 4, '8-10', 120, 2], ['elev_lateral_halter', 4, '12-15', 60, 1], ['elev_lateral_polia', 3, '12-15', 60, 1], ['elev_lateral_maquina', 3, '15-20', 45, 1], ['crucifixo_inverso_maquina', 4, '12-20', 60, 1], ['face_pull', 3, '15-20', 60, 1]] },
    D5: { n: 'D', f: 'Pernas', ex: [['agachamento_livre', 4, '6-8', 180, 2], ['rdl', 3, '8-10', 150, 2], ['leg_press', 3, '10-12', 120, 2], ['extensora', 3, '12-15', 75, 1], ['mesa_flexora', 3, '10-12', 75, 1], ['hip_thrust', 3, '8-12', 105, 2], ['panturrilha_pe', 4, '10-15', 60, 1]] },
    E5: { n: 'E', f: 'Braços e abdômen', ex: [['rosca_barra_w', 3, '8-10', 75, 1], ['triceps_testa', 3, '10-12', 75, 1], ['rosca_inclinada', 3, '10-12', 60, 1], ['triceps_corda', 3, '10-15', 60, 1], ['rosca_martelo', 3, '10-12', 60, 1], ['triceps_overhead_polia', 3, '10-12', 60, 1], ['abd_polia', 3, '10-15', 60, 1], ['ab_wheel', 3, '8-12', 60, 1]] },
    F1: { n: 'Full Body A', f: 'Corpo inteiro', ex: [['agachamento_livre', 3, '6-8', 180, 2], ['supino_incl_barra', 3, '6-8', 150, 2], ['barra_fixa', 3, '6-10', 150, 2], ['elev_lateral_halter', 3, '12-15', 60, 1], ['mesa_flexora', 2, '10-12', 75, 1], ['abd_polia', 2, '10-15', 60, 1]] },
    F2: { n: 'Full Body B', f: 'Corpo inteiro', ex: [['rdl', 3, '6-8', 150, 2], ['supino_incl_halter', 3, '8-12', 120, 2], ['remada_baixa', 3, '8-12', 105, 2], ['desenv_maquina', 2, '10-12', 90, 2], ['leg_press', 2, '10-12', 120, 2], ['crucifixo_inverso_maquina', 2, '15-20', 60, 1]] },
    F3: { n: 'Full Body C', f: 'Corpo inteiro', ex: [['hack', 3, '8-10', 150, 2], ['puxada_aberta', 3, '8-12', 120, 2], ['paralelas', 3, '8-12', 90, 2], ['elev_lateral_polia', 3, '12-15', 60, 1], ['hip_thrust', 2, '8-12', 105, 2], ['elev_pernas', 2, '10-15', 60, 1]] }
  };
  D.DAYS = DAYS;
  D.SPLITS = {
    hibrido: { n: 'Híbrido (Upper/Lower + PPL)', d: 'Recomendado para 5x/semana: dorsais, deltoide lateral, peitoral superior e abdômen treinados 2–3x por semana.', days: ['UA', 'LA', 'PU', 'PL', 'LB'] },
    ppl: { n: 'Push / Pull / Legs', d: 'Rotação empurrar, puxar e pernas (6 sessões diferentes).', days: ['PU', 'PL', 'LG', 'P2', 'L2', 'G2'] },
    ul: { n: 'Upper / Lower', d: 'Superiores e inferiores alternados, 4 sessões.', days: ['UA', 'LA', 'UB', 'LB'] },
    abc: { n: 'ABC', d: 'Três sessões em rotação.', days: ['A3', 'B3', 'C3'] },
    abcd: { n: 'ABCD', d: 'Quatro sessões em rotação.', days: ['A4', 'B4', 'C4', 'D4'] },
    abcde: { n: 'ABCDE', d: 'Um grupo por dia (cada grupo 1x/semana).', days: ['A5', 'B5', 'C5', 'D5', 'E5'] },
    fullbody: { n: 'Full Body', d: 'Corpo inteiro, ideal para 3x/semana.', days: ['F1', 'F2', 'F3'] },
    pernas: { n: 'Foco em pernas (3 inferiores + 2 superiores)', d: 'Para quem prioriza pernas e glúteos: quadríceps, posteriores e glúteos 3x por semana, superiores 2x.', days: ['LA', 'UA', 'LB', 'UB', 'G2'] }
  };

  /* ---------- Alimentos ----------
     Valores por 100 g (ou 100 ml) — referência: Tabela TACO 4ª ed. (NEPA/UNICAMP), exceto quando indicado "Rótulo".
     hm: medida caseira aproximada [rótulo, gramas]. pr: preço ESTIMADO R$/kg do alimento pronto (edite com seus preços). ez: facilidade de preparo 1 (fácil) a 3. */
  const F = [];
  function A(id, n, grp, kcal, p, c, f, fib, hm, pr, ez, o) {
    F.push(Object.assign({ id, n, grp, kcal, p, c, f, fib, hm, pr, ez, step: 5, src: 'TACO' }, o || {}));
  }
  A('arroz', 'Arroz branco cozido', 'carb', 128, 2.5, 28.1, 0.2, 1.6, ['colher de sopa cheia', 25], 2.5, 2);
  A('arroz_int', 'Arroz integral cozido', 'carb', 124, 2.6, 25.8, 1.0, 2.7, ['colher de sopa cheia', 25], 3.5, 2);
  A('macaxeira', 'Macaxeira (mandioca) cozida', 'carb', 125, 0.6, 30.1, 0.3, 1.6, ['pedaço médio', 100], 6, 2);
  A('batata_doce', 'Batata-doce cozida', 'carb', 77, 0.6, 18.4, 0.1, 2.2, ['pedaço médio', 100], 6, 2);
  A('batata', 'Batata inglesa cozida', 'carb', 52, 1.2, 11.9, 0, 1.3, ['unidade média', 130], 6, 2);
  A('cuscuz', 'Cuscuz de milho cozido', 'carb', 113, 2.2, 25.3, 0.7, 2.1, ['fatia média', 100], 2.5, 1);
  A('macarrao', 'Macarrão de trigo (peso cru)', 'carb', 371, 10.0, 77.9, 1.3, 2.9, ['porção crua', 80], 9, 1);
  A('pao_frances', 'Pão francês', 'carb', 300, 8.0, 58.6, 3.1, 2.3, ['unidade', 50], 16, 1, { step: 25 });
  A('pao_integral', 'Pão de forma integral', 'carb', 253, 9.4, 49.9, 3.7, 6.9, ['fatia', 25], 18, 1, { step: 25 });
  A('aveia', 'Aveia em flocos', 'carb', 394, 13.9, 66.6, 8.5, 9.1, ['colher de sopa', 15], 16, 1);
  A('banana', 'Banana prata', 'fruta', 98, 1.3, 26.0, 0.1, 2.0, ['unidade média', 65], 6, 1);
  A('maca', 'Maçã fuji com casca', 'fruta', 56, 0.3, 15.2, 0, 1.3, ['unidade média', 130], 10, 1);
  A('mamao', 'Mamão papaia', 'fruta', 40, 0.5, 10.4, 0.1, 1.0, ['meia unidade', 150], 7, 1);
  A('laranja', 'Laranja pera', 'fruta', 37, 1.0, 8.9, 0.1, 0.8, ['unidade', 140], 4, 1);
  A('manga', 'Manga palmer', 'fruta', 72, 0.4, 19.4, 0.2, 1.6, ['fatia grande', 100], 7, 1);
  A('mel', 'Mel de abelha', 'carb', 309, 0, 84.0, 0, 0, ['colher de sopa', 20], 40, 1);
  A('frango', 'Peito de frango sem pele grelhado', 'prot', 159, 32.0, 0, 2.5, 0, ['filé médio', 100], 28, 2);
  A('patinho', 'Patinho bovino grelhado', 'prot', 219, 35.9, 0, 7.3, 0, ['bife médio', 100], 60, 2);
  A('carne_moida', 'Carne moída (acém) cozida', 'prot', 212, 26.7, 0, 10.9, 0, ['colher de sopa cheia', 30], 45, 2);
  A('ovo', 'Ovo inteiro cozido', 'prot', 146, 13.3, 0.6, 9.5, 0, ['unidade', 50], 15, 1, { step: 50 });
  A('clara', 'Clara de ovo cozida', 'prot', 59, 13.4, 0, 0.1, 0, ['unidade', 30], 30, 1, { step: 30 });
  A('atum', 'Atum em conserva (óleo, drenado)', 'prot', 166, 26.2, 0, 6.0, 0, ['lata drenada', 120], 70, 1, { step: 10 });
  A('merluza', 'Merluza (filé assado)', 'prot', 122, 26.6, 0, 0.9, 0, ['filé', 100], 50, 2);
  A('whey', 'Whey protein (rótulo genérico)', 'prot', 400, 80, 10, 5, 0, ['scoop', 30], 130, 1, { src: 'Rótulo (genérico — ajuste ao seu)' });
  A('feijao', 'Feijão carioca cozido', 'leg', 76, 4.8, 13.6, 0.5, 8.5, ['concha média', 100], 3.5, 3);
  A('feijao_preto', 'Feijão preto cozido', 'leg', 77, 4.5, 14.0, 0.5, 8.4, ['concha média', 100], 4, 3);
  A('lentilha', 'Lentilha cozida', 'leg', 93, 6.3, 16.3, 0.5, 7.9, ['concha média', 100], 6, 3);
  A('leite_desn', 'Leite desnatado', 'lat', 35, 3.4, 4.9, 0.2, 0, ['copo', 200], 5.5, 1, { unit: 'ml' });
  A('leite', 'Leite integral', 'lat', 61, 2.9, 4.3, 3.2, 0, ['copo', 200], 5, 1, { unit: 'ml' });
  A('iogurte', 'Iogurte natural', 'lat', 51, 4.1, 1.9, 3.0, 0, ['pote', 170], 14, 1);
  A('queijo_minas', 'Queijo minas frescal', 'lat', 264, 17.4, 3.2, 20.2, 0, ['fatia média', 30], 45, 1);
  A('mussarela', 'Queijo muçarela', 'lat', 330, 22.6, 3.0, 25.2, 0, ['fatia', 15], 50, 1);
  A('amendoim', 'Amendoim torrado', 'gord', 606, 22.5, 18.7, 54.0, 7.8, ['colher de sopa', 15], 25, 1);
  A('azeite', 'Azeite de oliva extra virgem', 'gord', 884, 0, 0, 100, 0, ['colher de sobremesa', 8], 60, 1, { step: 2 });
  A('abacate', 'Abacate', 'gord', 96, 1.2, 6.0, 8.4, 6.3, ['colher de sopa', 30], 9, 1);
  A('brocolis', 'Brócolis cozido', 'veg', 25, 2.1, 4.4, 0.5, 3.4, ['xícara', 90], 15, 2);
  A('alface', 'Alface crespa', 'veg', 11, 1.3, 1.7, 0.2, 1.8, ['prato raso', 40], 10, 1);
  A('tomate', 'Tomate', 'veg', 15, 1.1, 3.1, 0.2, 1.2, ['unidade média', 100], 8, 1);
  A('cenoura', 'Cenoura crua', 'veg', 34, 1.3, 7.7, 0.2, 3.2, ['unidade média', 100], 5, 1);
  D.FOODS = F;
  D.GROUPS = { carb: 'Carboidratos', prot: 'Proteínas', leg: 'Leguminosas', lat: 'Laticínios', gord: 'Gorduras', fruta: 'Frutas', veg: 'Vegetais', sup: 'Suplementos', custom: 'Meus alimentos' };

  /* ---------- Refeições ----------
     r: papel no cálculo — p (ajusta proteína), c (carboidrato), f (gordura), x (fixo em g). */
  D.MEALS = [
    { id: 'cafe', n: 'Café da manhã', t: '07:00', kc: 0.16, p: 0.16 },
    { id: 'lanche1', n: 'Lanche da manhã', t: '10:00', kc: 0.08, p: 0.08, off: 1 },
    { id: 'almoco', n: 'Almoço', t: '12:30', kc: 0.22, p: 0.20 },
    { id: 'lanche2', n: 'Lanche da tarde', t: '15:30', kc: 0.09, p: 0.09 },
    { id: 'pre', n: 'Pré-treino', t: '17:30', kc: 0.10, p: 0.08 },
    { id: 'pos', n: 'Pós-treino', t: '19:30', kc: 0.12, p: 0.15, off: 1 },
    { id: 'jantar', n: 'Jantar', t: '21:00', kc: 0.16, p: 0.16 },
    { id: 'ceia', n: 'Ceia', t: '22:30', kc: 0.07, p: 0.08 }
  ];
  const T = (f, r, g) => ({ f, r, g: g || 0 });
  D.TEMPLATES = {
    cafe: [
      { n: 'Ovos, pão e fruta', prep: 'Ovos mexidos ou cozidos (sem óleo ou com fio de azeite), pão francês e mamão.', it: [T('ovo', 'x', 100), T('clara', 'p'), T('pao_frances', 'c'), T('mamao', 'x', 150)] },
      { n: 'Cuscuz com ovos', prep: 'Cuscuz no vapor (cuscuzeira 10 min) com ovos mexidos e fruta.', it: [T('ovo', 'x', 100), T('clara', 'p'), T('cuscuz', 'c'), T('banana', 'x', 65)] },
      { n: 'Tapioca de aveia proteica', prep: 'Mingau de aveia com leite desnatado e ovos à parte.', it: [T('ovo', 'x', 100), T('leite_desn', 'x', 200), T('aveia', 'c'), T('clara', 'p')] }
    ],
    lanche1: [
      { n: 'Iogurte com aveia e fruta', prep: 'Misture o iogurte com a aveia e a fruta picada.', it: [T('iogurte', 'x', 170), T('aveia', 'c'), T('maca', 'x', 130)] },
      { n: 'Fruta com queijo', prep: 'Fruta com queijo minas.', it: [T('queijo_minas', 'x', 30), T('banana', 'c')] },
      { n: 'Pão integral com ovo', prep: 'Sanduíche de pão integral com ovo cozido.', it: [T('ovo', 'p'), T('pao_integral', 'c')] }
    ],
    almoco: [
      { n: 'Frango, arroz e feijão', prep: 'Frango grelhado temperado com alho, limão e sal; arroz e feijão; salada temperada com azeite.', it: [T('frango', 'p'), T('arroz', 'c'), T('feijao', 'x', 100), T('alface', 'x', 40), T('tomate', 'x', 60), T('azeite', 'f')] },
      { n: 'Patinho com macaxeira', prep: 'Patinho grelhado ou acebolado, macaxeira cozida, feijão preto e salada.', it: [T('patinho', 'p'), T('macaxeira', 'c'), T('feijao_preto', 'x', 100), T('tomate', 'x', 80), T('azeite', 'f')] },
      { n: 'Peixe com batata e lentilha', prep: 'Merluza assada com limão; batata cozida; lentilha; cenoura ralada.', it: [T('merluza', 'p'), T('batata', 'c'), T('lentilha', 'x', 100), T('cenoura', 'x', 60), T('azeite', 'f')] }
    ],
    lanche2: [
      { n: 'Sanduíche de atum', prep: 'Pão integral com atum drenado e tomate.', it: [T('atum', 'p'), T('pao_integral', 'c'), T('tomate', 'x', 50)] },
      { n: 'Iogurte com banana', prep: 'Iogurte natural com banana e aveia.', it: [T('iogurte', 'x', 170), T('banana', 'c'), T('clara', 'p')] },
      { n: 'Sanduíche de frango', prep: 'Pão francês com frango desfiado, tomate e uma fatia de queijo minas.', it: [T('frango', 'p'), T('pao_frances', 'c'), T('queijo_minas', 'x', 30), T('tomate', 'x', 40)] }
    ],
    pre: [
      { n: 'Pão com frango e banana', prep: 'Pão francês com frango desfiado; banana. 60–90 min antes do treino.', it: [T('frango', 'p'), T('pao_frances', 'c'), T('banana', 'x', 65)] },
      { n: 'Batata-doce com frango', prep: 'Batata-doce cozida com frango desfiado.', it: [T('frango', 'p'), T('batata_doce', 'c')] },
      { n: 'Banana com aveia e mel', prep: 'Banana amassada com aveia e mel + ovos cozidos.', it: [T('ovo', 'p'), T('banana', 'c'), T('aveia', 'x', 20)] }
    ],
    pos: [
      { n: 'Whey com banana', prep: 'Whey batido com água e banana. Pode ser trocado por refeição sólida.', it: [T('whey', 'p'), T('banana', 'c')] },
      { n: 'Arroz com frango', prep: 'Refeição sólida: arroz e frango grelhado.', it: [T('frango', 'p'), T('arroz', 'c')] },
      { n: 'Cuscuz com frango', prep: 'Cuscuz no vapor com frango desfiado.', it: [T('frango', 'p'), T('cuscuz', 'c')] }
    ],
    jantar: [
      { n: 'Patinho com batata-doce', prep: 'Patinho grelhado, batata-doce cozida, brócolis no vapor com azeite.', it: [T('patinho', 'p'), T('batata_doce', 'c'), T('brocolis', 'x', 90), T('azeite', 'f')] },
      { n: 'Frango com arroz e feijão', prep: 'Frango grelhado, arroz, feijão e salada.', it: [T('frango', 'p'), T('arroz', 'c'), T('feijao', 'x', 80), T('alface', 'x', 40), T('azeite', 'f')] },
      { n: 'Omelete com cuscuz', prep: 'Omelete de ovos e claras com tomate; cuscuz.', it: [T('ovo', 'x', 100), T('clara', 'p'), T('cuscuz', 'c'), T('tomate', 'x', 60), T('azeite', 'f')] }
    ],
    ceia: [
      { n: 'Ovos mexidos', prep: 'Ovos mexidos com tomate.', it: [T('ovo', 'x', 100), T('tomate', 'x', 50)] },
      { n: 'Iogurte com amendoim', prep: 'Iogurte natural com amendoim picado.', it: [T('iogurte', 'x', 170), T('amendoim', 'f')] },
      { n: 'Leite com queijo', prep: 'Copo de leite desnatado e fatia de queijo minas.', it: [T('leite_desn', 'x', 200), T('queijo_minas', 'x', 30)] }
    ]
  };

  /* ---------- Suplementos (modelos com valores de rótulo genéricos) ---------- */
  D.SUPP_PRESETS = [
    { n: 'Whey protein', dose: 30, unit: 'g', kcal: 120, p: 24, c: 3, f: 1.5, meal: 'pos', ev: 'Complemento prático para atingir a meta diária de proteína. Não é obrigatório se a dieta já atinge a meta.' },
    { n: 'Creatina monohidratada', dose: 3, unit: 'g', kcal: 0, p: 0, c: 0, f: 0, meal: 'cafe', ev: 'Forte evidência para força e massa magra. Uso contínuo de 3–5 g/dia, em qualquer horário. Pode aumentar o peso pela retenção de água intramuscular.' },
    { n: 'Multivitamínico', dose: 1, unit: 'cáps', kcal: 0, p: 0, c: 0, f: 0, meal: 'almoco', ev: 'Útil para cobrir deficiências; não substitui alimentação variada.' },
    { n: 'Cafeína', dose: 200, unit: 'mg', kcal: 0, p: 0, c: 0, f: 0, meal: 'pre', ev: 'Pode melhorar desempenho. Evite perto do horário de dormir; a EFSA considera até 400 mg/dia seguro para adultos saudáveis.' },
    { n: 'Ômega 3', dose: 1, unit: 'cáps', kcal: 9, p: 0, c: 0, f: 1, meal: 'almoco', ev: 'Útil quando o consumo de peixe é baixo.' },
    { key: 'vitd', n: 'Vitamina D3', dose: 1, unit: 'cáps', kcal: 0, p: 0, c: 0, f: 0, meal: 'almoco', ev: 'Use somente na dose prescrita pelo médico com base no seu exame de 25-OH vitamina D. Absorve melhor junto de uma refeição com gordura (por isso fica no almoço). O excesso pode intoxicar.' },
    { n: 'Albumina', dose: 30, unit: 'g', kcal: 110, p: 24, c: 2, f: 0, meal: 'ceia', ev: 'Proteína do ovo em pó; alternativa mais barata ao whey. Confira os valores no rótulo.' }
  ];

  /* ---------- Cardio (METs aproximados — Compendium of Physical Activities) ---------- */
  D.CARDIO = {
    caminhada: { n: 'Caminhada', met: 3.5 }, corrida: { n: 'Corrida', met: 9.8 }, bicicleta: { n: 'Bicicleta', met: 6.8 },
    escada: { n: 'Escada', met: 8.8 }, esteira: { n: 'Esteira inclinada', met: 6.0 }, eliptico: { n: 'Elíptico', met: 5.0 }, hiit: { n: 'HIIT', met: 8.0 },
    spinning: { n: 'Spinning', met: 8.5 }, remo: { n: 'Remo ergômetro', met: 7.0 }, natacao: { n: 'Natação', met: 6.0 }, corda: { n: 'Pular corda', met: 11.0 },
    futebol: { n: 'Futebol', met: 7.0 }, trilha: { n: 'Trilha', met: 6.0 }, danca: { n: 'Dança', met: 5.0 }
  };
  D.ACT = {
    sedentario: { n: 'Sedentário', f: 1.2, d: 'Trabalho sentado e pouco exercício' },
    leve: { n: 'Levemente ativo', f: 1.375, d: 'Treino 1–3x/semana' },
    moderado: { n: 'Moderadamente ativo', f: 1.55, d: 'Treino 3–5x/semana, trabalho sentado' },
    alto: { n: 'Muito ativo', f: 1.725, d: 'Treino 6–7x/semana ou trabalho em pé' },
    extremo: { n: 'Extremamente ativo', f: 1.9, d: 'Atleta ou trabalho físico pesado + treino' }
  };
  D.GOALS = {
    cutting: { n: 'Cutting', adj: -0.20, p: 2.3, f: 0.8, rate: [-1.0, -0.5] },
    definicao: { n: 'Definição muscular', adj: -0.15, p: 2.2, f: 0.9, rate: [-0.75, -0.25] },
    recomp: { n: 'Recomposição corporal', adj: -0.07, p: 2.2, f: 0.9, rate: [-0.4, 0.1] },
    manutencao: { n: 'Manutenção', adj: 0, p: 1.8, f: 1.0, rate: [-0.25, 0.25] },
    ganho: { n: 'Ganho de massa muscular', adj: 0.08, p: 2.0, f: 1.0, rate: [0.1, 0.4] },
    bulking: { n: 'Bulking', adj: 0.15, p: 1.8, f: 1.0, rate: [0.25, 0.75] },
    performance: { n: 'Performance esportiva', adj: 0.05, p: 1.8, f: 1.0, rate: [-0.25, 0.25] }
  };
  D.SET_TYPES = { v: 'Válida', w: 'Aquecimento', d: 'Drop set', rp: 'Rest-pause', f: 'Até a falha', bi: 'Bi-set' };
  D.SET_SHORT = { v: 'Válida', w: 'Aquec.', d: 'Drop', rp: 'R-Pause', f: 'Falha', bi: 'Bi-set' };

  /* ---------- Técnicas avançadas (marcadas no programa) ---------- */
  D.TECH = {
    d: { n: 'Drop set', s: 'DROP', how: 'Na última série, chegue perto da falha, reduza 20–30% da carga sem descansar e continue. Faça 2 quedas e registre cada uma (ex.: 40×10 → 30×10 → 20×10).' },
    rp: { n: 'Rest-pause', s: 'REST-PAUSE', how: 'Na última série, pare a 1 rep da falha, descanse 15–20 s e faça mais reps com a mesma carga. Repita 2 vezes e registre as mini-séries (ex.: 10 + 4 + 3).' },
    bi: { n: 'Bi-set', s: 'BI-SET', how: 'Faça uma série deste exercício e, sem descanso, uma série do próximo. Descanse só depois do par.' },
    f: { n: 'Até a falha', s: 'FALHA', how: 'Só a última série vai até a falha técnica: pare quando a execução começar a perder a forma.' }
  };

  /* ---------- Bloco de abdômen/core (bi-sets) adicionado aos dias sem core ----------
     [exercício, séries, repetições] — o 1º do par recebe a técnica bi-set. */
  D.CORE_BLOCKS = [
    [['abd_infra', 3, '12-15'], ['prancha_lateral', 3, '30-45']],
    [['abd_declinado', 3, '10-15'], ['rotacao_polia', 3, '12-15']],
    [['abd_maquina', 3, '10-15'], ['dead_bug', 3, '10-12']],
    [['abd_canivete', 3, '10-15'], ['abd_bicicleta', 3, '16-24']]
  ];
  D.CORE_FINISHER = [['abd_polia', 3, '12-15'], ['abd_infra', 3, '12-15'], ['prancha', 3, '40-60']];

  /* ---------- Exames laboratoriais ----------
     Faixas por diretriz quando existe uma clara (fonte indicada); nos demais, faixa típica de adultos
     que deve ser trocada pela referência impressa no seu laudo. s: ok (verde) | att (amarelo) | bad (vermelho).
     bands: até "max" (exclusivo) vale o status. M/F quando muda por sexo. */
  const MED = 'Leve o resultado ao seu médico: só ele pode diagnosticar e prescrever.';
  /* Cada exame: n (nome), unit, grp (grupo), al (nomes no laudo), what (para que serve, em linguagem simples),
     ex (exemplo do dia a dia), food {low, high} (o que fazer na alimentação quando está baixo ou alto),
     habit: true quando dá para melhorar só com hábitos (vai para "melhorar com hábitos" no resumo).
     bands (faixas por diretriz) ou ref (faixa típica de laboratório; a do seu laudo prevalece).
     kind 'qual' = resultado reagente / não reagente. */
  const R = (id, n, unit, grp, al, ref, what, ex, low, high, extra) => Object.assign({ id, n, unit, grp, al, ref, what, ex, low, high }, extra || {});
  const LOWOK = { why: 'Valor baixo neste exame não costuma preocupar.', how: 'Nada a fazer.' };
  D.LAB_GROUPS = {
    'Sangue (hemograma)': 'O hemograma conta as células do sangue: as que levam oxigênio, as que defendem o corpo e as que fazem coagular.',
    'Açúcar e diabetes': 'Mostra como o corpo controla o açúcar no sangue e se há sinal de pré-diabetes.',
    'Colesterol e coração': 'Gorduras do sangue e sinais de inflamação que, com os anos, podem entupir as artérias.',
    'Rins': 'Mostra se os rins estão filtrando bem o "lixo" do sangue.',
    'Fígado, pâncreas e músculo': 'Enzimas que vazam para o sangue quando fígado, pâncreas ou músculo estão sob esforço.',
    'Minerais': 'Sais que fazem músculos, nervos e coração funcionarem e que formam os ossos.',
    'Ferro e vitaminas': 'Estoques de ferro e vitaminas que dão energia, formam o sangue e protegem ossos e nervos.',
    'Tireoide': 'A tireoide é o "acelerador" do metabolismo: energia, peso e temperatura do corpo.',
    'Hormônios': 'Hormônios que comandam músculo, libido, energia e estresse.',
    'Próstata e marcadores': 'Exames de rastreio da próstata e do fígado.',
    'Infecções e vacinas': 'Mostra infecções atuais ou passadas e se você está protegido por vacina.',
    'Urina': 'O exame de urina mostra se rins e vias urinárias estão bem.'
  };
  D.LABS = [
    /* ---------- Sangue (hemograma) ---------- */
    { id: 'hb', n: 'Hemoglobina', unit: 'g/dL', grp: 'Sangue (hemograma)', al: ['hemoglobina', 'hb', 'hgb'], normM: 'Homem: 13 a 17,5', normF: 'Mulher: 12 a 15,5',
      what: 'Proteína dentro da hemácia que carrega o oxigênio. Baixa = anemia.', ex: 'É o "caminhão de oxigênio": se faltar caminhão, os músculos cansam mais rápido no treino.',
      food: { low: 'Carne vermelha magra, fígado, feijão e lentilha com uma fruta cítrica na mesma refeição.', high: 'Beba água ao longo do dia; não fume.' },
      src: 'OMS: anemia com hemoglobina < 13 g/dL em homens e < 12 g/dL em mulheres.',
      bandsM: [
        { max: 13, s: 'bad', l: 'Anemia', fx: 'ferro', why: 'Abaixo de 13 g/dL em homens é anemia: menos oxigênio chega aos músculos, o rendimento e a recuperação caem.', how: 'Procure o médico para descobrir a causa (ferro, B12, ácido fólico ou outras).' },
        { max: 17.6, s: 'ok', l: 'Normal', why: 'Transporte de oxigênio adequado.', how: 'Mantenha alimentação com fontes de ferro e B12.' },
        { max: Infinity, s: 'att', l: 'Acima da referência', why: 'Pode ocorrer por desidratação, tabagismo, altitude ou uso de hormônios.', how: 'Hidrate-se bem antes de repetir e mostre ao médico, principalmente se usa testosterona.' }
      ],
      bandsF: [
        { max: 12, s: 'bad', l: 'Anemia', fx: 'ferro', why: 'Abaixo de 12 g/dL em mulheres é anemia.', how: 'Procure o médico para descobrir a causa.' },
        { max: 15.6, s: 'ok', l: 'Normal', why: 'Transporte de oxigênio adequado.', how: 'Mantenha alimentação com fontes de ferro e B12.' },
        { max: Infinity, s: 'att', l: 'Acima da referência', why: 'Pode ocorrer por desidratação ou tabagismo.', how: 'Hidrate-se e mostre ao médico.' }
      ] },
    R('hemacias', 'Hemácias', 'milhões/mm³', 'Sangue (hemograma)', ['hemacias', 'hemácias', 'eritrocitos', 'eritrócitos', 'globulos vermelhos'], [4.3, 5.7],
      'Glóbulos vermelhos: levam oxigênio para o corpo todo.', 'São os entregadores de oxigênio de cada músculo.',
      { why: 'Poucas hemácias costumam andar junto com anemia.', how: 'Veja a hemoglobina e mostre ao médico.' },
      { why: 'Pode ser desidratação, tabagismo ou uso de hormônios.', how: 'Hidrate-se e mostre ao médico.' },
      { refF: [3.9, 5.0], food: { low: 'Fontes de ferro, B12 e folato: carnes, ovos, feijão e folhas verdes.' } }),
    R('hematocrito', 'Hematócrito', '%', 'Sangue (hemograma)', ['hematocrito', 'hematócrito', 'ht', 'hct'], [39, 50],
      'Quanto do sangue é formado por hemácias.', 'Num copo de sangue, é a parte "vermelha" que fica no fundo.',
      { why: 'Baixo costuma acompanhar anemia.', how: 'Veja hemoglobina e ferritina e mostre ao médico.' },
      { why: 'Sobe com desidratação, tabagismo e hormônios.', how: 'Beba água e mostre ao médico.' }, { refF: [35, 45] }),
    R('vcm', 'VCM', 'fL', 'Sangue (hemograma)', ['vcm', 'volume corpuscular medio'], [80, 98],
      'Tamanho médio da hemácia. Ajuda a descobrir o tipo de anemia.', 'Hemácia pequena sugere falta de ferro; grande sugere falta de B12 ou folato.',
      { why: 'Hemácias pequenas: comum na falta de ferro.', how: 'Mostre ao médico junto com a ferritina.' },
      { why: 'Hemácias grandes: pode ser falta de B12/folato ou álcool.', how: 'Mostre ao médico junto com B12 e folato.' }),
    R('hcm', 'HCM', 'pg', 'Sangue (hemograma)', ['hcm', 'hemoglobina corpuscular media'], [26, 34],
      '"Cor" da hemácia: quanta hemoglobina cada uma carrega.', 'É quanto oxigênio cabe em cada entregador.',
      { why: 'Baixo costuma vir com falta de ferro.', how: 'Mostre ao médico.' }, { why: 'Acompanha hemácias grandes.', how: 'Mostre ao médico.' }),
    R('chcm', 'CHCM', 'g/dL', 'Sangue (hemograma)', ['chcm', 'concentracao de hemoglobina corpuscular media'], [31, 36],
      'Concentração de hemoglobina dentro da hemácia.', 'Mostra se cada entregador está "cheio" de oxigênio.',
      { why: 'Baixo costuma vir com falta de ferro.', how: 'Mostre ao médico.' }, { why: 'Pouco comum; mostre ao médico.', how: 'Mostre ao médico.' }),
    R('rdw', 'RDW', '%', 'Sangue (hemograma)', ['rdw'], [11.8, 15.6],
      'Mostra se as hemácias têm tamanhos parecidos entre si.', 'Tamanhos muito diferentes podem ser o primeiro sinal de falta de ferro ou B12.',
      LOWOK, { why: 'Hemácias de tamanhos muito diferentes; pode ser início de falta de ferro ou B12.', how: 'Mostre ao médico.' }),
    R('leuco', 'Leucócitos', '/mm³', 'Sangue (hemograma)', ['leucocitos', 'leucócitos', 'globulos brancos'], [3500, 10500],
      'Glóbulos brancos: o exército de defesa do corpo.', 'São os seguranças que atacam vírus e bactérias.',
      { why: 'Defesas abaixo da referência.', how: 'Mostre ao médico.' }, { why: 'Pode indicar infecção ou inflamação.', how: 'Mostre ao médico.' }),
    R('neutro', 'Neutrófilos', '/mm³', 'Sangue (hemograma)', ['neutrofilos', 'neutrófilos', 'segmentados'], [1700, 8000],
      'Combatem bactérias.', 'São a "tropa de choque" contra infecções por bactéria.',
      { why: 'Abaixo da referência.', how: 'Mostre ao médico.' }, { why: 'Sobe com infecção por bactéria, estresse ou corticoide.', how: 'Mostre ao médico.' }),
    R('linfo', 'Linfócitos', '/mm³', 'Sangue (hemograma)', ['linfocitos', 'linfócitos'], [900, 2900],
      'Combatem vírus e criam a memória das vacinas.', 'Guardam a "foto" dos invasores para reconhecer da próxima vez.',
      { why: 'Abaixo da referência.', how: 'Mostre ao médico.' }, { why: 'Sobe com viroses.', how: 'Mostre ao médico.' }),
    R('mono', 'Monócitos', '/mm³', 'Sangue (hemograma)', ['monocitos', 'monócitos'], [300, 900],
      '"Faxineiros" que limpam restos de células e micróbios.', 'Fazem a limpeza depois da batalha contra infecções.',
      LOWOK, { why: 'Pode subir em infecções e inflamações.', how: 'Mostre ao médico.' }),
    R('eos', 'Eosinófilos', '/mm³', 'Sangue (hemograma)', ['eosinofilos', 'eosinófilos'], [50, 500],
      'Sobem com alergia e verme.', 'Ficam altos em quem tem rinite, asma ou verminose.',
      LOWOK, { why: 'Comum em alergias e verminoses.', how: 'Mostre ao médico.' }),
    R('baso', 'Basófilos', '/mm³', 'Sangue (hemograma)', ['basofilos', 'basófilos'], [0, 100],
      'Participam de reações alérgicas.', 'Ajudam a "disparar o alarme" da alergia.',
      LOWOK, { why: 'Pouco comum; mostre ao médico.', how: 'Mostre ao médico.' }),
    R('plaq', 'Plaquetas', '/mm³', 'Sangue (hemograma)', ['plaquetas'], [150000, 450000],
      'Fecham o machucado e param o sangramento.', 'São o "remendo" que tampa o corte.',
      { why: 'Plaquetas baixas aumentam o risco de sangramento.', how: 'Mostre ao médico.' }, { why: 'Plaquetas altas.', how: 'Mostre ao médico.' }),
    R('fibrinogenio', 'Fibrinogênio', 'mg/dL', 'Sangue (hemograma)', ['fibrinogenio', 'fibrinogênio'], [200, 400],
      'Proteína da coagulação. Também sobe com inflamação.', 'É a "cola" que firma o remendo das plaquetas.',
      { why: 'Abaixo da referência.', how: 'Mostre ao médico.' }, { why: 'Sobe com inflamação e tabagismo.', how: 'Sono, perda de gordura e não fumar ajudam; mostre ao médico.' }),

    /* ---------- Açúcar e diabetes ---------- */
    { id: 'glicose', better: 'down', habit: true, n: 'Glicose em jejum', unit: 'mg/dL', grp: 'Açúcar e diabetes', al: ['glicose', 'glicemia', 'glicemia de jejum', 'glucose'], norm: '70 a 99',
      what: 'Açúcar no sangue naquele momento.', ex: 'É a "gasolina" que está no tanque agora, em jejum.',
      food: { high: 'Troque arroz e pão brancos por integrais, coma feijão todo dia, fruta inteira no lugar de suco e corte refrigerante e doces.', low: 'Não treine em jejum prolongado; faça um lanche com carboidrato antes.' },
      src: 'Critérios ADA e SBD: normal < 100; 100–125 pré-diabetes; ≥ 126 mg/dL sugere diabetes (confirmar com novo exame).',
      bands: [
        { max: 70, s: 'att', l: 'Baixa', why: 'Abaixo de 70 mg/dL pode causar tontura e fraqueza no treino.', how: 'Não treine em jejum prolongado e mostre ao médico se se repetir.' },
        { max: 100, s: 'ok', l: 'Normal', why: 'Controle de açúcar adequado.', how: 'Mantenha treino de força, cardio e carboidratos com fibra.' },
        { max: 126, s: 'att', l: 'Pré-diabetes', fx: 'integral', why: 'Entre 100 e 125 mg/dL o corpo já tem dificuldade para controlar o açúcar.', how: 'Caminhada de 10–15 min depois das refeições e perder gordura ajudam muito. Converse com o médico e repita o exame.' },
        { max: Infinity, s: 'bad', l: 'Faixa de diabetes', fx: 'integral', why: '126 mg/dL ou mais em jejum sugere diabetes, que precisa ser confirmado.', how: 'Procure o médico logo para confirmar e tratar.' }
      ] },
    { id: 'hba1c', better: 'down', habit: true, n: 'Hemoglobina glicada', unit: '%', grp: 'Açúcar e diabetes', al: ['hemoglobina glicada', 'hba1c', 'a1c', 'glicohemoglobina'], norm: 'Menor que 5,7',
      what: 'Média do açúcar no sangue nos últimos 3 meses. É o mais confiável.', ex: 'A glicose é a foto do dia; a glicada é o "filme" dos últimos 3 meses.',
      food: { high: 'Mais fibras (feijão, aveia, verduras), menos açúcar e farinha branca, e prato com proteína em toda refeição.' },
      src: 'Critérios ADA e SBD: normal < 5,7%; 5,7–6,4% pré-diabetes; ≥ 6,5% diabetes.',
      bands: [
        { max: 5.7, s: 'ok', l: 'Normal', why: 'Média de açúcar dos últimos meses dentro do normal.', how: 'Mantenha a rotina.' },
        { max: 6.5, s: 'att', l: 'Pré-diabetes', fx: 'integral', why: 'Entre 5,7% e 6,4% a média de açúcar está acima do ideal.', how: 'Caminhada após as refeições e perda de gordura. Converse com o médico.' },
        { max: Infinity, s: 'bad', l: 'Faixa de diabetes', fx: 'integral', why: '6,5% ou mais indica diabetes.', how: 'Procure o médico para confirmar e tratar.' }
      ] },
    R('insulina', 'Insulina', 'μU/mL', 'Açúcar e diabetes', ['insulina', 'insulina basal', 'insulina de jejum'], [2.6, 24.9],
      'Hormônio que coloca o açúcar do sangue para dentro das células.', 'É a "chave" que abre a porta da célula para a glicose entrar.',
      LOWOK, { why: 'Insulina alta em jejum costuma indicar resistência à insulina (o corpo precisa de mais "chave" para abrir a mesma porta).', how: 'Perder gordura abdominal, treinar força e caminhar depois das refeições são os que mais ajudam.' },
      { habit: true, food: { high: 'Menos açúcar, farinha branca e ultraprocessados; mais fibras e proteína.' } }),
    R('homa_ir', 'HOMA-IR', '', 'Açúcar e diabetes', ['homa-ir', 'homa ir', 'indice homa'], [0, 2.7],
      'Mostra se o corpo está resistente à insulina, o que vem antes do diabetes.', 'Quanto maior, mais "emperrada" está a porta da célula para o açúcar.',
      LOWOK, { why: 'Sinal de resistência à insulina.', how: 'Perda de gordura, musculação e cardio melhoram bastante. Mostre ao médico.' },
      { habit: true, food: { high: 'Mais fibras e proteína, menos açúcar e farinha branca.' } }),
    R('homa_beta', 'HOMA-BETA', '%', 'Açúcar e diabetes', ['homa-beta', 'homa beta'], [167, 175],
      'Estima quanto o pâncreas está produzindo de insulina.', 'Mostra o "esforço da fábrica" de insulina.',
      { why: 'Com glicada normal, costuma só mostrar que o corpo é tão sensível à insulina que o pâncreas não precisa produzir muito.', how: 'Mostre ao médico junto com a glicada; a faixa de referência deste exame varia muito entre laboratórios.' },
      { why: 'Pâncreas trabalhando mais; pode acompanhar resistência à insulina.', how: 'Mostre ao médico.' }, { maxSev: 'att' }),

    /* ---------- Colesterol e coração ---------- */
    { id: 'ct', better: 'down', habit: true, n: 'Colesterol total', unit: 'mg/dL', grp: 'Colesterol e coração', al: ['colesterol total', 'colesterol', 'total cholesterol'], norm: 'Menor que 190',
      what: 'Soma de todos os tipos de colesterol.', ex: 'É a conta total; o que importa mesmo é quanto disso é HDL (bom) e LDL (ruim).',
      food: { high: 'Aveia no café, feijão, frutas e verduras; azeite no lugar de manteiga; nada de frituras e embutidos.' },
      src: 'SBC (Atualização da Diretriz de Dislipidemias 2017): desejável < 190 mg/dL.',
      bands: [
        { max: 190, s: 'ok', l: 'Desejável', why: 'Colesterol total dentro do desejável.', how: 'Mantenha gorduras boas e fibras.' },
        { max: 240, s: 'att', l: 'Acima do desejável', fx: 'gord', why: 'Acima de 190. Olhe o LDL e o HDL para entender o motivo.', how: 'Mais cardio e fibras, menos gordura saturada.' },
        { max: Infinity, s: 'bad', l: 'Alto', fx: 'gord', why: 'Bem acima do desejável: aumenta o risco cardiovascular.', how: 'Ajuste a alimentação, faça cardio e mostre ao médico.' }
      ] },
    { id: 'hdl', better: 'up', habit: true, n: 'HDL (colesterol bom)', unit: 'mg/dL', grp: 'Colesterol e coração', al: ['hdl', 'hdl-colesterol', 'hdl colesterol', 'colesterol hdl'], norm: 'Acima de 40 · ideal 60+',
      what: 'Tira a gordura das artérias e leva para o fígado. Quanto mais alto, melhor.', ex: 'É o "caminhão de lixo" que recolhe a gordura das artérias.',
      food: { low: 'Azeite, castanhas, abacate e peixe (sardinha, atum) 2x por semana. Corte frituras, açúcar e excesso de álcool.' },
      src: 'SBC: desejável > 40 mg/dL. Valores ≥ 60 são considerados protetores.',
      bands: [
        { max: 40, s: 'bad', l: 'Baixo', fx: 'gord', why: 'Abaixo de 40 mg/dL a proteção das artérias é menor.', how: 'Cardio regular (é o que mais sobe o HDL: 150 min por semana), perder gordura abdominal, não fumar.' },
        { max: 60, s: 'ok', improve: true, l: 'Adequado (pode subir)', why: 'Acima de 40: dentro do desejável. A partir de 60 a proteção é maior.', how: 'Para subir: cardio 150 min por semana (caminhada rápida, bike, escada) e gorduras boas.' },
        { max: Infinity, s: 'ok', l: 'Muito bom', why: 'HDL alto: boa proteção para o coração.', how: 'Mantenha treino, cardio e gorduras boas.' }
      ] },
    { id: 'ldl', better: 'down', habit: true, n: 'LDL (colesterol ruim)', unit: 'mg/dL', grp: 'Colesterol e coração', al: ['ldl', 'ldl-colesterol', 'ldl colesterol', 'colesterol ldl'], norm: 'Ótimo: menor que 100',
      what: 'Deposita gordura nas artérias. Quanto mais baixo, melhor.', ex: 'É como gordura no cano da pia: aos poucos vai estreitando a passagem.',
      food: { high: 'Aveia todo dia, feijão, frutas, verduras; carnes magras (patinho, frango sem pele, peixe); azeite no lugar de manteiga. Corte fritura, salsicha, linguiça, presunto, bacon e pele de frango.' },
      src: 'Faixas NCEP: < 100 ótimo; 100–129 próximo do ótimo; 130–159 limítrofe; ≥ 160 alto. SBC: meta < 130 mg/dL para baixo risco (o médico define a meta pelo seu risco).',
      bands: [
        { max: 100, s: 'ok', l: 'Ótimo', why: 'LDL baixo: menos gordura depositando nas artérias.', how: 'Mantenha.' },
        { max: 130, s: 'att', l: 'Próximo do ótimo', fx: 'gord', why: 'Entre 100 e 129: dentro da meta para quem tem baixo risco, mas ainda dá para baixar.', how: 'Mais fibras (aveia e feijão) e menos gordura saturada; cardio regular.' },
        { max: 160, s: 'att', l: 'Limítrofe', fx: 'gord', why: 'Entre 130 e 159 o LDL está acima do ideal.', how: 'Ajuste a dieta e o cardio; mostre ao médico.' },
        { max: Infinity, s: 'bad', l: 'Alto', fx: 'gord', why: '160 ou mais aumenta o risco cardiovascular.', how: 'Ajuste a dieta e procure o médico: em alguns casos ele indica remédio.' }
      ] },
    R('nao_hdl', 'Não-HDL', 'mg/dL', 'Colesterol e coração', ['nao-hdl', 'não-hdl', 'colesterol nao hdl', 'não hdl'], [0, 130],
      'Soma de todo o colesterol que pode entupir artéria (LDL + VLDL).', 'É todo o "lixo" que pode grudar no cano, não só o LDL.',
      LOWOK, { why: 'Acima da meta; anda junto com o LDL.', how: 'Mesmas medidas do LDL: fibras, menos gordura saturada e cardio.' },
      { habit: true, better: 'down', fxHigh: 'gord', food: { high: 'Aveia, feijão e frutas todo dia; menos fritura, embutidos e doces.' } }),
    R('vldl', 'VLDL', 'mg/dL', 'Colesterol e coração', ['vldl', 'vldl-colesterol'], [0, 30],
      'Transporta os triglicerídeos.', 'É o caminhão que leva a gordura vinda do açúcar e do álcool.',
      LOWOK, { why: 'Acompanha triglicerídeos altos.', how: 'Menos açúcar e álcool.' }, { habit: true, fxHigh: 'integral' }),
    { id: 'tg', better: 'down', habit: true, n: 'Triglicerídeos', unit: 'mg/dL', grp: 'Colesterol e coração', al: ['triglicerideos', 'triglicerídeos', 'triglicérides', 'triglicerides', 'tg'], norm: 'Menor que 150',
      what: 'Gordura que vem principalmente do açúcar, da farinha e do álcool.', ex: 'Sobra de açúcar e cerveja vira essa gordura no sangue.',
      food: { high: 'Corte refrigerante, suco adoçado, doces e álcool; arroz e pão integrais; peixe 2x por semana.' },
      src: 'SBC: desejável < 150 mg/dL em jejum (< 175 sem jejum).',
      bands: [
        { max: 150, s: 'ok', l: 'Desejável', why: 'Gordura no sangue dentro do desejável.', how: 'Mantenha.' },
        { max: 200, s: 'att', l: 'Limítrofe', fx: 'integral', why: 'Entre 150 e 199. Sobe com açúcar, álcool e excesso de calorias.', how: 'Menos açúcar e álcool; cardio.' },
        { max: Infinity, s: 'bad', l: 'Alto', fx: 'integral', why: '200 ou mais aumenta risco cardiovascular e de gordura no fígado.', how: 'Ajuste a dieta, perca gordura e mostre ao médico.' }
      ] },
    R('pcr', 'PCR (proteína C reativa)', 'mg/L', 'Colesterol e coração', ['pcr', 'proteina c reativa', 'proteína c reativa', 'pcr ultrassensivel', 'crp'], [0, 5],
      'Mostra inflamação no corpo. Baixa é ótimo sinal para o coração.', 'É o "alarme de incêndio" do corpo: quanto mais baixo, mais calmo.',
      LOWOK, { why: 'Indica inflamação: sobe com infecção, gordura em excesso e treino muito intenso.', how: 'Repita longe de gripe e de treinos exaustivos; dormir bem e perder gordura ajudam.' },
      { better: 'down', food: { high: 'Peixe, azeite, frutas, verduras e castanhas; menos ultraprocessados.' } }),
    R('homocisteina', 'Homocisteína', 'µmol/L', 'Colesterol e coração', ['homocisteina', 'homocisteína'], [5, 15],
      'Quando alta, faz mal aos vasos sanguíneos.', 'É um resíduo que, sobrando, "arranha" as paredes das artérias.',
      LOWOK, { why: 'Costuma subir com falta de B12, folato ou B6.', how: 'Mostre ao médico junto com B12 e folato.' },
      { food: { high: 'Folhas verde-escuras, feijão, ovos e carnes (fontes de folato e B12).' } }),

    /* ---------- Rins ---------- */
    R('creat', 'Creatinina', 'mg/dL', 'Rins', ['creatinina', 'creatinine'], [0.6, 1.2],
      '"Lixo" dos músculos. Mostra se o rim está filtrando bem.', 'Quanto mais músculo e treino, mais desse "lixo" o corpo produz, mesmo com rim perfeito.',
      { why: 'Creatinina baixa costuma refletir pouca massa muscular.', how: 'Nada específico.' },
      { why: 'Pode indicar menor filtração do rim, MAS também sobe com muita massa muscular, treino pesado nos dias anteriores, muita proteína e uso de creatina — sem significar lesão.', how: 'Conte ao médico se usa creatina e se treinou pesado antes da coleta. O exame de cistatina C mede o rim sem depender dos músculos.' },
      { refF: [0.5, 1.1], food: { high: 'Beba água ao longo do dia; evite exagero de proteína acima da sua meta.' } }),
    { id: 'tfg', better: 'up', n: 'Taxa de filtração (TFG)', unit: 'mL/min', grp: 'Rins', al: ['tfg', 'taxa de filtracao glomerular', 'egfr', 'ritmo de filtracao glomerular', 'ckd-epi'], norm: 'Acima de 90',
      what: 'Estimativa de quanto o rim filtra por minuto, calculada a partir da creatinina.', ex: 'É a "velocidade do filtro". Em quem tem muito músculo ou usa creatina, a conta subestima o rim.',
      food: { low: 'Beba água ao longo do dia e não exagere na proteína além da meta.' },
      src: 'KDIGO: ≥ 90 normal; 60–89 levemente reduzida (sem outros sinais de lesão não é doença renal); < 60 reduzida.',
      bands: [
        { max: 60, s: 'bad', l: 'Reduzida', why: 'Abaixo de 60 a filtração está reduzida.', how: 'Procure o médico.' },
        { max: 90, s: 'att', l: 'Levemente reduzida', why: 'É calculada pela creatinina: em quem tem muito músculo ou usa creatina, costuma sair mais baixa do que a real. Sozinha, sem proteína na urina, não indica doença renal.', how: 'Mostre ao médico; ele pode pedir cistatina C para confirmar.' },
        { max: Infinity, s: 'ok', l: 'Normal', why: 'Rins filtrando bem.', how: 'Mantenha a hidratação.' }
      ] },
    R('ureia', 'Ureia', 'mg/dL', 'Rins', ['ureia', 'uréia', 'urea'], [15, 45],
      '"Lixo" das proteínas que o rim elimina.', 'Sobe um pouco em quem come muita proteína ou bebe pouca água.',
      { why: 'Costuma refletir pouca proteína na dieta.', how: 'Sem preocupação isolada.' }, { why: 'Sobe com dieta muito rica em proteína e desidratação.', how: 'Hidrate-se e mostre ao médico com a creatinina.' }),
    R('acurico', 'Ácido úrico', 'mg/dL', 'Rins', ['acido urico', 'ácido úrico', 'uric acid'], [3.4, 7.0],
      'Quando alto, causa gota e pedra no rim.', 'Em excesso vira "cristais" que inflamam as articulações.',
      LOWOK, { why: 'Aumenta risco de gota e pedra nos rins.', how: 'Beba água ao longo do dia e mostre ao médico.' },
      { refF: [2.4, 6.0], habit: true, food: { high: 'Menos cerveja, refrigerante, carne vermelha em excesso, miúdos e frutos do mar.' } }),

    /* ---------- Fígado, pâncreas e músculo ---------- */
    R('tgo', 'TGO (AST)', 'U/L', 'Fígado, pâncreas e músculo', ['tgo', 'ast', 'aspartato aminotransferase'], [10, 40],
      'Enzima do fígado que também existe nos músculos.', 'Depois de um treino pesado de perna, ela "vaza" do músculo e sobe no exame.',
      LOWOK, { why: 'Se a TGP está normal e a CK alta, a TGO provavelmente vem do músculo (treino), não do fígado.', how: 'Para repetir: 2 a 3 dias sem treino pesado e sem álcool antes da coleta.' },
      { food: { high: 'Evite álcool na semana do exame.' } }),
    R('tgp', 'TGP (ALT)', 'U/L', 'Fígado, pâncreas e músculo', ['tgp', 'alt', 'alanina aminotransferase'], [7, 45],
      'Enzima mais específica do fígado.', 'Se ela está normal, o fígado provavelmente está bem.',
      LOWOK, { why: 'TGP alta aponta para o fígado: gordura no fígado, álcool, remédios ou suplementos.', how: 'Mostre ao médico e revise suplementos com ele.' },
      { habit: true, food: { high: 'Menos açúcar, frituras e álcool; perder gordura reduz a gordura no fígado.' } }),
    R('ggt', 'Gama GT', 'U/L', 'Fígado, pâncreas e músculo', ['gama gt', 'ggt', 'gama glutamil transferase', 'gama-gt'], [0, 55],
      'Sobe com álcool e problemas nas vias da bile.', 'É um "termômetro" do álcool no fígado.',
      LOWOK, { why: 'Costuma subir com álcool, gordura no fígado e alguns remédios.', how: 'Corte o álcool e mostre ao médico.' }, { habit: true, food: { high: 'Zero álcool por algumas semanas e menos açúcar.' } }),
    R('fa', 'Fosfatase alcalina', 'U/L', 'Fígado, pâncreas e músculo', ['fosfatase alcalina', 'fa', 'alp'], [40, 129],
      'Avalia as vias da bile e os ossos.', 'Sobe quando o "encanamento" da bile entope ou quando o osso está se renovando.',
      LOWOK, { why: 'Fora da referência.', how: 'Mostre ao médico.' }),
    R('bilirrubina', 'Bilirrubina total', 'mg/dL', 'Fígado, pâncreas e músculo', ['bilirrubina total', 'bilirrubinas', 'bilirrubina'], [0.3, 1.2],
      'Quando alta, a pele e os olhos ficam amarelados.', 'É o "pigmento" que sobra da reciclagem das hemácias.',
      LOWOK, { why: 'Pode ser jejum longo (síndrome de Gilbert, comum e benigna) ou problema no fígado.', how: 'Mostre ao médico.' }),
    R('bili_dir', 'Bilirrubina direta', 'mg/dL', 'Fígado, pâncreas e músculo', ['bilirrubina direta'], [0, 0.5],
      'Parte da bilirrubina que já passou pelo fígado.', 'Se sobe, o "encanamento" da bile pode estar entupido.', LOWOK, { why: 'Pode indicar problema no fígado ou nas vias da bile.', how: 'Mostre ao médico.' }),
    R('proteinas', 'Proteínas totais', 'g/dL', 'Fígado, pâncreas e músculo', ['proteinas totais', 'proteínas totais'], [6.4, 8.3],
      'Mostram nutrição e se o fígado está produzindo bem.', 'É o estoque de proteína circulando no sangue.',
      { why: 'Pode indicar pouca proteína na dieta ou problema no fígado.', how: 'Confira se você bate a meta de proteína e mostre ao médico.' }, { why: 'Pode ser desidratação.', how: 'Hidrate-se e mostre ao médico.' },
      { food: { low: 'Bata a meta diária de proteína (veja Metas do dia).' } }),
    R('albumina', 'Albumina', 'g/dL', 'Fígado, pâncreas e músculo', ['albumina'], [3.5, 5.2],
      'Principal proteína feita pelo fígado.', 'Segura a água dentro dos vasos e transporta nutrientes.',
      { why: 'Baixa pode indicar pouca proteína na dieta ou problema no fígado/rim.', how: 'Mostre ao médico.' }, { why: 'Costuma ser desidratação.', how: 'Hidrate-se.' }),
    R('globulinas', 'Globulinas', 'g/dL', 'Fígado, pâncreas e músculo', ['globulinas', 'globulina'], [1.5, 3.5],
      'Proteínas ligadas à defesa do corpo.', 'Incluem os anticorpos.', { why: 'Fora da referência.', how: 'Mostre ao médico.' }, { why: 'Sobe com inflamações e infecções.', how: 'Mostre ao médico.' }),
    R('amilase', 'Amilase', 'U/L', 'Fígado, pâncreas e músculo', ['amilase'], [28, 100],
      'Enzima do pâncreas que digere amido e carboidratos.', 'É a "tesoura" que corta o amido do arroz e do pão.', LOWOK, { why: 'Pode indicar irritação do pâncreas ou das glândulas salivares.', how: 'Mostre ao médico.' }),
    R('lipase', 'Lipase', 'U/L', 'Fígado, pâncreas e músculo', ['lipase'], [0, 64],
      'Enzima do pâncreas que digere gordura.', 'É a "tesoura" que corta a gordura da comida.', LOWOK, { why: 'Pode indicar irritação do pâncreas.', how: 'Mostre ao médico.' }),
    R('ck', 'CK (CPK)', 'U/L', 'Fígado, pâncreas e músculo', ['ck', 'cpk', 'creatinoquinase', 'creatina quinase', 'creatinofosfoquinase'], [30, 200],
      'Enzima dos músculos. Sobe depois de treino pesado.', 'É o "sinal" do microdano muscular que vem depois de um treino forte.',
      LOWOK, { why: 'Sobe depois de treino intenso (dano muscular normal). Valores muito altos com dor forte e urina escura são emergência.', how: 'Repita após 3–5 dias sem treino pesado. Urina escura ou dor fora do normal: procure atendimento.' }),

    /* ---------- Minerais ---------- */
    R('sodio', 'Sódio', 'mmol/L', 'Minerais', ['sodio', 'sódio', 'na'], [136, 145],
      'Controla a água do corpo e a pressão.', 'É o sal do sangue: puxa a água para onde está.',
      { why: 'Pode acontecer por excesso de água sem sais.', how: 'Não exagere na água além da meta; mostre ao médico.' }, { why: 'Geralmente desidratação.', how: 'Hidrate-se e mostre ao médico.' }),
    R('potassio', 'Potássio', 'mmol/L', 'Minerais', ['potassio', 'potássio', 'k'], [3.5, 5.1],
      'Essencial para o coração e os músculos funcionarem.', 'Ajuda o músculo a contrair e relaxar; falta dá cãibra.',
      { why: 'Causa cãibras e fraqueza.', how: 'Mostre ao médico.' }, { why: 'Pode afetar o coração.', how: 'Mostre ao médico com urgência se estiver bem acima.' },
      { fxLow: 'potassio', food: { low: 'Banana, batata, feijão, abacate e água de coco.' } }),
    R('magnesio', 'Magnésio', 'mg/dL', 'Minerais', ['magnesio', 'magnésio'], [1.6, 2.6],
      'Ajuda músculos e nervos e evita cãibras.', 'É o "relaxante natural" do músculo.',
      { why: 'Pode causar cãibras e cansaço.', how: 'Mostre ao médico.' }, { why: 'Geralmente por suplemento ou função renal.', how: 'Mostre ao médico.' },
      { fxLow: 'magnesio', food: { low: 'Castanhas, amendoim, sementes, feijão, folhas verdes e banana.' } }),
    R('zinco', 'Zinco', 'µg/dL', 'Minerais', ['zinco'], [70, 120],
      'Ajuda a imunidade, a cicatrização e os hormônios.', 'É uma peça pequena, mas necessária para fabricar testosterona e defesas.',
      { why: 'Zinco baixo pode reduzir imunidade e hormônios.', how: 'Mostre ao médico.' }, { why: 'Geralmente por suplemento.', how: 'Revise suplementos.' },
      { food: { low: 'Carne vermelha, ovos, frango, castanhas e sementes de abóbora.' } }),
    R('calcio', 'Cálcio', 'mg/dL', 'Minerais', ['calcio', 'cálcio', 'calcio total'], [8.5, 10.5],
      'Forma os ossos e ajuda músculos, nervos e coração.', 'É o "tijolo" dos ossos e o "gatilho" da contração muscular.',
      { why: 'Cálcio um pouco baixo costuma andar junto com vitamina D baixa ou limítrofe.', how: 'O médico pode pedir PTH e cálcio iônico. Sol moderado ajuda a vitamina D.' }, { why: 'Pode ter relação com excesso de vitamina D.', how: 'Mostre ao médico.' },
      { food: { low: 'Leite, iogurte, queijo, folhas verde-escuras (couve, brócolis) e sardinha com espinha.' } }),

    /* ---------- Ferro e vitaminas ---------- */
    { id: 'ferritina', better: 'up', refHighFromLab: true, n: 'Ferritina', unit: 'ng/mL', grp: 'Ferro e vitaminas', al: ['ferritina', 'ferritin'], normM: '30 a 300', normF: '30 a 200',
      what: '"Estoque" de ferro do corpo. Também sobe com álcool, treino intenso, inflamação e gordura no fígado.', ex: 'É a "despensa" de ferro: vazia dá cansaço; cheia demais precisa de investigação.',
      food: { low: 'Carne vermelha magra, fígado, feijão e lentilha com laranja ou acerola na mesma refeição; café e chá só 1 h depois.', high: 'Não use suplemento nem polivitamínico com ferro e pegue leve no álcool; evite vitamina C em cápsula junto das refeições.' },
      src: 'Diretriz ASH (2026): ferritina ≤ 30 ng/mL indica deficiência de ferro em adultos; até 50 em situações de risco. Limite alto: o do seu laudo (ou o usual por sexo).',
      bandsM: [
        { max: 30.01, s: 'bad', l: 'Estoque de ferro baixo', fx: 'ferro', why: 'Até 30 ng/mL indica deficiência de ferro, mesmo sem anemia: cansaço e queda de rendimento.', how: 'Procure o médico para investigar a causa. Não tome ferro por conta própria: o excesso é tóxico.' },
        { max: 50.01, s: 'att', l: 'Estoque limítrofe', fx: 'ferro', why: 'Entre 30 e 50 o estoque está no limite.', how: 'Reforce fontes de ferro com vitamina C e comente com o médico se sentir cansaço.' },
        { max: 300.01, s: 'ok', l: 'Adequado', why: 'Estoque de ferro adequado.', how: 'Mantenha a alimentação variada.' },
        { max: Infinity, s: 'att', l: 'Acima da referência', why: 'Ferritina alta pode vir de inflamação, álcool, treino intenso, gordura no fígado ou acúmulo de ferro. Com ferro sérico e saturação normais e PCR baixa, costuma ser menos preocupante, mas é o ponto para o médico avaliar.', how: 'Não use suplemento de ferro; reduza o álcool. O médico pode pedir para repetir ou uma ultrassonografia do abdome.' }
      ],
      bandsF: [
        { max: 30.01, s: 'bad', l: 'Estoque de ferro baixo', fx: 'ferro', why: 'Até 30 ng/mL indica deficiência de ferro, mesmo sem anemia.', how: 'Procure o médico. Não tome ferro por conta própria.' },
        { max: 50.01, s: 'att', l: 'Estoque limítrofe', fx: 'ferro', why: 'Com menstruação intensa ou gestação, a diretriz considera deficiência até 50 ng/mL.', how: 'Reforce fontes de ferro com vitamina C e converse com o médico.' },
        { max: 200.01, s: 'ok', l: 'Adequado', why: 'Estoque de ferro adequado.', how: 'Mantenha a alimentação variada.' },
        { max: Infinity, s: 'att', l: 'Acima da referência', why: 'Pode vir de inflamação ou acúmulo de ferro.', how: 'Não use suplemento de ferro e mostre ao médico.' }
      ] },
    R('ferro', 'Ferro sérico', 'µg/dL', 'Ferro e vitaminas', ['ferro', 'ferro serico', 'ferro sérico'], [65, 175],
      'Ferro que está circulando no sangue agora.', 'É o ferro "na rua", indo trabalhar; a ferritina é o que está guardado.',
      { why: 'Varia muito no dia; olhe junto com a ferritina.', how: 'Siga a orientação da ferritina.' }, { why: 'Pode subir após refeições ou suplemento.', how: 'Não use ferro por conta própria.' },
      { food: { low: 'Carne vermelha magra e feijão com fruta cítrica.' } }),
    R('satTransf', 'Saturação da transferrina', '%', 'Ferro e vitaminas', ['saturacao de transferrina', 'saturação de transferrina', 'saturacao da transferrina', 'ist', 'indice de saturacao'], [20, 50],
      'Quanto do "caminhão" que transporta o ferro está ocupado.', 'Se o caminhão anda vazio, falta ferro; se anda lotado, sobra.',
      { why: 'Abaixo de 20% sugere pouco ferro disponível.', how: 'Avalie com a ferritina e o médico.' }, { why: 'Acima de 50% pode indicar acúmulo de ferro.', how: 'Não use ferro e mostre ao médico.' }),
    R('cfft', 'Capacidade de fixação do ferro', 'µg/dL', 'Ferro e vitaminas', ['capacidade total de fixacao do ferro', 'ctlf', 'tibc', 'capacidade de fixacao do ferro'], [250, 450],
      'Quanto ferro o sangue consegue transportar.', 'É o tamanho total da "frota de caminhões" de ferro.',
      { why: 'Baixa pode acompanhar ferritina alta ou inflamação.', how: 'Mostre ao médico.' }, { why: 'Alta costuma acompanhar falta de ferro.', how: 'Veja a ferritina.' }),
    { id: 'vitd', better: 'up', habit: true, n: 'Vitamina D', unit: 'ng/mL', grp: 'Ferro e vitaminas', al: ['25-hidroxivitamina d', '25(oh)d', 'vitamina d', '25 oh vitamina d', 'calcidiol'], norm: 'Acima de 20 · ideal 30 a 60',
      what: 'Cuida dos ossos, da imunidade e dos músculos.', ex: 'É a "chave" que deixa o cálcio da comida entrar no osso.',
      food: { low: 'Sol de 15 a 20 minutos nos braços e pernas no meio da manhã; ovos e peixes gordos (sardinha, salmão) ajudam um pouco. A comida sozinha raramente corrige: pergunte ao médico se vale suplementar.' },
      src: 'SBPC/ML e SBEM: deficiência < 20; normal 20–60 para a população geral; 30–60 ideal para grupos de risco; risco de intoxicação > 100 ng/mL.',
      bands: [
        { max: 20, s: 'bad', l: 'Deficiência', supp: 'vitd', why: 'Abaixo de 20 ng/mL é deficiência: afeta ossos, músculos e imunidade.', how: 'Converse com o médico sobre reposição — a dose depende do seu valor e é ele quem define. Refaça o exame em 2–3 meses.' },
        { max: 30, s: 'att', l: 'Normal, abaixo do ideal', why: 'Entre 20 e 30 é normal para a população geral, mas abaixo da faixa ideal de 30 a 60 indicada para grupos de risco.', how: 'Tome sol com moderação e pergunte ao médico se vale suplementar.' },
        { max: 60, s: 'ok', l: 'Ótimo', why: 'Dentro da faixa ideal (30–60).', how: 'Mantenha. Se usa suplemento, siga a dose prescrita.' },
        { max: 100, s: 'att', l: 'Acima do necessário', why: 'Acima de 60 não traz benefício extra comprovado.', how: 'Se usa vitamina D, mostre ao médico para ajustar a dose.' },
        { max: Infinity, s: 'bad', l: 'Risco de intoxicação', why: 'Acima de 100 ng/mL há risco de intoxicação (excesso de cálcio no sangue).', how: 'Suspenda suplementos de vitamina D e procure o médico.' }
      ] },
    R('vita', 'Vitamina A', 'mg/L', 'Ferro e vitaminas', ['vitamina a', 'retinol'], [0.3, 0.7],
      'Cuida da visão, da pele e da imunidade.', 'É a vitamina que ajuda os olhos a se adaptarem ao escuro.',
      { why: 'Vitamina A baixa pode afetar visão noturna e imunidade.', how: 'Mostre ao médico.' }, { why: 'Excesso costuma vir de suplemento e pode fazer mal ao fígado.', how: 'Revise suplementos com o médico.' },
      { food: { low: 'Cenoura, abóbora, manga, mamão, folhas verde-escuras e ovos.', high: 'Evite suplementos com vitamina A sem orientação.' } }),
    R('vitc', 'Vitamina C', 'mg/L', 'Ferro e vitaminas', ['vitamina c', 'acido ascorbico', 'ácido ascórbico'], [4.6, 15],
      'Antioxidante que ajuda a imunidade, a cicatrização e a absorver o ferro dos vegetais.', 'É a "ajudante" que faz o ferro do feijão entrar no corpo.',
      { why: 'Vitamina C baixa reduz defesas e cicatrização.', how: 'Inclua fruta cítrica todos os dias.' }, { why: 'Geralmente por suplemento.', how: 'Não precisa suplementar.' },
      { food: { low: 'Acerola, laranja, goiaba, caju, kiwi e pimentão.' } }),
    R('b12', 'Vitamina B12', 'pg/mL', 'Ferro e vitaminas', ['vitamina b12', 'b12', 'cobalamina', 'cianocobalamina'], [187, 883],
      'Cuida dos nervos e da formação do sangue.', 'Sem ela, o corpo não consegue "montar" hemácias direito.',
      { why: 'B12 baixa pode causar cansaço, formigamento e anemia.', how: 'Converse com o médico sobre reposição.' }, { why: 'Costuma vir de suplemento e raramente é problema.', how: 'Se já toma suplemento, não precisa aumentar.' },
      { fxLow: 'b12', food: { low: 'Carnes, ovos, peixes, leite e iogurte todos os dias.' } }),
    R('folato', 'Ácido fólico', 'ng/mL', 'Ferro e vitaminas', ['acido folico', 'ácido fólico', 'folato'], [3, 20],
      'Ajuda a formar o sangue e as células novas.', 'É matéria-prima para fabricar células todo dia.',
      { why: 'Folato baixo pode causar anemia e cansaço.', how: 'Converse com o médico.' }, { why: 'Geralmente por suplemento.', how: 'Revise suplementos.' },
      { fxLow: 'folato', food: { low: 'Feijão, lentilha, folhas verde-escuras, brócolis e laranja.' } }),

    /* ---------- Tireoide ---------- */
    R('tsh', 'TSH', 'μUI/mL', 'Tireoide', ['tsh', 'tireotrofina', 'hormonio tireoestimulante'], [0.35, 4.94],
      '"Ordem" que o cérebro manda para a tireoide trabalhar.', 'Se o cérebro "grita" (TSH alto), é porque a tireoide está preguiçosa.',
      { why: 'Pode indicar tireoide acelerada.', how: 'Mostre ao médico com o T4 livre.' }, { why: 'Pode indicar tireoide lenta, que dificulta perder gordura e dá cansaço.', how: 'Mostre ao médico com o T4 livre.' }),
    R('t4l', 'T4 livre', 'ng/dL', 'Tireoide', ['t4 livre', 't4l', 'tiroxina livre'], [0.7, 1.48],
      'Hormônio produzido pela tireoide.', 'É o "combustível" que acelera o metabolismo.',
      { why: 'Pode indicar tireoide lenta.', how: 'Mostre ao médico com o TSH.' }, { why: 'Pode indicar tireoide acelerada.', how: 'Mostre ao médico com o TSH.' }),

    /* ---------- Hormônios ---------- */
    R('testo', 'Testosterona total', 'ng/dL', 'Hormônios', ['testosterona', 'testosterona total'], [264, 916],
      'Hormônio masculino: músculo, libido, energia e humor.', 'É o "adubo" do músculo e da disposição.',
      { why: 'Baixa pode reduzir energia, libido e ganho de massa. Sono ruim, pouca gordura na dieta e déficit calórico grande derrubam o valor.', how: 'Durma 7–9 h, evite déficit agressivo e mostre ao médico (coleta de manhã). Não use hormônios sem prescrição.' },
      { why: 'Um pouco acima costuma ser por SHBG alta (mais "táxis" carregando o hormônio), com a testosterona livre normal. Bem acima pode indicar uso de hormônios.', how: 'Olhe a testosterona livre e mostre ao médico.' },
      { refF: [8, 60], food: { low: 'Não corte gordura demais (ovos, azeite, castanhas) e coma o suficiente.' } }),
    R('testo_livre', 'Testosterona livre', 'ng/dL', 'Hormônios', ['testosterona livre'], [3.4, 24.6],
      'Parte da testosterona que realmente age no corpo.', 'Dos passageiros, é quem desce do táxi e vai trabalhar.',
      { why: 'Pouca testosterona agindo.', how: 'Durma bem, coma o suficiente e mostre ao médico.' }, { why: 'Acima da referência.', how: 'Mostre ao médico.' }),
    R('shbg', 'SHBG', 'nmol/L', 'Hormônios', ['shbg', 'globulina ligadora de hormonios sexuais'], [18.3, 54.1],
      'Proteína que "carrega" a testosterona no sangue.', 'Pense em táxis: mais táxis deixam a testosterona total alta, mas a livre (a que age) pode estar normal.',
      { why: 'SHBG baixa costuma acompanhar resistência à insulina.', how: 'Mostre ao médico.' }, { why: 'Sobe com treino intenso, pouca gordura corporal, dieta restritiva e alguns fatores da tireoide e do fígado.', how: 'Mostre ao médico junto com a testosterona livre.' }),
    R('lh', 'LH', 'mUI/mL', 'Hormônios', ['lh', 'hormonio luteinizante'], [0.57, 12.07],
      'Ordem do cérebro para os testículos produzirem testosterona.', 'É o "chefe" mandando a fábrica trabalhar.', { why: 'Fora da referência.', how: 'Mostre ao médico.' }, { why: 'Fora da referência.', how: 'Mostre ao médico.' }),
    R('fsh', 'FSH', 'mUI/mL', 'Hormônios', ['fsh', 'hormonio foliculo estimulante'], [0.95, 11.95],
      'Ordem do cérebro para os testículos produzirem espermatozoides.', 'Outro "chefe" da fábrica, este cuida da fertilidade.', { why: 'Fora da referência.', how: 'Mostre ao médico.' }, { why: 'Fora da referência.', how: 'Mostre ao médico.' }),
    R('estradiol', 'Estradiol', 'pg/mL', 'Hormônios', ['estradiol', 'e2'], [11, 44],
      'Estrogênio. O homem precisa de um pouco, para ossos e libido.', 'Em equilíbrio protege o osso; em excesso pode reter líquido.', { why: 'Fora da referência.', how: 'Mostre ao médico.' }, { why: 'Pode subir com excesso de gordura corporal ou uso de hormônios.', how: 'Mostre ao médico.' }),
    R('prolactina', 'Prolactina', 'ng/mL', 'Hormônios', ['prolactina'], [3.46, 19.4],
      'Hormônio do cérebro. Muito alta pode baixar a libido.', 'Sobe com estresse, sono ruim, exercício e até relação sexual no dia anterior.',
      LOWOK, { why: 'Um pouco acima costuma ser estresse, sono ruim, exercício ou alguns remédios.', how: 'Normalmente o médico só pede para repetir (em repouso, de manhã).' }),
    R('cortisol', 'Cortisol', 'µg/dL', 'Hormônios', ['cortisol'], [3.7, 19.4],
      'Hormônio do estresse e da energia.', 'É o "despertador" do corpo: alto de manhã, baixo à noite.', { why: 'Fora da referência.', how: 'Mostre ao médico.' }, { why: 'Sobe com estresse, sono ruim e treino exaustivo.', how: 'Durma melhor e mostre ao médico.' }),

    /* ---------- Próstata e marcadores ---------- */
    R('psa', 'PSA total', 'ng/mL', 'Próstata e marcadores', ['psa', 'psa total', 'antigeno prostatico especifico'], [0, 4],
      'Avalia a próstata. Sobe com inflamação, aumento ou tumor.', 'É um "alarme" da próstata; baixo é bom sinal.', LOWOK, { why: 'Acima da referência.', how: 'Mostre ao médico (bicicleta e relação sexual nos dias anteriores podem elevar).' }),
    R('psa_livre', 'PSA livre', 'ng/mL', 'Próstata e marcadores', ['psa livre'], [0, 2.5],
      'Parte "solta" do PSA. Ajuda a interpretar o total quando ele está alto.', 'Complementa o PSA total.', LOWOK, { why: 'Interpretar junto com o PSA total.', how: 'Mostre ao médico.' }),
    R('afp', 'Alfafetoproteína', 'ng/mL', 'Próstata e marcadores', ['alfafetoproteina', 'alfafetoproteína', 'afp'], [0, 8],
      'Marcador ligado principalmente ao fígado.', 'É um "alarme" do fígado.', LOWOK, { why: 'Acima da referência.', how: 'Mostre ao médico.' }),

    /* ---------- Infecções e vacinas (resultado reagente / não reagente) ---------- */
    { id: 'hiv', kind: 'qual', n: 'HIV 1 e 2', unit: '', grp: 'Infecções e vacinas', al: ['hiv', 'anti-hiv', 'hiv 1 e 2'], what: 'Teste para o vírus HIV.', ex: 'Resultado negativo = não há infecção detectada.',
      opts: { nr: { s: 'ok', l: 'Não reagente (negativo)', why: 'Negativo para HIV.', how: 'Mantenha a prevenção.' }, r: { s: 'bad', l: 'Reagente', why: 'Resultado reagente precisa de confirmação.', how: 'Procure o médico; existe tratamento eficaz.' } } },
    { id: 'sifilis', kind: 'qual', n: 'Sífilis', unit: '', grp: 'Infecções e vacinas', al: ['sifilis', 'sífilis', 'vdrl', 'treponema'], what: 'Teste para sífilis.', ex: 'Negativo = sem sinal da infecção.',
      opts: { nr: { s: 'ok', l: 'Não reagente (negativo)', why: 'Negativo para sífilis.', how: 'Mantenha a prevenção.' }, r: { s: 'bad', l: 'Reagente', why: 'Precisa de avaliação.', how: 'Procure o médico; tem tratamento.' } } },
    { id: 'hcv', kind: 'qual', n: 'Hepatite C (anti-HCV)', unit: '', grp: 'Infecções e vacinas', al: ['anti-hcv', 'hepatite c', 'hcv'], what: 'Teste para hepatite C.', ex: 'Negativo = sem sinal de contato com o vírus.',
      opts: { nr: { s: 'ok', l: 'Não reagente (negativo)', why: 'Negativo para hepatite C.', how: 'Nada a fazer.' }, r: { s: 'bad', l: 'Reagente', why: 'Precisa de confirmação.', how: 'Procure o médico; tem cura.' } } },
    { id: 'hbsag', kind: 'qual', n: 'Hepatite B (HBsAg)', unit: '', grp: 'Infecções e vacinas', al: ['hbsag', 'hepatite b hbsag', 'antigeno de superficie'], what: 'Mostra se você tem hepatite B agora.', ex: 'Negativo = não tem o vírus.',
      opts: { nr: { s: 'ok', l: 'Não reagente (negativo)', why: 'Você não tem hepatite B.', how: 'Nada a fazer.' }, r: { s: 'bad', l: 'Reagente', why: 'Indica infecção por hepatite B.', how: 'Procure o médico.' } } },
    { id: 'anti_hbs', better: 'up', n: 'Hepatite B (anti-HBs)', unit: 'mUI/mL', grp: 'Infecções e vacinas', al: ['anti-hbs', 'anti hbs', 'anticorpo anti-hbs'], norm: '10 ou mais = protegido',
      what: 'Mostra se você está protegido contra hepatite B (vacina).', ex: 'É o "escudo" que a vacina deixou.',
      src: 'Anti-HBs ≥ 10 mUI/mL indica proteção (CDC).',
      bands: [
        { max: 10, s: 'att', l: 'Sem proteção', why: 'Abaixo de 10 o escudo da vacina não está garantido.', how: 'Pergunte ao médico sobre vacinar ou reforçar (3 doses, gratuitas no SUS).' },
        { max: Infinity, s: 'ok', l: 'Protegido', why: 'Você está protegido contra hepatite B.', how: 'Nada a fazer.' }
      ] },
    { id: 'hav_igm', kind: 'qual', n: 'Hepatite A IgM', unit: '', grp: 'Infecções e vacinas', al: ['hepatite a igm', 'anti-hav igm', 'hav igm'], what: 'Mostra se você está com hepatite A agora.', ex: 'Negativo = não está com a infecção.',
      opts: { nr: { s: 'ok', l: 'Não reagente (negativo)', why: 'Você não está com hepatite A agora.', how: 'Nada a fazer.' }, r: { s: 'bad', l: 'Reagente', why: 'Indica hepatite A recente.', how: 'Procure o médico.' } } },
    { id: 'hav_igg', kind: 'qual', n: 'Hepatite A IgG', unit: '', grp: 'Infecções e vacinas', al: ['hepatite a igg', 'anti-hav igg', 'hav igg'], what: 'Mostra se você já tem proteção contra hepatite A (vacina ou infecção antiga).', ex: 'Reagente = protegido; não reagente = sem proteção.',
      opts: { nr: { s: 'att', l: 'Sem proteção', why: 'Você não tem proteção contra hepatite A, que pega por água e comida contaminadas.', how: 'Pergunte ao médico sobre a vacina (em adulto, 2 doses em clínica de vacinação).' }, r: { s: 'ok', l: 'Protegido', why: 'Você tem proteção contra hepatite A.', how: 'Nada a fazer.' } } },

    /* ---------- Urina ---------- */
    { id: 'urocultura', kind: 'qual', n: 'Urocultura', unit: '', grp: 'Urina', al: ['urocultura', 'cultura de urina'], what: 'Procura bactérias na urina (infecção urinária).', ex: 'Negativo = nenhuma bactéria cresceu na amostra.',
      opts: { nr: { s: 'ok', l: 'Negativo', why: 'Sem infecção urinária.', how: 'Mantenha a hidratação.' }, r: { s: 'att', l: 'Positivo', why: 'Cresceu bactéria na urina.', how: 'Mostre ao médico.' } } },

    { id: 'urina', kind: 'qual', n: 'Urina (EAS)', unit: '', grp: 'Urina', al: ['eas', 'urina tipo 1', 'urina rotina', 'sumario de urina', 'exame de urina'], what: 'Mostra se rins e vias urinárias estão bem: proteína, açúcar, sangue e infecção.', ex: 'Urina sem proteína também ajuda a mostrar que uma creatinina um pouco alta não é problema no rim.',
      opts: { nr: { s: 'ok', l: 'Normal', why: 'Sem proteína, açúcar, sangue ou sinal de infecção.', how: 'Mantenha a hidratação.' }, r: { s: 'att', l: 'Com alteração', why: 'Algum item veio alterado.', how: 'Mostre ao médico.' } } }
  ];
  /* Ajustes automáticos da dieta conforme os exames (Central Saúde). prefer: troca o alimento do cardápio;
     extra: inclui um alimento fixo na refeição (as quantidades dos demais são recalculadas para manter as metas). */
  D.HEALTH_FX = {
    ferro: { n: 'Mais ferro e vitamina C', why: 'Ferritina ou hemoglobina abaixo do ideal', prefer: { frango: 'patinho', merluza: 'patinho', carne_moida: 'patinho' }, extra: { almoco: [['laranja', 130]], jantar: [['feijao', 80], ['laranja', 130]] }, tip: 'Carne vermelha magra e feijão com laranja na mesma refeição (a vitamina C aumenta a absorção do ferro). Café e chá só 1 h depois.' },
    integral: { n: 'Carboidratos integrais e mais fibra', why: 'Glicose ou triglicerídeos acima do ideal', prefer: { arroz: 'arroz_int', pao_frances: 'pao_integral', mel: 'aveia', manga: 'maca' }, extra: { almoco: [['brocolis', 80]] }, tip: 'Arroz e pão integrais, verduras no almoço e fruta inteira no lugar de doce.' },
    gord: { n: 'Menos gordura saturada, mais fibra', why: 'Colesterol (LDL/total) acima ou HDL baixo', prefer: { carne_moida: 'patinho', leite: 'leite_desn', mussarela: 'queijo_minas', arroz: 'arroz_int' }, extra: { cafe: [['aveia', 30]] }, tip: 'Aveia no café, carnes magras, azeite no lugar de manteiga e nada de frituras/embutidos.' },
    b12: { n: 'Fontes de vitamina B12', why: 'Vitamina B12 baixa', prefer: { frango: 'patinho' }, extra: { ceia: [['iogurte', 170]] }, tip: 'Carnes, ovos, peixes e laticínios todos os dias.' },
    folato: { n: 'Fontes de folato', why: 'Ácido fólico baixo', prefer: {}, extra: { almoco: [['lentilha', 80]], jantar: [['brocolis', 80]] }, tip: 'Feijão, lentilha, folhas verde-escuras e laranja.' },
    magnesio: { n: 'Fontes de magnésio', why: 'Magnésio baixo', prefer: {}, extra: { lanche2: [['amendoim', 20]] }, tip: 'Castanhas, amendoim, feijão e folhas verdes.' },
    potassio: { n: 'Fontes de potássio', why: 'Potássio baixo', prefer: { maca: 'banana' }, extra: { jantar: [['feijao', 80]] }, tip: 'Banana, batata, feijão e abacate.' }
  };
  D.LAB = {}; D.LABS.forEach(l => { D.LAB[l.id] = l; });
  D.LAB_MED = MED;

  root.PVD = D;
  if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
