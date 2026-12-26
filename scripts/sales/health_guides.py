"""Domestic health guides (Portugal), restored at the addresses that ranked until 6 Nov 2026.

Rewritten from scratch: only terms confirmed by Hugo. Premium ranges are the
indicative ones already published in /en/blog/health-insurance-expats-portugal/.
Each item is a group of its own: {language: page}.
"""
KIND='health'
# Remove unreviewed once Hugo has read the eight guides.
X=dict(date='2026-12-26',unreviewed=True,area=['PT'],tpl='/en/domestic-health-insurance-portugal/',bar='Get a health quote',covh='At a glance',exh='Which one fits you',
 note='General information. The premium depends on age and plan, and acceptance depends on the insurer. Adler &amp; Rochefort is an intermediary and does not underwrite the risk.',
 cn='Limits, co-payments and waiting periods change with the plan and are set out in your quote.',
 ph='E.g. couple, 41 and 39, two children, living in Cascais')
P=dict(X,tpl='/seguros/saude-domestico-portugal/',bar='Pedir proposta de saúde',covh='Em resumo',exh='Qual serve o seu caso',
 note='Informação geral. O prémio depende da idade e do plano, e a aceitação depende da seguradora. A Adler &amp; Rochefort é mediadora e não assume a cobertura dos riscos.',
 cn='Os capitais, copagamentos e carências variam com o plano e vão indicados na proposta.',
 ph='Ex.: casal, 41 e 39 anos, dois filhos, a viver em Cascais')
U=dict(dom='/en/domestic-health-insurance-portugal/',cmp='/en/blog/allianz-april-medis-health-insurance-portugal-2026/',med='/en/blog/medis-health-insurance-portugal/',
 al='/en/blog/allianz-health-insurance-portugal/',mg='/en/blog/mgen-health-insurance-portugal/',cost='/en/blog/health-insurance-cost-portugal-2026/',
 pre='/en/blog/pre-existing-conditions-health-insurance-portugal/',intl='/en/international-health-insurance/',exp='/en/blog/health-insurance-expats-portugal/')
T=dict(dom='Private health insurance in Portugal: four insurers',cmp='Allianz, Médis, ASISA and MGEN compared',med='Médis health insurance',al='Allianz health insurance',mg='MGEN, with no age limit',
 cost='What health insurance costs in Portugal',pre='Pre-existing conditions',intl='International health insurance',exp='Health insurance for expats: the guide')
rel=lambda *k:[(U[x],T[x]) for x in k]
ADV='<a href="https://rede-prestadores.advancecare.pt/" rel="noopener">AdvanceCare</a>'
MED='<a href="https://www.medis.pt/guia-medis/" rel="noopener">Médis guide</a>'
ALZ='<a href="https://www.allianz.pt/servicos/ajuda/saude/rede-medica-saude.html" rel="noopener">Allianz network page</a>'
NIF='Name, age and nationality of each person','NIF for everyone, children included','Full address in Portugal'
CH=['','Médis','Allianz','ASISA','MGEN']
FOUR=[('Age when you join','Up to 65','Up to 65','Up to 65','No age limit'),('People','One or more','One or more','One or more','Two or more from one household'),
 ('Pre-existing conditions','Excluded','Excluded','Excluded','365-day waiting period'),('Medical questionnaire','Yes','Yes','Yes','No'),
 ('Network','Médis','Allianz','AdvanceCare','AdvanceCare'),('Repatriation','Not included','Not included','Not included','Not included')]
LIM=['Pre-existing conditions','Planned treatment abroad','Repatriation, which visas often require','Costs during the waiting periods']
VISA=('Is it valid for my visa?','If the consulate asks for repatriation, no. Domestic health plans do not include it.')

