#!/usr/bin/env python3
"""The site speaks the way people search (owner decision, 26 December 2026).
Nobody looking for cover types HNW, UHNW, private client, luxury or high-value: Search
Console and Google's suggestions show "holiday home insurance Portugal", "house insurance
Spain", "seguro multirriscos habitação", "seguro coche clásico", "Ferrari insurance",
"Sportwagen Versicherung", "vakantiehuis verzekeren". Text, titles, descriptions, image
texts and structured data change; addresses, file names and form values (the CRM reads
them) do not. Runs LAST, after every other page script. Idempotent."""
import glob, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
S = r'(?:\s|&nbsp;)+'; D = r'(?:[- ]|&#8209;)'
R = {
'en': [
 ('High-Value Home Insurance in Madeira', 'Insuring a Home in Madeira: Quintas and Slopes'),
 ('Private client insurance in Portugal: high-value homes, collections and the families who own them', 'Insurance for homes, cars and valuables in Portugal'),
 ('specialist (high-net-worth|private-client)', 'specialist'),
 ('Who it is for:(</strong>)? high-value homes', 'Who it is for:\\1 villas, houses and apartments'),
 ('For private clients and their families', 'For you and your family'),
 ('to give private clients in', 'to give families in'),
 ('No private client is ever', 'No client is ever'),
 ('International families, private clients and family offices', 'International families and family offices'),
 ('Executives and high-net-worth families', 'Executives and their families'),
 ('Coordinated private client insurance review', 'Coordinated insurance review'),
 ('Private client insurance advisory for', 'Insurance advice for'),
 ('Luxury and collector car insurance', 'Sports and collector car insurance'),
 ('Collector and luxury cars', 'Collector cars, sports cars and supercars'),
 ('Classic (&amp;|&) luxury cars', 'Classic \\1 sports cars'),
 ('What premium travel insurance looks like', 'What good travel insurance looks like'),
 ('Insurance for(<br ?/?>\\s*<em>)high-value estates\\.', 'Insurance for your home,\\1cars and valuables.'),
 ('Luxury and performance cars', 'Supercars and sports cars'),
 ('Request a luxury car quote', 'Request a quote for your car'),
 ('High-value or non-standard homes', 'Large, unusual or listed homes'),
 ('High-value urban and coastal residences', 'City and coastal homes'),
 ('high-value main homes', 'main homes'),
 ('Answers for high-value households', 'Answers'),
 ('Seguro de hogar de alto valor', 'Seguro de hogar'),
 (r'(?<=>)([^<>|"{}\x01]{3,60}): high-value home insurance', r'Home insurance in \1'), (r'(")([^"|<>{}\x01]{3,60}): high-value home insurance', r'\1Home insurance in \2'), (r'Insuring a high-value home in (?!Madeira:)([^<"]{3,60})', r'Home insurance in \1'),
 (r'insurance broker for expats and for HNW and UHNW families', 'insurance broker for expats and families'), (r'(?:and )?for HNW and UHNW families', 'and families'), (r'(expats,? and )(?:for )?HNW and UHNW families', r'\1families'), (r'HNW and UHNW ', ''), (r'high-net-worth \(HNW\) and ultra-high-net-worth \(UHNW\) families', 'families with homes, collections and cars'),
 (r'Insurance for high-value estates', 'Insurance for your home, cars and valuables'),
 (r'High-Value Home Insurance in (Portugal|Spain) \| All Risks', r'Home Insurance in \1 | Villas, Houses, Apartments'), (r'High-value home insurance in (Portugal|Spain), with no minimum building value', r'Home insurance in \1 for villas, houses and apartments, with no minimum building value'),
 (r'(We work with|We insure) high-value homes', r'\1 villas, houses and apartments'), (r'high-value and holiday homes', 'main and holiday homes'), (r'high-value or holiday home', 'main or holiday home'),
 (r'Private client \(high-value home, art, cars\)', 'Home, art and cars'), (r'Classic or (?:high-value|luxury) car', 'Classic car, sports car or supercar'), (r'Collector or high-value car', 'Collector car, sports car or supercar'), (r'Modern high-value cars', 'Modern sports cars and supercars'), (r'Classic and high-value car insurance', 'Classic and sports car insurance'), (r'recent high-value cars', 'recent sports cars and supercars'), (r'high-value cars', 'sports cars and supercars'), (r'high-value car', 'sports car or supercar'),
 (r'high-value (household programme|wordings?|underwriting|household policy)', r'specialist \1'), (r'high-value (villas?|penthouse|projects|transactions)', r'large \1'), (r'high-value home insurance', 'home insurance'), (r'high-value (homes?|property|properties)', r'\1'), (r'high-value home', 'home'),
 (r'Luxury Car Insurance in (Portugal|Spain) (?:\||·|&middot;) (?:Cars from|Agreed Value from) €200,000', r'Ferrari, Porsche &amp; Supercar Insurance in \1'), (r'Luxury car insurance in (Portugal|Spain)', r'Supercar and sports car insurance in \1'), (r'Luxury Car Insurance', 'Supercar &amp; Sports Car Insurance'), (r'luxury car insurance', 'supercar and sports car insurance'),
 (r'luxury and (?:high-performance|sports) cars', 'supercars and sports cars'), (r'classic and luxury cars', 'classic cars, sports cars and supercars'), (r'luxury (&amp;|&|and) (classic|collector) cars?', r'sports \1 \2 cars'), (r'luxury cars', 'supercars and sports cars'),
 (r'luxury destinations of Portugal and Spain', 'most sought-after regions of Portugal and Spain'), (r'luxury destinations in Portugal and Spain', 'Home insurance by region in Portugal and Spain'), (r'luxury destinations', 'Home insurance by region'), (r'luxury (home|homes|projects|transactions|property)', r'large \1'),
 (r'(About Adler (?:&amp;|&) Rochefort \| )Private Client Insurance Broker', r'\1Insurance Broker'), (r'Expat (?:&amp;|&) Private Client Insurance Broker', 'Expat Insurance Broker'), (r'Private Client (?:&amp;|&) Expat Insurance in (Portugal|Spain)', r'Expat Home, Car &amp; Jewellery Insurance in \1'), (r'Private client and expat insurance', 'Insurance for expats'),
 (r'What is private-client insurance', 'What is specialist insurance for homes, art and cars'), (r'private client insurance, questions answered', 'insurance for homes, art and cars, questions answered'), (r'Request a Private Client Review', 'Request a Review of Your Cover'), (r'consolidated private client programme', 'one family programme'), (r'private-client risks', 'homes, art and cars'), (r'(?:an? )?(ASF-registered )?private-client insurance broker', lambda m: ('an ' if m[0][:2] == 'a ' else '') + (m[1] or '') + 'insurance broker'), (r'ASF-registered private-client intermediary', 'ASF-registered insurance intermediary'),
 (r'private client insurance', 'insurance for homes, cars and valuables'), (r'insurers that specialise in private clients', 'insurers that specialise in homes, art and cars'), (r'private-client', 'specialist'), (r'private clients menu', 'homes, cars and valuables menu'), (r'private clients', 'Homes, cars &amp; valuables'), (r'private client', 'homes, cars and valuables'),
 (r'(?:ultra-)?high-net-worth', 'specialist'), (r'Compare premium travel insurance', 'Compare travel insurance'), (r'Premium travel insurance comparison', 'Travel insurance comparison'), (r'What makes this a premium travel insurance comparison', 'What makes this travel insurance comparison different'), (r'Premium travel insurance', 'Travel insurance'), (r'premium plans', 'plans'), (r'premium policy', 'good policy'),
],
'pt': [
 ('Private (<em[^>]*>)Clients(</em>)', 'Casas, carros \\1e joias\\2'),
 ('Private(<br ?/?>\\s*<em[^>]*>)Clients', 'Casas, carros\\1e joias'),
 ('maior concentração de moradias de elevado valor', 'maior concentração de moradias grandes'),
 ('As residências de elevado valor em Lisboa são sobretudo', 'Em Lisboa seguramos sobretudo'),
 ('Casas de valor elevado', 'Moradias e apartamentos'),
 ('Património Privado \\(Private Clients\\)', 'Casa, carros e joias'),
 ('Seguros para patrimónios(<br ?/?>\\s*<em>)de elevado valor\\.', 'Seguros para a sua casa,\\1carros e joias.'),
 (r'(?<=>)([^<>|"{}\x01]{3,60}): seguro de residências de elevado valor', r'Seguro de casa em \1'), (r'(")([^"|<>{}\x01]{3,60}): seguro de residências de elevado valor', r'\1Seguro de casa em \2'), (r'Segurar uma residência de elevado valor em ([^<"]{3,60})', r'Seguro de casa em \1'),
 (r'(expatriados e )(?:para )?famílias HNW e UHNW', r'\1famílias'), (r'famílias HNW e UHNW', 'famílias'),
 (r'Seguros para patrimónios de elevado valor', 'Seguros para a sua casa, os seus carros e as suas joias'), (r'apólices para patrimónios de elevado valor', 'apólices especializadas'), (r'especializada para patrimónios de elevado valor', 'especializada para casas, arte e automóveis'), (r'patrimónios de elevado valor', 'casas, arte e automóveis'), (r'património privado de elevado valor', 'casas, arte e automóveis'),
 (r'Seguro de casas de alto valor em Portugal, sem capital mínimo de edifício', 'Seguro multirriscos habitação para moradias e apartamentos, sem capital mínimo de edifício'), (r'Seguro de casas de alto valor em Portugal', 'Seguro Multirriscos Habitação em Portugal'), (r'Seguro de casas de alto valor em Espanha', 'Seguro de casa em Espanha para portugueses e expatriados'), (r'Trabalhamos casas de alto valor', 'Seguramos moradias, casas e apartamentos'),
 (r'programa de habitação de elevado valor', 'programa de habitação'), (r'golfe e casas de elevado valor', 'golfe e casas'), (r'(?:residências|casas|moradias) de (?:elevado|alto) valor', 'moradias e apartamentos'), (r'residência permanente de alto valor', 'habitação permanente'), (r'(?:residência|casa) de (?:elevado|alto) valor', 'casa'),
 (r'clássicos e (?:automóveis |carros )?de (?:elevado|alto) valor', 'clássicos e desportivos'), (r'automóveis modernos de elevado valor', 'automóveis desportivos modernos'), (r'automóveis de elevado valor', 'automóveis desportivos'), (r'automóvel de elevado valor', 'automóvel desportivo'), (r'de coleção e de elevado valor', 'de coleção e desportivos'),
 (r'Seguro de Carros de Luxo em Portugal \| A partir de 200\.000 €', 'Seguro Ferrari, Porsche e outros desportivos em Portugal'), (r'Seguro de automóvel de luxo em Espanha (?:·|&middot;) Valor acordado desde 200\.000 €', 'Seguro Ferrari, Porsche e outros desportivos em Espanha'),
 (r'(automóveis|carros) de luxo e desportivos', r'\1 desportivos'), (r'(automóveis|carros) de luxo', r'\1 desportivos'), (r'(automóvel|carro) de luxo', r'\1 desportivo'), (r'clássicos e de luxo', 'clássicos e desportivos'),
 (r'nos destinos de luxo de Portugal e', 'nas regiões mais procuradas de Portugal e'), (r'destinos de luxo em Portugal e', 'Seguro de casa por região em Portugal e'), (r'destinos de luxo', 'Seguro de casa por região'), (r'segmento de luxo', 'segmento alto'), (r'mercado imobiliário de luxo', 'mercado imobiliário'), (r'(transações|projetos|imóveis) de luxo', lambda m: {'transações': 'transações maiores', 'projetos': 'projetos de grande dimensão', 'imóveis': 'imóveis de preço alto'}[m[1].lower()]), (r'Investimento (?:&amp;|&) Luxo', 'Investimento'),
 (r'Seguros para Expats e Private Clients em Portugal e Espanha', 'Seguros de casa, saúde, joias e carros | Portugal e Espanha'), (r'Private Clients e Expats (?:·|&middot;) Seguros', 'Seguros de casa, carros e joias'), (r'Private clients e expatriados', 'Seguros para expatriados'), (r'(?:para )grandes patrimónios', 'para casas, arte e automóveis'),
 (r'Seguros private client\b', 'Seguros'), (r'(um seguro|uma apólice) Private Clients', r'\1 especializad@'), (r'(seguros|apólices|condições) Private Clients', r'\1 especializad@s'), (r'critério Private Clients', 'critério'), (r'Private Clients \(casa, arte, automóveis\)', 'Casa, arte e automóveis'), (r'Private client \(high-value home, art, cars\)', 'Home, art and cars'), (r'high-value home', 'home'), (r'high-value cars', 'sports cars'), (r'Premium travel insurance', 'Travel insurance'),
 (r'Private Clients', 'Casas, carros e joias'), (r'aposta no premium', 'aposta na qualidade'),
],
'es': [
 ('Las viviendas de alto valor en Lisboa son sobre todo', 'En Lisboa aseguramos sobre todo'),
 ('coches de lujo y clásicos', 'coches clásicos, deportivos y de alta gama'),
 ('coches de lujo y de colección', 'coches deportivos, de alta gama y de colección'),
 ('Seguros para(<br ?/?>\\s*<em>)grandes patrimonios\\.', 'Seguros para su casa,\\1sus coches y sus joyas.'),
 (r'(?<=>)([^<>|"{}\x01]{3,60}): seguro de viviendas de alto valor', r'Seguro de hogar en \1'), (r'(")([^"|<>{}\x01]{3,60}): seguro de viviendas de alto valor', r'\1Seguro de hogar en \2'), (r'Asegurar una vivienda de alto valor en ([^<"]{3,60})', r'Seguro de hogar en \1'),
 (r'(expatriados y )(?:para )?familias HNW y UHNW', r'\1familias'), (r'familias HNW y UHNW', 'familias'),
 (r'Seguros para expatriados y grandes patrimonios', 'Seguro de hogar, salud, joyas y coches para expatriados'), (r'Seguros para grandes patrimonios', 'Seguros para su casa, sus coches y sus joyas'), (r'para grandes patrimonios', 'para casas, arte y coches'), (r'familias latinoamericanas de alto patrimonio', 'familias latinoamericanas'), (r'(familias?) de alto patrimonio en Madrid', r'\1 latinoamericanas en Madrid'), (r'familias de alto patrimonio', 'familias latinoamericanas'), (r'Seguros de alto patrimonio', 'Seguros para la familia'),
 (r'Seguro de viviendas de alto valor en (España|Portugal), sin', r'Seguro de hogar en \1 para villas, chalets y pisos, sin'), (r'Seguro de viviendas de alto valor en', 'Seguro de hogar en'), (r'Trabajamos con viviendas de alto valor', 'Aseguramos villas, chalets, casas y pisos'), (r'Seguro de hogar de alto valor', 'Seguro de hogar'), (r'(programa|póliza) (?:de )?hogar de alto valor', r'\1 de hogar'), (r'Hogar de alto valor', 'Seguro de hogar'),
 (r'viviendas? habitual de alto valor', 'vivienda habitual'), (r'viviendas de (?:alto valor|lujo)', 'casas, villas y chalets'), (r'vivienda de (?:alto valor|lujo)', 'casa, villa o chalet'), (r'villas de alto valor', 'villas grandes'), (r'viviendas unifamiliares de alto valor', 'viviendas unifamiliares'), (r'obras de alto valor', 'obras grandes'),
 (r'de colección y de alto valor', 'de colección y deportivos'), (r'clásicos y de (?:alto valor|lujo)', 'clásicos y deportivos'), (r'clásico o de alto valor', 'clásico o deportivo'),
 (r'Seguro de Coches de Lujo en Portugal \| Desde 200\.000 €', 'Seguro Ferrari, Porsche y coches de alta gama en Portugal'), (r'Seguro de coche de lujo en España (?:·|&middot;) Valor acordado desde 200\.000 €', 'Seguro Ferrari, Porsche y coches de alta gama en España'), (r'coches de lujo y deportivos', 'coches deportivos y de alta gama'), (r'coches de lujo', 'coches deportivos y de alta gama'), (r'coche de lujo', 'coche deportivo o de alta gama'),
 (r'en los destinos de lujo de', 'en las zonas más buscadas de'), (r'todos los destinos de lujo', 'todas las zonas'), (r'destinos de lujo en', 'Seguro de hogar por zonas en'), (r'destinos de lujo', 'Seguro de hogar por zonas'), (r'el mercado de lujo', 'el mercado inmobiliario'),
 (r'International families, private clients and family offices', 'International families and family offices'), (r'¿Qué es un seguro private client', '¿Qué es un seguro especializado para casas, arte y coches'), (r'(clausulados) private client', r'\1 especializados'), (r'(condiciones) private clients?', r'\1 especializadas'), (r'(póliza) private clients?', r'\1 especializada'), (r'nivel de servicio private client', 'nivel de servicio'), (r'Seguros private client y expatriados', 'Seguros para expatriados'), (r'Premium travel insurance', 'Travel insurance'),
 (r'Private Clients', 'Casas, coches y joyas'),
],
'de': [
 ('Hochwertige Immobilien in Lissabon sind überwiegend', 'In Lissabon versichern wir überwiegend'),
 ('Private Clients? (?:&amp; Expat )?Insurance in', 'Homes, cars &amp; valuables in'),
 ('International families, private clients and family offices', 'International families and family offices'),
 ('eine Premium-(Reiseversicherung|Police)', 'eine gute \\1'),
 ('Versicherung für(<br ?/?>\\s*<em>)große Privatvermögen\\.', 'Versicherung für Ihr Haus,\\1Ihre Autos und Ihren Schmuck.'),
 ('hochwertigen Immobilien, Sammlungen', 'Häusern, Sammlungen'),
 ('Hochwertige Stadt- und Küstenimmobilien', 'Stadt- und Küstenimmobilien'),
 ('Private-Client-Informationen', 'Diese Informationen'),
 ('Bei hochwertigen Häusern', 'Bei großen oder besonderen Häusern'),
 (r'(?<=>)([^<>|"{}\x01]{3,60}): Versicherung für hochwertige Immobilien', r'Hausversicherung in \1'), (r'(")([^"|<>{}\x01]{3,60}): Versicherung für hochwertige Immobilien', r'\1Hausversicherung in \2'), (r'Eine hochwertige Immobilie in ([^<"]{3,60}?) versichern', r'Hausversicherung in \1'),
 (r'(Expats )so ?wie (?:für )?HNW- und UHNW-Familien', r'\1und Familien'), (r'HNW- und UHNW-Familien', 'Familien'), (r'vermögende Familien', 'Familien'),
 (r'Private-Client- (?:&amp;|&) Expat-Versicherung', 'Versicherung für Expats: Haus, Auto, Gesundheit'), (r'Versicherung für große Privatvermögen', 'Versicherung für Ihr Haus, Ihre Autos und Ihren Schmuck'),
 (r'Versicherung hochwertiger Häuser in (Portugal|Spanien) \| Allgefahren', r'Hausversicherung in \1 für Häuser und Villen'), (r'Versicherung hochwertiger Häuser in (Portugal|Spanien), ohne', r'Hausversicherung in \1 für Häuser, Villen und Wohnungen, ohne'), (r'Versicherung hochwertiger Häuser', 'Hausversicherung'), (r'Wir arbeiten mit hochwertigen Häusern', 'Wir versichern Häuser, Villen und Wohnungen'), (r'Hausversicherung für hochwertige Immobilien', 'Hausversicherung'), (r'hochwertiger Villen', 'großer Villen'), (r'hochwertige Privatrisiken', 'Häuser, Kunst und Autos'), (r'bei einer hochwertigen Immobilie', 'bei einem Haus'), (r'hochwertiges Haus', 'Haus oder Villa'), (r'hochwertige Immobilien', 'Häuser und Villen'), (r'hochwertige Immobilie', 'Haus oder Villa'), (r'hochwertige Häuser', 'Häuser und Villen'), (r'hochwertiger Hauptwohnsitz', 'Hauptwohnsitz'), (r'hochwertige Autos', 'Sportwagen'),
 (r'Luxusauto-Versicherung in Portugal \| Ab 200\.000 € Fahrzeugwert', 'Sportwagen-Versicherung in Portugal: Ferrari, Porsche'), (r'Luxusauto-Versicherung in Spanien (?:·|&middot;) vereinbarter Wert ab 200\.000 €', 'Sportwagen-Versicherung in Spanien: Ferrari, Porsche'), (r'Luxus- und Sportwagen', 'Sportwagen'), (r'Luxus- und Sammlerfahrzeuge', 'Sport- und Sammlerfahrzeuge'), (r'Luxusfahrzeuge', 'Sportwagen'), (r'Luxusautos?', 'Sportwagen'),
 (r'in den Luxusdestinationen Portugals und Spaniens', 'in den gefragtesten Regionen Portugals und Spaniens'), (r'Luxusdestinationen in Portugal und Spanien', 'Hausversicherung nach Region in Portugal und Spanien'), (r'Luxusdestinationen', 'Hausversicherung nach Region'),
 (r'(?:eine |zu einem )?Premium-Reiseversicherungsvergleich', lambda m: m[0].replace('Premium-Reiseversicherungsvergleich', 'besonderen Reiseversicherungsvergleich')), (r'Reiseversicherung Vergleich Premium', 'Reiseversicherung im Vergleich'), (r'Premium-(Reiseversicherung|Tarife|Police)', r'\1'),
 (r'Was ist eine Private-Client-Versicherung', 'Was ist eine Spezialversicherung für Haus, Kunst und Auto'), (r'Private[- ]Client[- ]Beratung anfragen', 'Beratung anfragen'), (r'Private-Client-Prüfung anfragen', 'Prüfung anfragen'), (r'Private-Client-Lösung', 'Speziallösung'), (r'Private-Client-Bedingungen', 'Spezialbedingungen'), (r'Private-Client-Policen', 'Spezialpolicen'), (r'Private-Client-Police', 'Spezialpolice'), (r'Derselbe Private-Client-Standard', 'Derselbe Standard'), (r'Private-Client-Versicherungsvermittlung', 'Versicherungsvermittlung'), (r'Private-Client-Versicherung', 'Versicherung für Haus, Auto und Wertsachen'), (r'Private Clients und Expats in', 'Expats in'), (r'Private Clients (?:&amp;|&) Expats', 'Versicherung für Haus, Auto &amp; Wertsachen'), (r'Für Private Clients und ihre Familien', 'Für Sie und Ihre Familie'), (r'Private Clients (?:&amp;|&) Collections', 'Homes, cars &amp; valuables'), (r'Private Clients \(komplexe Risiken\)', 'Haus, Auto und Wertsachen (komplexe Risiken)'), (r'Private Clients?', 'Haus, Auto &amp; Wertsachen'),
],
'nl': [
 ('Hoogwaardige woningen in Lissabon zijn vooral', 'In Lissabon verzekeren wij vooral'),
 ('capaciteit voor grote vermogens', 'capaciteit voor huizen, kunst en auto’s'),
 ('grote vermogens', 'huizen, kunst en auto’s'),
 ('Verzekeringen voor(<br ?/?>\\s*<em>)grote privévermogens\\.', 'Verzekeringen voor uw huis,\\1auto’s en sieraden.'),
 ('een private-clientverzekering', 'een speciale verzekering voor huis, kunst en auto'),
 ('private-clientvoorwaarden', 'speciale voorwaarden'),
 ('Dezelfde private-clientstandaard', 'Dezelfde standaard'),
 (r'(?<=>)([^<>|"{}\x01]{3,60}): verzekering voor hoogwaardige woningen', r'Huis verzekeren in \1'), (r'(")([^"|<>{}\x01]{3,60}): verzekering voor hoogwaardige woningen', r'\1Huis verzekeren in \2'), (r'Een hoogwaardige woning in ([^<"]{3,60}?) verzekeren', r'Uw huis in \1 verzekeren'),
 (r'(expats )en voor HNW- en UHNW-families', r'\1en gezinnen'), (r'HNW- en UHNW-families', 'gezinnen'),
 (r'Verzekeringen voor grote privévermogens', 'Verzekeringen voor uw huis, auto’s en sieraden'), (r'bescherming van privévermogen', 'verzekering van huizen, kunst en auto’s'), (r'Verzekering voor expats en private clients', 'Verzekering voor expats: huis, zorg, auto'),
 (r'Hoogwaardige woning verzekeren in (Portugal|Spanje) \| Alle risico’s', r'Huis in \1 verzekeren | Opstal en inboedel'), (r'Hoogwaardige woning verzekeren in (Portugal|Spanje), zonder', r'Uw huis in \1 verzekeren: villa, woning of appartement, zonder'), (r'Hoogwaardige woning verzekeren', 'Huis verzekeren'), (r'Wij werken met hoogwaardige woningen', 'Wij verzekeren villa’s, huizen en appartementen'), (r'hoogwaardige villa', 'grote villa'), (r'een hoogwaardige woning', 'een huis of villa'), (r'hoogwaardige woningen', 'huizen en villa’s'), (r'hoogwaardige woning', 'huis of villa'), (r'hoogwaardig hoofdverblijf', 'hoofdverblijf'),
 (r'Luxe auto verzekeren in (Portugal|Spanje) (?:\||·|&middot;) (?:Vanaf|Afgesproken waarde vanaf) € 200\.000', r'Sportwagen verzekeren in \1: Ferrari, Porsche'), (r'luxe- en sportauto', 'sportauto'), (r'luxe en sportauto', 'sportauto'), (r'(verzamel- en )luxe auto', r'\1sportauto'), (r'luxe- en verzamelauto', 'sport- en verzamelauto'), (r'luxe en klassieke auto', 'sportieve en klassieke auto'), (r'luxe auto([’\']|&#x27;|&rsquo;|&#39;)s', 'sportwagens'), (r'luxe auto', 'sportwagen'),
 (r'op de luxe bestemmingen van', 'in de meest gezochte regio’s van'), (r'alle luxe bestemmingen', 'alle regio’s'), (r'luxe bestemmingen in', 'Huis verzekeren per regio in'), (r'luxe bestemmingen', 'Huis verzekeren per regio'),
 (r'(?:De )private-client voorwaarden', 'De speciale voorwaarden'), (r'private-client polis', 'speciale polis'), (r'Voor private clients en hun gezinnen', 'Voor u en uw gezin'), (r'Premium travel insurance', 'Travel insurance'), (r'private clients', 'Huis, auto &amp; kostbaarheden'),
]}
FIX = {'de': [(r'Hausversicherung in (Mallorca|Ibiza|Madeira)', r'Hausversicherung auf \1')], 'nl': [(r'(verzekeren|huis) in (Mallorca|Ibiza|Madeira)', r'\1 op \2')], 'pt': [(r'Seguro de casa em (Madeira)', r'Seguro de casa na \1'), (r'Seguro de casa em Porto e Douro', 'Seguro de casa no Porto e no Douro'), (r'Seguro de casa em (Quinta do Lago)', r'Seguro de casa na \1')], 'es': [], 'en': []}
BAD = re.compile(r"\bU?HNW|high[- ]net[- ]worth|luxury|\bluxo|\blujo|luxus|\bluxe\b|high[- ]value|(?:alto|elevado) valor|hochwertig|hoogwaardig|private[- ]client|alto patrimonio|grandes patrim|privatverm|privéverm|vermögend", re.I)
LOW = True
def cap(new, old):
    a = next((c for c in old if c.isalpha()), '')
    if a.isupper(): return new[:1].upper() + new[1:]
    return new[:1].lower() + new[1:] if LOW and not re.match(r'Ferrari|ASF|Expat', new) else new