MEDIS={'en':dict(X,u=U['med'],b='Médis health insurance',
 t='Médis Health Insurance Portugal: Who Can Join and What It Covers',d='Médis health insurance in Portugal explained in English: age limit, pre-existing conditions, €1,000,000 critical illness cover and how to get a quote.',
 kw='medis health insurance portugal, medis portugal, medis insurance, private health insurance portugal',
 e='Domestic health · Portugal',h='Médis health insurance in Portugal',
 s='Médis suits people up to 65 who live in Portugal, have no serious medical history and want high limits. We quote it in English and compare it with the other three insurers.',
 p=[('Critical illness','€1,000,000','in the most complete option'),('New members','up to age 65','one person can join alone')],
 yes=['You live in Portugal, with a NIF and a Portuguese address','You are 65 or under','You want a high limit for a serious diagnosis'],
 no=[f'You are over 65: see <a href="{U["mg"]}">MGEN</a>','You need a condition you already have to be covered','You want planned treatment in other countries'],
 ci='What sets Médis apart is the sum available for a serious illness.',ch=['',''],
 cov=[('Critical illness, cancer included','€1,000,000 in the most complete option, after a 180-day wait'),('Second medical opinion','No limit on the number'),('Pre-existing conditions','Excluded'),('Medical questionnaire','Yes, for each person'),('Repatriation','Not included')],
 ex=[('Family with children, healthy','Often a good fit. We compare the limits with Allianz and ASISA before you choose.',''),('Joining at 63','Possible today, no longer after 65. Leave time for the medical questionnaire.',''),('Diagnosed before joining',f'Médis excludes that condition. MGEN covers it after 365 days, for two or more people. <a href="{U["pre"]}">See the options</a>.','')],
 data=[*NIF,'Passport number of each person','Answers to the medical questionnaire'],lim=LIM,
 faq=[('Which doctors and hospitals can I use?',f'Search by area and speciality in the {MED} before you decide.'),('Do I need a residence permit to join?','No. You need a NIF and an address in Portugal. MGEN is the insurer that asks for residence permits.'),('Does Médis cover cancer?','Yes, within the limits of the plan, if it is diagnosed after the waiting period. A cancer diagnosed earlier is excluded.'),VISA,('Is Médis better than Allianz?','It depends on your age, your history and the hospitals near you. We send both quotes side by side.')],
 rel=rel('dom','cmp','cost','pre','exp'))}

ALLIANZ={'en':dict(X,u=U['al'],b='Allianz health insurance',
 t='Allianz Health Insurance Portugal: Domestic or Allianz Care?',d='Two Allianz products share a name: domestic Allianz health insurance in Portugal and international Allianz Care. See which is yours and what each requires.',
 kw='allianz health insurance portugal, allianz healthcare portugal, allianz portugal health, allianz care portugal',
 e='Domestic health · Portugal',h='Allianz health insurance in Portugal: which Allianz do you need?',
 s='Allianz sells two very different health products here. The domestic plan is for treatment in Portugal. Allianz Care is international and costs far more. We place both.',
 p=[('Domestic plan','up to age 65','treatment in Portugal'),('Allianz Care','international','from €5,241 a year at 64, Europe')],
 yes=['You live in Portugal, with a NIF and a Portuguese address','You are 65 or under','You want to be treated in Portugal'],
 no=[f'You are over 65: see <a href="{U["mg"]}">MGEN</a>','You need a condition you already have to be covered',f'You live between countries: see <a href="/en/international-health-insurance/allianz-care/">Allianz Care</a>'],
 ci='Check this table first. Most mix-ups start with the name.',ch=['','Allianz, domestic','Allianz Care, international'],
 cov=[('Where you are treated','Portugal','Anywhere in the area you choose'),('Who can join','Residents with a NIF and a Portuguese address','People living outside their country of nationality'),('Age when you join','Up to 65','Set by the insurer'),('Pre-existing conditions','Excluded','Assessed case by case'),('Repatriation','Not included','Included in every plan')],
 ex=[('Settled in Portugal','The domestic plan is usually enough, and costs much less.',''),('Life split between two countries','Allianz Care follows you. The premium is far higher.',''),('No Portuguese bank account yet','Allianz Portugal collects from a Portuguese IBAN. Tell us, as there is a way to start before you open the account.','')],
 data=[*NIF,'Portuguese IBAN and phone number, or tell us you do not have them yet','Answers to the medical questionnaire'],lim=LIM,
 faq=[('Which doctors can I use?',f'Search the {ALZ} by area and speciality.'),('Can I join before my residence permit arrives?','Yes, with a NIF and an address in Portugal.'),VISA,('How much does Allianz Care cost?',f'Far more than the domestic plan. One quote for a person aged 64, Europe only, ran from €5,241 to €14,027 a year. <a href="/en/international-health-insurance/allianz-care/">See Allianz Care</a>.'),('Can you compare Allianz with other insurers?','Yes. We quote Médis, Allianz, ASISA and MGEN.')],
 rel=rel('dom','cmp','med','cost','exp'))}

MGEN={'en':dict(X,u=U['mg'],b='MGEN health insurance',
 t='MGEN Portugal: Health Insurance Over 65, No Medical Questions',d='MGEN takes new members over 65 in Portugal with no medical questionnaire and covers pre-existing conditions after 365 days. Two people minimum.',
 kw='mgen portugal, health insurance portugal over 65, health insurance portugal over 70, pre-existing conditions portugal',
 e='Domestic health · Over 65',h='Health insurance over 65 in Portugal: how MGEN works',
 s='MGEN has no age limit and no medical questionnaire. Pre-existing conditions are covered after 365 days. The condition is that at least two people from one household join.',
 p=[('Age when you join','no limit','other domestic insurers stop at 65'),('Pre-existing conditions','after 365 days','no medical questionnaire')],
 yes=['Two or more of you live in the same home in Portugal','You are over 65, or have a medical history','You have a NIF, a residence permit and proof of address'],
 no=['You want to join alone','You need a condition you already have covered from day one','You want planned treatment in other countries'],
 ci='These are the terms that decide whether MGEN works for you.',ch=['',''],
 cov=[('Age when you join','No limit'),('Minimum number of people','Two, from the same household and on the same plan'),('Medical questionnaire','None'),('Pre-existing conditions','Covered after a 365-day waiting period'),('Network','AdvanceCare'),('Repatriation','Not included')],
 ex=[('Couple, 71 and 68','Both join on the same plan, without medical questions.',''),('One of you is under 65, the other is not','You can join MGEN together, even if the younger one could go elsewhere.',''),('Living alone, over 65','No domestic insurer we work with takes you. An international plan is the alternative: it costs far more and is medically underwritten.','')],
 data=[*NIF,'Residence permit of each person','Proof of address and of the shared household'],
 lim=['Pre-existing conditions during the first 365 days','Planned treatment abroad','Repatriation, which visas often require','Costs during the other waiting periods'],
 faq=[('Are my existing conditions really covered?','Yes, after 365 days. Before that, the insurer can question repeated treatment for the same problem.'),('Which doctors can I use?',f'Those in the {ADV} network. Search by area and speciality.'),('Does my American or British insurance shorten the waiting period?','No. Only an earlier Portuguese domestic health policy counts.'),('Can we choose different plans?','No. Everyone in the household is on the same plan.'),VISA],
 rel=rel('dom','cmp','pre','cost','intl'))}

COST={'en':dict(X,u=U['cost'],b='Health insurance cost',
 t='Health Insurance Cost in Portugal by Age: Domestic Plans',d='What private health insurance costs in Portugal by age, why international plans cost far more, and what changes the premium. Indicative ranges.',
 kw='health insurance cost portugal, cost of private health insurance in portugal, expat health insurance cost portugal',
 e='Domestic health · Cost',h='How much does health insurance cost in Portugal?',
 s='A domestic plan usually costs an adult between €50 and €250 a month, depending on age and cover. An international plan costs far more. Start by knowing which one you need.',
 p=[('Adult, 30 to 40','€50 to €120 a month','domestic, comprehensive'),('Adult, 50 to 60','€100 to €250 a month','domestic, comprehensive')],
 yes=['You live in Portugal, with a NIF and a Portuguese address','You want to be treated in Portugal','You want to compare limits as well as price'],
 no=['You want the cheapest policy, whatever it covers',f'You need treatment in several countries: see <a href="{U["intl"]}">international cover</a>'],
 ci='Indicative ranges for domestic plans. Your quote depends on age, plan and insurer.',ch=['',''],covh='Indicative prices by age',
 cov=[('Child, 0 to 18','€25 to €60 a month'),('Adult, 30 to 40','€50 to €120 a month'),('Adult, 50 to 60','€100 to €250 a month'),('Couple with two children','€150 to €400 a month'),('International plan, for comparison','€5,241 to €14,027 a year for one person aged 64, Europe')],
 cn='Over 65, only MGEN takes new members, two at a time. Ask us for a quote with your ages.',exh='What changes the premium',
 ex=[('Age','The biggest factor. The premium rises as you move up the age bands.',''),('Limits','A plan with a low hospital limit is cheaper until you need surgery.',''),('Co-payments','You pay a part of each appointment. The lower that part, the higher the premium.','')],
 data=[*NIF,'What matters most: hospital, appointments, dental or maternity'],lim=LIM,
 faq=[('Why is international insurance so much more expensive?','It pays for treatment in many countries, with much higher limits. If you live and are treated in Portugal, you may not need it.'),('Do you charge for the comparison?','No. The insurer pays us.'),('Is the cheapest plan a good idea?','Look at the hospital limit first. That is where a low premium usually shows.'),('How long does a quote take?','Up to 7 working days, because each request is assessed individually.')],
 rel=rel('dom','cmp','med','al','mg'))}