def sub(t, rules, lang):
    global LOW
    LOW = lang != 'de'
    for r, n in rules:
        def f(m, n=n):
            x = n(m) if callable(n) else m.expand(n)
            if '@' in x and lang == 'pt': x = x.replace('especializad@', 'especializado' if re.match(r'(?:um seguro|seguros)', x, re.I) else 'especializada')
            return cap(x, m[0]) if not m[0].startswith('"') else x
        t = re.sub(r, f, t, flags=re.I)
    return t
PROT = re.compile(r'<style\b.*?</style>|<script\b(?![^>]*ld\+json).*?</script>|<!--.*?-->|\b(?:href|src|srcset|class|id|for|name|value|action|imagesrcset|data-[\w-]+)="[^"]*"|https?://[^\s"<)]+|\(/[^)]*\)', re.S)
def run(t, lang):
    def kw(m):
        k = [x.strip() for x in m[2].split(',')]; k = [x for x in k if x and not BAD.search(x) and not re.search(r'boots|boat|yacht|iate', x, re.I)]
        return m[1] + ', '.join(k) + m[3]
    t = re.sub(r'(<meta name="keywords" content=")([^"]*)(")', kw, t); t = re.sub(r'("keywords":\s*")([^"]*)(")', kw, t)
    keep = []
    t = PROT.sub(lambda m: keep.append(m[0]) or f'\x01{len(keep) - 1}\x02', t)
    # inline tags inside a phrase
    t = re.sub(r'(?<=\w)&nbsp;(?=\w)', ' ', t)
    before = t; t = sub(t, R[lang], lang)
    if t != before: t = sub(t, FIX[lang], lang)
    # a name written "A &amp; B" is not escaped inside structured data
    t = re.sub(r'(<script[^>]*ld\+json[^>]*>)(.*?)(</script>)', lambda m: m[1] + re.sub(r'(Homes, cars|Supercar|Expat Home, Car|Ferrari, Porsche|Haus, Auto|Huis, auto) &amp; ', r'\1 & ', m[2]) + m[3], t, flags=re.S)
    return re.sub('\x01(\\d+)\x02', lambda m: keep[int(m[1])], t)
if __name__ == '__main__':
    n = 0
    for p in sorted(glob.glob('public/**/*.html', recursive=True)) + ['public/llms.txt']:
        l = p.split('/')[1]; l = l if l in R else ('en' if l in ('llms.txt', 'ai-assistants') else 'pt')
        s = open(p, encoding='utf-8').read(); t = run(s, l)
        if t != s: open(p, 'w', encoding='utf-8').write(t); n += 1
    print('files', n)