COMPARE={'en':dict(X,u=U['cmp'],b='Allianz, Médis, ASISA, MGEN',
 t='Allianz vs Médis vs ASISA vs MGEN: Health Insurance Portugal',d='Four domestic health insurers in Portugal side by side: age limits, pre-existing conditions, networks and who each one suits. APRIL explained.',
 kw='best health insurance portugal, allianz vs medis, april health insurance portugal, asisa portugal, mgen portugal',
 e='Domestic health · Comparison',h='Allianz, Médis, ASISA or MGEN: which health insurer in Portugal?',
 s='Start with who will accept you, then compare limits and networks. This table does the first part in a minute.',
 p=[('Up to age 65','4 insurers','one person can join three of them'),('Over 65','MGEN','for two or more people')],
 yes=['You live in Portugal, with a NIF and a Portuguese address','You want to be treated in Portugal','You want a written comparison in English'],
 no=[f'You want treatment in several countries: see <a href="{U["intl"]}">international cover</a>','You are over 65 and applying alone'],
 ci='The same questions, answered for the four insurers.',ch=CH,cov=FOUR,
 ex=[('Médis','For people up to 65 who want a high limit: €1,000,000 for critical illness in the most complete option.',''),('Allianz or ASISA','For people up to 65 who can join alone. The network near your home often decides.',''),('MGEN','For couples and families with someone over 65 or with a medical history.','')],
 data=[*NIF,'Passport numbers, for Médis and ASISA','Residence permits and proof of address, for MGEN'],lim=['Pre-existing conditions, except with MGEN after 365 days',*LIM[1:]],
 faq=[('What about APRIL?','In Portugal we place APRIL only for international health insurance, which is a different product and costs more. <a href="/en/international-health-insurance/april-international/">See APRIL International</a>.'),('Which network is the largest near me?',f'Check your area: {MED}, {ALZ} and, for ASISA and MGEN, {ADV}.'),('Which one accepts pre-existing conditions?','Only MGEN, after 365 days. The other three exclude them.'),VISA],
 rel=rel('dom','med','al','mg','cost')),
'pt':dict(P,u='/blog/allianz-april-medis-seguro-saude-portugal-2026/',b='Allianz, Médis, ASISA e MGEN',
 t='Allianz, Médis, ASISA ou MGEN: comparar seguros de saúde',d='Quatro seguros de saúde em Portugal lado a lado: idade máxima, doenças pré-existentes, rede de médicos e para quem serve cada um.',
 kw='melhor seguro de saúde Portugal, Allianz ou Médis, ASISA Portugal, MGEN Portugal, comparar seguros de saúde',
 e='Saúde doméstica · Comparação',h='Allianz, Médis, ASISA ou MGEN: que seguro de saúde escolher?',
 s='Comece por saber quem o aceita. Só depois vale a pena comparar capitais e redes. Esta tabela trata da primeira parte num minuto.',
 p=[('Até aos 65 anos','4 seguradoras','três aceitam uma pessoa sozinha'),('Depois dos 65 anos','MGEN','para 2 ou mais pessoas do agregado')],
 yes=['Vive em Portugal e tem NIF e morada portuguesa','Quer ser tratado em Portugal','Quer uma comparação por escrito'],
 no=['Quer tratamento em vários países: veja o <a href="/seguros/saude-internacional/">seguro internacional</a>','Tem mais de 65 anos e contrata sozinho'],
 ci='As mesmas perguntas, respondidas para as quatro seguradoras.',ch=CH,
 cov=[('Idade na adesão','Até aos 65 anos','Até aos 65 anos','Até aos 65 anos','Sem limite'),('Pessoas','Uma ou mais','Uma ou mais','Uma ou mais','Duas ou mais do mesmo agregado'),('Doenças pré-existentes','Excluídas','Excluídas','Excluídas','Carência de 365 dias'),('Questionário médico','Sim','Sim','Sim','Não'),('Rede','Médis','Allianz','AdvanceCare','AdvanceCare'),('Repatriamento','Não incluído','Não incluído','Não incluído','Não incluído')],
 ex=[('Médis','Para quem tem até 65 anos e quer capitais altos: €1,000,000 em doenças graves na opção mais completa.',''),('Allianz ou ASISA','Para quem tem até 65 anos e pode aderir sozinho. A rede perto de casa costuma decidir.',''),('MGEN','Para casais e famílias com alguém acima dos 65 anos ou com historial clínico.','')],
 data=['Nome, idade e nacionalidade de cada pessoa','NIF de todos, incluindo crianças','Morada completa em Portugal','Números de passaporte, para Médis e ASISA','Títulos de residência e comprovativo de morada, para a MGEN'],
 lim=['Doenças pré-existentes, exceto na MGEN após 365 dias','Tratamentos programados no estrangeiro','Repatriamento, muitas vezes exigido nos vistos','Despesas dentro dos períodos de carência'],
 faq=[('E a APRIL?','Em Portugal, colocamos a APRIL apenas em seguro de saúde internacional, que é outro produto e custa mais. <a href="/seguros/saude-internacional/april-international/">Ver APRIL International</a>.'),('Que rede tem mais médicos perto de mim?','Pesquise a sua zona no <a href="https://www.medis.pt/guia-medis/" rel="noopener">guia Médis</a>, na <a href="https://www.allianz.pt/servicos/ajuda/saude/rede-medica-saude.html" rel="noopener">rede Allianz</a> e, para a ASISA e a MGEN, na <a href="https://rede-prestadores.advancecare.pt/" rel="noopener">rede AdvanceCare</a>.'),('Qual aceita doenças pré-existentes?','Só a MGEN, após 365 dias. As outras três excluem-nas.'),('Serve para o pedido de visto?','Se o consulado exigir repatriamento, não chega, porque os seguros domésticos não o incluem.')],
 rel=[('/seguros/saude-domestico-portugal/','Seguro de saúde em Portugal'),('/blog/seguro-saude-expatriados-portugal/','Seguro de saúde para quem se muda para Portugal'),('/blog/seguro-saude-doencas-preexistentes-portugal/','Doenças pré-existentes'),('/seguros/saude/cobertura-cancro/','Cancro e seguro de saúde')])}

PRE={'en':dict(X,u=U['pre'],b='Pre-existing conditions',
 t='Pre-Existing Conditions: Health Insurance in Portugal',d='Who covers pre-existing conditions in Portugal: MGEN after 365 days, or an international plan after medical underwriting. What to declare and when.',
 kw='pre-existing conditions health insurance portugal, health insurance portugal pre-existing, mgen 365 days',
 e='Domestic health · Medical history',h='Health insurance in Portugal with a pre-existing condition',
 s='Médis, Allianz and ASISA exclude conditions you already have. MGEN covers them after 365 days. The other way is an international plan, at a far higher price.',
 p=[('MGEN','after 365 days','two people minimum'),('International plan','case by case','far higher premium')],
 yes=['You have a condition diagnosed before joining','Two or more of you live in the same home, for MGEN','You are ready to declare your full history, for the other insurers'],
 no=['You need the condition covered from day one by a domestic plan','You would rather not declare something: an omission can cost you the claim'],
 ci='There are three routes, and they are very different.',ch=['','Médis, Allianz, ASISA','MGEN','International plan'],
 cov=[('Your condition','Excluded','Covered after 365 days','Covered, excluded or loaded, case by case'),('New conditions','Covered after the waiting periods','Covered after the waiting periods','Covered under the plan terms'),('Medical questionnaire','Yes','No','Yes'),('People','One or more','Two or more from one household','One or more'),('Price','Domestic','Domestic','Far higher')],
 ex=[('Diabetes, joining as a couple','MGEN: the diabetes is covered once the 365 days have passed.',''),('Condition under control, joining alone','A domestic plan protects you for everything new, with that condition excluded.',''),('Treatment you cannot interrupt','Keep your present cover until the new one responds. Ask us before cancelling anything.','')],
 data=[*NIF,'For an international plan: diagnosis dates, treatment and medication, sent directly on the insurer’s questionnaire','For MGEN: residence permits and proof of address'],
 lim=['The condition itself, with Médis, Allianz and ASISA','The first 365 days, with MGEN','Repatriation, on domestic plans'],
 faq=[('What counts as pre-existing?','Any illness or symptom that existed before the policy started, even without a final diagnosis.'),('Does cover from another country count towards the 365 days?','No. Only an earlier Portuguese domestic health policy counts.'),('What if I forget to declare something?','Tell the insurer as soon as you remember. An omission can lead to a refused claim or a cancelled policy.'),('I am over 65 with a medical history. Any options?',f'Yes, if two of you join: <a href="{U["mg"]}">see how MGEN works</a>.')],
 rel=rel('dom','mg','cmp','intl','exp'))}

EXPAT={'pt':dict(P,u='/blog/seguro-saude-expatriados-portugal/',b='Seguro de saúde ao mudar para Portugal',
 t='Seguro de saúde para quem se muda para Portugal',d='Vai viver para Portugal? Saiba quando chega um seguro doméstico, quando precisa de um internacional e o que pedem as seguradoras.',
 kw='seguro de saúde estrangeiros Portugal, seguro saúde expatriados Portugal, seguro de saúde para residentes estrangeiros',
 e='Saúde doméstica · Novos residentes',h='Seguro de saúde para quem se muda para Portugal',
 s='Se vai viver e ser tratado em Portugal, um seguro doméstico costuma bastar e custa muito menos do que um internacional. Precisa de NIF e de morada portuguesa.',
 p=[('Adulto, 30 a 40 anos','€50 a €120 por mês','doméstico, valor indicativo'),('Adulto, 50 a 60 anos','€100 a €250 por mês','doméstico, valor indicativo')],
 yes=['Já tem, ou vai ter, NIF e morada em Portugal','Quer ser tratado em Portugal','Tem até 65 anos, ou mais e adere com outra pessoa do agregado'],
 no=['Precisa de repatriamento para o visto','Divide a vida entre países: veja o <a href="/seguros/saude-internacional/">seguro internacional</a>'],
 ci='A escolha entre doméstico e internacional vem primeiro. O preço é muito diferente.',ch=['','Doméstico','Internacional'],
 cov=[('Onde é tratado','Em Portugal','Em qualquer país da área que escolher'),('Quem pode aderir','Quem tem NIF e morada portuguesa','Quem vive fora do país da sua nacionalidade'),('Idade','Até aos 65 anos; na MGEN, sem limite','Definida por cada seguradora'),('Doenças pré-existentes','Excluídas; na MGEN, após 365 dias','Analisadas caso a caso'),('Prémio','Mais baixo','Muito superior')],
 ex=[('Família a instalar-se em Cascais','Um seguro doméstico, com Médis, Allianz e ASISA comparadas pela rede perto de casa.',''),('Casal reformado, acima dos 65 anos','A MGEN aceita os dois no mesmo plano, sem questionário médico.',''),('Ainda sem título de residência','Médis, Allianz e ASISA permitem aderir antes. A MGEN pede o título.','')],
 data=['Nome, idade e nacionalidade de cada pessoa','NIF de todos, incluindo crianças','Morada completa em Portugal','Números de passaporte, para Médis e ASISA','Títulos de residência e comprovativo de morada, para a MGEN'],
 lim=['Doenças pré-existentes, exceto na MGEN após 365 dias','Tratamentos programados no estrangeiro','Repatriamento, muitas vezes exigido nos vistos','Despesas dentro dos períodos de carência'],
 faq=[('Tenho direito ao SNS. Preciso de seguro?','O SNS serve os residentes legais. O seguro dá-lhe acesso à rede privada, com menos espera.'),('Serve para o visto?','Se o consulado exigir repatriamento, não chega, porque os seguros domésticos não o incluem.'),('O seguro do meu país conta para as carências?','Na MGEN, não: só conta um seguro de saúde doméstico português.'),('Tratam de tudo em inglês?','Sim. Explicamos as condições em português, inglês ou espanhol antes de assinar.')],
 rel=[('/seguros/saude-domestico-portugal/','Seguro de saúde em Portugal'),('/blog/allianz-april-medis-seguro-saude-portugal-2026/','Allianz, Médis, ASISA e MGEN comparadas'),('/seguros/saude-internacional/','Seguro de saúde internacional')])}
GUIDES=[MEDIS,ALLIANZ,MGEN,COST,COMPARE,PRE,EXPAT]
