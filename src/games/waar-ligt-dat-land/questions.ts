// Dutch Plenet questions and explanations, grouped by ISO 3166-1 alpha-3 country code.
export interface PlenetQuestion {
  question: string;
  answer: string;
  explanation: string;
}

interface CountryQuestions {
  name: string;
  questions: PlenetQuestion[];
}

export const QUESTIONS: Record<string, CountryQuestions> = {
  NLD: {
    name: "Nederland",
    questions: [
      {
        question: "Welke taal is naast het Nederlands de officiële taal in de provincie Friesland?",
        answer: "Het Fries",
        explanation: "Het Fries (Frysk) is sinds 1956 officieel erkend in de provincie en is de enige Nederlandse streektaal met die status. Ongeveer 450.000 mensen spreken het, en het is een van de naaste levende verwanten van het Engels. Daarom klinkt “butter, bread and green cheese” in het Fries bijna hetzelfde als “boter, brea en griene tsiis”."
      },
      {
        question: "Klopt het dat het bekende draaiorgel ’de Deuntjeskast’ in Spanje is bedacht?",
        answer: "Niet waar",
        explanation: "Draaiorgels ontwikkelden zich in Europa over meerdere eeuwen, en het Nederlandse straatorgel zoals wij het kennen groeide uit de orgelbouwtraditie van de Lage Landen in de 19e eeuw, met bekende bouwers in Amsterdam, Breda en Antwerpen. Het is een Nederlands (en Belgisch) cultureel icoon en geen Spaanse uitvinding."
      },
      {
        question: "Welk warm zoet gebakken graanproduct met siroop ertussen eet je op de markt?",
        answer: "De stroopwafel",
        explanation: "Een stroopwafel bestaat uit twee dunne wafellagen met karamelstroop ertussen en wordt traditioneel toegeschreven aan een bakker in Gouda rond 1784. Een verse eten op de markt is de ultieme ervaring, en een verpakte kun je zacht maken door hem op een warme kop koffie of thee te leggen."
      },
      {
        question: "Op welke datum vieren we jaarlijks Koningsdag?",
        answer: "27 april",
        explanation: "27 april is de verjaardag van koning Willem-Alexander, geboren in 1967. Sinds 2014 is dit de datum van Koningsdag, die toen Koninginnedag (30 april, de verjaardag van koningin Juliana) verving. Valt de 27e op een zondag, dan wordt het de 26e. Mensen kleden zich oranje en houden vrijmarkten, waar iedereen zonder vergunning spullen mag verkopen."
      },
      {
        question: "Klopt het dat de Vaalserberg hoger is dan 1.000 meter?",
        answer: "Niet waar",
        explanation: "Met ongeveer 322 meter is de Vaalserberg het hoogste punt van het Nederlandse vasteland, wat veel zegt over hoe vlak ons land is. Zelfs het hoogste punt van het hele Koninkrijk, Mount Scenery op het Caribische eiland Saba, komt niet verder dan 887 meter. Niets in Nederland komt in de buurt van 1.000 meter."
      },
      {
        question: "Klopt het dat een groot deel van Nederland onder de zeespiegel ligt?",
        answer: "Waar",
        explanation: "Ongeveer een kwart van het land ligt onder zeeniveau, en het laagste punt ligt zo’n 6,8 meter eronder. Dijken, gemalen en polders houden dit land droog, en de Watersnoodramp van 1953 leidde tot de Deltawerken, een van de grootste waterkeringsprojecten ter wereld. Daar komt het gezegde vandaan: “God schiep de wereld, maar de Nederlanders schiepen Nederland.”"
      }
    ]
  },
  BEL: {
    name: "België",
    questions: [
      {
        question: "Hoeveel officiële landstalen kent België?",
        answer: "3 talen",
        explanation: "Nederlands, Frans en Duits zijn alle drie officiële talen van België. Nederlands wordt door de meerderheid gesproken, vooral in Vlaanderen, Frans door de rest, in Wallonië en (naast Nederlands) in Brussel, en Duits door een kleine gemeenschap van ongeveer 78.000 mensen in het oosten. Engels is niet officieel, hoewel het veel wordt gesproken."
      },
      {
        question: "Klopt het dat het wereldberoemde elektronische festival Tomorrowland in Brussel plaatsvindt?",
        answer: "Niet waar",
        explanation: "Tomorrowland vindt plaats in de gemeente Boom, in de provincie Antwerpen, in het recreatiedomein De Schorre, en wordt daar sinds 2005 gehouden. Je zou denken aan de hoofdstad, maar Brussel heeft het festival nooit georganiseerd."
      },
      {
        question: "Klopt het dat Belgische frieten traditioneel dubbel gebakken worden in rundvet?",
        answer: "Waar",
        explanation: "De eerste keer bakken gebeurt bij een lagere temperatuur en maakt de aardappel gaar, de tweede keer bij een hogere temperatuur maakt de buitenkant knapperig. Rundvet (ossenwit) is traditioneel het bakvet, en door het dubbel bakken zijn de frieten van binnen zacht en van buiten krokant. België rekent de frietcultuur tot zijn erfgoed, dus het is een punt van nationale trots."
      },
      {
        question: "Welk bekende stripfiguur met een kuif en zijn hondje Bobbie komt uit België?",
        answer: "Kuifje",
        explanation: "Kuifje is bedacht door de Belgische striptekenaar Hergé (Georges Remi), wiens pseudoniem is afgeleid van zijn omgekeerde initialen R.G. Het personage verscheen voor het eerst in 1929, en Bobbie heet in het Frans Milou. Kuifje is de bekendste figuur uit de Belgische stripcultuur, en daarom heeft Brussel stripmuurschilderingen door de stad en een museum voor Hergé."
      },
      {
        question: "Klopt het dat België een eigen kustlijn aan de Middellandse Zee heeft?",
        answer: "Niet waar",
        explanation: "België heeft ongeveer 65 km kust, van De Panne tot Knokke-Heist, aan de Noordzee. De Middellandse Zee ligt ver naar het zuiden, voorbij Frankrijk, en België heeft daar geen toegang toe. De Kusttram rijdt de hele kust langs."
      },
      {
        question: "Klopt het dat Brussel zowel de hoofdstad van België als de zetel van de EU is?",
        answer: "Waar",
        explanation: "Brussel is de hoofdstad van België en herbergt de Europese Commissie en de Raad van de EU, waardoor het vaak de “hoofdstad van Europa” wordt genoemd. Het Europees Parlement zetelt officieel in Straatsburg, maar veel commissiewerk gebeurt in Brussel."
      }
    ]
  },
  DEU: {
    name: "Duitsland",
    questions: [
      {
        question: "Klopt het dat Duits de taal is met de meeste moedertaalsprekers in de Europese Unie?",
        answer: "Waar",
        explanation: "Duits is de meest gesproken moedertaal in de EU, met ongeveer 20% van de burgers als moedertaalspreker. Duitsland is het bevolkingsrijkste land van de EU, en Duits is ook de moedertaal in Oostenrijk, Luxemburg en delen van België en Italië."
      },
      {
        question: "Welke beroemde klassieke componist van de 9e symfonie werd geboren in Bonn?",
        answer: "Ludwig van Beethoven",
        explanation: "Beethoven werd in 1770 in Bonn geboren en voerde zijn Negende symfonie in 1824 voor het eerst uit in Wenen. De koorfinale, de “Ode aan de vreugde”, is de melodie van het volkslied van de Europese Unie. Zijn geboortehuis in Bonn is nu een museum."
      },
      {
        question: "Klopt het dat de currywurst een typisch Duits gerecht is?",
        answer: "Waar",
        explanation: "Currywurst is een gesneden, gegrilde varkensworst met een saus van ketchup en kerriepoeder. Hij is naar verluidt in 1949 in Berlijn uitgevonden door Herta Heuwer en is inmiddels een klassieker onder de Duitse straatgerechten."
      },
      {
        question: "Klopt het dat het Oktoberfest in de hoofdstad Berlijn plaatsvindt?",
        answer: "Niet waar",
        explanation: "Het Oktoberfest wordt gehouden in München, de hoofdstad van Beieren, op de Theresienwiese. Het begon in 1810 als viering van een koninklijk huwelijk en loopt van half tot eind september tot begin oktober, dus het is geen Berlijns evenement."
      },
      {
        question: "Klopt het dat Duitsland direct aan meer dan 10 buurlanden grenst?",
        answer: "Niet waar",
        explanation: "Duitsland grenst aan negen landen: Denemarken, Polen, Tsjechië, Oostenrijk, Zwitserland, Frankrijk, Luxemburg, België en Nederland. Dat is meer dan bijna elk ander Europees land, maar niet meer dan tien."
      },
      {
        question: "Wat is de hoofdstad van Duitsland?",
        answer: "Berlijn",
        explanation: "Berlijn is de hoofdstad en grootste stad van Duitsland. De stad was tot 1989 door de Muur verdeeld, werd in 1990 de hoofdstad van het herenigde Duitsland, en de regering verhuisde in 1999 van Bonn naar Berlijn."
      }
    ]
  },
  FRA: {
    name: "Frankrijk",
    questions: [
      {
        question: "Klopt het dat er in de regio Bretagne een Keltische taal (Bretons) wordt gesproken?",
        answer: "Waar",
        explanation: "Bretons is een Keltische taal, nauw verwant aan Welsh en Cornish. Het werd rond de 5e en 6e eeuw door Britten uit Groot-Brittannië naar Bretagne gebracht, en tienduizenden mensen spreken het daar nog steeds."
      },
      {
        question: "Welk melancholisch zanggenre met accordeon hoor je veel op de straat in Parijs?",
        answer: "Het Franse Chanson",
        explanation: "Het Franse chanson is een zangtraditie waarin de tekst centraal staat, en het accordeongedreven musette-geluid hoort bij het straat- en caféleven van Parijs. Édith Piaf en Charles Aznavour behoren tot de bekendste stemmen."
      },
      {
        question: "Klopt het dat men in Frankrijk bij het ontbijt traditioneel pikante taco’s eet?",
        answer: "Niet waar",
        explanation: "Een traditioneel Frans ontbijt is licht en zoet: een croissant of stokbrood met boter en jam, met koffie of warme chocolademelk. Pikante taco’s bij het ontbijt zijn geen Franse gewoonte."
      },
      {
        question: "Op welke datum valt de Franse nationale feestdag (Quatorze Juillet)?",
        answer: "14 juli",
        explanation: "Op 14 juli wordt de bestorming van de Bastille in 1789 herdacht, een sleutelmoment in de Franse Revolutie. Tegenwoordig wordt het gevierd met een militaire parade over de Champs-Élysées, vuurwerk en straatfeesten."
      },
      {
        question: "Klopt het dat de hoogste berg van West-Europa (de Mont Blanc) in Frankrijk ligt?",
        answer: "Waar",
        explanation: "De Mont Blanc rijst op tot ongeveer 4.800 meter op de grens van Frankrijk en Italië en is daarmee de hoogste berg van de Alpen en van West-Europa. Het Franse stadje Chamonix ligt aan de voet."
      },
      {
        question: "Klopt het dat de Eiffeltoren in het jaar 1500 is gebouwd?",
        answer: "Niet waar",
        explanation: "De Eiffeltoren werd in 1889 voltooid voor de Wereldtentoonstelling in Parijs, waarmee 100 jaar Franse Revolutie werd gevierd. Het jaar 1500 valt in de Renaissance, zo’n 400 jaar te vroeg, en een ijzeren constructie als deze bestond toen nog niet."
      }
    ]
  },
  ESP: {
    name: "Spanje",
    questions: [
      {
        question: "Klopt het dat er in het noorden van Spanje de unieke taal Baskisch wordt gesproken?",
        answer: "Waar",
        explanation: "Baskisch (Euskara) is een geïsoleerde taal, wat betekent dat het niet verwant is aan een andere levende taal. Het wordt gesproken in Baskenland en Navarra in Noord-Spanje en in een klein deel van het zuidwesten van Frankrijk."
      },
      {
        question: "Welke gepassioneerde dans en muziekstijl met gitaar en klappen komt uit Andalusië?",
        answer: "Flamenco",
        explanation: "Flamenco komt uit Andalusië en combineert zang (cante), dans (baile), gitaar (toque) en ritmisch handgeklap (palmas). UNESCO nam het in 2010 op in de lijst van immaterieel cultureel erfgoed."
      },
      {
        question: "Klopt het dat de Spaanse rijstschotel paella van oorsprong een toetje met ijs is?",
        answer: "Niet waar",
        explanation: "Paella komt uit de regio Valencia en is een hartig rijstgerecht dat in een brede, ondiepe pan wordt bereid. Traditionele versies gebruiken konijn, kip en bonen, terwijl paella met zeevruchten een kustvariant is. Het is nooit een toetje."
      },
      {
        question: "Tijdens welk feest in Buñol gooien duizenden mensen met tomaten naar elkaar?",
        answer: "La Tomatina",
        explanation: "La Tomatina wordt gehouden in Buñol, bij Valencia, op de laatste woensdag van augustus. Deelnemers gooien in een uur tijd meer dan 100 ton overrijpe tomaten naar elkaar in een enorme voedselgevecht."
      },
      {
        question: "Klopt het dat de zon in Spanje gemiddeld veel minder schijnt dan in Nederland?",
        answer: "Niet waar",
        explanation: "In een groot deel van Spanje schijnt de zon zo’n 2.500 tot 3.000 uur per jaar, tegen ongeveer 1.700 uur in Nederland. Dat is een belangrijke reden dat Spanje een van de populairste vakantielanden van Europa is."
      },
      {
        question: "Klopt het dat Spanje in het westen direct aan Portugal grenst?",
        answer: "Waar",
        explanation: "Spanje en Portugal delen het Iberisch Schiereiland, en hun landgrens van ongeveer 1.200 km in het westen van Spanje is een van de oudste en stabielste van Europa."
      }
    ]
  },
  ITA: {
    name: "Italië",
    questions: [
      {
        question: "Klopt het dat de Italiaanse taal het Cyrillische alfabet gebruikt?",
        answer: "Niet waar",
        explanation: "Italiaans wordt geschreven in het Latijnse alfabet, dat in het standaard-Italiaans 21 letters telt (J, K, W, X en Y komen alleen in leenwoorden voor). Het Cyrillische alfabet wordt gebruikt voor talen als het Russisch en Bulgaars."
      },
      {
        question: "In welke beroemde stad staat het historische operahuis La Scala?",
        answer: "Milaan",
        explanation: "Teatro alla Scala opende in 1778 in Milaan en had premières van werken van Verdi en Puccini. Het seizoen opent traditioneel elk jaar op 7 december, de feestdag van de patroonheilige van Milaan, Ambrosius."
      },
      {
        question: "Wat betekent de term ’al dente’ bij het koken van Italiaanse pasta?",
        answer: "Beetgaar",
        explanation: "Al dente betekent letterlijk “tot de tand”: pasta die zo gekookt is dat hij nog een lichte bite heeft. Overkookte pasta wordt zacht en papperig, wat Italianen als een fout beschouwen."
      },
      {
        question: "Klopt het dat mensen prachtige maskers dragen tijdens het Carnaval van Venetië?",
        answer: "Waar",
        explanation: "Het Carnaval van Venetië is beroemd om zijn uitbundige maskers en kostuums, en wordt gehouden in de weken voor de vastentijd. Vroeger konden mensen van alle sociale klassen zich dankzij de maskers anoniem vermengen."
      },
      {
        question: "Klopt het dat Italië er op de landkaart uitziet als een vierkant?",
        answer: "Niet waar",
        explanation: "Italië heeft de beroemde vorm van een laars: Sicilië is als een voetbal bij de teen, en Apulië vormt de hiel. Een vierkant zou het lange, smalle schiereiland helemaal niet beschrijven."
      },
      {
        question: "Welke actieve vulkaan op Sicilië is de hoogste van Europa?",
        answer: "De Etna",
        explanation: "De Etna op Sicilië is ongeveer 3.300 meter hoog en de hoogste actieve vulkaan van Europa. Hij barst vaak uit en staat sinds 2013 op de UNESCO-Werelderfgoedlijst."
      }
    ]
  },
  GRC: {
    name: "Griekenland",
    questions: [
      {
        question: "Klopt het dat het Grieks een geheel eigen, uniek alfabet gebruikt?",
        answer: "Waar",
        explanation: "Het Griekse alfabet wordt sinds ongeveer de 8e eeuw voor Christus gebruikt en is aangepast van het Fenicische. Het was het eerste alfabet met aparte letters voor klinkers en is de voorouder van het Latijnse en Cyrillische alfabet."
      },
      {
        question: "Klopt het dat de bouzouki een bekend Grieks snaarinstrument is?",
        answer: "Waar",
        explanation: "De bouzouki is een luit met een lange hals en metalen snaren, centraal in de Griekse muziek, vooral in de rebetiko en de soundtrack van Zorba de Griek. Het is een van de instrumenten die het sterkst met Griekenland worden geassocieerd."
      },
      {
        question: "Klopt het dat echte, authentieke fetakaas van koemelk wordt gemaakt?",
        answer: "Niet waar",
        explanation: "Echte feta is wettelijk beschermd binnen de EU en moet in bepaalde regio’s van Griekenland worden gemaakt van schapenmelk, of schapenmelk met maximaal 30% geitenmelk. Koemelk is niet toegestaan."
      },
      {
        question: "In welke plaats werden in de oudheid de allereerste Olympische Spelen gehouden?",
        answer: "Olympia",
        explanation: "De antieke Olympische Spelen begonnen in 776 voor Christus in Olympia ter ere van Zeus en duurden ongeveer 1.200 jaar. De moderne Spelen werden in 1896 in Athene nieuw leven ingeblazen, en het Olympisch vuur wordt nog steeds in Olympia ontstoken."
      },
      {
        question: "Klopt het dat het Griekse landschap uitsluitend uit bevroren gletsjers bestaat?",
        answer: "Niet waar",
        explanation: "Griekenland staat bekend om zonnige eilanden, bergen en een mediterraan klimaat. Zelfs de Olympus, met 2.917 meter, heeft geen grote permanente gletsjers, dus een landschap van enkel bevroren gletsjers klopt niet."
      },
      {
        question: "Klopt het dat Griekenland uit meer dan 1.000 eilanden bestaat?",
        answer: "Waar",
        explanation: "Griekenland heeft ongeveer 6.000 eilanden en eilandjes, waarvan er maar zo’n 200 bewoond zijn. Dat is ruim meer dan 1.000, en daarom is eilandhoppen zo populair."
      }
    ]
  },
  GBR: {
    name: "Verenigd Koninkrijk",
    questions: [
      {
        question: "Klopt het dat het Welshe alfabet exact hetzelfde is als het Engelse alfabet?",
        answer: "Niet waar",
        explanation: "Het Welshe alfabet heeft 29 letters en telt combinaties als Ch, Dd, Ff, Ng, Ll, Ph, Rh en Th als één letter. Het mist enkele Engelse letters (zoals K, Q, V, X en Z), dus het is duidelijk anders."
      },
      {
        question: "Welk traditioneel Schots instrument blaas je op via een zak onder je arm?",
        answer: "De doedelzak",
        explanation: "Een doedelzak werkt door lucht te blazen in een zak onder de arm en die dan samen te drukken, zodat de lucht door bourdonpijpen en een melodiepijp stroomt. De Great Highland Bagpipe is de iconische Schotse versie."
      },
      {
        question: "Klopt het dat ’fish and chips’ een traditioneel Brits gerecht van gefrituurde vis met patat is?",
        answer: "Waar",
        explanation: "Fish and chips is gefrituurde vis in beslag (meestal kabeljauw of schelvis) met dikke frieten en is sinds de 19e eeuw een Britse klassieker. “Chips” betekent hier wat Amerikanen “fries” noemen."
      },
      {
        question: "Hoe heet de Britse gewoonte om rond 16:00 uur thee met gebak te nuttigen?",
        answer: "Afternoon Tea",
        explanation: "Afternoon tea werd in de jaren 1840 populair gemaakt door Anna, hertogin van Bedford, die honger had tussen de lunch en een laat diner. Het bestaat uit thee met sandwiches, scones en gebak, en is niet hetzelfde als “high tea”, een stevigere avondmaaltijd."
      },
      {
        question: "In welk land, Engeland of Schotland, leeft volgens de verhalen een monster in een meer?",
        answer: "Schotland",
        explanation: "Loch Ness in de Schotse Hooglanden is de thuishaven van het legendarische “monster van Loch Ness”, oftewel Nessie, dat vooral in 1933 beroemd werd. Het meer is erg diep en koud, en Schotland, niet Engeland, is het juiste antwoord."
      },
      {
        question: "Is Big Ben de naam van de hele toren of alleen van de grote luidklok erin?",
        answer: "Alleen de grote luidklok",
        explanation: "“Big Ben” is de bijnaam van de Grote Klok, die ongeveer 13,7 ton weegt. Hij hangt in de klokkentoren van het Paleis van Westminster, die in 2012 is hernoemd tot Elizabeth Tower."
      }
    ]
  },
  IRL: {
    name: "Ierland",
    questions: [
      {
        question: "Klopt het dat het Iers-Gaelisch de enige taal is die in Ierland gesproken mag worden?",
        answer: "Niet waar",
        explanation: "Iers is de eerste officiële taal in de grondwet van Ierland, maar Engels is de tweede officiële taal en wordt door de meeste mensen dagelijks gesproken. Iers wordt vooral in de Gaeltacht-gebieden gesproken en op alle scholen onderwezen."
      },
      {
        question: "Welk klein metalen fluitje hoor je veel in Ierse pubs?",
        answer: "De Tin Whistle",
        explanation: "De tin whistle is een goedkope metalen fluit met zes gaten en een vast onderdeel van Ierse sessies. Hij is makkelijk te leren spelen, wat de populariteit in pubs verklaart."
      },
      {
        question: "Klopt het dat Guinness een lichtblond, helder pilsbier is?",
        answer: "Niet waar",
        explanation: "Guinness is een donkere stout, sinds 1759 gebrouwen bij St James’s Gate in Dublin. Gebrande gerst geeft de zwarte kleur, en stikstofgas zorgt voor de romige schuimkraag. Een lichtblond, helder pilsbier is precies het tegenovergestelde."
      },
      {
        question: "Op welke feestdag op 17 maart kleurt heel Ierland groen?",
        answer: "St. Patrick’s Day",
        explanation: "St. Patrick’s Day op 17 maart eert de beschermheilige van Ierland, die in de 5e eeuw het christendom naar Ierland zou hebben gebracht. Groene kleding en klavertjes zijn overal te zien, en bezienswaardigheden over de hele wereld worden groen verlicht."
      },
      {
        question: "Klopt het dat de indrukwekkende, groene Cliffs of Moher aan de westkust van Ierland liggen?",
        answer: "Waar",
        explanation: "De Cliffs of Moher rijzen tot zo’n 214 meter boven de Atlantische Oceaan op, over ongeveer 8 km van de westkust van County Clare. Ze behoren tot de meest bezochte natuurattracties van Ierland."
      },
      {
        question: "Klopt het dat de Republiek Ierland hetzelfde land is als Noord-Ierland?",
        answer: "Niet waar",
        explanation: "De Republiek Ierland is een onafhankelijke staat die 26 van de 32 graafschappen van het eiland omvat. Noord-Ierland, in het noordoosten, maakt deel uit van het Verenigd Koninkrijk, een splitsing die in 1921 plaatsvond."
      }
    ]
  },
  ISL: {
    name: "IJsland",
    questions: [
      {
        question: "Klopt het dat de IJslandse taal door het isolement bijna onveranderd is gebleven sinds de Vikingtijd?",
        answer: "Waar",
        explanation: "IJslands is minder veranderd dan de meeste talen door het isolement en de sterke traditie om eigen woorden te maken in plaats van woorden te lenen. Veel IJslanders kunnen middeleeuwse sagen uit de 13e eeuw zonder veel moeite lezen."
      },
      {
        question: "Klopt het dat de wereldberoemde zangeres Björk uit IJsland komt?",
        answer: "Waar",
        explanation: "Björk werd in 1965 in Reykjavik geboren en werd internationaal bekend eerst met de band The Sugarcubes en later als soloartiest. Zij is de beroemdste muzikant van IJsland."
      },
      {
        question: "Wat is ’Skyr’ voor een soort voedingsmiddel?",
        answer: "Traditionele IJslandse magere kwark/yoghurt",
        explanation: "Skyr is een dik, eiwitrijk zuivelproduct, technisch gezien verse kaas, maar het wordt gegeten als yoghurt. Het wordt al meer dan duizend jaar in IJsland gemaakt en is vetarm."
      },
      {
        question: "Klopt het dat inwoners van IJsland dagelijks in houten klompen rondlopen?",
        answer: "Niet waar",
        explanation: "IJslanders dragen gewoon modern schoeisel. Houten klompen worden meer met Nederland geassocieerd, terwijl IJsland bekend is om zijn warme wollen truien (lopapeysa)."
      },
      {
        question: "Hoe heet een natuurlijke heetwaterbron die krachtig stoom en kokend water omhoog spuit?",
        answer: "Een geiser",
        explanation: "Het woord “geiser” komt van Geysir, een warmwaterbron in de Haukadalur-vallei in IJsland. Een geiser is een bron die met tussenpozen heet water en stoom spuit, en de nabijgelegen Strokkur doet dat om de paar minuten."
      },
      {
        question: "Klopt het dat de zon in IJsland in de midzomer de volle 24 uur per dag schijnt?",
        answer: "Waar",
        explanation: "Rond midzomer heeft IJsland de “middernachtzon”. In het uiterste noorden, zoals op het eiland Grímsey, blijft de zon de hele dag op, terwijl ze elders maar kort onder de horizon zakt en de nacht licht blijft."
      }
    ]
  },
  PRT: {
    name: "Portugal",
    questions: [
      {
        question: "Klopt het dat Portugees alleen in Portugal wordt gesproken en nergens anders?",
        answer: "Niet waar",
        explanation: "Portugees is in negen landen een officiële taal, waaronder Brazilië, Angola en Mozambique. Alleen Brazilië heeft al meer dan 200 miljoen sprekers, dus Portugees is allesbehalve een taal die beperkt is tot Portugal."
      },
      {
        question: "Hoe heet het melancholische Portugese levenslied begeleid door gitaar?",
        answer: "Fado",
        explanation: "Fado, wat “lot” betekent, is een Portugese zangstijl over verlangen en verlies (saudade). Hij wordt begeleid door de Portugese gitaar en werd in 2011 opgenomen op de UNESCO-erfgoedlijst. Amália Rodrigues is de beroemdste zangeres."
      },
      {
        question: "Klopt het dat ’pastéis de nata’ knapperige taartjes zijn, gevuld met gele custardcrème?",
        answer: "Waar",
        explanation: "Pastéis de nata zijn knapperige bladerdeegtaartjes gevuld met eiercrème, gebakken tot de bovenkant karamelliseert. Ze komen van monniken in het Jerónimos-klooster in de Lissabonse wijk Belém."
      },
      {
        question: "Klopt het dat men in juni tijdens straatfeesten traditioneel gegrilde sardientjes eet?",
        answer: "Waar",
        explanation: "In juni vieren de Portugezen de Santos Populares, vooral Sint-Antonius in Lissabon en Sint-Jan in Porto. Gegrilde sardientjes (sardinhas assadas) zijn het kenmerkende eten van deze straatfeesten."
      },
      {
        question: "Van welke boom haalt men het materiaal kurk, waarvan Portugal de grootste producent is?",
        answer: "De kurkeik",
        explanation: "Kurk komt van de schors van de kurkeik, die ongeveer elke negen jaar kan worden geoogst zonder de boom te schaden. Portugal produceert ongeveer de helft van de kurk ter wereld, veel ervan voor wijnflessen."
      },
      {
        question: "Klopt het dat Portugal aan de oostkust van het Europese continent ligt?",
        answer: "Niet waar",
        explanation: "Portugal ligt aan de uiterste westkant van het Europese vasteland, aan de Atlantische Oceaan. Cabo da Roca bij Lissabon is het westelijkste punt van het Europese vasteland, dus het kan niet aan de oostkust liggen."
      }
    ]
  },
  SWE: {
    name: "Zweden",
    questions: [
      {
        question: "Klopt het dat men in het buurland Finland ook Zweeds spreekt?",
        answer: "Waar",
        explanation: "Zweeds is een officiële taal van Finland, naast het Fins. Ongeveer 5% van de Finnen heeft het als moedertaal, en op de Åland-eilanden is alleen het Zweeds officieel."
      },
      {
        question: "Welke Zweedse popgroep won het Songfestival in 1974 met het nummer ’Waterloo’?",
        answer: "ABBA",
        explanation: "ABBA won in 1974 het Eurovisie Songfestival in Brighton met “Waterloo”, waarmee de groep wereldberoemd werd. De band kwam uit Stockholm en werd een van de best verkopende popgroepen ooit."
      },
      {
        question: "Klopt het dat Zweedse gehaktballetjes (köttbullar) van vis worden gemaakt?",
        answer: "Niet waar",
        explanation: "Zweedse gehaktballetjes zijn gemaakt van gehakt, meestal een mix van rund en varken, en worden geserveerd met vossenbessenjam, jus en aardappelen. IKEA heeft ze wereldberoemd gemaakt."
      },
      {
        question: "Wat betekent het Zweedse woord ’Fika’?",
        answer: "Koffiedrinken met iets zoets erbij",
        explanation: "Fika is een Zweeds sociaal ritueel waarbij je een pauze neemt met koffie en iets zoets, vaak een kaneelbroodje (kanelbulle). Het is zowel een zelfstandig naamwoord als een werkwoord en staat centraal in Zweedse werkplekken en vriendschappen."
      },
      {
        question: "Welke grote hertensoort met een reusachtig gewei leeft in de Zweedse bossen?",
        answer: "De eland",
        explanation: "Het dier heet in het Zweeds älg, wat in het Brits-Engels “elk” en in het Noord-Amerikaans-Engels “moose” is. Het is de grootste hertensoort en kan enkele honderden kilo’s wegen. Zweden heeft een grote populatie."
      },
      {
        question: "Klopt het dat Zweden een republiek met een president is?",
        answer: "Niet waar",
        explanation: "Zweden is een constitutionele monarchie, met koning Carl XVI Gustaf als staatshoofd sinds 1973. Zijn rol is ceremonieel, terwijl de premier de regering leidt."
      }
    ]
  },
  NOR: {
    name: "Noorwegen",
    questions: [
      {
        question: "Klopt het dat het Noors twee officiële geschreven taalvarianten heeft (bokmål en nynorsk)?",
        answer: "Waar",
        explanation: "Noorwegen heeft twee officiële schrijfvormen: bokmål, dat de meeste mensen gebruiken, en nynorsk, dat in de 19e eeuw door Ivar Aasen is ontwikkeld uit plattelandsdialecten. Beide worden op school onderwezen."
      },
      {
        question: "Klopt het dat men in Noorwegen de Hardangerviool bespeelt, een viool met extra meeklinkende snaren?",
        answer: "Waar",
        explanation: "De Hardangerviool (hardingfele) is het nationale instrument van Noorwegen, met extra meeklinkende snaren onder de hoofdsnaren die resoneren en een schitterende klank geven. Hij is vaak rijk versierd."
      },
      {
        question: "Wat voor kleur heeft de bekende traditionele Noorse kaas Brunost?",
        answer: "Bruin",
        explanation: "Brunost, oftewel “bruine kaas”, wordt gemaakt door wei zo lang te koken dat de melksuikers karamelliseren, wat een bruine kleur en een zoete, karamelachtige smaak geeft. Hij wordt dun gesneden met een kaasschaaf, een Noorse uitvinding."
      },
      {
        question: "Klopt het dat Noren op hun nationale feestdag, 17 mei, hun traditionele dracht (bunad) dragen?",
        answer: "Waar",
        explanation: "17 mei is Grondwetsdag, ter herinnering aan de ondertekening van de Noorse grondwet in 1814. Mensen dragen een bunad (regionale klederdracht) en kinderoptochten vullen de straten, in plaats van militaire parades."
      },
      {
        question: "Klopt het dat fjorden steile inhammen zijn die door vulkaanuitbarstingen zijn ontstaan?",
        answer: "Niet waar",
        explanation: "Fjorden zijn tijdens de ijstijden door gletsjers uitgesleten, waardoor diepe U-vormige dalen ontstonden die later door de zee overstroomd werden. Ze zijn niet door vulkanen gemaakt. De Sognefjord in Noorwegen is meer dan 200 km lang."
      },
      {
        question: "Klopt het dat de Noordkaap, een beroemd noordelijk punt van Europa, in Noorwegen ligt?",
        answer: "Waar",
        explanation: "De Noordkaap (Nordkapp) is een klif op het Noorse eiland Magerøya, beroemd als symbolisch noordelijk uiteinde van Europa. Technisch gezien liggen andere punten in de buurt iets noordelijker, maar het ligt zeker in Noorwegen."
      }
    ]
  },
  FIN: {
    name: "Finland",
    questions: [
      {
        question: "Klopt het dat de Finse taal heel erg lijkt op het Zweeds en het Noors?",
        answer: "Niet waar",
        explanation: "Fins behoort tot de Oeraalse taalfamilie en is verder verwant aan het Estisch en Hongaars. Zweeds en Noors zijn Germaans en behoren tot de Indo-Europese familie, dus ze zijn niet verwant aan het Fins."
      },
      {
        question: "Klopt het dat Finland bekend staat om het hoogste aantal heavymetalbands per inwoner?",
        answer: "Waar",
        explanation: "Finland heeft een van de hoogste aantallen metalbands per inwoner ter wereld, met bekende acts als Nightwish, HIM en Lordi (Eurovisiewinnaar in 2006). Metal is een gewoon onderdeel van de Finse cultuur."
      },
      {
        question: "Klopt het dat bijna elk Fins huishouden een traditionele houten sauna heeft?",
        answer: "Waar",
        explanation: "Finland heeft ongeveer evenveel sauna’s als inwoners (zo’n 3 miljoen), dus bijna elk huishouden heeft toegang tot een sauna. Veel moderne appartementen hebben elektrische sauna’s, maar de houten sauna blijft centraal in de Finse cultuur."
      },
      {
        question: "Klopt het dat de vriendelijke witte Moemins volgens het verhaal in Finland wonen?",
        answer: "Waar",
        explanation: "De Moemins zijn witte trollen met een ronde snuit, bedacht door de Finse schrijfster en illustratrice Tove Jansson. Ze wonen in het Moemindal, en Finland heeft een Moemin-pretpark in Naantali."
      },
      {
        question: "Klopt het dat er in Finland meer dan 100.000 meren liggen?",
        answer: "Waar",
        explanation: "Finland heeft ongeveer 188.000 meren, zo’n 10% van de oppervlakte, wat het de bijnaam “Land van duizend meren” geeft. Dat is ruim boven de 100.000."
      },
      {
        question: "Klopt het dat Finland in het westen aan Rusland grenst?",
        answer: "Niet waar",
        explanation: "De ongeveer 1.300 km lange grens van Finland met Rusland loopt langs de oostkant. In het westen liggen de Botnische Golf en Zweden, en in het noorden ligt Noorwegen."
      }
    ]
  },
  CHE: {
    name: "Zwitserland",
    questions: [
      {
        question: "Hoeveel officiële talen kent Zwitserland (1, 2, 3 of 4)?",
        answer: "4 talen",
        explanation: "Zwitserland heeft vier landstalen: Duits (door de meesten gesproken), Frans, Italiaans en Reto-Romaans. Reto-Romaans wordt door minder dan 1% van de mensen gesproken, vooral in het kanton Graubünden."
      },
      {
        question: "Welk meterslang houten blaasinstrument werd vroeger door alpenherders gebruikt?",
        answer: "De alpenhoorn",
        explanation: "De alpenhoorn is een lange houten hoorn, vaak 3 tot 4 meter lang, die herders in de Alpen gebruikten om vee te roepen en over dalen heen signalen te sturen. Tegenwoordig is hij een symbool van de Zwitserse volkscultuur."
      },
      {
        question: "Klopt het dat men bij Zwitserse kaasfondue vis en frietjes in olie dopt?",
        answer: "Niet waar",
        explanation: "Kaasfondue is gesmolten kaas (meestal Gruyère en Vacherin) met wijn in een gezamenlijke pan, waarin je blokjes brood op lange vorken doopt. Het heeft niets te maken met vis en frietjes."
      },
      {
        question: "Klopt het dat het Zwitserse zakmes rood is met een wit kruis erop?",
        answer: "Waar",
        explanation: "Het klassieke Zwitserse zakmes heeft een rood heft met een wit kruis, naar de Zwitserse vlag. Het werd voor het eerst in 1891 voor het leger gemaakt en werd later een wereldwijd icoon vanwege de vele uitklapbare gereedschappen."
      },
      {
        question: "Welke bekende piramidevormige berg staat op de Toblerone-verpakking?",
        answer: "De Matterhorn",
        explanation: "Op de Toblerone-verpakking staat de Matterhorn, een berg van 4.478 m op de grens van Zwitserland en Italië bij Zermatt. In het logo zou ook een verborgen beer zitten, het symbool van Bern, waar Toblerone is uitgevonden."
      },
      {
        question: "Klopt het dat Zwitserland lid is van de Europese Unie?",
        answer: "Niet waar",
        explanation: "Zwitserland is geen lid van de EU. Het heeft bilaterale akkoorden met de EU, maakt deel uit van het Schengengebied en de Europese Vrijhandelsassociatie (EFTA), en de kiezers wezen in 1992 toetreding tot de Europese Economische Ruimte af."
      }
    ]
  },
  AUT: {
    name: "Oostenrijk",
    questions: [
      {
        question: "Klopt het dat men in Oostenrijk Oostenrijks spreekt als officiële eigen taal?",
        answer: "Niet waar",
        explanation: "De officiële taal van Oostenrijk is Duits, met Oostenrijkse woorden als Erdäpfel (aardappelen) en Paradeiser (tomaten). Er bestaat geen aparte taal die “Oostenrijks” heet."
      },
      {
        question: "Hoe noemt men de bijzondere zangtechniek uit de bergen waarbij de stem snel verspringt?",
        answer: "Jodelen",
        explanation: "Jodelen is het snel afwisselen tussen borststem en hoge falsetstem, een techniek die Alpenherders gebruikten om over dalen heen te communiceren. Het wordt sterk met Oostenrijk, Zwitserland en Beieren geassocieerd."
      },
      {
        question: "Klopt het dat een echte, traditionele Wiener schnitzel van kipfilet wordt gemaakt?",
        answer: "Niet waar",
        explanation: "Volgens de Oostenrijkse regels moet een echte Wiener schnitzel van kalfsvlees zijn. Een versie van varkensvlees heet “Schnitzel Wiener Art” (op Weense wijze), en kipfilet komt niet in aanmerking."
      },
      {
        question: "Klopt het dat alpineskiën de populairste wintersport van het land is?",
        answer: "Waar",
        explanation: "Alpineskiën is enorm populair in Oostenrijk, dat beroemde skidorpen heeft als Kitzbühel en St. Anton, en veel kinderen leren al heel jong skiën. Het is de populairste wintersport van het land."
      },
      {
        question: "Welk beschermd, klein, wit alpenbloempje is het symbool van het land?",
        answer: "Het edelweiss",
        explanation: "Het edelweiss is een klein, wollig wit bloempje dat hoog in de Alpen groeit en beschermd is. Het is een nationaal symbool van Oostenrijk en staat zelfs op de Oostenrijkse 2-centmunt."
      },
      {
        question: "Wat is de muzikale hoofdstad van Oostenrijk waar Mozart en Beethoven werkten?",
        answer: "Wenen",
        explanation: "Wenen is de klassieke muziekhoofdstad, de stad van Haydn, Mozart, Beethoven, Schubert en de familie Strauss. Het is nog steeds de thuishaven van de Wiener Philharmoniker en de Weense Staatsopera."
      }
    ]
  },
  POL: {
    name: "Polen",
    questions: [
      {
        question: "Klopt het dat de Poolse taal in het Cyrillische schrift wordt geschreven?",
        answer: "Niet waar",
        explanation: "Pools gebruikt het Latijnse alfabet met extra tekens als ą, ć, ę, ł, ń, ó, ś, ź en ż. Polen is van oudsher verbonden met het westerse (katholieke) christendom, daarom nam het geen Cyrillisch over."
      },
      {
        question: "Klopt het dat de polonaise een snelle reidans is die uit Polen afkomstig is?",
        answer: "Niet waar",
        explanation: "De polonaise is een statige, langzame processiedans in driekwartsmaat, oorspronkelijk gedanst aan het Poolse hof. Frédéric Chopin schreef beroemde polonaises voor piano, dus de omschrijving “snelle reidans” klopt niet."
      },
      {
        question: "Hoe heten de bekende Poolse gevulde deegkussentjes?",
        answer: "Pierogi",
        explanation: "Pierogi zijn dumplings van ongegist deeg, gekookt en vaak gebakken, met vullingen als aardappel en kaas, vlees, zuurkool en champignons, of fruit. Ze behoren tot de bekendste gerechten van Polen."
      },
      {
        question: "Klopt het dat jongeren op ’Natte Maandag’ na Pasen water over elkaar heen gooien?",
        answer: "Waar",
        explanation: "Op Paasmaandag, genoemd Natte Maandag of Śmigus-dyngus, bespatten Polen elkaar met water. Het is een lentetraditie die soms wordt gekoppeld aan de doop van de eerste heerser van Polen in 966."
      },
      {
        question: "Klopt het dat het grootste landzoogdier van Europa (de Europese bizon) in de Poolse bossen leeft?",
        answer: "Waar",
        explanation: "De Europese bizon (żubr) is het zwaarste landdier van Europa, en het Poolse Białowieża-woud aan de grens met Wit-Rusland herbergt de grootste wilde populatie. Hij werd van uitsterven gered door fokprogramma’s."
      },
      {
        question: "Wat is de hoofdstad van Polen?",
        answer: "Warschau",
        explanation: "Warschau is sinds het einde van de 16e eeuw de hoofdstad van Polen. De stad werd in de Tweede Wereldoorlog bijna volledig verwoest en de oude stad werd zorgvuldig herbouwd, wat een plek op de UNESCO-lijst opleverde."
      }
    ]
  },
  HUN: {
    name: "Hongarije",
    questions: [
      {
        question: "Klopt het dat de Hongaarse taal tot dezelfde taalfamilie behoort als het Duits en het Engels?",
        answer: "Niet waar",
        explanation: "Hongaars behoort tot de Oeraalse (Fins-Oegrische) familie, verwant aan het Fins en Estisch. Engels en Duits zijn Indo-Europees en horen dus bij een andere familie. De Magyaren trokken rond 895 vanuit het Oeralgebied naar het westen."
      },
      {
        question: "Welk strijkinstrument hoor je veel in traditionele Hongaarse Romamuziek?",
        answer: "De viool",
        explanation: "De viool is het hoofdinstrument in traditionele Hongaarse Romabands, vaak samen met de cimbalom. Componisten als Liszt en Brahms putten uit deze stijl in werken als de Hongaarse Rapsodieën en Hongaarse Dansen."
      },
      {
        question: "Welk rood specerijpoeder geeft de Hongaarse goulash haar smaak en kleur?",
        answer: "Paprikapoeder",
        explanation: "Paprikapoeder, gemaakt van gedroogde en gemalen paprika’s, geeft de Hongaarse goulash (gulyás) zijn rode kleur en zoetpittige smaak. Kalocsa en Szeged zijn beroemde paprikastreken."
      },
      {
        question: "Klopt het dat Hongaren op doordeweekse dagen verplicht klederdracht naar hun werk dragen?",
        answer: "Niet waar",
        explanation: "Hongaren dragen gewone moderne kleding naar hun werk. Traditionele klederdracht is bedoeld voor volksfeesten, dansvoorstellingen en vieringen."
      },
      {
        question: "Klopt het dat het Balatonmeer een zoutwaterzee is?",
        answer: "Niet waar",
        explanation: "Het Balatonmeer is het grootste zoetwatermeer van Midden-Europa, ongeveer 77 km lang en erg ondiep (gemiddeld zo’n 3 m), waardoor het in de zomer snel opwarmt. Het heet de “Hongaarse zee” maar is niet zout."
      },
      {
        question: "Welke grote rivier stroomt dwars door de hoofdstad Boedapest?",
        answer: "De Donau",
        explanation: "De Donau stroomt door Boedapest en verdeelt de stad in het heuvelachtige Buda aan de westoever en het vlakke Pest aan de oostoever. De twee steden (plus Óbuda) werden in 1873 samengevoegd tot Boedapest."
      }
    ]
  },
  CZE: {
    name: "Tsjechië",
    questions: [
      {
        question: "Klopt het dat er in Tsjechië Tsjechisch wordt gesproken?",
        answer: "Waar",
        explanation: "Tsjechisch is de officiële taal van Tsjechië en hoort bij de West-Slavische groep, nauw verwant aan het Slowaaks. Het wordt geschreven in het Latijnse alfabet met tekens als ˇ (háček), zoals in č, š, ž en ř."
      },
      {
        question: "Klopt het dat de beroemde klassieke componist Antonín Dvořák uit Tsjechië komt?",
        answer: "Waar",
        explanation: "Antonín Dvořák werd in 1841 geboren in een dorp in Bohemen, nu Tsjechië. Hij is vooral bekend van de “Symfonie uit de Nieuwe Wereld” en de Slavische Dansen, waarin hij Tsjechische en Slavische volksmelodieën verwerkte."
      },
      {
        question: "Klopt het dat er in Tsjechië per persoon gemiddeld het meeste bier ter wereld wordt gedronken?",
        answer: "Waar",
        explanation: "Tsjechië staat steevast bovenaan de wereldranglijst van bierconsumptie per persoon, met ongeveer 130 tot 140 liter per persoon per jaar. Bier is een kernonderdeel van het dagelijks leven daar."
      },
      {
        question: "Klopt het dat de biersoort ’pils’ naar een Tsjechische stad is vernoemd?",
        answer: "Waar",
        explanation: "Pilsener bier dankt zijn naam aan de stad Plzeň (Duits: Pilsen), waar een Beierse brouwer in 1842 het eerste gouden lagerbier maakte. Het oorspronkelijke merk is Pilsner Urquell."
      },
      {
        question: "Klopt het dat Tsjechië een uitgestrekte kust aan de Atlantische Oceaan heeft?",
        answer: "Niet waar",
        explanation: "Tsjechië ligt volledig op het land en grenst aan Duitsland, Polen, Slowakije en Oostenrijk, zonder enige zeekust. De Atlantische Oceaan is ver weg."
      },
      {
        question: "Wat is de sprookjesachtige hoofdstad van Tsjechië?",
        answer: "Praag",
        explanation: "Praag, de hoofdstad van Tsjechië, staat bekend als de “Stad van de honderd torens”. De oude stad, de Karelsbrug, het kasteel en de astronomische klok uit de 15e eeuw maken het een van de best bewaarde historische hoofdsteden van Europa."
      }
    ]
  },
  ROU: {
    name: "Roemenië",
    questions: [
      {
        question: "Klopt het dat de Roemeense taal een Germaanse taal is, zoals het Duits?",
        answer: "Niet waar",
        explanation: "Roemeens is een Romaanse taal, afstammend van het Latijn dat werd gesproken in de Romeinse provincie Dacië. Het is de belangrijkste Romaanse taal in Oost-Europa, omringd door Slavische en Hongaarstalige buren."
      },
      {
        question: "Klopt het dat Roemeense straatorkesten vaak meeslepende viool- en accordeonmuziek spelen?",
        answer: "Waar",
        explanation: "Roemeense lăutari zijn professionele, vaak Roma-, muzikanten die viool, accordeon en cimbalom spelen in kleine bands. Ze treden op bij bruiloften, festivals en in restaurants en staan bekend om hun virtuoze spel."
      },
      {
        question: "Hoe heten de traditionele Roemeense koolrolletjes gevuld met gehakt?",
        answer: "Sarmale",
        explanation: "Sarmale zijn koolbladeren (of wijnbladeren) gerold om gehakt en rijst en dan gestoofd. Ze worden meestal geserveerd met polenta (mămăligă) en zure room, vooral met Kerst en Pasen."
      },
      {
        question: "Klopt het dat mensen elkaar op 1 maart kleine rood-witte gelukskoordjes (mărțișor) geven?",
        answer: "Waar",
        explanation: "Op 1 maart geven Roemenen elkaar een mărțișor, een rood-wit koordje met een klein hangertje, als teken van lente en geluk. De gewoonte wordt gedeeld met buurlanden en werd in 2017 op de UNESCO-lijst gezet."
      },
      {
        question: "Klopt het dat er in de Roemeense Karpaten nog veel wilde bruine beren voorkomen?",
        answer: "Waar",
        explanation: "Roemenië heeft een van de grootste populaties bruine beren van Europa, geschat op enkele duizenden, vooral in de Karpaten. Ontmoetingen met beren vlak bij steden zijn een terugkerend probleem."
      },
      {
        question: "Welke mythische vampier wordt in verband gebracht met kasteel Bran?",
        answer: "Graaf Dracula",
        explanation: "Kasteel Bran in Transsylvanië wordt in de volksmond gekoppeld aan Dracula, de fictieve vampiergraaf uit Bram Stokers roman uit 1897. Het personage is deels geïnspireerd op Vlad de Spietser, al is zijn echte band met het kasteel gering."
      }
    ]
  },
  UKR: {
    name: "Oekraïne",
    questions: [
      {
        question: "Klopt het dat de Oekraïense taal het Latijnse alfabet gebruikt?",
        answer: "Niet waar",
        explanation: "Oekraïens wordt geschreven in het Cyrillische alfabet, dat 33 letters heeft, waaronder ї, є, і en ґ, die het Russisch niet gebruikt. Het Latijnse alfabet wordt niet gebruikt voor standaard-Oekraïens."
      },
      {
        question: "Wat voor instrument is de Oekraïense bandura?",
        answer: "Een traditioneel tokkelinstrument",
        explanation: "De bandoera is een Oekraïens tokkelinstrument met tientallen snaren, dat kenmerken van een luit en een citer combineert. Traditioneel bespeeld door rondtrekkende minstrelen, kobzars genoemd, en het is een nationaal symbool."
      },
      {
        question: "Welke bekende rode bietensoep met zure room is het nationale gerecht?",
        answer: "Borscht",
        explanation: "Borsjt is een soep op basis van rode biet met groenten en vaak vlees, geserveerd met zure room. Het is het bekendste gerecht van Oekraïne, en de borsjtcultuur werd in 2022 op de UNESCO-lijst van dringend te beschermen erfgoed gezet."
      },
      {
        question: "Klopt het dat families voor Pasen prachtige patronen op eieren schilderen (pysanka)?",
        answer: "Waar",
        explanation: "Pysanky zijn eieren die met een wasreserve-techniek, vergelijkbaar met batik, met ingewikkelde patronen worden versierd. Families maken ze voor Pasen, en de patronen dragen symbolen van lente, bescherming en wedergeboorte."
      },
      {
        question: "Klopt het dat gele zonnebloemen in de zomer de uitgestrekte akkers sieren?",
        answer: "Waar",
        explanation: "Oekraïne is een van de grootste producenten van zonnebloemen en zonnebloemolie ter wereld. In de zomer zijn de velden een zee van geel, passend bij het geel van de nationale vlag onder een blauwe hemel."
      },
      {
        question: "Klopt het dat Oekraïne qua landoppervlakte het kleinste land van Europa is?",
        answer: "Niet waar",
        explanation: "Oekraïne is het grootste land dat volledig in Europa ligt, met ongeveer 600.000 km². Rusland is groter maar ligt deels in Azië, en het kleinste land van Europa is Vaticaanstad."
      }
    ]
  },
  HRV: {
    name: "Kroatië",
    questions: [
      {
        question: "Klopt het dat men in Kroatië nog steeds met de oude munt, de kuna, betaalt?",
        answer: "Niet waar",
        explanation: "Kroatië nam op 1 januari 2023 de euro aan, ter vervanging van de kuna, en trad op dezelfde dag toe tot het Schengengebied. De kuna wordt niet meer gebruikt voor betalingen."
      },
      {
        question: "Zingen Kroatische klapagroepen traditioneel meerstemmig met instrumenten of a cappella?",
        answer: "A cappella",
        explanation: "Klapa is een stijl van a-capellazang uit Dalmatië, meestal meerstemmig, uitgevoerd zonder instrumenten. Het staat op de UNESCO-erfgoedlijst (2012) en gaat vaak over liefde, de zee en thuis."
      },
      {
        question: "Klopt het dat de zwarte risotto (crni rižot) wordt gekleurd met inkt van een inktvis?",
        answer: "Waar",
        explanation: "Zwarte risotto (crni rižot) krijgt zijn kleur en zoute smaak van inkt van inktvis of zeekat. Het is een klassiek gerecht van de Dalmatische kust en de eilanden."
      },
      {
        question: "Welk bekend kledingstuk voor mannen komt oorspronkelijk van Kroatische soldaten?",
        answer: "De stropdas",
        explanation: "De stropdas komt van de cravate, een woord dat is afgeleid van het Franse woord voor “Kroaat”. In de 17e eeuw droegen Kroatische soldaten in Franse dienst geknoopte sjaals, die Parijzenaren overnamen. Kroatië viert op 18 oktober de Dag van de Cravate."
      },
      {
        question: "Klopt het dat de Plitvicemeren bekend staan om hun woestijnzandduinen?",
        answer: "Niet waar",
        explanation: "Nationaal Park Plitvicemeren staat bekend om 16 terrasvormige meren die door watervallen met elkaar verbonden zijn, met opvallend turquoise water. Het staat op de UNESCO-Werelderfgoedlijst en is het tegenovergestelde van een woestijn."
      },
      {
        question: "Klopt het dat Kroatië aan de Adriatische Zee ligt?",
        answer: "Waar",
        explanation: "Kroatië heeft een lange kust aan de Adriatische Zee, alleen al op het vasteland ongeveer 1.800 km, plus meer dan 1.000 eilanden. Deze kust is het hart van het toerisme."
      }
    ]
  },
  DNK: {
    name: "Denemarken",
    questions: [
      {
        question: "Klopt het dat de Denen een Scandinavische taal spreken?",
        answer: "Waar",
        explanation: "Deens is een Noord-Germaanse (Scandinavische) taal, verwant aan het Zweeds en Noors. Sprekers van de drie talen kunnen elkaar tot op zekere hoogte verstaan, vooral op papier."
      },
      {
        question: "Klopt het dat de Deense band Aqua het bekende nummer ’Barbie Girl’ zong?",
        answer: "Waar",
        explanation: "Aqua, een Deens-Noorse band uit Kopenhagen, bracht in 1997 “Barbie Girl” uit. Het werd een wereldwijde hit en leidde zelfs tot een rechtszaak van speelgoedmaker Mattel."
      },
      {
        question: "Wat voor gerecht is ’smørrebrød’?",
        answer: "Traditioneel Deens belegd roggebrood",
        explanation: "Smørrebrød is een open boterham op compact roggebrood (rugbrød) met beleg als gemarineerde haring, rosbief, ei of garnalen. Het is een vast onderdeel van de Deense lunchcultuur."
      },
      {
        question: "Welk Deens woord beschrijft het gevoel van knusse gezelligheid?",
        answer: "Hygge",
        explanation: "Hygge beschrijft een gevoel van knusse, gezellige samenzijn, met kaarslicht, warme dekens en goed gezelschap. Het wordt vaak genoemd als reden waarom Denen hoog scoren in gelukonderzoeken."
      },
      {
        question: "Klopt het dat de Deense schrijver Andersen het sprookje ’De kleine zeemeermin’ schreef?",
        answer: "Waar",
        explanation: "Hans Christian Andersen, geboren in Odense, schreef “De kleine zeemeermin” in 1837, en ook “Het lelijke jonge eendje” en “De nieuwe kleren van de keizer”. In de haven van Kopenhagen staat een standbeeld van de Kleine Zeemeermin."
      },
      {
        question: "Klopt het dat het bekende speelgoed met de gekleurde plastic steentjes (LEGO) uit Denemarken komt?",
        answer: "Waar",
        explanation: "LEGO werd in 1932 in Billund, Denemarken, opgericht door Ole Kirk Christiansen. De naam komt van het Deense leg godt, “speel goed”, en de moderne in elkaar klikkende plastic steen dateert uit de jaren 50."
      }
    ]
  },
  ALB: {
    name: "Albanië",
    questions: [
      {
        question: "Klopt het dat het Albanees verwant is aan het Nederlands?",
        answer: "Niet waar",
        explanation: "Albanees vormt een eigen tak binnen de Indo-Europese familie, zonder nauwe levende verwanten. Nederlands is Germaans en dus niet nauw verwant aan het Albanees."
      },
      {
        question: "Klopt het dat men in Albanië van meerstemmige volkszang houdt?",
        answer: "Waar",
        explanation: "Zuid-Albanië staat bekend om iso-polyfonie, een gelaagde zangstijl met een bourdon. UNESCO erkende de Albanese iso-polyfone volkszang in 2008 als immaterieel erfgoed."
      },
      {
        question: "Wat voor vlees zit er in het ovengerecht Tavë Kosi?",
        answer: "Lamsvlees",
        explanation: "Tavë kosi is een ovengerecht van lamsvlees en rijst met een bovenlaag van yoghurt en ei. Het wordt algemeen gezien als een van de nationale gerechten van Albanië."
      },
      {
        question: "Klopt het dat gastvrijheid (besa) belangrijk is in de Albanese cultuur?",
        answer: "Waar",
        explanation: "Besa betekent “zijn woord houden” en is een erecode die ook het beschermen van gasten omvat. Daardoor onderdak boden Albanezen tijdens de Tweede Wereldoorlog aan veel Joden, en daarom wordt gastvrijheid er zo hoog gewaardeerd."
      },
      {
        question: "Klopt het dat Albanië een vlakke polder zonder bergen is?",
        answer: "Niet waar",
        explanation: "Albanië is voor zo’n 70% bergachtig, met gebergten als de Albanese Alpen (de Vervloekte Bergen) in het noorden. Het is verre van een vlakke polder zoals Nederland."
      },
      {
        question: "Klopt het dat Albanië aan zee ligt?",
        answer: "Waar",
        explanation: "Albanië heeft een kust van ongeveer 360 km aan de Adriatische en Ionische Zee. De “Albanese Rivièra” in het zuiden staat bekend om zijn stranden."
      }
    ]
  },
  AND: {
    name: "Andorra",
    questions: [
      {
        question: "Wat is de enige officiële landstaal van Andorra?",
        answer: "Catalaans",
        explanation: "Catalaans is de enige officiële taal van Andorra, al worden Spaans, Frans en Portugees ook veel gesproken door immigratie en toerisme."
      },
      {
        question: "Klopt het dat mensen op pleinen de cirkeldans sardana dansen?",
        answer: "Waar",
        explanation: "De sardana is een Catalaanse rondedans waarbij mensen elkaars hand vasthouden in een kring, gedanst op Andorrese pleinen tijdens feesten. Het weerspiegelt de Catalaanse cultuur van het land."
      },
      {
        question: "Klopt het dat escudella een lichte zomersalade is?",
        answer: "Niet waar",
        explanation: "Escudella is een stevige wintersoep met vlees, worst en groenten, vaak met pasta of rijst. Het wordt meestal in twee gangen geserveerd: eerst de bouillon, dan het vlees en de groenten."
      },
      {
        question: "Klopt het dat Andorra door twee covorsten wordt bestuurd?",
        answer: "Waar",
        explanation: "Andorra is een parlementair covorstendom dat gezamenlijk wordt bestuurd door twee covorsten: de bisschop van Urgell (in Spanje) en de president van Frankrijk. Dit bestaat al sinds de 13e eeuw."
      },
      {
        question: "Klopt het dat Andorra hoog in de Pyreneeën ligt?",
        answer: "Waar",
        explanation: "Andorra ligt volledig in de Pyreneeën, met een gemiddelde hoogte van bijna 2.000 meter. De hoofdstad, Andorra la Vella, is met ongeveer 1.023 meter de hoogstgelegen hoofdstad van Europa."
      },
      {
        question: "Klopt het dat Andorra aan Duitsland grenst?",
        answer: "Niet waar",
        explanation: "Andorra ligt ingesloten tussen Frankrijk en Spanje en grenst niet aan Duitsland of enig ander land."
      }
    ]
  },
  ARM: {
    name: "Armenië",
    questions: [
      {
        question: "Klopt het dat Armenië een eigen, uniek alfabet heeft?",
        answer: "Waar",
        explanation: "Het Armeense alfabet werd in 405 na Christus gemaakt door Mesrop Masjtots en wordt alleen voor het Armeens gebruikt. Het telde oorspronkelijk 36 letters en lijkt op geen enkel ander schrift."
      },
      {
        question: "Van welk hout wordt het blaasinstrument de duduk gemaakt?",
        answer: "Abrikozenhout",
        explanation: "De duduk is een dubbelriet-blaasinstrument dat traditioneel van abrikozenhout wordt gemaakt, een boom die sterk met Armenië wordt geassocieerd. De warme, weemoedige klank werd in 2005 door UNESCO erkend."
      },
      {
        question: "Klopt het dat gevulde wijnbladeren (tolma) in Armenië populair zijn?",
        answer: "Waar",
        explanation: "Tolma zijn wijnbladeren (of kool) gevuld met gehakt en rijst en gestoofd tot ze mals zijn. Het is een geliefd gerecht bij Armeense feesten en familiebijeenkomsten."
      },
      {
        question: "Klopt het dat mensen tijdens het feest Vardavar water over elkaar heen gooien?",
        answer: "Waar",
        explanation: "Vardavar wordt 98 dagen na Pasen gevierd, en mensen gooien dan vrolijk water over elkaar heen, zelfs over voorbijgangers. Het heeft een voorchristelijke oorsprong die samenhangt met water en de godin Astghik."
      },
      {
        question: "Welke besneeuwde berg staat symbool voor Armenië?",
        answer: "Berg Ararat",
        explanation: "De Ararat is de symbolische berg van Armenië en is zichtbaar vanuit Jerevan. Hij ligt tegenwoordig over de grens in Turkije en wordt traditioneel met de ark van Noach in verband gebracht."
      },
      {
        question: "Klopt het dat Armenië het eerste christelijke land ter wereld was?",
        answer: "Waar",
        explanation: "Armenië nam in 301 na Christus het christendom aan als staatsgodsdienst, traditioneel onder koning Tiridates III, waarmee het het eerste land ter wereld was dat dit deed, nog voor Rome."
      }
    ]
  },
  BIH: {
    name: "Bosnië en Herzegovina",
    questions: [
      {
        question: "Klopt het dat men in Bosnië een Slavische taal spreekt?",
        answer: "Waar",
        explanation: "Bosnisch, Kroatisch en Servisch zijn standaardvarianten van dezelfde Zuid-Slavische taal en zijn onderling verstaanbaar. Ze verschillen in enkele woorden en in het gebruikte schrift (Latijn of Cyrillisch)."
      },
      {
        question: "Hoe heet de melancholische zangstijl uit Bosnië?",
        answer: "Sevdah",
        explanation: "Sevdah (of sevdalinka) is een stijl van Bosnische liefdesliederen vol verlangen en melancholie. Het woord komt uit het Turks en Arabisch voor “liefde” of “verlangen”, wat de Ottomaanse invloed weerspiegelt."
      },
      {
        question: "Klopt het dat ćevapi kleine gegrilde gehaktrolletjes zijn?",
        answer: "Waar",
        explanation: "Ćevapi zijn kleine, gegrilde worstjes zonder vel van gehakt, meestal geserveerd in plat brood (somun) met gesnipperde ui en kajmak (een romig zuivelbeleg). Het is het kenmerkende Bosnische gerecht."
      },
      {
        question: "Klopt het dat men in Bosnië koffie zet in een koperen kannetje (džezva)?",
        answer: "Waar",
        explanation: "Bosnische koffie wordt gezet in een klein koperen kannetje, een džezva, en geserveerd met een suikerklontje of Turks fruit. Het is een langzaam, sociaal ritueel in plaats van een snelle drank."
      },
      {
        question: "Klopt het dat de beroemde oude stenen brug in de stad Mostar staat?",
        answer: "Waar",
        explanation: "De Stari Most (Oude Brug) in Mostar werd in 1566 door de Ottomanen gebouwd en in 1993 tijdens de oorlog verwoest. Hij werd herbouwd en heropend in 2004, en UNESCO nam hem in 2005 op de lijst."
      },
      {
        question: "Klopt het dat Bosnië een heel lange kust van 1.000 km heeft?",
        answer: "Niet waar",
        explanation: "Bosnië heeft maar zo’n 20 km kust, bij Neum aan de Adriatische Zee, dat dwars door Kroatisch gebied loopt. Dat is verre van 1.000 km."
      }
    ]
  },
  BGR: {
    name: "Bulgarije",
    questions: [
      {
        question: "Klopt het dat het Cyrillische schrift in Bulgarije is ontwikkeld?",
        answer: "Waar",
        explanation: "Het Cyrillische schrift werd aan het eind van de 9e eeuw in het Eerste Bulgaarse Rijk ontwikkeld, voortbouwend op het werk van de heiligen Cyrillus en Methodius. Bulgarije viert het alfabet op 24 mei."
      },
      {
        question: "Klopt het dat men in Bulgarije de doedelzak van geitenleer (gaida) bespeelt?",
        answer: "Waar",
        explanation: "De gaida is een doedelzak van geitenleer en komt veel voor in de Bulgaarse volksmuziek, vooral in het Rodopegebergte. Hij heeft een bourdonpijp en een melodiepijp."
      },
      {
        question: "Wat is Banitsa voor een gerecht?",
        answer: "Bladerdeeggebak met witte schapenkaas",
        explanation: "Banitsa bestaat uit lagen dun filodeeg met eieren en witte schapenkaas (sirene), goudbruin gebakken. Het is een veelgegeten ontbijt en een nieuwjaarstraditie, waarbij geluksbrengers in het gebak worden verstopt."
      },
      {
        question: "Klopt het dat mensen in de lente rood-witte touwtjes (martenitsa) aan elkaar geven?",
        answer: "Waar",
        explanation: "Op 1 maart wisselen Bulgaren rood-witte martenitsi uit voor gezondheid en een goed jaar, en dragen ze tot ze een ooievaar of een bloeiende boom zien. De traditie hoort bij Baba Marta, een volksfiguur van de lente."
      },
      {
        question: "Waarvoor staat de Bulgaarse Rozenvallei bekend?",
        answer: "De productie van rozenolie",
        explanation: "In de Rozenvallei bij Kazanlak groeien damascener rozen die in mei en juni worden geoogst, en Bulgarije is een belangrijke producent van rozenolie voor parfum. Elk jaar wordt er een rozenfestival gehouden."
      },
      {
        question: "Klopt het dat Bulgarije aan de Zwarte Zee ligt?",
        answer: "Waar",
        explanation: "De hele oostgrens van Bulgarije is de kust van de Zwarte Zee. Varna en Boergas zijn belangrijke havensteden en de kust heeft populaire badplaatsen."
      }
    ]
  },
  CYP: {
    name: "Cyprus",
    questions: [
      {
        question: "Welke twee talen worden op Cyprus gesproken?",
        answer: "Grieks en Turks",
        explanation: "Grieks en Turks zijn de twee officiële talen van Cyprus. Grieks wordt vooral in het zuiden gesproken, Turks in het noorden, en ook Engels wordt veel begrepen."
      },
      {
        question: "Klopt het dat Cyprioten dansen met glazen op hun hoofd?",
        answer: "Niet waar",
        explanation: "Cyprioten dansen traditioneel niet met glazen op hun hoofd, en dat is meer een toeristisch cliché. Cypriotische volksdansen als de sousta en syrtos zijn bekender."
      },
      {
        question: "Klopt het dat de kaas halloumi gegrild kan worden zonder te smelten?",
        answer: "Waar",
        explanation: "Halloumi heeft een hoog smeltpunt, dus hij kan worden gegrild of gebakken en blijft in vorm. Hij wordt traditioneel van schapen- en geitenmelk gemaakt en heeft een beschermde EU-status."
      },
      {
        question: "Klopt het dat men op Cyprus het waterfestival Kataklysmos viert?",
        answer: "Waar",
        explanation: "Kataklysmos, het “Zondvloedfeest”, wordt op Cyprus gevierd met Pinksteren, zo’n 50 dagen na Pasen. Mensen bespatten elkaar met water, en het herdenkt de zondvloed van Noach."
      },
      {
        question: "Klopt het dat zeeschildpadden hun eieren op de stranden van Cyprus leggen?",
        answer: "Waar",
        explanation: "Groene en onechte karetschildpadden komen aan land om op de stranden van Cyprus eieren te leggen, vooral in het Akamas-gebied. Beschermingsprogramma’s bewaken de nesten."
      },
      {
        question: "Klopt het dat Cyprus een schiereiland op het vasteland is?",
        answer: "Niet waar",
        explanation: "Cyprus is een eiland, het op twee na grootste van de Middellandse Zee na Sicilië en Sardinië. Het ligt ten zuiden van Turkije en ten westen van Syrië en Libanon."
      }
    ]
  },
  EST: {
    name: "Estland",
    questions: [
      {
        question: "Klopt het dat de Estse taal op de Finse taal lijkt?",
        answer: "Waar",
        explanation: "Estisch en Fins zijn beide Finse talen binnen de Oeraalse familie en delen veel woorden en grammaticale kenmerken. Sprekers kunnen elkaars taal vrij gemakkelijk oppikken."
      },
      {
        question: "Klopt het dat er in Estland regelmatig een massaal zangfestival plaatsvindt?",
        answer: "Waar",
        explanation: "Het Estse Zangfestival (Laulupidu) vindt ongeveer elke vijf jaar plaats in Tallinn, met tienduizenden zangers en een enorm publiek. Het speelde een centrale rol in de “Zingende Revolutie” die leidde tot onafhankelijkheid van de Sovjet-Unie."
      },
      {
        question: "Klopt het dat donker roggebrood belangrijk is in de Estse keuken?",
        answer: "Waar",
        explanation: "Donker roggebrood (leib) is een basis van de Estse keuken, met een compacte, licht zure smaak. Het wordt bij de meeste maaltijden gegeten en wordt gezien als symbool van thuis."
      },
      {
        question: "Klopt het dat Esten vrijwel alles digitaal online regelen?",
        answer: "Waar",
        explanation: "Estland staat bekend als digitale samenleving: bijna alle overheidsdiensten zijn online, het bood e-residency aan buitenlanders, en online stemmen kan sinds 2005. Alleen zaken als trouwen en scheiden vragen nog om een bezoek ter plaatse."
      },
      {
        question: "Klopt het dat meer dan 40% van Estland met bos is bedekt?",
        answer: "Waar",
        explanation: "Ongeveer de helft van Estland is bos, ruim boven de 40%. Bossen en venen bedekken een groot deel van het land."
      },
      {
        question: "Wat is de hoofdstad van Estland?",
        answer: "Tallinn",
        explanation: "Tallinn is de hoofdstad en grootste stad van Estland, aan de Finse Golf, zo’n 80 km ten zuiden van Helsinki. De middeleeuwse oude stad staat op de UNESCO-Werelderfgoedlijst."
      }
    ]
  },
  GEO: {
    name: "Georgië",
    questions: [
      {
        question: "Klopt het dat het Georgisch een eigen, sierlijk alfabet heeft?",
        answer: "Waar",
        explanation: "Georgisch heeft een eigen schrift, Mkhedruli, met 33 letters. Het is niet verwant aan het Latijnse of Cyrillische alfabet en werd in 2016 aan de UNESCO-lijst van immaterieel erfgoed toegevoegd."
      },
      {
        question: "Klopt het dat de Georgische meerstemmige zang op de UNESCO-lijst staat?",
        answer: "Waar",
        explanation: "De Georgische meerstemmige zang, waarbij meerdere onafhankelijke stemmen samen zingen, werd door UNESCO erkend als meesterwerk van immaterieel erfgoed. Het is een van de oudste meerstemmige tradities ter wereld."
      },
      {
        question: "Wat voor gerecht is khachapuri?",
        answer: "Brood gevuld met gesmolten kaas en ei",
        explanation: "Khachapuri is een Georgisch brood gevuld met gesmolten kaas. De Adjaarse versie is bootvormig, met een rauw ei en boter erop die je door de kaas roert."
      },
      {
        question: "Klopt het dat men in Georgië al duizenden jaren wijn laat rijpen in ondergrondse kleipotten?",
        answer: "Waar",
        explanation: "Georgiërs laten wijn gisten in grote ingegraven kleivaten, qvevri genoemd, een methode van zo’n 8.000 jaar oud die UNESCO in 2013 erkende. Georgië wordt vaak de bakermat van de wijn genoemd."
      },
      {
        question: "Klopt het dat Georgië in de bergen van de Kaukasus ligt?",
        answer: "Waar",
        explanation: "Georgië ligt in de Kaukasus, tussen de Zwarte Zee en de Kaspische Zee, met het Groot-Kaukasusgebergte langs de noordgrens. De Sjchara, met 5.193 m, is een van de hoogste toppen."
      },
      {
        question: "Klopt het dat Georgië in Zuid-Amerika ligt?",
        answer: "Niet waar",
        explanation: "Het land Georgië ligt in de Kaukasus, waar Europa en Azië samenkomen, en grenst aan Rusland, Turkije, Armenië en Azerbeidzjan. Mensen verwarren het vaak met de Amerikaanse staat Georgia."
      }
    ]
  },
  LVA: {
    name: "Letland",
    questions: [
      {
        question: "Klopt het dat het Lets tot de Baltische talen behoort?",
        answer: "Waar",
        explanation: "Lets en Litouws zijn de twee overgebleven Baltische talen, een tak van de Indo-Europese familie die los staat van de Slavische en Germaanse. Het Lets heeft veel archaïsche kenmerken behouden."
      },
      {
        question: "Hoe heten de korte Letse volksliedjes?",
        answer: "Dainas",
        explanation: "Dainas zijn korte Letse volksliedjes, meestal van vier regels, en de traditie omvat meer dan een miljoen teksten. Ze werden verzameld door Krišjānis Barons, en de collectie staat in het UNESCO-register Memory of the World."
      },
      {
        question: "Klopt het dat men in Letland traditioneel grijze erwten met spek eet?",
        answer: "Waar",
        explanation: "Grijze erwten met spek (pelēkie zirņi ar speķi) is een traditioneel Lets gerecht, vooral populair met Kerst. Het is simpel, stevig en wordt gezien als nationaal gerecht."
      },
      {
        question: "Klopt het dat men in Letland het midzomerfeest viert met kampvuren?",
        answer: "Waar",
        explanation: "Midzomer (Jāņi of Līgo) wordt gevierd op 23–24 juni met kampvuren, bloemen- en eikenbladkransen, en traditioneel eten als karwijkaas en bier. Het is een van de grootste feestdagen van Letland."
      },
      {
        question: "Welke fossiele hars spoelt er aan op de Letse stranden?",
        answer: "Barnsteen",
        explanation: "Barnsteen is gefossiliseerde boomhars, miljoenen jaren oud, en spoelt na stormen aan op Letse stranden aan de Oostzee. De Baltische barnsteen wordt al sinds de oudheid verhandeld, wat hem de bijnaam “Baltisch goud” opleverde."
      },
      {
        question: "Wat is de hoofdstad van Letland?",
        answer: "Riga",
        explanation: "Riga is de hoofdstad en grootste stad van Letland en de grootste stad van de drie Baltische staten. Het historische centrum staat op de UNESCO-lijst, en de stad heeft een van de grootste collecties jugendstilgebouwen in Europa."
      }
    ]
  },
  LIE: {
    name: "Liechtenstein",
    questions: [
      {
        question: "Welke taal spreekt men in Liechtenstein?",
        answer: "Duits",
        explanation: "Duits is de officiële taal van Liechtenstein, en in het dagelijks leven spreekt men een Alemannisch dialect, nauw verwant aan Zwitserse en Vorarlberger dialecten."
      },
      {
        question: "Klopt het dat Liechtenstein een eigen, groot leger heeft?",
        answer: "Niet waar",
        explanation: "Liechtenstein schafte zijn leger in 1868 af en heeft er sindsdien geen meer. De politie zorgt voor de veiligheid, en het land vertrouwt voor bescherming op zijn buren, vooral Zwitserland."
      },
      {
        question: "Klopt het dat käsknöpfle deegknopjes met kaas zijn?",
        answer: "Waar",
        explanation: "Käsknöpfle zijn kleine deegknopjes, vergelijkbaar met spätzle, gemengd met sterke lokale kaas en bestrooid met gebakken uien. Ze worden meestal met appelmoes geserveerd en zijn een klassieker uit Liechtenstein."
      },
      {
        question: "Klopt het dat het staatshoofd van Liechtenstein een prins is?",
        answer: "Waar",
        explanation: "Liechtenstein is een constitutionele monarchie met een erfelijke prins als staatshoofd, en de prins heeft meer echte politieke macht dan de meeste Europese vorsten."
      },
      {
        question: "Klopt het dat Liechtenstein tussen Zwitserland en Oostenrijk ligt?",
        answer: "Waar",
        explanation: "Liechtenstein is een klein land dat ingeklemd ligt tussen Zwitserland in het westen (langs de Rijn) en Oostenrijk in het oosten. Het gebruikt de Zwitserse frank als munt."
      },
      {
        question: "Klopt het dat Liechtenstein aan zee grenst?",
        answer: "Niet waar",
        explanation: "Liechtenstein heeft geen kust, en zijn buurlanden ook niet. Daarmee is het een van de slechts twee “dubbel door land omsloten” landen ter wereld, de andere is Oezbekistan."
      }
    ]
  },
  LTU: {
    name: "Litouwen",
    questions: [
      {
        question: "Klopt het dat het Litouws een van de oudste nog levende talen is?",
        answer: "Waar",
        explanation: "Litouws heeft veel oude kenmerken behouden die andere Indo-Europese talen zijn kwijtgeraakt, en is daarmee een van de oudste levende Indo-Europese talen. Taalkundigen gebruiken het om de gereconstrueerde voorouder van de familie te bestuderen."
      },
      {
        question: "Hoe heten de traditionele meerstemmige Litouwse liederen?",
        answer: "Sutartinės",
        explanation: "Sutartinės zijn meerstemmige liederen die vooral door vrouwen worden gezongen, vaak in canon met bewust botsende intervallen. Ze komen uit het noordoosten van Litouwen en werden in 2010 door UNESCO erkend."
      },
      {
        question: "Waarom lijken cepelinai (knoedels) op zeppelins?",
        answer: "Vanwege hun grote, langwerpige vorm",
        explanation: "Cepelinai zijn grote aardappelknoedels gevuld met vlees of kaas. Ze danken hun naam aan hun ovale vorm, die lijkt op de zeppelins die in de jaren 20 en 30 populair waren."
      },
      {
        question: "Klopt het dat men in Litouwen het midzomerfeest Joninės viert?",
        answer: "Waar",
        explanation: "Joninės (Sint-Jansdag, ook Rasos genoemd) wordt gevierd op 23–24 juni met kampvuren, bloemenkransen en volksliederen rond de zomerzonnewende. Het is een van de oudste tradities van Litouwen."
      },
      {
        question: "Klopt het dat de Koerse Schoorwal met zandduinen in Litouwen ligt?",
        answer: "Waar",
        explanation: "De Koerse Schoorwal is een smalle strook zandduinen tussen de Oostzee en een haf, gedeeld door Litouwen en de Russische regio Kaliningrad. De duinen worden tot ongeveer 60 m hoog en het gebied staat sinds 2000 op de UNESCO-lijst."
      },
      {
        question: "Wat is de hoofdstad van Litouwen?",
        answer: "Vilnius",
        explanation: "Vilnius is de hoofdstad van Litouwen, en zijn barokke oude stad behoort tot de grootste bewaard gebleven middeleeuwse binnensteden in Noord-Europa. Het staat op de UNESCO-Werelderfgoedlijst."
      }
    ]
  },
  LUX: {
    name: "Luxemburg",
    questions: [
      {
        question: "Hoeveel officiële talen heeft Luxemburg?",
        answer: "3 talen",
        explanation: "Luxemburg heeft drie officiële talen: Luxemburgs (de nationale taal), Frans (vooral voor wetgeving) en Duits. De meeste mensen spreken ze alle drie, vaak ook Engels."
      },
      {
        question: "Klopt het dat Luxemburg een rijke blaasmuziektraditie heeft?",
        answer: "Waar",
        explanation: "Luxemburg heeft een sterke traditie van blaas- en koperblaasorkesten, en veel dorpen hebben hun eigen harmonie of fanfare. Ze spelen bij feesten, optochten en nationale evenementen."
      },
      {
        question: "Klopt het dat judd mat gaardebounen gerookt varkensvlees met tuinbonen is?",
        answer: "Waar",
        explanation: "Judd mat Gaardebounen is gerookte varkensnek met tuinbonen in een romige saus, meestal met aardappelen. Het wordt algemeen gezien als het nationale gerecht van Luxemburg."
      },
      {
        question: "Klopt het dat de leider van het land een groothertog is?",
        answer: "Waar",
        explanation: "Luxemburg is een groothertogdom, met een groothertog of groothertogin als staatshoofd, en het enige soevereine groothertogdom ter wereld. Het is een constitutionele monarchie."
      },
      {
        question: "Klopt het dat de regio Mullerthal bekendstaat als het Klein Zwitserland van Luxemburg?",
        answer: "Waar",
        explanation: "De Mullerthal-regio in het oosten van Luxemburg staat bekend als “het Klein Zwitserland van Luxemburg” vanwege zijn zandsteenformaties, bossen en kloven. Het is een populair wandelgebied met een langeafstandspad."
      },
      {
        question: "Klopt het dat Luxemburg het armste land van Europa is?",
        answer: "Niet waar",
        explanation: "Luxemburg is per hoofd van de bevolking een van de rijkste landen ter wereld, dankzij de financiële sector, EU-instellingen en industrie. De armste Europese landen liggen elders, zoals Moldavië."
      }
    ]
  },
  MLT: {
    name: "Malta",
    questions: [
      {
        question: "Klopt het dat het Maltees de enige Semitische taal in Europa is?",
        answer: "Waar",
        explanation: "Maltees is ontstaan uit het Arabisch, via het Arabisch dat op Sicilië werd gesproken, maar wordt in het Latijnse alfabet geschreven en bevat veel Italiaanse en Engelse woorden. Het is de enige Semitische taal die een officiële EU-taal is."
      },
      {
        question: "Klopt het dat għana een traditionele Maltese zangstijl is?",
        answer: "Waar",
        explanation: "Għana is een volkszangtraditie in het Maltees, vaak gezongen in geïmproviseerde duels (spirtu pront), begeleid door gitaar. De letter “għ” is een kenmerkende Maltese spelling."
      },
      {
        question: "Wat zit er in het bladerdeeggebakje pastizzi?",
        answer: "Ricotta of erwtenpuree",
        explanation: "Pastizzi zijn bladerdeeggebakjes gevuld met ricotta of erwtenpuree (piżelli). Het is de klassieke, goedkope snack van Malta, verkocht in kleine winkeltjes die pastizzeria’s heten."
      },
      {
        question: "Klopt het dat dorpen op Malta veel vuurwerk afsteken bij zomerfeesten?",
        answer: "Waar",
        explanation: "Maltese dorpen houden jaarlijks een festa ter ere van hun beschermheilige, vooral in de zomer, met fanfares, processies en uitgebreid vuurwerk. Vuurwerk is een punt van lokale trots."
      },
      {
        question: "Klopt het dat het water bij de Blue Lagoon helderblauw is?",
        answer: "Waar",
        explanation: "De Blue Lagoon op het eiland Comino heeft ondiep, turquoise water boven wit zand. De levendige kleur maakt het een van de meest gefotografeerde en drukste plekken van Malta."
      },
      {
        question: "Klopt het dat Malta een eilandstaat in de Middellandse Zee is?",
        answer: "Waar",
        explanation: "Malta is een eilandstaat die bestaat uit Malta, Gozo en Comino, ten zuiden van Sicilië. Het is qua oppervlakte de kleinste EU-lidstaat."
      }
    ]
  },
  MDA: {
    name: "Moldavië",
    questions: [
      {
        question: "Klopt het dat de taal van Moldavië op het Roemeens lijkt?",
        answer: "Waar",
        explanation: "De taal van Moldavië is in feite Roemeens, en in de grondwet heet ze ook Roemeens. In de Sovjettijd werd ze in Cyrillisch geschreven en “Moldavisch” genoemd, daarom was de terminologie lang omstreden."
      },
      {
        question: "Klopt het dat Lăutari-muzikanten vrolijke volksmuziek maken?",
        answer: "Waar",
        explanation: "Lăutari zijn professionele volksmuzikanten die levendige, vrolijke muziek spelen op bruiloften en festivals, vooral op viool, accordeon en cimbalom. De traditie wordt met Roemenië gedeeld."
      },
      {
        question: "Wat voor vulling zit er vaak in plăcintă-deegtaartjes?",
        answer: "Kwark, kool of kersen",
        explanation: "Plăcintă zijn gebakken of gefrituurde taartjes met vullingen als kwark, kool, aardappel, pompoen of kersen. Ze zijn een basis van de Moldavische en Roemeense keuken."
      },
      {
        question: "Klopt het dat men in Moldavië jaarlijks de Nationale Wijndag viert?",
        answer: "Waar",
        explanation: "Nationale Wijndag wordt vroeg in oktober gehouden, rond het eerste weekend van de maand, met festivals in Chișinău. Wijn is een belangrijk deel van de Moldavische identiteit en economie."
      },
      {
        question: "Klopt het dat Moldavië reusachtige ondergrondse wijnkelders heeft?",
        answer: "Waar",
        explanation: "Moldavië heeft enorme ondergrondse wijnkelders. Mileștii Mici heeft ongeveer 200 km aan tunnels en bevat een van de grootste wijncollecties ter wereld, terwijl Cricova een eigen ondergrondse “wijnstad” heeft."
      },
      {
        question: "Klopt het dat Moldavië aan de Atlantische Oceaan ligt?",
        answer: "Niet waar",
        explanation: "Moldavië ligt ingesloten tussen Roemenië en Oekraïne, zonder kust, en de Atlantische Oceaan is ver weg."
      }
    ]
  },
  MCO: {
    name: "Monaco",
    questions: [
      {
        question: "Wat is de officiële taal van Monaco?",
        answer: "Frans",
        explanation: "Frans is de officiële taal van Monaco. De lokale Monegaskische taal wordt op school onderwezen, en Italiaans en Engels worden ook veel gesproken."
      },
      {
        question: "Klopt het dat het beroemde circusfestival in Monaco plaatsvindt?",
        answer: "Waar",
        explanation: "Het Internationale Circusfestival van Monte Carlo, in 1974 opgericht door prins Rainier III, wordt elk jaar in Monaco gehouden. Het is een van de meest prestigieuze circusevenementen ter wereld."
      },
      {
        question: "Klopt het dat barbagiuan een gefrituurd hapje met snijbiet is?",
        answer: "Waar",
        explanation: "Barbagiuan is een klein gefrituurd gebakje gevuld met snijbiet, ricotta en parmezaan. Het is een traditioneel Monegaskisch hapje, vaak geserveerd bij feesten."
      },
      {
        question: "Klopt het dat er jaarlijks Formule 1-wagens door de straten van Monaco rijden?",
        answer: "Waar",
        explanation: "De Grand Prix van Monaco wordt elk jaar gehouden op de openbare straten van Monaco, met beroemde plekken als het Casinoplein en een scherpe haarspeldbocht. Het is een hoogtepunt van het Formule 1-seizoen."
      },
      {
        question: "Klopt het dat Monaco aan de Franse Rivièra ligt?",
        answer: "Waar",
        explanation: "Monaco ligt aan de Franse Rivièra (Côte d’Azur), aan de Middellandse Zee, aan de landzijde omringd door Frankrijk. De beroemde wijk Monte Carlo staat bekend om zijn casino."
      },
      {
        question: "Klopt het dat Monaco na Vaticaanstad het kleinste land ter wereld is?",
        answer: "Waar",
        explanation: "Met iets meer dan 2 km² is Monaco na Vaticaanstad (ongeveer 0,44 km²) het op één na kleinste land ter wereld. Het is ook een van de dichtstbevolkte."
      }
    ]
  },
  MNE: {
    name: "Montenegro",
    questions: [
      {
        question: "Wat betekent de landnaam Montenegro?",
        answer: "Zwarte Berg",
        explanation: "“Montenegro” is Italiaans (Venetiaans) voor “Zwarte Berg”. De lokale naam, Crna Gora, betekent hetzelfde en verwijst naar de donkere bossen die ooit de Lovćen bedekten."
      },
      {
        question: "Klopt het dat men in Montenegro de eensnarige viool gusle bespeelt?",
        answer: "Waar",
        explanation: "De gusle is een eensnarig strijkinstrument dat lange heldenverhalen over helden en geschiedenis begeleidt. Het is diep verbonden met de Montenegrijnse en Servische traditie."
      },
      {
        question: "Uit welk Montenegrijns bergdorp komt de beroemde gerookte ham?",
        answer: "Njeguši",
        explanation: "Het dorp Njeguši, op de hellingen van de Lovćen boven de Baai van Kotor, is beroemd om zijn gerookte ham (pršut) en kaas. Het is ook de voorouderlijke thuisbasis van het voormalige heersende huis van Montenegro."
      },
      {
        question: "Klopt het dat families hun beschermheilige (slava) vieren?",
        answer: "Waar",
        explanation: "Slava is de jaarlijkse viering van de beschermheilige van een familie, meestal in de orthodoxe traditie, met een rituele broodsoort en gasten. In Servië werd het in 2014 op de UNESCO-erfgoedlijst gezet."
      },
      {
        question: "Klopt het dat Montenegro een diepe, fjordachtige baai heeft (de Baai van Kotor)?",
        answer: "Waar",
        explanation: "De Baai van Kotor is een kronkelende, diepe inham omringd door steile bergen, vaak Europa’s zuidelijkste fjord genoemd. Technisch gezien is het een overstroomd riviercanyon, en het staat sinds 1979 op de UNESCO-lijst."
      },
      {
        question: "Klopt het dat Montenegro in Oost-Azië ligt?",
        answer: "Niet waar",
        explanation: "Montenegro ligt in Zuidoost-Europa, aan de Adriatische kust van de Balkan. Oost-Azië ligt duizenden kilometers verderop, en Montenegro werd in 2006 onafhankelijk."
      }
    ]
  },
  MKD: {
    name: "Noord-Macedonië",
    questions: [
      {
        question: "Klopt het dat het Macedonisch het Cyrillische schrift gebruikt?",
        answer: "Waar",
        explanation: "Macedonisch wordt geschreven in het Cyrillisch, met 31 letters, waaronder aparte letters als Ѓ, Ќ en Ѕ. De moderne standaard werd in 1945 vastgelegd."
      },
      {
        question: "Klopt het dat men grote houten trommels (tapan) bespeelt?",
        answer: "Waar",
        explanation: "De tapan is een grote tweezijdige trommel die met een mallet en een stok wordt bespeeld. Hij wordt meestal samen met de zurla, een hobo-achtig instrument, gespeeld op bruiloften en feesten."
      },
      {
        question: "Wat voor gerecht is tavče gravče?",
        answer: "Witte bonen gegaard in een aarden pot",
        explanation: "Tavče gravče is een gerecht van witte bonen die in een kleipot worden gebakken met ui, paprika en munt. Het wordt algemeen beschouwd als het nationale gerecht."
      },
      {
        question: "Klopt het dat traditionele dorpsbruiloften meerdere dagen duren?",
        answer: "Waar",
        explanation: "Traditionele dorpsbruiloften duurden vroeger meerdere dagen, met muziek, dans (oro) en rituelen waarbij beide families betrokken waren. Veel gemeenschappen houden nog steeds enkele van deze tradities in ere."
      },
      {
        question: "Klopt het dat Noord-Macedonië een oud bergmeer heeft (het Meer van Ohrid)?",
        answer: "Waar",
        explanation: "Het Meer van Ohrid is een van de oudste en diepste meren van Europa, naar schatting meer dan een miljoen jaar oud. Het wordt gedeeld met Albanië, heeft veel soorten die nergens anders voorkomen, en staat op de UNESCO-lijst."
      },
      {
        question: "Wat is de hoofdstad van Noord-Macedonië?",
        answer: "Skopje",
        explanation: "Skopje is de hoofdstad en grootste stad van Noord-Macedonië, aan de Vardar. Moeder Teresa werd er geboren, en de Stenen Brug is een bezienswaardigheid."
      }
    ]
  },
  SMR: {
    name: "San Marino",
    questions: [
      {
        question: "Welke taal spreekt men in San Marino?",
        answer: "Italiaans",
        explanation: "Italiaans is de officiële taal van San Marino, dat volledig door Italië wordt omringd. Inwoners spreken ook een Romagnools dialect."
      },
      {
        question: "Klopt het dat muzikanten in middeleeuwse kleding trommelen?",
        answer: "Waar",
        explanation: "San Marino houdt middeleeuwse festivals met deelnemers in kostuums, waaronder trommelaars en vlaggenzwaaiers. Het historische centrum vormt een perfecte achtergrond."
      },
      {
        question: "Klopt het dat torta tre monti een wafeltaart met laagjes chocolade is?",
        answer: "Waar",
        explanation: "Torta Tre Monti bestaat uit dunne wafels met lagen chocolade-hazelnootcrème, bedekt met chocolade. De naam verwijst naar de drie torens van San Marino op de Monte Titano."
      },
      {
        question: "Klopt het dat men wedstrijden in kruisboogschieten houdt?",
        answer: "Waar",
        explanation: "Kruisboogschieten is een oude traditie in San Marino, beoefend in wedstrijden en ceremonies, en het korps van kruisboogschutters neemt deel aan officiële evenementen."
      },
      {
        question: "Klopt het dat San Marino op de berg Monte Titano met drie torens ligt?",
        answer: "Waar",
        explanation: "Het historische centrum van San Marino staat op de Monte Titano, bekroond met drie torens (Guaita, Cesta en Montale). Het zou de oudste republiek ter wereld zijn, en UNESCO plaatste het gebied in 2008 op de lijst."
      },
      {
        question: "Klopt het dat San Marino ingesloten ligt in Spanje?",
        answer: "Niet waar",
        explanation: "San Marino is een door land omsloten enclave die volledig door Italië wordt omringd, tussen de regio’s Emilia-Romagna en Marche. Het heeft geen grens met Spanje."
      }
    ]
  },
  SRB: {
    name: "Servië",
    questions: [
      {
        question: "Klopt het dat het Servisch zowel het Cyrillische als het Latijnse alfabet gebruikt?",
        answer: "Waar",
        explanation: "Servisch is een tweeschriftige taal: het gebruikt zowel het Cyrillische als het Latijnse alfabet. Cyrillisch is het officiële schrift, maar Latijn wordt ook veel in het dagelijks leven gebruikt."
      },
      {
        question: "Klopt het dat Servië bekendstaat om opzwepende koperblazers (brassbands)?",
        answer: "Waar",
        explanation: "Servische brassbands staan bekend om hun snelle, opzwepende muziek, en het Guča Trumpet Festival trekt elk jaar enorme menigten. Balkanbrass is een belangrijk onderdeel van Servische feesten."
      },
      {
        question: "Klopt het dat ćevapčići gegrilde gehaktrolletjes zijn?",
        answer: "Waar",
        explanation: "Ćevapčići zijn kleine gegrilde rolletjes gehakt, meestal geserveerd in plat brood (lepinja) met ui en soms kajmak. Ze zijn een favoriet op de hele Balkan."
      },
      {
        question: "Klopt het dat Servische families hun familiedag (slava) vieren?",
        answer: "Waar",
        explanation: "Slava is de Servische familieviering van de dag van de beschermheilige, gevierd met rituele broodsoort en een feestmaal. Het werd in 2014 aan de UNESCO-erfgoedlijst toegevoegd."
      },
      {
        question: "Klopt het dat de Donau door de hoofdstad Belgrado stroomt?",
        answer: "Waar",
        explanation: "De Donau stroomt door Belgrado en ontmoet daar de Sava onder de vesting Kalemegdan. De naam van de stad betekent “witte stad”."
      },
      {
        question: "Klopt het dat de euro de officiële munteenheid van Servië is?",
        answer: "Niet waar",
        explanation: "De munt van Servië is de Servische dinar, omdat het geen deel uitmaakt van de eurozone. Het is kandidaat-lid van de EU, en de euro wordt informeel gebruikt voor sommige grote transacties."
      }
    ]
  },
  SVN: {
    name: "Slovenië",
    questions: [
      {
        question: "Klopt het dat de Sloveense taal de zeldzame dualis (tweevoud) heeft?",
        answer: "Waar",
        explanation: "Sloveens heeft een dualis, een grammaticale vorm voor precies twee van iets, naast enkelvoud en meervoud. Dat is zeldzaam bij moderne talen."
      },
      {
        question: "Klopt het dat de accordeon belangrijk is in Sloveense polkamuziek?",
        answer: "Waar",
        explanation: "De accordeon is centraal in de Sloveense volksmuziek, vooral in de polka en de Oberkrainer-stijl die beroemd werd door Slavko Avsenik. Hij blijft enorm populair bij Sloveense feesten."
      },
      {
        question: "Wat voor traditioneel gebak is potica?",
        answer: "Een gerolde cake gevuld met walnoten",
        explanation: "Potica is een gerolde gistcake met een zoete vulling, meestal walnoten, al bestaan er ook versies met dragon en maanzaad. Het is een traditionele feestelijke lekkernij en een Sloveens icoon."
      },
      {
        question: "Klopt het dat mensen zich verkleden als harige Kurents met bellen?",
        answer: "Waar",
        explanation: "Tijdens het carnaval van Ptuj verkleden mensen zich als Kurenti, in schapenvacht, met hoorns en grote koebellen, om de winter te verjagen en de lente te brengen. De traditie werd in 2017 door UNESCO erkend."
      },
      {
        question: "Klopt het dat het Meer van Bled, met een kerkje op een eiland, in Slovenië ligt?",
        answer: "Waar",
        explanation: "Het Meer van Bled is een gletsjermeer in de Juliaanse Alpen met een klein eiland waarop de Kerk van Maria-Tenhemelopneming staat. Bezoekers worden er met traditionele pletna-boten naartoe gebracht, en de lokale roomtaart is een favoriet bij toeristen."
      },
      {
        question: "Wat is de hoofdstad van Slovenië?",
        answer: "Ljubljana",
        explanation: "Ljubljana is de hoofdstad en grootste stad van Slovenië, bekend om de Drievoudige Brug, de Drakenbrug en het voetgangersvriendelijke centrum. In 2016 werd het uitgeroepen tot Europese Groene Hoofdstad."
      }
    ]
  },
  SVK: {
    name: "Slowakije",
    questions: [
      {
        question: "Klopt het dat men in Slowakije de Slowaakse taal spreekt?",
        answer: "Waar",
        explanation: "Slowaaks is de officiële taal van Slowakije en hoort bij de West-Slavische groep, dus het ligt heel dicht bij het Tsjechisch. In het zuiden woont ook een Hongaarstalige minderheid."
      },
      {
        question: "Welk instrument is de fujara?",
        answer: "Een gigantische houten herdersfluit",
        explanation: "De fujara is een heel lange herdersfluit, tot ongeveer 2 meter, die een diepe, indringende klank produceert door boventonen te gebruiken. UNESCO plaatste hem in 2005 op de lijst als meesterwerk van immaterieel erfgoed."
      },
      {
        question: "Wat voor kaas zit er op bryndzové halušky (knoedels)?",
        answer: "Schapenkaas",
        explanation: "Bryndzové halušky zijn aardappelknoedels met bryndza, een zachte, pittige schapenkaas, en worden bestrooid met gebakken spek. Het wordt gezien als het nationale gerecht van Slowakije."
      },
      {
        question: "Klopt het dat men in Slowakije in de zomer folkloristische feesten viert?",
        answer: "Waar",
        explanation: "Slowakije houdt in de zomer veel volksfeesten, zoals het Východná Folklore Festival. Daar zie je traditionele klederdracht, muziek en dans."
      },
      {
        question: "Hoe heet de bekende hoge bergketen in Slowakije?",
        answer: "De Hoge Tatra",
        explanation: "De Hoge Tatra (Vysoké Tatry) is het hoogste deel van de Karpaten, met toppen tot ongeveer 2.655 m, op de grens met Polen. Het is een belangrijk wandel- en skigebied."
      },
      {
        question: "Klopt het dat Praag de hoofdstad van Slowakije is?",
        answer: "Niet waar",
        explanation: "De hoofdstad van Slowakije is Bratislava, aan de Donau bij de Oostenrijkse en Hongaarse grens. Praag is de hoofdstad van Tsjechië, en de twee landen gingen in 1993 uit elkaar."
      }
    ]
  },
  VAT: {
    name: "Vaticaanstad",
    questions: [
      {
        question: "Klopt het dat het Latijn officieel wordt gebruikt in Vaticaanstad?",
        answer: "Waar",
        explanation: "Latijn wordt gebruikt voor officiële akten van de Heilige Stoel en in Vaticaanse documenten, terwijl Italiaans in het dagelijks leven wordt gebruikt. Er staat zelfs een pinautomaat in het Latijn in het Vaticaan."
      },
      {
        question: "Klopt het dat er orgelmuziek klinkt in de Sint-Pietersbasiliek?",
        answer: "Waar",
        explanation: "De Sint-Pieter heeft meerdere grote pijporgels, en orgelmuziek en koorzang horen bij de liturgie. Het Sixtijnse Kapelkoor is ook in het Vaticaan gevestigd."
      },
      {
        question: "Welke keuken eten de inwoners van Vaticaanstad?",
        answer: "De Italiaanse keuken",
        explanation: "Vaticaanstad ligt volledig binnen Rome, dus de inwoners eten grotendeels Italiaans. Vaticaanse winkels en cafés serveren typisch Romeinse en Italiaanse gerechten."
      },
      {
        question: "Wie is het staatshoofd van Vaticaanstad?",
        answer: "De paus",
        explanation: "De paus is het staatshoofd van Vaticaanstad en heeft er absolute macht, en is tevens de leider van de katholieke kerk. Hij wordt gekozen door de kardinalen."
      },
      {
        question: "Klopt het dat Vaticaanstad een eigen vliegveld met grote landingsbanen heeft?",
        answer: "Niet waar",
        explanation: "Vaticaanstad is maar ongeveer 0,44 km², dus er is geen ruimte voor een luchthaven. Er is alleen een kleine helikopterlandingsplaats, en bezoekers komen via de luchthavens van Rome."
      },
      {
        question: "Klopt het dat Vaticaanstad het kleinste land ter wereld is?",
        answer: "Waar",
        explanation: "Met ongeveer 0,44 km² en minder dan 1.000 inwoners is Vaticaanstad de kleinste soevereine staat ter wereld, zowel qua oppervlakte als bevolking. Het is kleiner dan veel stadsparken."
      }
    ]
  },
  BLR: {
    name: "Wit-Rusland",
    questions: [
      {
        question: "Klopt het dat men in Wit-Rusland zowel Wit-Russisch als Russisch spreekt?",
        answer: "Waar",
        explanation: "Wit-Russisch en Russisch zijn beide officiële talen. Russisch wordt in het dagelijks leven vaker gebruikt, terwijl Wit-Russisch wordt gestimuleerd in cultuur en onderwijs."
      },
      {
        question: "Klopt het dat men het hakkebord (cymbaly) bespeelt?",
        answer: "Waar",
        explanation: "Cymbaly zijn hakkebord-achtige dulcimers die worden bespeeld door met kleine hamertjes op de snaren te slaan. Ze komen veel voor in Wit-Russische volksensembles."
      },
      {
        question: "Wat zijn Draniki?",
        answer: "Aardappelpannenkoekjes",
        explanation: "Draniki zijn aardappelpannenkoekjes van geraspte aardappel, goudbruin gebakken en geserveerd met zure room. Aardappelen zijn een basis van de Wit-Russische keuken, dus dit is een nationale favoriet."
      },
      {
        question: "Klopt het dat men het Kupala-feest viert met kampvuren?",
        answer: "Waar",
        explanation: "Kupala (of Kupalle) wordt rond midzomer gevierd met kampvuren, over vlammen springen en bloemenkransen. De legende van de “varenbloem” hoort bij de folklore van die nacht."
      },
      {
        question: "Klopt het dat de Europese bizon in de oerbossen leeft?",
        answer: "Waar",
        explanation: "Het Białowieża-woud (Belovezjskaja Poesjtsja) is een van Europa’s laatste oerbossen en de thuishaven van de Europese bizon. Het ligt op de grens van Wit-Rusland en Polen en staat op de UNESCO-lijst."
      },
      {
        question: "Wat is de hoofdstad van Wit-Rusland?",
        answer: "Minsk",
        explanation: "Minsk is de hoofdstad en grootste stad van Wit-Rusland. De stad werd na de Tweede Wereldoorlog grotendeels herbouwd, dus architectuur uit de Sovjettijd domineert het centrum."
      }
    ]
  },
  RUS: {
    name: "Rusland",
    questions: [
      {
        question: "Klopt het dat de Russische taal het Cyrillische alfabet gebruikt?",
        answer: "Waar",
        explanation: "Russisch wordt geschreven in het Cyrillische alfabet, dat 33 letters heeft. Cyrillisch wordt ook gebruikt voor talen als Oekraïens, Bulgaars en Servisch."
      },
      {
        question: "Hoe heet het driehoekige snaarinstrument met drie snaren?",
        answer: "De balalaika",
        explanation: "De balalaika is een Russisch volksinstrument met een driehoekige klankkast en drie snaren. Hij komt in verschillende maten voor en wordt vaak in volksorkesten gespeeld."
      },
      {
        question: "Klopt het dat pelmeni gekookte deegkussentjes met gehakt zijn?",
        answer: "Waar",
        explanation: "Pelmeni zijn kleine dumplings gevuld met gehakt en gekookt, meestal geserveerd met zure room of azijn. Ze worden geassocieerd met Siberië en de Oeral."
      },
      {
        question: "Hoe heten de houten, beschilderde poppetjes die in elkaar passen?",
        answer: "Matroesjka’s",
        explanation: "Matroesjka’s zijn holle houten poppen die in elkaar passen, vaak vijf tot acht poppen. De eerste set werd in de jaren 1890 gemaakt, en ze zijn een symbool van Rusland geworden."
      },
      {
        question: "Klopt het dat het Siberische Baikalmeer het diepste meer ter wereld is?",
        answer: "Waar",
        explanation: "Het Baikalmeer in Siberië is het diepste meer ter wereld, met ongeveer 1.640 meter, en ook het oudste. Het bevat ruwweg een vijfde van het onbevroren zoetwater aan het aardoppervlak."
      },
      {
        question: "Klopt het dat Rusland het kleinste land ter wereld is?",
        answer: "Niet waar",
        explanation: "Rusland is qua oppervlakte het grootste land ter wereld, met ongeveer 17 miljoen km². Het beslaat 11 tijdzones, en het kleinste land is Vaticaanstad."
      }
    ]
  },
  JPN: {
    name: "Japan",
    questions: [
      {
        question: "Klopt het dat de Japanse taal drie verschillende schriftsoorten gebruikt?",
        answer: "Waar",
        explanation: "Japans gebruikt kanji (van Chinese oorsprong), plus hiragana en katakana (lettergreepschriften). Alle drie worden in gewone zinnen door elkaar gebruikt, en ook Latijnse letters (rōmaji) komen voor."
      },
      {
        question: "Hoe heten de grote, houten, traditionele Japanse trommels?",
        answer: "Taiko-trommels",
        explanation: "Taiko zijn grote Japanse trommels die in ensembles worden bespeeld op festivals en bij tempels. Moderne taikogroepen geven energieke concerten over de hele wereld."
      },
      {
        question: "Klopt het dat sushi wordt gemaakt van gekookte rijst, vaak met vis of zeewier?",
        answer: "Waar",
        explanation: "Sushi gebruikt rijst die met azijn is gekruid, en het beleg verschilt: rauwe vis, gegaarde ingrediënten, groenten of ei. Veel soorten zijn omwikkeld met zeewier, dus er zit niet altijd vis in."
      },
      {
        question: "Hoe noemt men het bewonderen van de kersenbloesem in de lente?",
        answer: "Hanami",
        explanation: "Hanami betekent “bloemen kijken” en verwijst naar picknicken onder de kersenbloesems in de lente, meestal van eind maart tot april. De gewoonte gaat meer dan duizend jaar terug."
      },
      {
        question: "Klopt het dat de berg Fuji een actieve vulkaan met een besneeuwde top is?",
        answer: "Waar",
        explanation: "De Fuji is met 3.776 m de hoogste berg van Japan en een actieve vulkaan, met zijn laatste uitbarsting in 1707. De besneeuwde kegel is een blijvend symbool, en UNESCO plaatste hem in 2013 op de lijst."
      },
      {
        question: "Klopt het dat Japan op het vasteland van Azië ligt?",
        answer: "Niet waar",
        explanation: "Japan is een archipel van ongeveer 6.800 eilanden voor de oostkust van Azië. De vier hoofdeilanden zijn Honshu, Hokkaido, Kyushu en Shikoku."
      }
    ]
  },
  CHN: {
    name: "China",
    questions: [
      {
        question: "Klopt het dat het Mandarijn-Chinees duizenden karakters heeft in plaats van een alfabet?",
        answer: "Waar",
        explanation: "Het Chinees gebruikt karakters (hanzi), die elk een woord of betekeniseenheid voorstellen, in plaats van een alfabet. Gebruikers met onderwijs kennen er enkele duizenden, en pinyin is een systeem met Latijnse letters voor de uitspraak."
      },
      {
        question: "Klopt het dat de erhu een traditioneel, tweesnarig Chinees instrument is?",
        answer: "Waar",
        explanation: "De erhu is een strijkinstrument met twee snaren, soms de “Chinese viool” genoemd. De strijkstok loopt tussen de snaren door, en de klank wordt vaak vergeleken met een menselijke stem."
      },
      {
        question: "Klopt het dat Chinezen hun maaltijden eten met mes en vork?",
        answer: "Niet waar",
        explanation: "Eetstokjes worden in China al meer dan 3.000 jaar gebruikt en zijn de normale manier van eten. Messen worden vooral in de keuken gebruikt, niet aan tafel."
      },
      {
        question: "Met welke kleur lampions viert men het Chinees Nieuwjaar?",
        answer: "Rode lampions",
        explanation: "Rode lampions worden tijdens het Chinese nieuwjaar opgehangen omdat rood staat voor geluk en voorspoed en kwaad zou verjagen. Het Lantaarnfestival sluit de viering af."
      },
      {
        question: "Welk bekend zwart-wit dier dat bamboe eet komt uit China?",
        answer: "De reuzenpanda",
        explanation: "De reuzenpanda leeft in de bergen van Sichuan en naburige provincies en eet grote hoeveelheden bamboe. Ongeveer 1.900 leven in het wild, en hij is het nationale symbool van China."
      },
      {
        question: "Hoeveel kilometer lang is de Chinese Muur ongeveer (duizenden km of 10 km)?",
        answer: "Duizenden kilometers",
        explanation: "Als je alle takken en delen meetelt die in de loop van vele dynastieën zijn gebouwd, is de Grote Muur meer dan 20.000 km lang. De bekende delen uit de Ming-tijd zijn korter, maar nog steeds duizenden kilometers."
      }
    ]
  },
  IND: {
    name: "India",
    questions: [
      {
        question: "Klopt het dat er in India maar één enkele taal wordt gesproken?",
        answer: "Niet waar",
        explanation: "India heeft op nationaal niveau twee officiële talen (Hindi en Engels) en 22 talen die in de grondwet worden erkend. In totaal zijn er honderden talen en dialecten."
      },
      {
        question: "Welk lang, traditioneel snaarinstrument werd beroemd door Ravi Shankar?",
        answer: "De sitar",
        explanation: "Ravi Shankar was een meester op de sitar, een tokkelinstrument met een lange hals. Hij introduceerde de Indiase klassieke muziek bij het westerse publiek en beïnvloedde George Harrison van The Beatles."
      },
      {
        question: "Klopt het dat het Indiase platbrood naan wordt gebakken in een kleioven (tandoor)?",
        answer: "Waar",
        explanation: "Naan is gerezen platbrood dat tegen de binnenwand van een tandoor wordt gebakken, een cilindervormige kleioven die met houtskool of hout wordt verhit. De intense hitte laat het brood opzwellen en licht verbranden."
      },
      {
        question: "Hoe heet het voorjaarsfeest waarbij mensen met gekleurd poeder gooien?",
        answer: "Holi",
        explanation: "Holi is het lentefeest van de kleuren, waarbij mensen gekleurd poeder en water naar elkaar gooien. Het viert de overwinning van het goede op het kwade en de komst van de lente."
      },
      {
        question: "Klopt het dat de heilige rivier de Ganges door het noorden van India stroomt?",
        answer: "Waar",
        explanation: "De Ganges ontspringt in de Himalaya en stroomt door Noord-India, langs heilige steden als Haridwar en Varanasi, voordat hij Bangladesh bereikt. Hij is heilig voor hindoes."
      },
      {
        question: "In welke Indiase stad staat het witte marmeren monument de Taj Mahal?",
        answer: "Agra",
        explanation: "De Taj Mahal staat in Agra en werd tussen ongeveer 1632 en 1653 gebouwd door keizer Shah Jahan ter nagedachtenis aan zijn vrouw Mumtaz Mahal. Hij is grotendeels van wit marmer, en UNESCO plaatste hem in 1983 op de lijst."
      }
    ]
  },
  IDN: {
    name: "Indonesië",
    questions: [
      {
        question: "Wat is de officiële landstaal van Indonesië?",
        answer: "Bahasa Indonesia",
        explanation: "Bahasa Indonesia is de nationale taal, gebaseerd op het Maleis, en verbindt een land met honderden lokale talen. Het werd in 1928, vóór de onafhankelijkheid, uitgeroepen tot taal van de eenheid."
      },
      {
        question: "Klopt het dat een traditioneel gamelanorkest voornamelijk uit gongs en metallofoons bestaat?",
        answer: "Waar",
        explanation: "Een gamelan is een ensemble van gongs, metallofoons, trommels en ander slagwerk, gespeeld op Java en Bali. UNESCO plaatste de gamelan in 2021 op de lijst van immaterieel erfgoed."
      },
      {
        question: "Klopt het dat nasi goreng een bekend Indonesisch rijstgerecht is?",
        answer: "Waar",
        explanation: "Nasi goreng is gebakken rijst op smaak gebracht met zoete sojasaus (ketjap manis), knoflook en sjalotten, meestal met een gebakken ei erop. Het wordt vaak het nationale gerecht van Indonesië genoemd."
      },
      {
        question: "Wat voor soort poppen gebruikt men bij het schaduwspel Wayang Kulit?",
        answer: "Leren poppen",
        explanation: "Wayang kulit gebruikt platte, ingewikkeld uitgesneden poppen van buffelleer, die schaduwen werpen op een scherm. De poppenspeler (dalang) vertelt epische verhalen, en UNESCO erkende het in 2003."
      },
      {
        question: "Klopt het dat de grootste hagedis ter wereld (de komodovaraan) op Indonesische eilanden leeft?",
        answer: "Waar",
        explanation: "De komodovaraan, de grootste hagedis ter wereld, leeft op de Indonesische eilanden Komodo, Rinca en een paar naburige eilanden. Hij kan ongeveer 3 m lang worden."
      },
      {
        question: "Klopt het dat Indonesië uit minder dan 10 eilanden bestaat?",
        answer: "Niet waar",
        explanation: "Indonesië is de grootste archipel ter wereld, met meer dan 17.000 eilanden, waarvan duizenden bewoond. Minder dan tien is dus ver bezijden de waarheid."
      }
    ]
  },
  THA: {
    name: "Thailand",
    questions: [
      {
        question: "Klopt het dat de Thaise taal een eigen, sierlijk alfabet met ronde letters heeft?",
        answer: "Waar",
        explanation: "Het Thaise schrift heeft 44 medeklinkers en stamt af van Indiase schriften via het Khmer. De ronde, kronkelige letters zijn heel herkenbaar, en Thai is een tonale taal."
      },
      {
        question: "Wat is de nationale gevechtskunst van Thailand?",
        answer: "Muay Thai",
        explanation: "Muay Thai, of Thaiboksen, is de nationale sport en vechtkunst van Thailand. Het heet de “kunst van de acht ledematen” omdat het vuisten, ellebogen, knieën en scheenbenen gebruikt."
      },
      {
        question: "Klopt het dat pad thai een traditioneel gerecht van roergebakken rijstnoedels is?",
        answer: "Waar",
        explanation: "Pad thai is roergebakken rijstnoedels met ei, tofu, tamarinde, vissaus en pinda’s. Het werd in de jaren 30 en 40 gepromoot om een gevoel van nationale identiteit te bouwen."
      },
      {
        question: "Tijdens welk feest gooit iedereen op straat water over elkaar heen?",
        answer: "Songkran",
        explanation: "Songkran is het traditionele Thaise nieuwjaar in half april, waarbij mensen water over elkaar gieten als zegening. Tegenwoordig is het een enorme waterpret door het hele land geworden."
      },
      {
        question: "Welk dier wordt in Thailand als heilig en geluksbrengend beschouwd?",
        answer: "De olifant",
        explanation: "De olifant is het nationale dier van Thailand en symboliseert kracht en koningschap. Vooral witte olifanten werden als heilig behandeld en met koningen geassocieerd."
      },
      {
        question: "Wat is de drukke hoofdstad van Thailand?",
        answer: "Bangkok",
        explanation: "Bangkok is de hoofdstad van Thailand, met een volledige ceremoniële naam die tot de langste van alle plaatsen ter wereld behoort. De stad ligt aan de Chao Phraya en heeft in de agglomeratie meer dan tien miljoen inwoners."
      }
    ]
  },
  KOR: {
    name: "Zuid-Korea",
    questions: [
      {
        question: "Hoe heet het Koreaanse alfabet dat in de 15e eeuw werd ontworpen?",
        answer: "Hangul",
        explanation: "Hangul werd in 1443 gemaakt door koning Sejong de Grote en in 1446 aangekondigd. Het is een logisch, makkelijk te leren alfabet, en Zuid-Korea viert elk jaar in oktober Hangul-dag."
      },
      {
        question: "Welk wereldwijd populair muziekgenre (zoals BTS) komt uit Zuid-Korea?",
        answer: "K-Pop",
        explanation: "K-pop is Zuid-Korea’s wereldwijd populaire muziekgenre, met groepen als BTS en BLACKPINK. Het hoort bij de “Koreaanse golf” (Hallyu), die ook tv-series en film omvat."
      },
      {
        question: "Wat voor gerecht is kimchi?",
        answer: "Pittige gefermenteerde kool of andere groenten",
        explanation: "Kimchi zijn groenten, meestal Chinese kool, gefermenteerd met chilipeper, knoflook en gember. Het wordt bij bijna elke maaltijd gegeten, en UNESCO plaatste de Koreaanse kimchimaaktraditie (kimjang) in 2013 op de lijst."
      },
      {
        question: "Klopt het dat mensen bij feesten kleurrijke, traditionele hanbok-kleding dragen?",
        answer: "Waar",
        explanation: "De hanbok is de traditionele Koreaanse kleding, met een kort jasje en een wijde rok voor vrouwen en een broek voor mannen. Hij wordt gedragen bij feestdagen als Seollal, Chuseok en bruiloften."
      },
      {
        question: "Klopt het dat het vulkanische eiland Jeju een bekend eiland van Zuid-Korea is?",
        answer: "Waar",
        explanation: "Jeju is een vulkanisch eiland voor de zuidkust van Zuid-Korea en de thuisbasis van de Hallasan, de hoogste berg van Zuid-Korea. Het staat ook bekend om zijn UNESCO-locaties en de haenyeo, vrouwelijke freedivers."
      },
      {
        question: "Klopt het dat Zuid-Korea direct aan China grenst?",
        answer: "Niet waar",
        explanation: "De enige landgrens van Zuid-Korea is die met Noord-Korea. China ligt aan de overkant van de Gele Zee, dus de twee landen delen geen landgrens."
      }
    ]
  },
  NPL: {
    name: "Nepal",
    questions: [
      {
        question: "Met welk woord begroet men elkaar in Nepal, met de handen tegen elkaar?",
        answer: "Namaste",
        explanation: "Namaste betekent ongeveer “ik buig voor jou” en wordt gezegd met de handpalmen tegen elkaar op de borst. Het wordt in Nepal en India als beleefde groet gebruikt."
      },
      {
        question: "Klopt het dat muzikanten in de Himalaya op de bamboefluit bansuri spelen?",
        answer: "Waar",
        explanation: "De bansuri is een bamboefluit die wordt gebruikt in de Himalaya-volksmuziek en de Indiase klassieke muziek. De zachte, ademende toon past bij berglandschappen."
      },
      {
        question: "Uit welke twee hoofdbestanddelen bestaat het dagelijkse gerecht dal bhat?",
        answer: "Linzensoep",
        explanation: "Dal bhat is linzensoep (dal) met rijst (bhat), geserveerd met groentecurry en pickle. Het is de dagelijkse maaltijd van Nepal, samengevat in het gezegde “dal bhat power, 24 hour”."
      },
      {
        question: "Klopt het dat men honden eert met bloemenkransen tijdens het festival Tihar?",
        answer: "Waar",
        explanation: "Tijdens Tihar, het lichtjesfeest, worden op één dag (Kukur Tihar) honden geëerd met bloemenslingers en een rode stip op het voorhoofd. De honden worden bedankt voor hun trouw."
      },
      {
        question: "Hoe hoog is de Mount Everest, op de grens van Nepal, ongeveer (8.848 m of 2.000 m)?",
        answer: "8.848 meter",
        explanation: "De Mount Everest is de hoogste berg boven zeeniveau, met ongeveer 8.849 meter (in 2020 gezamenlijk opgemeten door Nepal en China). Hij heet Sagarmatha in het Nepalees en Chomolungma in het Tibetaans."
      },
      {
        question: "Klopt het dat de vlag van Nepal een normale, rechthoekige vorm heeft?",
        answer: "Niet waar",
        explanation: "De vlag van Nepal is de enige nationale vlag die geen rechthoek is, maar bestaat uit twee op elkaar gestapelde driehoekige wimpels. De zon- en maansymbolen drukken de hoop uit dat Nepal net zo lang zal bestaan als zij."
      }
    ]
  },
  VNM: {
    name: "Vietnam",
    questions: [
      {
        question: "Klopt het dat het Vietnamees wordt geschreven met Latijnse letters en toontekens?",
        answer: "Waar",
        explanation: "Vietnamees gebruikt het Latijnse alfabet met extra tekens die de zes tonen aangeven. Dit schrift (quốc ngữ) werd in de 17e eeuw door Europese missionarissen ontwikkeld en werd in de 20e eeuw officieel."
      },
      {
        question: "Klopt het dat men de đàn bầu bespeelt, een instrument met slechts één snaar?",
        answer: "Waar",
        explanation: "De đàn bầu is een instrument met één snaar waarvan de toonhoogte verandert door een buigzaam staafje te buigen. De klank wordt vaak vergeleken met een menselijke stem."
      },
      {
        question: "Hoe heet de geurige Vietnamese noedelsoep die veel als ontbijt wordt gegeten?",
        answer: "Pho",
        explanation: "Phở is een geurige noedelsoep met rijstnoedels, kruiden en bouillon van rund of kip. Het is populair als ontbijt en ontstond begin 20e eeuw in Noord-Vietnam."
      },
      {
        question: "Hoe heet de traditionele, spitse hoed van gedroogde bladeren?",
        answer: "Nón lá",
        explanation: "De nón lá is een kegelvormige hoed van palmbladeren, gedragen tegen zon en regen. Het is een iconisch symbool van Vietnam."
      },
      {
        question: "Klopt het dat de beroemde Ha Long-baai vol steile kalkrotsen in zee ligt?",
        answer: "Waar",
        explanation: "De baai van Ha Long in de Golf van Tonkin heeft zo’n 1.600 kalkstenen eilandjes en pilaren die uit smaragdgroen water omhoog steken. UNESCO plaatste hem in 1994 op de lijst, en de naam betekent “neerdalende draak”."
      },
      {
        question: "Wat is het meest gebruikte vervoermiddel in drukke Vietnamese steden?",
        answer: "De brommer / scooter",
        explanation: "Brommers en scooters zijn het belangrijkste vervoermiddel in Vietnamese steden, met tientallen miljoenen geregistreerde voertuigen. De straten van Hanoi en Ho Chi Minhstad staan bekend om hun zwermen ervan."
      }
    ]
  },
  TUR: {
    name: "Turkije",
    questions: [
      {
        question: "Klopt het dat het Turks in het Latijnse alfabet wordt geschreven?",
        answer: "Waar",
        explanation: "Turks wordt sinds 1928 in het Latijnse alfabet geschreven, toen de hervormingen van Atatürk het Ottomaans-Arabische schrift vervingen. Het bevat bijzondere letters als de İ met punt en de ı zonder punt."
      },
      {
        question: "Welk langnekkig snaarinstrument wordt veel gebruikt in Turkse volksmuziek?",
        answer: "De saz",
        explanation: "De saz (of bağlama) is een luit met een lange hals die centraal staat in de Turkse volksmuziek en de traditie van rondtrekkende dichter-zangers. Hij wordt in vele vormen door het hele land gespeeld."
      },
      {
        question: "Klopt het dat baklava een hartige vleesstoofpot is?",
        answer: "Niet waar",
        explanation: "Baklava is een zoet gebak van gelaagd filodeeg met gehakte noten als pistache, gedrenkt in siroop of honing. Het is een dessert, nooit een vleesstoofpot, en Gaziantep is er vooral beroemd om."
      },
      {
        question: "Hoe heten de geestelijken die ronddraaien in lange witte gewaden?",
        answer: "Draaiende derwisjen",
        explanation: "Draaiende derwisjen behoren tot de Mevlevi-orde, volgelingen van de dichter Roemi, en draaien in een ceremonie die de sema heet. De traditie is gecentreerd in Konya en werd in 2008 door UNESCO erkend."
      },
      {
        question: "In welke streek kun je in honderden gekleurde luchtballonnen vliegen?",
        answer: "Cappadocië",
        explanation: "Cappadocië in Centraal-Turkije staat bekend om zijn “feeënschoorstenen”, rotsformaties, en honderden heteluchtballonnen stijgen er bij zonsopgang op. Het staat op de UNESCO-Werelderfgoedlijst."
      },
      {
        question: "Welke beroemde stad in Turkije ligt op twee continenten tegelijk?",
        answer: "Istanbul",
        explanation: "Istanbul wordt door de Bosporus doorsneden en ligt zowel in Europa als in Azië. De stad heette vroeger Constantinopel en is de grootste stad van Turkije."
      }
    ]
  },
  SAU: {
    name: "Saoedi-Arabië",
    questions: [
      {
        question: "Klopt het dat het Arabisch van rechts naar links wordt geschreven?",
        answer: "Waar",
        explanation: "Arabisch wordt van rechts naar links geschreven, hoewel cijfers van links naar rechts worden geschreven. Het heeft 28 letters, en de meeste letters veranderen van vorm afhankelijk van hun plaats in een woord."
      },
      {
        question: "Klopt het dat men bij traditionele muziek de oud (een Arabische luit) bespeelt?",
        answer: "Waar",
        explanation: "De oed is een peervormige luit zonder frets die centraal staat in de Arabische muziek. De naam komt van het Arabische al-ʿūd, en hij is de voorouder van de Europese luit."
      },
      {
        question: "Welke zoete vrucht serveert men traditioneel bij sterke Arabische koffie?",
        answer: "De dadel",
        explanation: "Dadels worden geserveerd bij Arabische koffie (gahwa), die licht gebrand en met kardemom gekruid is. De zoetheid brengt balans bij de bittere koffie, en beide serveren is een teken van gastvrijheid."
      },
      {
        question: "Naar welke heilige stad reizen miljoenen moslims voor de bedevaart?",
        answer: "Mekka",
        explanation: "Mekka is de heiligste stad van de islam en het doel van de hadj, de bedevaart die elke moslim die daartoe in staat is minstens één keer zou moeten maken. Elk jaar reizen er miljoenen naartoe."
      },
      {
        question: "Heeft de dromedaris in de woestijn van Saoedi-Arabië één of twee bulten?",
        answer: "Één bult",
        explanation: "De Arabische kameel, of dromedaris, heeft één bult, terwijl de Bactrische kameel uit Centraal-Azië er twee heeft. De bult slaat vet op, geen water."
      },
      {
        question: "Klopt het dat het landschap van Saoedi-Arabië voor het grootste deel uit woestijn bestaat?",
        answer: "Waar",
        explanation: "Het grootste deel van Saoedi-Arabië is woestijn, waaronder de uitgestrekte Rub’ al Khali (“Lege Kwartier”), de grootste aaneengesloten zandwoestijn ter wereld. Er zijn ook bergen in het zuidwesten en vruchtbare gebieden."
      }
    ]
  },
  AFG: {
    name: "Afghanistan",
    questions: [
      {
        question: "Klopt het dat men in Afghanistan Pasjtoe en Dari spreekt?",
        answer: "Waar",
        explanation: "Pasjtoe en Dari (de Afghaanse vorm van het Perzisch) zijn de twee belangrijkste officiële talen. Dari wordt veel gebruikt als gemeenschappelijke taal tussen etnische groepen."
      },
      {
        question: "Klopt het dat de rubab een traditioneel tokkelinstrument is?",
        answer: "Waar",
        explanation: "De rubab is een getokkelde luit met een korte hals die vaak als nationaal instrument van Afghanistan wordt gezien. Hij is een voorouder van de Indiase sarod."
      },
      {
        question: "Wat zit er in het feestgerecht Kabuli Pulao?",
        answer: "Rijst met lamsvlees, rozijnen en wortel",
        explanation: "Kabuli pulao is rijst gekookt met lamsvlees, bedekt met gekaramelliseerde wortel, rozijnen en noten. Het wordt algemeen beschouwd als het nationale gerecht van Afghanistan."
      },
      {
        question: "Wat voor sport is Buzkashi?",
        answer: "Een ruitersport te paard met een geitenkarkas",
        explanation: "Buzkashi is een ruw ruiterspel waarbij ruiters te paard strijden om een geiten- of kalfskarkas naar een doel te brengen. Het is de nationale sport van Afghanistan en populair in heel Centraal-Azië."
      },
      {
        question: "Welke hoge bergketen doorkruist Afghanistan?",
        answer: "De Hindoekoesj",
        explanation: "De Hindoekoesj loopt over ongeveer 800 km van Centraal-Afghanistan tot Noord-Pakistan. De hoogste top in Afghanistan, de Noshaq, is meer dan 7.400 m."
      },
      {
        question: "Wat is de hoofdstad van Afghanistan?",
        answer: "Kabul",
        explanation: "Kabul is de hoofdstad van Afghanistan, in een vallei op ongeveer 1.800 m boven zeeniveau. De stad heeft een geschiedenis van meer dan 3.000 jaar."
      }
    ]
  },
  AZE: {
    name: "Azerbeidzjan",
    questions: [
      {
        question: "Klopt het dat het Azerbeidzjaans een Turkse taal is?",
        answer: "Waar",
        explanation: "Azerbeidzjaans is een Turkse taal van de Oghuz-tak, nauw verwant aan het Turks. Sprekers van beide talen kunnen elkaar tot op zekere hoogte verstaan."
      },
      {
        question: "Klopt het dat de traditionele mugham-zang op de UNESCO-lijst staat?",
        answer: "Waar",
        explanation: "Mugham is een klassieke modale muziektraditie, uitgevoerd door zangers en bespelers van instrumenten als de tar en kamancha. UNESCO erkende het in 2003 als meesterwerk van immaterieel erfgoed."
      },
      {
        question: "Wat is Plov voor een gerecht?",
        answer: "Een feestelijk rijstgerecht met saffraan en vlees",
        explanation: "Plov is een pilav van rijst, vaak gekookt met saffraan, vlees, gedroogd fruit en kastanjes. Het is een feestelijk gerecht, soms gebakken in een korst van dun brood."
      },
      {
        question: "Klopt het dat men in maart het lentefeest Novruz viert?",
        answer: "Waar",
        explanation: "Novruz is het Perzische nieuwjaar, gevierd rond de lente-equinox, 20–21 maart, met kampvuren, zoetigheid en gekiemde tarwe. UNESCO erkende het in 2009."
      },
      {
        question: "Klopt het dat er in het landschap moddervulkanen omhoogspuiten?",
        answer: "Waar",
        explanation: "Azerbeidzjan heeft ongeveer 400 modderputten, ruwweg de helft van het wereldtotaal, zoals die bij Gobustan en op het schiereiland Absheron. Ze spuiten koude modder en gas."
      },
      {
        question: "Klopt het dat Azerbeidzjan aan de Kaspische Zee ligt?",
        answer: "Waar",
        explanation: "Azerbeidzjan ligt aan de westkust van de Kaspische Zee, de grootste binnenwateroppervlakte ter wereld. De hoofdstad Bakoe is een belangrijke haven- en oliestad."
      }
    ]
  },
  BHR: {
    name: "Bahrein",
    questions: [
      {
        question: "Wat is de officiële taal van Bahrein?",
        answer: "Arabisch",
        explanation: "Arabisch is de officiële taal van Bahrein, en ook Engels wordt veel gebruikt in zaken en het dagelijks leven."
      },
      {
        question: "Klopt het dat men in Bahrein van traditionele zeemansmuziek houdt?",
        answer: "Waar",
        explanation: "Bahrein heeft een rijke traditie van zeelieden- en parelduikerliederen, zoals fijiri, met trommels, handgeklap en wisselzang. Het weerspiegelt het maritieme verleden van het eiland."
      },
      {
        question: "Klopt het dat machboos een gekruid rijstgerecht met vis of vlees is?",
        answer: "Waar",
        explanation: "Machboos is een gekruid rijstgerecht gekookt met vlees of vis, vaak op smaak gebracht met saffraan en gedroogde limoen. Het is een basisgerecht in de hele Golfregio."
      },
      {
        question: "Klopt het dat het duiken naar parels in Bahrein vroeger rijkdom bracht?",
        answer: "Waar",
        explanation: "Parelduiken was tot het begin van de 20e eeuw de ruggengraat van de economie van Bahrein, tot gekweekte Japanse parels en de ontdekking van olie dit veranderden. Het Parelpad staat op de UNESCO-Werelderfgoedlijst."
      },
      {
        question: "Klopt het dat de ’Boom des Levens’ in Bahrein helemaal alleen in de droge woestijn staat?",
        answer: "Waar",
        explanation: "De Levensboom is een solitaire mesquiteboom van zo’n 400 jaar oud die in de Bahreinse woestijn groeit zonder zichtbare waterbron. De wortels reiken waarschijnlijk tot diep grondwater."
      },
      {
        question: "Klopt het dat Bahrein een eilandstaat is?",
        answer: "Waar",
        explanation: "Bahrein is een archipel van ongeveer 33 eilanden in de Perzische Golf, met als hoofdeiland Bahrein. Het is met Saoedi-Arabië verbonden door de King Fahd-dam."
      }
    ]
  },
  BGD: {
    name: "Bangladesh",
    questions: [
      {
        question: "Klopt het dat men in Bangladesh Bengaals spreekt?",
        answer: "Waar",
        explanation: "Bengaals (Bangla) is de nationale en officiële taal van Bangladesh. De Taalbeweging van 1952 wordt op 21 februari herdacht, wat nu Internationale Dag van de Moedertaal is."
      },
      {
        question: "Klopt het dat de Bauls spirituele volksliederen zingen?",
        answer: "Waar",
        explanation: "De Bauls zijn rondtrekkende mystieke minstrelen die spirituele volksliederen zingen, meestal met een ektara (een instrument met één snaar). UNESCO plaatste hun traditie in 2005 op de lijst."
      },
      {
        question: "Klopt het dat men graag hilsavis met rijst eet?",
        answer: "Waar",
        explanation: "Hilsa (ilish) is de nationale vis van Bangladesh en een geliefde delicatesse, vaak gekookt met mosterd en geserveerd met rijst. Het visseizoen is een groot evenement."
      },
      {
        question: "Klopt het dat men in april het Bengaalse Nieuwjaar viert?",
        answer: "Waar",
        explanation: "Pohela Boishakh, het Bengaalse nieuwjaar, valt op 14 april en wordt gevierd met optochten, kermissen en eten. UNESCO plaatste de Mangal Shobhajatra-optocht in 2016 op de lijst."
      },
      {
        question: "Hoe heet het grootste mangrovebos ter wereld?",
        answer: "De Sundarbans",
        explanation: "De Sundarbans is het grootste mangrovebos ter wereld, gedeeld door Bangladesh en India. Het is een UNESCO-Werelderfgoed, doorkruist door ontelbare rivieren en getijdenkreken."
      },
      {
        question: "Klopt het dat de Bengaalse tijger in de Sundarbans leeft?",
        answer: "Waar",
        explanation: "De Bengaalse tijger leeft in de Sundarbans, waar de tijgers beroemd zijn om hun zwemkunsten. De tijger is het nationale dier van Bangladesh."
      }
    ]
  },
  BTN: {
    name: "Bhutan",
    questions: [
      {
        question: "Wat is de officiële taal van Bhutan?",
        answer: "Dzongkha",
        explanation: "Dzongkha, een Tibetaanse taal, is de officiële taal van Bhutan. De naam betekent “taal van de dzong”, de vestingkloosters, en Engels wordt op scholen gebruikt."
      },
      {
        question: "Klopt het dat monniken bij tempelfeesten in kleurrijke maskers dansen?",
        answer: "Waar",
        explanation: "Op religieuze festivals die tshechu heten, voeren monniken en leken gemaskerde cham-dansen uit in kleurrijke kostuums. De dansen worden gehouden op de binnenplaatsen van dzongs en kloosters."
      },
      {
        question: "Wat is ema datshi?",
        answer: "Hete pepers gekookt met gesmolten kaas",
        explanation: "Ema datshi is het nationale gerecht: ema betekent chilipeper en datshi betekent kaas. Chilipepers worden behandeld als de belangrijkste groente in plaats van alleen een kruid, dus het is erg heet."
      },
      {
        question: "Hoe heet het traditionele gewaad dat Bhutaanse mannen dragen?",
        answer: "Een gho",
        explanation: "De gho is een knielang gewaad dat met een riem, de kera, om het middel wordt vastgebonden, en Bhutanese mannen dragen hem bij formele gelegenheden. Vrouwen dragen een vergelijkbaar kledingstuk dat kira heet."
      },
      {
        question: "Klopt het dat Bhutan geluk meet in plaats van alleen geld?",
        answer: "Waar",
        explanation: "Bhutan staat bekend om het gebruik van “Bruto Nationaal Geluk” om vooruitgang te meten, een concept dat in de jaren 70 door de vierde koning werd gepromoot. Het brengt economische groei in balans met cultuur, milieu en goed bestuur."
      },
      {
        question: "Klopt het dat Bhutan hoog in de Himalaya ligt?",
        answer: "Waar",
        explanation: "Bhutan ligt in de oostelijke Himalaya, tussen India en China (Tibet), met hoogtes van een paar honderd meter tot meer dan 7.000 m. Het is een bergachtig koninkrijk zonder zeekust."
      }
    ]
  },
  BRN: {
    name: "Brunei",
    questions: [
      {
        question: "Wat is de officiële taal in Brunei?",
        answer: "Maleis",
        explanation: "Maleis is de officiële taal van Brunei, en ook Engels en Chinees worden veel gebruikt."
      },
      {
        question: "Klopt het dat muzikanten bij hofceremonies op gongs spelen?",
        answer: "Waar",
        explanation: "Gongs worden gebruikt in de hofmuziek en ceremonies van Brunei, onder meer in het koninklijke nobat-ensemble. Hun klank hoort bij koninklijke en traditionele evenementen."
      },
      {
        question: "Wat voor gerecht is ambuyat?",
        answer: "Een kleverige zetmeelgelei van de sagopalm",
        explanation: "Ambuyat is een dikke, kleverige zetmeel van de sagopalm, gegeten door het rond een bamboevork te draaien en in een zuur-pittige saus te dopen. Het is het nationale gerecht van Brunei en heeft zelf weinig smaak."
      },
      {
        question: "Wie is het staatshoofd van Brunei?",
        answer: "De Sultan van Brunei",
        explanation: "Brunei is een absolute monarchie onder een sultan, die zowel staatshoofd als regeringsleider is. De monarchie bestaat al eeuwen."
      },
      {
        question: "Klopt het dat Brunei op het eiland Borneo ligt?",
        answer: "Waar",
        explanation: "Brunei bestaat uit twee losse delen aan de noordkust van Borneo, omringd door de Maleisische staat Sarawak. De rest van Borneo is Maleisisch en Indonesisch."
      },
      {
        question: "Klopt het dat Brunei rijke olie- en gasvoorraden heeft?",
        answer: "Waar",
        explanation: "Olie en gas werden in 1929 in Brunei ontdekt, en ze vormen het grootste deel van de exportinkomsten. Deze rijkdom geeft Brunei een van de hoogste levensstandaarden in Zuidoost-Azië."
      }
    ]
  },
  KHM: {
    name: "Cambodja",
    questions: [
      {
        question: "Klopt het dat het Khmer-alfabet heel veel letters heeft?",
        answer: "Waar",
        explanation: "Het Khmer-schrift heeft 33 medeklinkers plus veel klinkertekens en zelfstandige klinkers, waardoor het een van de grootste alfabetten ter wereld is. Het stamt af van oude Indiase schriften."
      },
      {
        question: "Klopt het dat men in Cambodja houten xylofoons (pinpeat) bespeelt?",
        answer: "Waar",
        explanation: "Pinpeat is het klassieke orkest van Cambodja, met houten xylofoons (roneat), gongs, trommels en een rietoboe. Het begeleidt koninklijk ballet en religieuze ceremonies."
      },
      {
        question: "Wat voor gerecht is amok?",
        answer: "Viscurry gestoomd in bananenblad",
        explanation: "Visamok is vis in een kokosmelk-currypasta (kroeung), gestoomd in bananenblad tot het als een zachte mousse stolt. Het is het nationale gerecht van Cambodja."
      },
      {
        question: "Klopt het dat de stroming van de rivier tijdens het Waterfestival omkeert?",
        answer: "Waar",
        explanation: "Tijdens het Waterfestival (Bon Om Touk) keert de Tonlé Sap-rivier van richting om, omdat aan het eind van het regenseizoen water van de gezwollen Mekong terug naar het meer stroomt. Boten racen dan op de rivier in Phnom Penh."
      },
      {
        question: "Hoe heet het reusachtige, oude tempelcomplex in Cambodja?",
        answer: "Angkor Wat",
        explanation: "Angkor Wat werd in de 12e eeuw gebouwd als hindoetempel voor koning Suryavarman II en is het grootste religieuze monument ter wereld. Het staat op de vlag van Cambodja, en UNESCO plaatste het in 1992 op de lijst."
      },
      {
        question: "Klopt het dat er zoetwaterdolfijnen in de Mekong voorkomen?",
        answer: "Waar",
        explanation: "Irrawaddy-dolfijnen leven in een stuk van de Mekong in Cambodja, bij Kratie. Deze kleine, ernstig bedreigde populatie trekt ecotoeristen aan."
      }
    ]
  },
  PHL: {
    name: "Filipijnen",
    questions: [
      {
        question: "Klopt het dat Engels een officiële taal op de Filipijnen is?",
        answer: "Waar",
        explanation: "Engels en Filipijns (gebaseerd op het Tagalog) zijn allebei officiële talen van de Filipijnen. Engels wordt veel gebruikt in bestuur, zakenleven en onderwijs."
      },
      {
        question: "Klopt het dat de bevolking ontzettend van zingen en karaoke houdt?",
        answer: "Waar",
        explanation: "Filipino’s zijn berucht gek op zingen, en karaoke (vaak “videoke” genoemd) is een enorm populair tijdverdrijf op feesten en bijeenkomsten. Bijna elke gemeenschap heeft een eigen apparaat."
      },
      {
        question: "Wat voor gerecht is adobo?",
        answer: "Vlees gestoofd in ketjap, azijn en knoflook",
        explanation: "Adobo is vlees, meestal kip of varken, gesmoord in sojasaus, azijn, knoflook, laurierblad en peperkorrels. Het wordt vaak gezien als het onofficiële nationale gerecht."
      },
      {
        question: "Klopt het dat men op de Filipijnen kleurrijke straatfestivals viert?",
        answer: "Waar",
        explanation: "De Filipijnen staan bekend om levendige straatfeesten als Sinulog in Cebu en Ati-Atihan in Kalibo, met kleurrijke kostuums, trommels en dans. De meeste eren een beschermheilige of de Santo Niño."
      },
      {
        question: "Uit hoeveel eilanden bestaan de Filipijnen ongeveer (70 of 7.000)?",
        answer: "Meer dan 7.000 eilanden",
        explanation: "De Filipijnen bestaan uit 7.641 eilanden, hoewel er maar zo’n 2.000 bewoond zijn. Luzon en Mindanao zijn de grootste."
      },
      {
        question: "Klopt het dat de Filipijnen in de Stille Oceaan liggen?",
        answer: "Waar",
        explanation: "De Filipijnen liggen in de westelijke Stille Oceaan, tussen de Filipijnenzee in het oosten en de Zuid-Chinese Zee in het westen. Het maakt deel uit van de vulkanische “Ring van Vuur”."
      }
    ]
  },
  IRQ: {
    name: "Irak",
    questions: [
      {
        question: "Klopt het dat men in Irak Arabisch en Koerdisch spreekt?",
        answer: "Waar",
        explanation: "Arabisch en Koerdisch zijn de twee officiële talen van Irak volgens de grondwet van 2005. Koerdisch wordt vooral in het noorden gesproken, in de Koerdische regio."
      },
      {
        question: "Klopt het dat de maqam een traditionele, klassieke muziekstijl is?",
        answer: "Waar",
        explanation: "De Iraakse maqam is een klassieke muziektraditie met geïmproviseerde zang en instrumenten als de santoer en de joza. Hij wordt al eeuwen beoefend."
      },
      {
        question: "Hoe heet de gegrilde karper van het open vuur?",
        answer: "Masgouf",
        explanation: "Masgouf is karper uit de Tigris, opengesneden en rechtop naast een open vuur gegrild. Het wordt vaak het nationale gerecht van Irak genoemd."
      },
      {
        question: "Klopt het dat de eerste steden tussen twee rivieren in Irak zijn ontstaan?",
        answer: "Waar",
        explanation: "De eerste steden ontstonden in Mesopotamië, wiens naam “tussen de rivieren” betekent. Soemerische steden als Ur en Uruk ontstonden rond 4000–3000 voor Christus, en schrift en het wiel worden met de regio in verband gebracht."
      },
      {
        question: "Welke twee beroemde rivieren stromen door Irak?",
        answer: "De Tigris en de Eufraat",
        explanation: "De Tigris en de Eufraat stromen door Irak en komen samen tot de Sjatt al-Arab, die in de Perzische Golf uitmondt. Ze maakten het land vruchtbaar en gaven aanleiding tot oude beschavingen."
      },
      {
        question: "Wat is de hoofdstad van Irak?",
        answer: "Bagdad",
        explanation: "Bagdad is de hoofdstad van Irak, in 762 gesticht door de Abbasidische kalief al-Mansur aan de Tigris. Het was een centrum van kennis, thuishaven van het beroemde Huis van Wijsheid."
      }
    ]
  },
  IRN: {
    name: "Iran",
    questions: [
      {
        question: "Wat is de officiële taal van Iran?",
        answer: "Perzisch",
        explanation: "Perzisch (Farsi) is de officiële taal van Iran, geschreven in een aangepast Arabisch schrift. Het is een Indo-Europese taal, niet verwant aan het Arabisch, en nauw verwant aan Dari en Tadzjieks."
      },
      {
        question: "Klopt het dat men het snaarinstrument santur bespeelt?",
        answer: "Waar",
        explanation: "De santoer is een hakkebord met zo’n 72 snaren, bespeeld met kleine hamertjes, gebruikt in de klassieke Perzische muziek. Hij is een voorouder van de familie van hakkebord-achtige instrumenten."
      },
      {
        question: "Wat is Tahdig bij een rijstmaaltijd?",
        answer: "Het knapperige gebakken korstje onderin de pan",
        explanation: "Tahdig betekent “bodem van de pan” en is de goudkleurige, knapperige laag rijst op de bodem. Het is een gewild onderdeel van de maaltijd, vaak als eerste aan gasten geserveerd."
      },
      {
        question: "Klopt het dat men in maart het lentefeest Nowruz viert?",
        answer: "Waar",
        explanation: "Nowruz, “nieuwe dag”, markeert het Perzische nieuwjaar bij de lente-equinox rond 20–21 maart. Gezinnen dekken een haft-sin-tafel, en UNESCO erkent het als gedeeld erfgoed van veel landen."
      },
      {
        question: "Klopt het dat Iran ’s werelds grootste producent van saffraan is?",
        answer: "Waar",
        explanation: "Iran verbouwt ongeveer 90% van de saffraan ter wereld, vooral in de regio Khorasan. Saffraan zijn de gedroogde stempels van een krokusbloem, die stuk voor stuk met de hand worden geplukt, dus er zijn ruim 100.000 bloemen nodig voor één kilo."
      },
      {
        question: "Wat is de hoofdstad van Iran?",
        answer: "Teheran",
        explanation: "Teheran is sinds 1796 de hoofdstad van Iran en ligt aan de voet van het Elboers-gebergte. Het is de grootste stad van het land, met ongeveer negen miljoen inwoners."
      }
    ]
  },
  ISR: {
    name: "Israël",
    questions: [
      {
        question: "Klopt het dat het Hebreeuws van rechts naar links wordt geschreven?",
        answer: "Waar",
        explanation: "Hebreeuws wordt van rechts naar links geschreven en gelezen, met 22 letters en zonder hoofdletters. Net als het Arabisch wordt het traditioneel zonder klinkertekens geschreven."
      },
      {
        question: "Klopt het dat klezmermuziek populair is bij feestelijke gelegenheden?",
        answer: "Waar",
        explanation: "Klezmer is de instrumentale muziek van Asjkenazische Joodse gemeenschappen, met klarinet en viool, en wordt gespeeld op bruiloften en feesten. Vanaf de jaren 70 beleefde het een grote opleving."
      },
      {
        question: "Van welke peulvrucht maakt men Falafel en Hummus?",
        answer: "Kikkererwten",
        explanation: "Zowel falafel als hummus worden van kikkererwten gemaakt. Falafel wordt gemalen, tot balletjes gevormd en gefrituurd, terwijl hummus wordt gemixt met tahini, citroen en knoflook. “Hummus” is gewoon het Arabische woord voor kikkererwten."
      },
      {
        question: "Op welke avond begint de wekelijkse rustdag Sabbat?",
        answer: "Vrijdagavond",
        explanation: "De Joodse dag begint bij zonsondergang, dus de sjabbat begint op vrijdagavond en eindigt zaterdag na het donker worden. Kort voor zonsondergang worden de kaarsen aangestoken om het begin te markeren."
      },
      {
        question: "Waarom drijf je zo makkelijk in de Dode Zee?",
        answer: "Vanwege het extreem hoge zoutgehalte",
        explanation: "De Dode Zee is ongeveer tien keer zouter dan de oceaan, waardoor het water zo dicht is dat mensen moeiteloos blijven drijven. De oever is het laagste droge land op aarde, ruim 400 m onder zeeniveau."
      },
      {
        question: "Klopt het dat Jeruzalem een heilige stad is?",
        answer: "Waar",
        explanation: "Jeruzalem is heilig voor het jodendom (de Klaagmuur), het christendom (de Heilige Grafkerk) en de islam (de Al-Aqsa-moskee en de Rotskoepel). De politieke status van de stad is omstreden."
      }
    ]
  },
  YEM: {
    name: "Jemen",
    questions: [
      {
        question: "Wat is de officiële taal van Jemen?",
        answer: "Arabisch",
        explanation: "Arabisch is de officiële taal van Jemen, met lokale dialecten. Op het eiland Socotra spreekt men ook Socotri, een oude Semitische taal."
      },
      {
        question: "Klopt het dat zangers traditionele liederen begeleiden op de luit?",
        answer: "Waar",
        explanation: "Jemen heeft een lange traditie van zang begeleid door de luit (de qanbus of oed). De “Zang van Sanaa” staat op de UNESCO-lijst van immaterieel erfgoed."
      },
      {
        question: "Klopt het dat men stoofpot eet die in een stenen schaal wordt opgediend?",
        answer: "Waar",
        explanation: "Saltah is een borrelende stoofpot geserveerd in een verhitte stenen kom, met schuimige fenegriek (hilbeh) erbovenop. Het wordt algemeen gezien als het nationale gerecht van Jemen en gegeten met plat brood."
      },
      {
        question: "Klopt het dat veel mannen een gekromde dolk (janbiya) aan hun riem dragen?",
        answer: "Waar",
        explanation: "De janbiya is een gebogen dolk in een versierde schede, aan de riem gedragen, meestal door mannen. Het is een symbool van traditie, status en stamidentiteit."
      },
      {
        question: "Hoe heet de unieke boom met rood sap op het eiland Socotra?",
        answer: "De drakenbloedboom",
        explanation: "De drakenbloedboom (Dracaena cinnabari) heeft een paraplu-vormige kruin en produceert een rode hars. Hij groeit alleen op Socotra, een eiland met veel unieke planten dat op de UNESCO-Werelderfgoedlijst staat."
      },
      {
        question: "Klopt het dat Jemen op het Arabisch Schiereiland ligt?",
        answer: "Waar",
        explanation: "Jemen ligt in het zuidwesten van het Arabisch Schiereiland, grenst aan Saoedi-Arabië en Oman, en heeft kusten aan de Rode Zee en de Golf van Aden."
      }
    ]
  },
  JOR: {
    name: "Jordanië",
    questions: [
      {
        question: "Klopt het dat gastvrijheid centraal staat in de Jordaanse cultuur?",
        answer: "Waar",
        explanation: "Gastvrijheid is een hoeksteen van de Jordaanse en bedoeïenencultuur: gasten worden ontvangen met koffie, thee en eten, en het aanbod weigeren kan onbeleefd lijken."
      },
      {
        question: "Klopt het dat men de eensnarige viool rababa bespeelt?",
        answer: "Waar",
        explanation: "De rababa is een strijkviool met één snaar die bedoeïenenmuzikanten gebruiken, vaak om poëzie en verhalen te begeleiden. De klank is rijk en ruw."
      },
      {
        question: "Wat is Mansaf voor een feestgerecht?",
        answer: "Lamsvlees gegaard in gedroogde yoghurt met rijst",
        explanation: "Mansaf is lamsvlees gekookt in een saus van gefermenteerde gedroogde yoghurt (jameed), geserveerd op rijst met pijnboompitten. Het is het nationale gerecht van Jordanië en het middelpunt van bruiloften en bijeenkomsten."
      },
      {
        question: "Uit welk materiaal is de oude stad Petra gehakt?",
        answer: "Uit rode rotsen",
        explanation: "Petra werd zo’n 2.000 jaar geleden door de Nabateeërs uit rozerode zandsteenrotsen gehouwen. Dat leverde de bijnaam “Rozenstad” op, en UNESCO plaatste het in 1985 op de lijst."
      },
      {
        question: "Hoe heet de beroemde rode rotswoestijn in Jordanië?",
        answer: "Wadi Rum",
        explanation: "Wadi Rum, ook wel de Vallei van de Maan genoemd, is een woestijn van rood zand en torenhoge zandsteenrotsen in het zuiden van Jordanië. Het wordt met Lawrence of Arabia in verband gebracht en is voor veel films als locatie gebruikt."
      },
      {
        question: "Klopt het dat Jordanië aan de Dode Zee grenst?",
        answer: "Waar",
        explanation: "De Dode Zee vormt een deel van de westgrens van Jordanië. De oever is het laagste landpunt op aarde, en het is een populaire plek om te drijven in het zoute water."
      }
    ]
  },
  KAZ: {
    name: "Kazachstan",
    questions: [
      {
        question: "Klopt het dat er zowel Kazachs als Russisch wordt gesproken?",
        answer: "Waar",
        explanation: "Kazachs is de staatstaal, terwijl Russisch veel in het dagelijks leven wordt gebruikt en officieel erkend is. Veel mensen zijn tweetalig."
      },
      {
        question: "Wat voor instrument is de dombra?",
        answer: "Een tweesnarige langnekkige luit",
        explanation: "De dombra is een luit met een lange hals en twee snaren en het nationale instrument van Kazachstan. Hij begeleidt kui (instrumentale stukken) en heldenzangen."
      },
      {
        question: "Wat voor gerecht is beshbarmak?",
        answer: "Gekookt vlees geserveerd op brede deegbladen",
        explanation: "Beshbarmak betekent “vijf vingers”, omdat het traditioneel met de hand werd gegeten. Het is gekookt vlees (vaak paard of schaap) geserveerd op brede noedels in bouillon."
      },
      {
        question: "Met welke roofvogels jagen nomaden traditioneel op de steppe?",
        answer: "Steenarenden",
        explanation: "Kazachse arendjagers (berkutchi) trainen steenarenden om vossen en hazen op de steppe te jagen. De traditie leeft voort in de Altai-regio en op arendfestivals."
      },
      {
        question: "Klopt het dat Kazachstan voor een groot deel uit steppes bestaat?",
        answer: "Waar",
        explanation: "Kazachstan bevat een enorm deel van de Euraziatische steppe, een uitgestrekt gebied van grasland en halfwoestijn. Het terrein is grotendeels vlak, met bergen in het oosten en zuiden."
      },
      {
        question: "Klopt het dat Kazachstan het grootste ingesloten land ter wereld is?",
        answer: "Waar",
        explanation: "Met ongeveer 2,7 miljoen km² is Kazachstan het grootste land ter wereld zonder zeekust. De enige toegang tot water is de Kaspische Zee, die geen uitgang naar de oceaan heeft."
      }
    ]
  },
  KGZ: {
    name: "Kirgizië",
    questions: [
      {
        question: "Klopt het dat men in Kirgizië Kirgizisch spreekt?",
        answer: "Waar",
        explanation: "Kirgizisch is de nationale taal, terwijl Russisch ook een officiële taal is en veel gebruikt wordt. Kirgizisch is een Turkse taal."
      },
      {
        question: "Klopt het dat men het houten tokkelinstrument komuz bespeelt?",
        answer: "Waar",
        explanation: "De komuz is een houten luit zonder frets met drie snaren. Hij is het nationale instrument van Kirgizië, begeleidt epische gedichten als de Manas, en UNESCO plaatste hem in 2013 op de lijst."
      },
      {
        question: "Van welk dier drinkt men gefermenteerde melk (koemis)?",
        answer: "Van een paard",
        explanation: "Kumis (qymyz) wordt gemaakt van gefermenteerde paardenmelk en is licht alcoholisch. Het is een traditioneel drankje in heel Centraal-Azië en wordt door nomaden als gezond beschouwd."
      },
      {
        question: "Hoe heten de ronde vilten tenten van de herders?",
        answer: "Jurten",
        explanation: "Jurten zijn ronde tenten van vilt over een houten frame. Ze zijn gemakkelijk te verplaatsen, wat past bij nomadische herders, en de dakring (tunduk) staat op de vlag van Kirgizië."
      },
      {
        question: "Klopt het dat het grote bergmeer Issyk-Kul in de winter bevriest?",
        answer: "Niet waar",
        explanation: "Het Issyk-Koelmeer is erg diep (ongeveer 668 m) en licht zout, en wordt door warme bronnen gevoed, dus het vriest ondanks koude winters niet dicht. De naam betekent “warm meer”."
      },
      {
        question: "Klopt het dat Kirgizië voor het grootste deel uit hoge bergen bestaat?",
        answer: "Waar",
        explanation: "Zo’n 90% van Kirgizië ligt boven 1.500 m, grotendeels in het Tiensjangebergte. De hoogste top, de Dzjengisj Tsjokoesoe, is meer dan 7.400 m."
      }
    ]
  },
  KWT: {
    name: "Koeweit",
    questions: [
      {
        question: "Wat is de officiële taal van Koeweit?",
        answer: "Arabisch",
        explanation: "Arabisch is de officiële taal van Koeweit, en Engels wordt veel gesproken in zaken en het dagelijks leven."
      },
      {
        question: "Klopt het dat zeelieden zingen over parelduiken?",
        answer: "Waar",
        explanation: "Koeweits parelduikgeschiedenis leeft voort in liederen van zeelieden en duikers, met ritmisch klappen en trommelen. Deze liederen herinneren aan de tijd vóór de olie."
      },
      {
        question: "Klopt het dat machboos gekruide rijst met kip of vis is?",
        answer: "Waar",
        explanation: "Machboos is een gekruid rijstgerecht met kip, lam of vis, op smaak gebracht met gedroogde limoen en specerijen. Het wordt gezien als het nationale gerecht van Koeweit."
      },
      {
        question: "Hoe heten de speciale ontmoetingsruimtes voor mannen?",
        answer: "Diwaniya",
        explanation: "De diwaniya is een ontvangstkamer of ontmoetingsplek waar mannen samenkomen om te praten over nieuws, politiek en het dagelijks leven. Het is een oude sociale instelling."
      },
      {
        question: "Klopt het dat Koeweit aan de Perzische Golf ligt?",
        answer: "Waar",
        explanation: "Koeweit ligt aan de noordwestpunt van de Perzische Golf en grenst aan Irak en Saoedi-Arabië. Koeweit-Stad ligt aan de Baai van Koeweit."
      },
      {
        question: "Klopt het dat Koeweit grote aardolievoorraden heeft?",
        answer: "Waar",
        explanation: "Koeweit heeft zo’n 6–7% van de bewezen oliereserves ter wereld, waarbij olie het grootste deel van de export uitmaakt. Het Burgan-veld, ontdekt in 1938, is een van de grootste ter wereld."
      }
    ]
  },
  LAO: {
    name: "Laos",
    questions: [
      {
        question: "Klopt het dat men in Laos Laotiaans spreekt?",
        answer: "Waar",
        explanation: "Laotiaans is de officiële taal van Laos, een tonale taal verwant aan het Thai. Het schrift komt van oude Indiase schriften via het Khmer-alfabet."
      },
      {
        question: "Wat is het nationale instrument dat van bamboepijpen is gemaakt?",
        answer: "Het bamboemondorgel",
        explanation: "De khene is een mondorgel gemaakt van bamboepijpen met vrije tongen. Het is het nationale instrument van Laos, en UNESCO plaatste de Laotiaanse khaenmuziek in 2017 op de lijst."
      },
      {
        question: "Hoe eet men de traditionele kleefrijst?",
        answer: "Met de handen",
        explanation: "Kleefrijst (khao niao) is een basisvoedsel en wordt met de handen gegeten. Mensen rollen het tot kleine balletjes om ander eten mee op te scheppen, en het wordt gestoomd in een gevlochten bamboemand."
      },
      {
        question: "Welke kleur gewaden dragen boeddhistische monniken?",
        answer: "Oranje gewaden",
        explanation: "Boeddhistische monniken in Laos dragen saffraanoranje gewaden. Elke ochtend halen ze aalmoezen op bij de lokale bevolking, een beroemd gezicht in Luang Prabang."
      },
      {
        question: "Welke grote rivier stroomt door Laos?",
        answer: "De Mekong-rivier",
        explanation: "De Mekong stroomt door Laos en vormt een groot deel van de westgrens met Thailand. Hij wordt de “moeder van de wateren” genoemd en is essentieel voor visserij en vervoer."
      },
      {
        question: "Klopt het dat Laos een eigen zeehaven aan de oceaan heeft?",
        answer: "Niet waar",
        explanation: "Laos is het enige land in Zuidoost-Azië zonder zeekust en grenst aan Myanmar, China, Vietnam, Cambodja en Thailand. Het heeft dus geen kust."
      }
    ]
  },
  LBN: {
    name: "Libanon",
    questions: [
      {
        question: "Klopt het dat men in Libanon zowel Arabisch als Frans spreekt?",
        answer: "Waar",
        explanation: "Arabisch is de officiële taal van Libanon, en Frans wordt veel gebruikt vanwege het Franse mandaat (1920–1943). Engels is ook gangbaar."
      },
      {
        question: "Hoe heet de bekende, meeslepende, traditionele rijdans?",
        answer: "Dabke",
        explanation: "Dabke is een levendige rijdans met stampende passen, uitgevoerd op bruiloften en feesten in heel Libanon en de Levant. Een leider zwaait vaak met een zakdoek vooraan."
      },
      {
        question: "Hoe noemt men de verzameling kleine, heerlijke voorgerechtjes?",
        answer: "Meze",
        explanation: "Meze is een assortiment van kleine gedeelde gerechten, zoals hummus, tabouleh, kibbeh en baba ganoush. Libanese maaltijden beginnen vaak met een grote tafel vol hapjes."
      },
      {
        question: "Welke boom staat afgebeeld op de nationale vlag?",
        answer: "De ceder",
        explanation: "Een groene ceder staat in het midden van de Libanese vlag, tussen twee rode strepen. De Libanese ceder staat voor eeuwigheid en kracht en wordt in oude teksten genoemd."
      },
      {
        question: "Klopt het dat er eeuwenoude cederbomen in de bergen groeien?",
        answer: "Waar",
        explanation: "Oude cederbomen groeien in de bergen, vooral bij de Cederbossen van God in de Kadisha-vallei, waar sommige bomen meer dan duizend jaar oud zijn. Slechts kleine restanten van de oude bossen zijn over, en UNESCO beschermt de plek."
      },
      {
        question: "Wat is de hoofdstad van Libanon?",
        answer: "Beiroet",
        explanation: "Beiroet is de hoofdstad en grootste stad van Libanon, aan de Middellandse Zee. De stad heeft een geschiedenis van duizenden jaren, tot in de Fenicische tijd."
      }
    ]
  },
  MDV: {
    name: "Malediven",
    questions: [
      {
        question: "Hoe heet de eigen taal van de Malediven?",
        answer: "Dhivehi",
        explanation: "Dhivehi is de taal van de Malediven, geschreven in een schrift dat Thaana heet en van rechts naar links loopt. Het is verwant aan het Singalees, de taal van Sri Lanka."
      },
      {
        question: "Klopt het dat mensen op het strand dansen op trommelmuziek?",
        answer: "Waar",
        explanation: "Bodu beru (“grote trom”) is een trommel- en dansstraditie die langzaam begint en uitgroeit tot een bijna uitzinnig tempo. Het wordt vaak ’s avonds uitgevoerd en is populair bij bezoekers."
      },
      {
        question: "Welke twee ingrediënten vormen de basis van de lokale keuken?",
        answer: "Vis en kokosnoot",
        explanation: "De Maldivische keuken draait om vis, vooral tonijn, en kokos. Een typisch gerecht is mas huni, gemaakt van tonijn, kokos en ui, vaak als ontbijt gegeten."
      },
      {
        question: "Bestaat de Malediven uit hoge bergen of lage koraaleilanden?",
        answer: "Lage koraaleilanden",
        explanation: "De Malediven bestaan uit zo’n 1.200 lage koraaleilanden in 26 atollen, zonder bergen. Het hoogste natuurlijke punt ligt maar ongeveer twee meter boven zeeniveau, dus ze zijn erg kwetsbaar voor zeespiegelstijging."
      },
      {
        question: "Klopt het dat je op de Malediven kunt zwemmen met grote walvishaaien?",
        answer: "Waar",
        explanation: "Walvishaaien, de grootste vis ter wereld, zijn het hele jaar te zien op plekken als het Zuid-Ari-atol. Het zijn vriendelijke planktoneters, en snorkelen met ze is veilig."
      },
      {
        question: "Wat is de hoofdstad van de Malediven?",
        answer: "Malé",
        explanation: "Malé is de hoofdstad, op een klein, dichtbebouwd eiland in het Noord-Malé-atol. Het is een van de drukste steden ter wereld."
      }
    ]
  },
  MYS: {
    name: "Maleisië",
    questions: [
      {
        question: "Wat is de officiële taal in Maleisië?",
        answer: "Maleis",
        explanation: "Maleis (Bahasa Malaysia) is de officiële taal, en Engels, Chinees en Tamil worden ook veel gesproken. Maleis lijkt sterk op het Indonesisch."
      },
      {
        question: "Klopt het dat men in Maleisië van traditionele hofdans en -muziek houdt?",
        answer: "Waar",
        explanation: "Maleisië heeft een rijk erfgoed van hofkunsten en traditionele uitvoeringen, waaronder mak yong-theater, joget-dans en gamelan-achtige ensembles. Ze worden vaak opgevoerd op festivals en culturele shows."
      },
      {
        question: "Wat is nasi lemak?",
        answer: "Rijst gekookt in kokosmelk, geserveerd met pinda’s en ei",
        explanation: "Nasi lemak is rijst gekookt in kokosmelk, geserveerd met sambal, gebakken ansjovis, pinda’s, komkommer en ei. Het wordt vaak als ontbijt gegeten en gezien als het nationale gerecht van Maleisië."
      },
      {
        question: "Klopt het dat de bewoners elkaars religieuze feestdagen vieren?",
        answer: "Waar",
        explanation: "De multi-etnische bevolking van Maleisië (Maleiers, Chinezen, Indiërs en anderen) viert feesten als Hari Raya, Chinees Nieuwjaar en Deepavali samen, vaak met “open huizen” waar iedereen welkom is."
      },
      {
        question: "Hoe heten de beroemde dubbele hoge torens in Kuala Lumpur?",
        answer: "De Petronas Towers",
        explanation: "De Petronas Towers in Kuala Lumpur zijn 452 m hoog en waren van 1998 tot 2004 de hoogste gebouwen ter wereld. Ze zijn verbonden door een skybridge op de 41e en 42e verdieping."
      },
      {
        question: "Welke mensaap leeft in de bossen van Borneo?",
        answer: "De orang-oetan",
        explanation: "Orang-oetans leven in de regenwouden van Borneo, waaronder de Maleisische staten Sabah en Sarawak. Hun naam betekent “mens van het woud” in het Maleis, en ze zijn ernstig bedreigd."
      }
    ]
  },
  MNG: {
    name: "Mongolië",
    questions: [
      {
        question: "Klopt het dat men in Mongolië Mongools spreekt?",
        answer: "Waar",
        explanation: "Mongools is de officiële taal en wordt tegenwoordig in Cyrillisch geschreven. Het traditionele verticale schrift wordt ook onderwezen en gebruikt in cultuur en ceremonies."
      },
      {
        question: "Hoe noemt men de zangstijl waarbij twee tonen tegelijk klinken?",
        answer: "Keelzang",
        explanation: "Bij keelzang, khoomei genoemd, kan één zanger twee of meer tonen tegelijk voortbrengen. UNESCO plaatste de Mongoolse keelzang in 2010 op de lijst."
      },
      {
        question: "Wat zijn buuz?",
        answer: "Gestoomde deegtasjes gevuld met schapenvlees",
        explanation: "Buuz zijn gestoomde dumplings gevuld met gehakt schapenvlees, ui en specerijen. Het is het traditionele gerecht voor het Mongoolse nieuwjaar, Tsagaan Sar."
      },
      {
        question: "In welke drie sporten strijdt men bij het Naadam-festival?",
        answer: "Worstelen, boogschieten en paardrijden",
        explanation: "De “drie mannelijke spelen” van Naadam zijn worstelen (bökh), boogschieten en paardenrennen. Het festival wordt elk jaar in juli gehouden, en vrouwen doen nu ook mee aan het boogschieten."
      },
      {
        question: "Hoe heet de grote droge woestijn in het zuiden?",
        answer: "De Gobi-woestijn",
        explanation: "De Gobi-woestijn strekt zich uit over het zuiden van Mongolië en het noorden van China. Het is een koude woestijn met duinen, bergen en beroemde dinosaurusfossielen, en de thuishaven van wilde Bactrische kamelen."
      },
      {
        question: "Klopt het dat veel inwoners als nomadische herders leven?",
        answer: "Waar",
        explanation: "Een groot deel van de Mongolen, misschien een kwart of meer, leeft nog als nomadische herder, trekt met de seizoenen mee met het vee en woont in vilten tenten, gers. Mongolië heeft een van de laagste bevolkingsdichtheden ter wereld."
      }
    ]
  },
  MMR: {
    name: "Myanmar (Birma)",
    questions: [
      {
        question: "Wat is de officiële taal van Myanmar?",
        answer: "Birmaans",
        explanation: "Birmaans is de officiële taal van Myanmar, geschreven in een schrift van ronde letters. Veel etnische groepen, zoals de Shan en Karen, hebben ook een eigen taal."
      },
      {
        question: "Klopt het dat men de bootvormige harp saung-gauk bespeelt?",
        answer: "Waar",
        explanation: "De saung-gauk is een gebogen, bootvormige harp en een van de weinige harpen die in Azië nog traditioneel worden gebruikt. Hij is sterk verbonden met de klassieke Birmese muziek."
      },
      {
        question: "Wat voor gerecht is mohinga?",
        answer: "Traditionele vissoep met rijstnoedels",
        explanation: "Mohinga is een bouillon op basis van vis met rijstvermicelli, op smaak gebracht met citroengras en bananenstam. Het wordt vaak als ontbijt gegeten en is het onofficiële nationale gerecht van Myanmar."
      },
      {
        question: "Waarom smeren mensen thanakapasta op hun gezicht?",
        answer: "Als bescherming tegen de zon en als huidverzorging",
        explanation: "Thanaka is een geelachtige pasta van gemalen boomschors die mensen op hun gezicht smeren. Het koelt en beschermt de huid tegen de zon, en wordt ook als versiering gebruikt."
      },
      {
        question: "Hoe roeien vissers op het Inlemeer hun boot?",
        answer: "Staand op één been, met het andere been om de roeispaan",
        explanation: "De Intha-vissers op het Inlemeer roeien met één been om de roeispaan geslagen. Zo hebben ze hun handen vrij voor de visnetten en kunnen ze boven het riet uit kijken."
      },
      {
        question: "Klopt het dat er duizenden oude tempels op de vlakte van Bagan staan?",
        answer: "Waar",
        explanation: "Bagan is een vlakte met duizenden tempels en pagodes, gebouwd tussen de 11e en 13e eeuw. Meer dan 2.000 staan er nog, en UNESCO plaatste de site in 2019 op de lijst."
      }
    ]
  },
  UZB: {
    name: "Oezbekistan",
    questions: [
      {
        question: "Klopt het dat men in Oezbekistan Oezbeeks spreekt?",
        answer: "Waar",
        explanation: "Oezbeeks is de officiële taal van Oezbekistan, een Turkse taal die nu vooral in het Latijnse alfabet wordt geschreven, al wordt Cyrillisch nog gebruikt."
      },
      {
        question: "Klopt het dat shashmaqam een traditionele, klassieke muziekstijl is?",
        answer: "Waar",
        explanation: "Shashmaqam (“zes maqams”) is een klassieke muziektraditie uit Boechara. Het combineert vocale en instrumentale stukken en is erkend als immaterieel cultureel erfgoed."
      },
      {
        question: "Wat is het nationale rijstgerecht van Oezbekistan?",
        answer: "Plov",
        explanation: "Plov (osh) is een rijstgerecht gekookt met vlees, wortel en ui in een grote ketel. Het wordt op feesten geserveerd en wordt beschouwd als het nationale gerecht."
      },
      {
        question: "Klopt het dat Oezbekistan op de historische handelsroute de Zijderoute lag?",
        answer: "Waar",
        explanation: "Steden als Samarkand, Boechara en Chiwa werden rijk als haltes aan de Zijderoute, het handelsnetwerk dat China met de Middellandse Zee verbond. Hun grootse architectuur weerspiegelt die geschiedenis."
      },
      {
        question: "Welke kleur mozaïekkoepels sieren steden als Samarkand?",
        answer: "Blauwe mozaïekkoepels",
        explanation: "Samarkand staat bekend om blauwe en turquoise mozaïekkoepels en tegels, zoals bij het Registan en Gur-e-Amir. Deze gebouwen dateren uit de tijd van Timoer en de Timoeridische dynastie."
      },
      {
        question: "Wat is de hoofdstad van Oezbekistan?",
        answer: "Tasjkent",
        explanation: "Tasjkent is de hoofdstad van Oezbekistan en de grootste stad van Centraal-Azië. Het werd na een zware aardbeving in 1966 grotendeels herbouwd."
      }
    ]
  },
  OMN: {
    name: "Oman",
    questions: [
      {
        question: "Wat is de officiële taal van het Sultanaat Oman?",
        answer: "Arabisch",
        explanation: "Arabisch is de officiële taal van Oman. Ook andere talen, zoals Baloetsji en Swahili, worden door sommige gemeenschappen gesproken."
      },
      {
        question: "Klopt het dat mannen bij feesten zwaarddansen uitvoeren?",
        answer: "Waar",
        explanation: "Oman heeft traditionele dansen met zwaarden, trommels en gezangen die op feesten worden uitgevoerd. De razha is een voorbeeld, en de verwante Al-Ayyala staat op de UNESCO-lijst."
      },
      {
        question: "Hoe wordt het traditionele lamsvlees shuwa bereid?",
        answer: "Urenlang in een ondergrondse oven of kuil",
        explanation: "Shuwa is lamsvlees gemarineerd in specerijen, in bladeren gewikkeld en urenlang gegaard in een ondergrondse zandoven, tot wel een of twee dagen. Het is een feestgerecht, vooral bij Eid."
      },
      {
        question: "Welke geurige hars wordt in Oman uit bomen gewonnen?",
        answer: "Wierook",
        explanation: "Wierook is een geurige hars die wordt verzameld van Boswellia-bomen, vooral in de regio Dhofar. In de oudheid was het een enorm waardevol handelsproduct, en het “Land van de Wierook” staat op de UNESCO-lijst."
      },
      {
        question: "Welk zeldzaam wit dier leeft in de woestijn?",
        answer: "De Arabische Oryx",
        explanation: "De Arabische oryx is een witte antilope die in 1972 in het wild bijna was uitgestorven. Oman herintroduceerde hem vanaf de jaren 80, een van de eerste succesvolle herintroducties van dit type."
      },
      {
        question: "Wat is de hoofdstad van Oman?",
        answer: "Muscat",
        explanation: "Muscat is de hoofdstad van Oman, gelegen tussen bergen en zee. Bezienswaardigheden zijn onder meer de Sultan Qaboes-moskee en de oude soek van Muttrah."
      }
    ]
  },
  PAK: {
    name: "Pakistan",
    questions: [
      {
        question: "Klopt het dat Urdu en Engels de officiële talen van Pakistan zijn?",
        answer: "Waar",
        explanation: "Urdu is de nationale taal en Engels is ook officieel. De meeste mensen spreken thuis regionale talen, zoals Punjabi, Sindhi en Pasjtoe."
      },
      {
        question: "Hoe heet de meeslepende soefizang?",
        answer: "Qawwali",
        explanation: "Qawwali is devotionele soefimuziek met een leadzanger, een koor, handgeklap, harmonium en tabla. Nusrat Fateh Ali Khan bracht het onder een wereldwijd publiek."
      },
      {
        question: "Wat voor feestelijk gerecht is biryani?",
        answer: "Gekruide gelaagde rijst met vlees",
        explanation: "Biryani is een feestelijk gerecht van gelaagde rijst en gekruid vlees, vaak op smaak gebracht met saffraan. Het wordt bij bruiloften en vieringen in heel Zuid-Azië geserveerd."
      },
      {
        question: "Wat laten mensen opstijgen tijdens het voorjaarsfeest Basant?",
        answer: "Duizenden gekleurde vliegers",
        explanation: "Basant is een lentefeest waarbij vliegers worden opgelaten, vooral beroemd in Lahore, wanneer de lucht vol zit met gekleurde vliegers. Het is de laatste jaren beperkt omdat vliegersnoer met glasstof ongelukken veroorzaakte."
      },
      {
        question: "Hoe heet de op één na hoogste berg ter wereld, die in Pakistan ligt?",
        answer: "De K2",
        explanation: "De K2, met ongeveer 8.611 meter op de grens van Pakistan en China in de Karakoram, is de op één na hoogste berg ter wereld. Hij heet de “Wrede Berg” omdat hij zo moeilijk te beklimmen is."
      },
      {
        question: "Wat is de hoofdstad van Pakistan?",
        answer: "Islamabad",
        explanation: "Islamabad is de hoofdstad van Pakistan, een geplande stad uit de jaren 60 aan de voet van de Margalla Hills. Het verving Karachi als hoofdstad en ligt naast Rawalpindi."
      }
    ]
  },
  PSE: {
    name: "Palestina",
    questions: [
      {
        question: "Welke taal spreekt men in de Palestijnse gebieden?",
        answer: "Arabisch",
        explanation: "Arabisch is de belangrijkste taal van de Palestijnse gebieden, in een Palestijns dialect. Veel mensen spreken ook Hebreeuws of Engels."
      },
      {
        question: "Klopt het dat mensen de vrolijke dabke-rijdans dansen?",
        answer: "Waar",
        explanation: "Dabke is een levendige rijdans met stampende voetenwerk, uitgevoerd op bruiloften en vieringen. Het is een belangrijk onderdeel van de Palestijnse culturele identiteit."
      },
      {
        question: "Wat voor gerecht is musakhan?",
        answer: "Platbrood met gebraden kip, uien en sumak-kruiden",
        explanation: "Musakhan is gebraden kip met uien gebakken in sumak en olijfolie, geserveerd op taboon-plat brood. Het wordt gezien als het nationale gerecht van Palestina."
      },
      {
        question: "Welke oogst brengt families in het najaar samen?",
        answer: "De olijvenoogst",
        explanation: "De olijvenoogst vindt plaats in de herfst, rond oktober en november, wanneer families samen olijven plukken. Olijfbomen en olie zijn een symbool van Palestijns erfgoed en levensonderhoud."
      },
      {
        question: "Klopt het dat er veel olijfbomen in het landschap groeien?",
        answer: "Waar",
        explanation: "Olijfbomen zijn overal in het Palestijnse landschap te vinden, en sommige zijn eeuwenoud. Ze leveren olijfolie, en olijfhout en zeep op basis van olie uit plaatsen als Nablus zijn bekend."
      },
      {
        question: "In welke bekende stad staat de Geboortekerk?",
        answer: "Bethlehem",
        explanation: "De Geboortekerk staat in Bethlehem op de Westelijke Jordaanoever, gebouwd boven de traditionele geboorteplaats van Jezus. Ze dateert uit de 4e eeuw en staat op de UNESCO-Werelderfgoedlijst."
      }
    ]
  },
  QAT: {
    name: "Qatar",
    questions: [
      {
        question: "Wat is de officiële taal van Qatar?",
        answer: "Arabisch",
        explanation: "Arabisch is de officiële taal van Qatar, al wordt Engels veel gebruikt als gemeenschappelijke taal, vooral in zaken."
      },
      {
        question: "Klopt het dat muzikanten aan de kust trommelmuziek maken?",
        answer: "Waar",
        explanation: "De kustmuziektraditie van Qatar kent trommels en zang, geworteld in het leven van parelduikers en zeelieden. Optredens begeleiden vaak festivals en volksevenementen."
      },
      {
        question: "Wat voor gerecht is machboos?",
        answer: "Gekruide rijst met vlees of vis",
        explanation: "Machboos is een gekruid rijstgerecht met vlees of vis, op smaak gebracht met gedroogde limoen en specerijen. Het komt voor in alle Golflanden, waaronder Qatar."
      },
      {
        question: "Met welke roofvogels beoefent men een eeuwenoude jachttraditie?",
        answer: "Valken",
        explanation: "Valkerij is een diepgewortelde traditie in Qatar, waarbij gewaardeerde valken in de woestijn jagen. UNESCO erkende valkerij in 2010, en Doha heeft een valkensoek en -ziekenhuis."
      },
      {
        question: "Klopt het dat Qatar op een schiereiland in de Perzische Golf ligt?",
        answer: "Waar",
        explanation: "Qatar ligt op een schiereiland dat vanaf het Arabisch Schiereiland noordwaarts in de Perzische Golf steekt. De enige landgrens is die met Saoedi-Arabië."
      },
      {
        question: "In welk jaar organiseerde Qatar het WK voetbal?",
        answer: "In 2022",
        explanation: "Qatar was in 2022 gastheer van het WK voetbal, van 20 november tot 18 december. Het was het eerste WK dat in een Arabisch land en in het Midden-Oosten werd gehouden."
      }
    ]
  },
  SGP: {
    name: "Singapore",
    questions: [
      {
        question: "Klopt het dat Singapore meerdere officiële talen heeft?",
        answer: "Waar",
        explanation: "Singapore heeft vier officiële talen: Engels, Mandarijn, Maleis en Tamil. Engels is de belangrijkste taal van bestuur en zaken, en Maleis is de nationale taal."
      },
      {
        question: "Klopt het dat jongeren in Singapore zowel moderne als traditionele popmuziek maken?",
        answer: "Waar",
        explanation: "Singapore heeft een levendige popscene met Mandopop, Engelstalige muziek en traditionele Maleise, Chinese en Indiase stijlen. Artiesten als JJ Lin en Stefanie Sun kwamen er vandaan."
      },
      {
        question: "Hoe heten de overdekte eetmarkten met honderden kraampjes?",
        answer: "Hawker centres",
        explanation: "Hawker centres zijn openluchtfoodcourts met veel kraampjes die goedkope, lekkere gerechten verkopen, zoals kippenrijst en laksa. UNESCO plaatste de hawkercultuur van Singapore in 2020 op de lijst."
      },
      {
        question: "Klopt het dat Singapore bekendstaat om zijn schone en veilige straten?",
        answer: "Waar",
        explanation: "Singapore staat bekend als erg schoon, met strikte regels tegen afval op straat en een zeer lage criminaliteit. De verkoop van kauwgom is er sinds 1992 verboden."
      },
      {
        question: "Hoe heten de reusachtige, kunstmatige bomen in de botanische tuin?",
        answer: "Supertrees",
        explanation: "De Supertrees bij Gardens by the Bay zijn gigantische, boomvormige verticale tuinen van 25 tot 50 m hoog. Ze vangen zonne-energie op en hebben ’s avonds een lichtshow."
      },
      {
        question: "Klopt het dat Singapore tegelijk een eiland, een stad en een land is?",
        answer: "Waar",
        explanation: "Singapore is een stadstaat: één eiland, één stad en één soeverein land, onafhankelijk sinds 1965. Het is een van de weinige stadstaten ter wereld, samen met Monaco en Vaticaanstad."
      }
    ]
  },
  LKA: {
    name: "Sri Lanka",
    questions: [
      {
        question: "Welke twee talen worden gesproken op Sri Lanka?",
        answer: "Singalees en Tamil",
        explanation: "Singalees en Tamil zijn de twee officiële talen van Sri Lanka, en Engels wordt veel gebruikt als verbindende taal. Singalezen vormen de meerderheid."
      },
      {
        question: "Klopt het dat men bij tempelfeesten traditionele trommels bespeelt?",
        answer: "Waar",
        explanation: "Traditioneel trommelen is centraal in Sri Lankaanse tempelfestivals, zoals de Esala Perahera in Kandy. Kandyaanse trommelaars en dansers leiden de optochten."
      },
      {
        question: "Wat voor gerecht is kottu roti?",
        answer: "Gehakt platbrood, geroerbakt met groenten en ei",
        explanation: "Kottu roti is gehakt platbrood dat op een hete bakplaat wordt geroerbakt met groenten, ei en kruiden. Het luide geklingel van de metalen messen hoort bij de ervaring."
      },
      {
        question: "Welk groot dier loopt mee in versierde optochten?",
        answer: "De olifant",
        explanation: "Versierde olifanten zijn een belangrijk onderdeel van Sri Lankaanse optochten, zoals de Esala Perahera in Kandy, waar er één de kist draagt met een heilige relikwie van de Boeddha."
      },
      {
        question: "Hoe heet de beroemde, 200 meter hoge, historische rots?",
        answer: "Sigiriya",
        explanation: "Sigiriya, of “Leeuwenrots”, is een rotsvesting van ongeveer 200 m hoog met een paleis uit de 5e eeuw en beroemde fresco’s. Het staat op de UNESCO-Werelderfgoedlijst en dankt zijn naam aan de leeuwenpoten bij de ingang."
      },
      {
        question: "Om welke wereldberoemde theesoort staat het eiland bekend?",
        answer: "Ceylon-thee",
        explanation: "Sri Lanka heette vroeger Ceylon, en de thee wordt nog steeds als “Ceylon-thee” verkocht. Thee werd in de 19e eeuw een belangrijk gewas na een koffieziekte en groeit in het centrale hoogland."
      }
    ]
  },
  SYR: {
    name: "Syrië",
    questions: [
      {
        question: "Wat is de officiële taal van Syrië?",
        answer: "Arabisch",
        explanation: "Arabisch is de officiële taal van Syrië, met lokale dialecten. Minderheidstalen zijn onder meer Koerdisch, Armeens en Aramees."
      },
      {
        question: "Klopt het dat zangers traditionele, klassieke Arabische liederen zingen?",
        answer: "Waar",
        explanation: "Syrië heeft een rijke traditie van klassieke Arabische zang, met Aleppo vooral beroemd om zijn muwashshah- en qudud-repertoires. Zangers voeren ze uit met ensembles van oed en qanun."
      },
      {
        question: "Wat zijn kibbeh-deegballetjes?",
        answer: "Gefrituurde deegballetjes gevuld met gekruid gehakt",
        explanation: "Kibbeh zijn kroketten met een schil van bulgur en gehakt, gevuld met gekruid gehakt, ui en pijnboompitten, en dan gefrituurd of gebakken. Ze zijn een basis van de Levantijnse keuken."
      },
      {
        question: "Hoe noemt men de overdekte traditionele markten?",
        answer: "Souks",
        explanation: "Soeks zijn traditionele overdekte markten. Syrische steden als Aleppo en Damascus hebben beroemde, en de soek van Aleppo werd tijdens de burgeroorlog zwaar beschadigd."
      },
      {
        question: "Welke oude ruïnestad staat midden in de woestijn?",
        answer: "Palmyra",
        explanation: "Palmyra is een ruïnestad in de Syrische woestijn, ooit een rijke karavaanhalte onder koningin Zenobia. UNESCO plaatste het in 1980 op de lijst, en delen werden tijdens het conflict vernield."
      },
      {
        question: "Klopt het dat de hoofdstad Damascus een van de oudste bewoonde steden ter wereld is?",
        answer: "Waar",
        explanation: "Damascus wordt beschouwd als een van de oudste continu bewoonde steden ter wereld, met bewoning die duizenden jaren teruggaat. De oude stad staat op de UNESCO-Werelderfgoedlijst."
      }
    ]
  },
  TJK: {
    name: "Tadzjikistan",
    questions: [
      {
        question: "Klopt het dat de taal van Tadzjikistan op het Perzisch lijkt?",
        answer: "Waar",
        explanation: "Tadzjieks is een vorm van het Perzisch, nauw verwant aan het Farsi van Iran en het Dari van Afghanistan. Anders dan het Iraanse Perzisch wordt het in Cyrillisch geschreven."
      },
      {
        question: "Klopt het dat men van traditionele hofzang houdt?",
        answer: "Waar",
        explanation: "Tadzjikistan koestert klassieke vocale en instrumentale tradities, met name shashmaqom, dat wortels heeft in de hoven van steden als Boechara. Het wordt bij feestelijke en ceremoniële gelegenheden uitgevoerd."
      },
      {
        question: "Wat voor gerecht is qurutob?",
        answer: "Geweekt brood overgoten met een gedroogde kwarksaus",
        explanation: "Qurutob is een gerecht van plat brood dat is gedrenkt in een saus van gedroogde, zoute yoghurtballetjes (qurut), met groenten en uien erbovenop. Het is een van de nationale gerechten van Tadzjikistan."
      },
      {
        question: "Klopt het dat men in maart het lentefeest Navruz viert?",
        answer: "Waar",
        explanation: "Navruz, het lentenieuwjaar bij de equinox rond 21 maart, is de grootste feestdag van Tadzjikistan. Mensen vieren het met eten, muziek, spelletjes en picknicks."
      },
      {
        question: "Klopt het dat meer dan 90% van Tadzjikistan uit berggebied bestaat?",
        answer: "Waar",
        explanation: "Zo’n 93% van Tadzjikistan is bergachtig, waaronder het Pamirgebergte, vaak het “Dak van de Wereld” genoemd. De hoogste top, de Ismoil Somoni-piek, is bijna 7.500 m."
      },
      {
        question: "Wat is de hoofdstad van Tadzjikistan?",
        answer: "Doesjanbe",
        explanation: "Doesjanbe is de hoofdstad van Tadzjikistan. De naam betekent “maandag” in het Tadzjieks, omdat de stad groeide uit een dorp met een maandagmarkt."
      }
    ]
  },
  TLS: {
    name: "Timor-Leste (Oost-Timor)",
    questions: [
      {
        question: "Welke twee officiële talen heeft Oost-Timor?",
        answer: "Tetun en Portugees",
        explanation: "Tetun en Portugees zijn de officiële talen van Oost-Timor. Indonesisch en Engels zijn werktalen."
      },
      {
        question: "Klopt het dat mensen in een kring dansen op trommelritmes?",
        answer: "Waar",
        explanation: "Rondedansen begeleid door trommels, zoals de tebe-tebe, zijn populair bij bijeenkomsten en vieringen. De dansers stampen met hun voeten op het ritme."
      },
      {
        question: "Wat vormen maïs en bonen in de lokale eetcultuur?",
        answer: "Het basisvoedsel",
        explanation: "Maïs en bonen vormen in een groot deel van Oost-Timor het basisvoedsel, samen met rijst en cassave. Ze worden vaak samen gekookt in eenvoudige, vullende gerechten."
      },
      {
        question: "Hoe heten de met de hand geweven Oost-Timorese doeken?",
        answer: "Tais-doeken",
        explanation: "Tais zijn met de hand geweven doeken met traditionele patronen die per regio verschillen. Ze worden gebruikt bij ceremonies, cadeau gedaan en als kleding gedragen."
      },
      {
        question: "Klopt het dat Oost-Timor mooie koraalriffen heeft?",
        answer: "Waar",
        explanation: "Oost-Timor ligt in de Koraaldriehoek en heeft rijke koraalriffen. De wateren rond het eiland Atauro hebben een van de hoogste ooit gemeten diversiteiten aan rifvissen."
      },
      {
        question: "Klopt het dat het land in Zuidoost-Azië ligt?",
        answer: "Waar",
        explanation: "Oost-Timor beslaat de oostelijke helft van het eiland Timor, in Zuidoost-Azië, tussen Indonesië en Australië. Het werd in 2002 onafhankelijk."
      }
    ]
  },
  TKM: {
    name: "Turkmenistan",
    questions: [
      {
        question: "Wat is de officiële taal van Turkmenistan?",
        answer: "Turkmeens",
        explanation: "Turkmeens, een Turkse taal, is de officiële taal van Turkmenistan. Ook Russisch wordt veel verstaan."
      },
      {
        question: "Klopt het dat men de langnekkige luit dutar bespeelt?",
        answer: "Waar",
        explanation: "De dutar is een luit met een lange hals en twee snaren met een zachte klank. Hij begeleidt traditionele zangers, bakhshi genoemd, in de volksmuziek."
      },
      {
        question: "Klopt het dat men graag deeggerechten in vleesbouillon eet?",
        answer: "Waar",
        explanation: "De Turkmeense keuken heeft veel gerechten met deeg, zoals dumplings (manty) en noedelsoepen in vleesbouillon. Vlees en brood zijn centraal in het dieet."
      },
      {
        question: "Welk prachtig, gouden paardenras wordt nationaal vereerd?",
        answer: "Het Akhal-Teke paard",
        explanation: "De Akhal-Teke is een oud, elegant ras met een glanzende, metaalachtige vacht die goudkleurig kan lijken. Het is een nationaal symbool van Turkmenistan en staat op het staatswapen."
      },
      {
        question: "Hoe heet de brandende krater midden in de woestijn?",
        answer: "De ’Poort naar de Hel’",
        explanation: "De Darvaza-gaskrater, bekend als de “Poort naar de Hel”, is een brandende kuil in de Karakoemwoestijn. Hij stortte in 1971 in tijdens boringen uit de Sovjettijd en brandt al tientallen jaren."
      },
      {
        question: "Wat is de hoofdstad van Turkmenistan?",
        answer: "Ashgabat",
        explanation: "Asjgabat is de hoofdstad van Turkmenistan, beroemd om zijn witmarmeren gebouwen. De stad werd na een verwoestende aardbeving in 1948 herbouwd."
      }
    ]
  },
  ARE: {
    name: "Verenigde Arabische Emiraten",
    questions: [
      {
        question: "Wat is de officiële taal van de VAE?",
        answer: "Arabisch",
        explanation: "Arabisch is de officiële taal van de VAE, en Engels wordt veel gebruikt in zaken en het dagelijks leven."
      },
      {
        question: "Klopt het dat mannen bij feesten een stokkendans uitvoeren?",
        answer: "Waar",
        explanation: "Emirati-mannen voeren stokdansen uit zoals Al-Ayyala, in rijen met stokken of rietjes op het ritme van trommels. UNESCO nam het in 2014 op in de erfgoedlijst."
      },
      {
        question: "Welk traditioneel graan- en vleesgerecht eet men bij feesten?",
        answer: "Harees",
        explanation: "Harees is een gerecht van tarwe dat urenlang met vlees wordt gegaard tot een gladde pap. Het wordt tijdens de ramadan en feesten geserveerd, en UNESCO plaatste de traditie in 2016 op de lijst."
      },
      {
        question: "Welke traditionele races worden gehouden in de woestijn?",
        answer: "Kamelenraces",
        explanation: "Kamelenraces zijn een traditionele sport in de VAE, gehouden op woestijnbanen tijdens festivals. Tegenwoordig hebben robotjockeys de menselijke ruiters vervangen."
      },
      {
        question: "Hoe heet de hoogste wolkenkrabber ter wereld, die in Dubai staat?",
        answer: "Burj Khalifa",
        explanation: "De Burj Khalifa in Dubai, voltooid in 2010, is 828 meter hoog en daarmee het hoogste gebouw ter wereld. Hij heeft meer dan 160 verdiepingen."
      },
      {
        question: "Uit hoeveel emiraten bestaan de VAE (zoals Dubai en Abu Dhabi)?",
        answer: "7 emiraten",
        explanation: "De VAE bestaan uit zeven emiraten: Abu Dhabi, Dubai, Sharjah, Ajman, Umm al-Qaiwain, Ras al-Khaimah en Fujairah. Ze verenigden zich in 1971, en Abu Dhabi is de hoofdstad."
      }
    ]
  },
  PRK: {
    name: "Noord-Korea",
    questions: [
      {
        question: "Klopt het dat men in Noord-Korea Koreaans spreekt?",
        answer: "Waar",
        explanation: "Koreaans is de taal van beide Korea’s, al verschillen sommige woorden en gebruik na tientallen jaren scheiding. Noord-Koreanen noemen het Chosŏn-mal."
      },
      {
        question: "Klopt het dat duizenden mensen in stadions synchrone dansen opvoeren?",
        answer: "Waar",
        explanation: "Noord-Korea staat bekend om massaspelen als het Arirang-festival, met tienduizenden uitvoerenden die gesynchroniseerd dansen en turnen in enorme stadions. Het publiek kan meer dan 100.000 mensen tellen."
      },
      {
        question: "Welke noedels eet men traditioneel in ijskoud water?",
        answer: "Koude boekweitnoedels",
        explanation: "Naengmyeon is een gerecht van koude boekweitnoedels in een gekoelde bouillon, soms met ijs. Naengmyeon op Pyongyang-wijze is bijzonder beroemd."
      },
      {
        question: "Klopt het dat mensen op feestdagen traditionele dracht of uniformen dragen?",
        answer: "Waar",
        explanation: "Mensen dragen op feestdagen en bijzondere gelegenheden vaak traditionele Koreaanse kleding (hanbok), en uniformen komen in het openbare leven ook veel voor."
      },
      {
        question: "Welke vulkanische berg geldt in de verhalen als heilig?",
        answer: "Berg Paektu",
        explanation: "De Paektu-berg, op de grens van Noord-Korea en China, is met ongeveer 2.744 m de hoogste berg van het Koreaanse schiereiland. Hij heeft een kratermeer en komt voor in Koreaanse stichtingsmythen."
      },
      {
        question: "Wat is de hoofdstad van Noord-Korea?",
        answer: "Pyongyang",
        explanation: "Pyongyang is de hoofdstad en grootste stad van Noord-Korea, aan de Taedong-rivier. Het is de hoofdstad sinds de oprichting van het land in 1948."
      }
    ]
  },
  DZA: {
    name: "Algerije",
    questions: [
      {
        question: "Welke twee talen zijn officieel in Algerije?",
        answer: "Arabisch en Tamazight",
        explanation: "Arabisch en Tamazight (Berbers) zijn de officiële talen van Algerije, waarbij Tamazight in 2016 een officiële status kreeg. Frans wordt ook veel gebruikt."
      },
      {
        question: "Welke populaire dansmuziek ontstond in de havenstad Oran?",
        answer: "Raï-muziek",
        explanation: "Raï is een popmuziekstijl uit Oran, die Bedoeïenenvolksmuziek, Spaanse en Franse invloeden combineert met moderne instrumenten. Cheb Khaled, bekend van het nummer “Didi”, maakte het internationaal beroemd."
      },
      {
        question: "Wat is het nationale gerecht van gestoomde tarwegries met groenten?",
        answer: "Couscous",
        explanation: "Couscous is gestoomde tarwegries geserveerd met groenten en vlees. Het is een basis van de Noord-Afrikaanse keuken, en UNESCO plaatste de couscoustradities in 2020 op de lijst voor meerdere Noord-Afrikaanse landen."
      },
      {
        question: "Wanneer vieren de inheemse Berbers hun traditionele Nieuwjaar (Yennayer)?",
        answer: "In januari",
        explanation: "Yennayer, het Amazigh (Berberse) nieuwjaar, wordt rond 12 januari gevierd. Het is sinds 2018 een officiële feestdag in Algerije."
      },
      {
        question: "Welke reusachtige zandwoestijn bedekt het grootste deel van het land?",
        answer: "De Sahara",
        explanation: "De Sahara bedekt het grootste deel van het grondgebied van Algerije, ongeveer vier vijfde van het land. Er liggen duinen, rotsplateaus en de Tassili n’Ajjer, bekend om prehistorische rotstekeningen."
      },
      {
        question: "Klopt het dat Algerije qua oppervlakte het grootste land van heel Afrika is?",
        answer: "Waar",
        explanation: "Sinds de onafhankelijkheid van Zuid-Soedan in 2011 Soedan splitste, is Algerije het grootste land van Afrika, met ongeveer 2,4 miljoen km². Het is ook het 10e grootste land ter wereld."
      }
    ]
  },
  EGY: {
    name: "Egypte",
    questions: [
      {
        question: "Welk beeldschrift werd in het Oude Egypte gebruikt?",
        answer: "Hiërogliefen",
        explanation: "Hiërogliefen waren het formele schrift van het Oude Egypte, gebruikt vanaf rond 3200 voor Christus. De Steen van Rosetta, gevonden in 1799, hielp Champollion ze in 1822 te ontcijferen."
      },
      {
        question: "Klopt het dat mensen in Egypte graag naar klassieke zangmuziek luisteren?",
        answer: "Waar",
        explanation: "Egypte heeft een grote traditie van klassieke Arabische vocale muziek, met legenden als Oem Koelsoem, bijgenaamd “de Ster van het Oosten”. Haar concerten trokken enorm publiek in de hele Arabische wereld."
      },
      {
        question: "Wat zit er in het populaire straatgerecht Koshari?",
        answer: "Rijst, macaroni, linzen en pittige tomatensaus",
        explanation: "Koshari is een populair straatgerecht van rijst, pasta, linzen en kikkererwten, met tomatensaus en gebakken uien erbovenop. Het is goedkoop en vullend en wordt vaak het nationale gerecht van Egypte genoemd."
      },
      {
        question: "Hoe heet de traditionele lange jurk die veel mannen dragen?",
        answer: "Een galabeya",
        explanation: "De galabeya is een losvallend, lang kledingstuk dat geschikt is voor warm weer. Veel Egyptische mannen dragen het dagelijks, vooral op het platteland."
      },
      {
        question: "Welke machtige rivier stroomt door heel Egypte naar de zee?",
        answer: "De Nijl",
        explanation: "De Nijl is ongeveer 6.650 km lang en stroomt noordwaarts door Egypte naar de Middellandse Zee. Bijna alle Egyptenaren wonen in de buurt, vandaar het gezegde dat Egypte “een geschenk van de Nijl” is."
      },
      {
        question: "In welke stad staan de beroemde piramiden?",
        answer: "Gizeh",
        explanation: "De piramides staan bij Gizeh, nabij Caïro. De Grote Piramide van Cheops werd rond 2560 voor Christus gebouwd en is het enige van de zeven wereldwonderen uit de oudheid dat nog overeind staat."
      }
    ]
  },
  MAR: {
    name: "Marokko",
    questions: [
      {
        question: "Klopt het dat er in Marokko naast Arabisch ook Berberse talen en Frans worden gesproken?",
        answer: "Waar",
        explanation: "Arabisch en Amazigh (Berbers) zijn de officiële talen van Marokko, en Frans wordt veel gebruikt in zaken en onderwijs. In het noorden is ook Spaans gangbaar."
      },
      {
        question: "Met welk metalen percussie-instrument maken Gnawa-muzikanten ritme?",
        answer: "Krakebs",
        explanation: "Gnawa-muzikanten gebruiken qraqeb, grote ijzeren castagnetten, om hypnotiserende ritmes te maken bij ceremonies en concerten. UNESCO plaatste het Gnawa-erfgoed in 2019 op de lijst."
      },
      {
        question: "In wat voor aardewerken pan met puntdeksel kookt men langzame stoofschotels?",
        answer: "Een tajine",
        explanation: "Een tajine is een aardewerken stoofpot met een kegelvormig deksel. Het deksel laat stoom condenseren en terugdruppelen, waardoor het gerecht sappig blijft, en het gerecht heeft zijn naam van de pot."
      },
      {
        question: "Welke warme zoete drank noemt men de ’Marokkaanse whisky’?",
        answer: "Munttee",
        explanation: "Marokkaanse muntthee is groene thee met verse munt en veel suiker, van een hoogte ingeschonken. Hij heet “Marokkaanse whisky” omdat hij het rituele drankje van gastvrijheid is, hoewel er geen alcohol in zit."
      },
      {
        question: "Welke bijnaam heeft de stad Chefchaouen vanwege haar blauwe straatjes?",
        answer: "De Blauwe Stad",
        explanation: "Chefchaouen, in het Rifgebergte, heet “de Blauwe Stad” omdat de gebouwen in tinten blauw zijn gewit. Het is een favoriet bij fotografen."
      },
      {
        question: "Klopt het dat Marokko dicht bij Europa ligt, aan de Straat van Gibraltar?",
        answer: "Waar",
        explanation: "Marokko ligt maar ongeveer 14 km van Spanje, aan de overkant van de Straat van Gibraltar. Spaanse enclaves als Ceuta en Melilla liggen eigenlijk aan de kust van Marokko."
      }
    ]
  },
  KEN: {
    name: "Kenia",
    questions: [
      {
        question: "Wat betekent de bekende Swahili uitdrukking ’Hakuna Matata’?",
        answer: "Geen zorgen / Geen probleem",
        explanation: "“Hakuna Matata” betekent ongeveer “er zijn geen zorgen” in het Swahili. Disney’s The Lion King maakte het wereldberoemd, maar de uitdrukking is veel ouder."
      },
      {
        question: "Klopt het dat muzikanten in Kenia op houten marimba’s en trommels spelen?",
        answer: "Waar",
        explanation: "De vele etnische groepen van Kenia gebruiken trommels, xylofoonachtige marimba’s en snaarinstrumenten zoals de nyatiti-lier. Muziek is een groot deel van ceremonies en vieringen."
      },
      {
        question: "Wat is Ugali voor een gerecht?",
        answer: "Een stevige brij/pap van gekookt maïsmeel",
        explanation: "Ugali is een stevige brij van maïsmeel gekookt met water. Kenianen eten het met de hand, met stoofpotten, gegrild vlees (nyama choma) of groenten (sukuma wiki)."
      },
      {
        question: "Welke stam staat bekend om zijn rode kleding en sprongdansen?",
        answer: "De Maasai",
        explanation: "De Maasai zijn bekend om hun rode shuka-doek en de adumu, de sprongdans waarbij mannen hoog springen. Ze wonen in het zuiden van Kenia en het noorden van Tanzania."
      },
      {
        question: "Hoe noemt men de jaarlijkse oversteek van miljoenen gnoes en zebra’s?",
        answer: "De Grote Migratie",
        explanation: "De Grote Migratie is de jaarlijkse trek van meer dan een miljoen wildebeesten, plus zebra’s en gazellen, tussen de Serengeti in Tanzania en de Maasai Mara in Kenia. De oversteken van de Mararivier zijn het bekendste spektakel."
      },
      {
        question: "Welke vijf bekende wilde dieren noemt men samen de ’Big Five’?",
        answer: "Leeuw, olifant, buffel, neushoorn en luipaard",
        explanation: "De Big Five zijn de leeuw, het luipaard, de buffel, de olifant en de neushoorn. De term komt van jagers die ze te voet het gevaarlijkst vonden om te jagen, en nu wordt hij voor safari’s gebruikt."
      }
    ]
  },
  ZAF: {
    name: "Zuid-Afrika",
    questions: [
      {
        question: "Hoeveel officiële talen heeft Zuid-Afrika in de grondwet staan?",
        answer: "11 officiële talen",
        explanation: "De grondwet van Zuid-Afrika noemt 11 officiële talen, zoals Zoeloe, Xhosa, Afrikaans en Engels. In 2023 werd de Zuid-Afrikaanse gebarentaal als twaalfde toegevoegd."
      },
      {
        question: "Hoe heet de plastic blaastrompet, bekend van het WK voetbal van 2010?",
        answer: "De vuvuzela",
        explanation: "De vuvuzela is een lange plastic hoorn die een heel luide, doordringende toon maakt. Hij werd beroemd tijdens het WK voetbal van 2010 in Zuid-Afrika."
      },
      {
        question: "Hoe noemen Zuid-Afrikanen hun gezellige barbecue op open vuur?",
        answer: "Een braai",
        explanation: "Een braai is een sociale barbecue boven open vuur, meestal met boerewors-worst en vlees. Zuid-Afrikanen vieren zelfs Nationale Braaidag op Erfgoeddag, 24 september."
      },
      {
        question: "Wie werd na 27 jaar celstraf de eerste zwarte president van Zuid-Afrika?",
        answer: "Nelson Mandela",
        explanation: "Nelson Mandela zat 27 jaar in de gevangenis (1962–1990) wegens zijn strijd tegen de apartheid. In 1994 werd hij de eerste zwarte president van Zuid-Afrika, en in 1993 deelde hij de Nobelprijs voor de Vrede met F.W. de Klerk."
      },
      {
        question: "Hoe heet de beroemde platte berg die uitkijkt over Kaapstad?",
        answer: "De Tafelberg",
        explanation: "De Tafelberg is een berg met een vlakke top, ongeveer 1.085 m hoog, die uitkijkt over Kaapstad. Een wolk die het “tafelkleed” heet, spreidt zich vaak over de top, en een kabelbaan brengt bezoekers naar boven."
      },
      {
        question: "In welk beroemd nationaal park kun je op safari om wilde dieren te spotten?",
        answer: "Het Kruger National Park",
        explanation: "Het Krugerpark in het noordoosten van Zuid-Afrika is een van de grootste wildreservaten van Afrika, met bijna 20.000 km². Het is beroemd om de Big Five."
      }
    ]
  },
  GHA: {
    name: "Ghana",
    questions: [
      {
        question: "Wat is de officiële taal van Ghana?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Ghana, een erfenis van de Britse overheersing toen het Goudkust heette. Er worden meer dan 80 lokale talen gesproken, waaronder Twi."
      },
      {
        question: "Klopt het dat men in Ghana de handtrommel djembé bespeelt?",
        answer: "Waar",
        explanation: "De djembé is een bekervormige handtrom uit West-Afrika die in Ghana wordt gespeeld. Ghana heeft ook veel andere trommels, waaronder de “pratende trom”."
      },
      {
        question: "Wat is Jollof Rice voor een gerecht?",
        answer: "Gekruide rijst gekookt in een rijke tomatensaus",
        explanation: "Jollofrijst is rijst gekookt in een pittige saus van tomaat en peper. Het is een West-Afrikaanse favoriet, en Ghana en Nigeria hebben een vriendschappelijke rivaliteit over wie het het beste maakt."
      },
      {
        question: "Hoe heet de traditionele, handgeweven, gekleurde stof?",
        answer: "Kente",
        explanation: "Kente is een kleurrijke stof, in repen geweven door de Ashanti en Ewe. Elk patroon heeft een betekenis, en de stof wordt bij belangrijke ceremonies gedragen."
      },
      {
        question: "Van welk gewas is Ghana een van ’s werelds grootste exporteurs?",
        answer: "Cacaobonen",
        explanation: "Ghana is een van de grootste producenten en exporteurs van cacaobonen ter wereld, de grondstof voor chocolade. Het staat meestal op de tweede plaats na Ivoorkust."
      },
      {
        question: "Wat is de hoofdstad van Ghana?",
        answer: "Accra",
        explanation: "Accra is de hoofdstad van Ghana, aan de kust van de Golf van Guinea. In 1957 werd Ghana het eerste land ten zuiden van de Sahara dat onafhankelijk werd van koloniale overheersing."
      }
    ]
  },
  ETH: {
    name: "Ethiopië",
    questions: [
      {
        question: "Klopt het dat Ethiopië een eigen, uniek schriftsysteem heeft (Ge’ez)?",
        answer: "Waar",
        explanation: "Ethiopië heeft een eigen oud schrift, het Ge’ez, dat voor talen als het Amhaars en Tigrinya wordt gebruikt. Het is een van de oudste schriftsystemen die nog in gebruik zijn."
      },
      {
        question: "Klopt het dat de verhalenverteller de eensnarige viool masenqo bespeelt?",
        answer: "Waar",
        explanation: "De masenqo is een luit met één snaar die met een strijkstok wordt bespeeld door traditionele minstrelen, azmari genoemd. Ze zingen verhalen, lofliederen en komische liedjes."
      },
      {
        question: "Wat voor pannenkoek is injera?",
        answer: "Een zure, sponsachtige pannenkoek van teffmeel",
        explanation: "Injera is een zuur, sponsachtig platbrood van gefermenteerd teffmeel. Het dient zowel als bord als bestek, want mensen scheuren stukken af om stoofpotten mee op te scheppen."
      },
      {
        question: "Welke warme drank staat centraal in een uitgebreide ceremonie met wierook?",
        answer: "Koffie",
        explanation: "De Ethiopische koffieceremonie omvat het branden en malen van bonen en het zetten van koffie in een kleipot, een jebena, terwijl er wierook brandt. Gasten drinken traditioneel drie rondes."
      },
      {
        question: "Klopt het dat Ethiopië geldt als het oorsprongsland van de koffieplant?",
        answer: "Waar",
        explanation: "Koffie (Coffea arabica) komt oorspronkelijk uit het hoogland van Ethiopië. Een bekende legende vertelt over een geitenhoeder, Kaldi, die zag dat zijn geiten levendig werden na het eten van de bessen."
      },
      {
        question: "Hoeveel maanden telt de traditionele Ethiopische kalender?",
        answer: "13 maanden",
        explanation: "De Ethiopische kalender heeft 13 maanden: 12 maanden van 30 dagen, plus een korte maand van vijf of zes dagen. Hij loopt zo’n zeven tot acht jaar achter op de Gregoriaanse kalender, en het nieuwjaar valt in september."
      }
    ]
  },
  MDG: {
    name: "Madagaskar",
    questions: [
      {
        question: "Welke taal spreekt men op het eiland Madagaskar?",
        answer: "Malagassisch",
        explanation: "Malagasi en Frans zijn de officiële talen van Madagaskar. Malagasi is verwant aan talen die op Borneo worden gesproken, omdat de eerste kolonisten uit Zuidoost-Azië kwamen."
      },
      {
        question: "Van welk natuurlijk materiaal is het instrument Valiha gemaakt?",
        answer: "Van een holle bamboebuis",
        explanation: "De valiha is een buiscither gemaakt van een holle bamboebuis. Hij wordt gezien als het nationale instrument van Madagaskar, en de klank is zacht en glinsterend."
      },
      {
        question: "Welk graanproduct staat bij vrijwel elke maaltijd op het menu?",
        answer: "Rijst",
        explanation: "Rijst wordt bij bijna elke maaltijd in Madagaskar gegeten, en Malagassiërs behoren per hoofd tot de grootste rijstconsumenten ter wereld. Andere gerechten worden erbij geserveerd."
      },
      {
        question: "Welk schattig halfaapje met gestreepte staart leeft op Madagaskar?",
        answer: "De ringstaartmaki",
        explanation: "De ringstaartmaki heeft een lange zwart-wit gestreepte staart en leeft alleen op Madagaskar. Maki’s zijn halfapen, een vroege tak van de primaten, en komen in het wild nergens anders voor."
      },
      {
        question: "Hoe heten de reusachtige, dikke bomen langs de beroemde Baobablaan?",
        answer: "Baobabs",
        explanation: "De Allee van de Baobabs bij Morondava wordt omzoomd door reusachtige baobabs, sommige tot 30 m hoog en honderden jaren oud. Madagaskar heeft zes van de acht baobabsoorten ter wereld."
      },
      {
        question: "In welke oceaan ligt het eiland Madagaskar?",
        answer: "De Indische Oceaan",
        explanation: "Madagaskar ligt in de Indische Oceaan, voor de zuidoostkust van Afrika, aan de overkant van het Kanaal van Mozambique. Het is het op drie na grootste eiland ter wereld."
      }
    ]
  },
  NGA: {
    name: "Nigeria",
    questions: [
      {
        question: "Wat is de officiële taal van Nigeria?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Nigeria, een erfenis van de Britse overheersing, en verbindt de ongeveer 500 talen van het land. Belangrijke lokale talen zijn Hausa, Yoruba en Igbo."
      },
      {
        question: "Welk wereldwijd populair popmuziekgenre komt uit Nigeria?",
        answer: "Afrobeats",
        explanation: "Afrobeats, een mix van West-Afrikaanse ritmes, highlife en hiphop, groeide in Nigeria en is wereldwijd populair geworden. Artiesten als Burna Boy, Wizkid en Davido zijn de sterren van het genre."
      },
      {
        question: "Wat eet men traditioneel bij egusi-soep?",
        answer: "Gestampte yam",
        explanation: "Egusisoep wordt gemaakt van gemalen meloenzaden met groenten en vlees of vis. Hij wordt traditioneel gegeten met een “swallow” als gestampte yam, die je met je vingers doopt en doorslikt."
      },
      {
        question: "Hoe noemt men de enorme filmindustrie van Nigeria?",
        answer: "Nollywood",
        explanation: "Nollywood is de filmindustrie van Nigeria, vooral gevestigd in Lagos, en een van de grootste ter wereld qua volume. Het produceert duizenden films per jaar, vaak met een laag budget."
      },
      {
        question: "Klopt het dat Nigeria het land met de meeste inwoners van heel Afrika is?",
        answer: "Waar",
        explanation: "Nigeria heeft ruim 200 miljoen inwoners, waarmee het het bevolkingsrijkste land van Afrika is en een van de grootste ter wereld."
      },
      {
        question: "Wat is de grote, bekende kuststad van Nigeria?",
        answer: "Lagos",
        explanation: "Lagos is de grootste stad van Nigeria, een enorme haven aan de Atlantische kust met ruim tien miljoen inwoners. Abuja is de hoofdstad, maar Lagos was dat tot 1991."
      }
    ]
  },
  TZA: {
    name: "Tanzania",
    questions: [
      {
        question: "Wat is de nationale taal van Tanzania?",
        answer: "Swahili",
        explanation: "Swahili is de nationale taal van Tanzania, gebruikt op scholen en in het openbare leven. Het is een Bantoetaal met veel Arabische leenwoorden, en Engels is ook officieel."
      },
      {
        question: "Klopt het dat de jeugd in Tanzania van de muziekstijl bongo flava houdt?",
        answer: "Waar",
        explanation: "Bongo flava is een Tanzaniaanse muziekstijl die hiphop, R&B en Swahili-teksten mengt. Het komt uit Dar es Salaam (“Bongo”) en is enorm populair bij jongeren."
      },
      {
        question: "Wat is het belangrijkste maïsmeelgerecht van Tanzania?",
        answer: "Ugali",
        explanation: "Ugali is een stevige pap van maïsmeel en water, met de hand gegeten met stoofpotten en groenten. Het is het basisvoedsel van Tanzania."
      },
      {
        question: "In welk beroemd wildpark vindt de grote dierentrek plaats?",
        answer: "Het Serengeti National Park",
        explanation: "De Grote Migratie vindt plaats in het Serengeti National Park in het noorden van Tanzania, waar miljoenen dieren op zoek naar vers gras rondtrekken. De naam van het park komt van een Maasai-woord dat “eindeloze vlakten” betekent."
      },
      {
        question: "Hoe heet de hoogste berg van Afrika, die in Tanzania ligt?",
        answer: "De Kilimanjaro",
        explanation: "De Kilimanjaro is met 5.895 meter (Uhuru Peak) de hoogste berg van Afrika. Het is een slapende vulkaan en de hoogste vrijstaande berg ter wereld, en zijn sneeuw en gletsjers krimpen al tientallen jaren."
      },
      {
        question: "Welk exotisch kruideneiland hoort bij Tanzania?",
        answer: "Zanzibar",
        explanation: "Zanzibar is een semi-autonome archipel voor de kust van Tanzania, al lang bekend als de “Specerijeilanden” vanwege kruidnagel, nootmuskaat en kaneel. Stone Town staat op de UNESCO-Werelderfgoedlijst."
      }
    ]
  },
  AGO: {
    name: "Angola",
    questions: [
      {
        question: "Wat is de officiële taal van Angola?",
        answer: "Portugees",
        explanation: "Portugees is de officiële taal van Angola, een erfenis van de koloniale tijd die in 1975 eindigde. Lokale Bantoetalen als Umbundu, Kimbundu en Kikongo worden ook veel gesproken."
      },
      {
        question: "Welke romantische dansstijl is in Angola ontstaan?",
        answer: "Kizomba",
        explanation: "Kizomba is een soepele, romantische partnerdans en muziekstijl uit Angola, die zich in de jaren 80 ontwikkelde uit semba en Caribische invloeden. Hij heeft zich over de hele wereld verspreid."
      },
      {
        question: "Wat is Moamba de Galinha?",
        answer: "Kip gestoofd in een rijke palmoliesaus",
        explanation: "Muamba de galinha is kip gestoofd in palmolie met okra, knoflook en chilipeper, meestal geserveerd met funge (cassave- of maïspap). Het wordt gezien als het nationale gerecht van Angola."
      },
      {
        question: "Klopt het dat men in de hoofdstad straatcarnaval viert?",
        answer: "Waar",
        explanation: "Het carnaval van Luanda is een levendig jaarlijks straatfeest met parades, muziek en kostuums. Het wordt vóór de vastentijd gehouden en is een van de grootste culturele evenementen van Angola."
      },
      {
        question: "Klopt het dat Angola indrukwekkende watervallen in het binnenland heeft?",
        answer: "Waar",
        explanation: "De Kalandula-watervallen in de Lucalarivier zijn ongeveer 105 meter hoog en 400 meter breed, een van de grootste watervallen van Afrika qua volume. Ze liggen in het binnenland van Angola, in de provincie Malanje."
      },
      {
        question: "Wat is de hoofdstad van Angola?",
        answer: "Luanda",
        explanation: "Luanda is de hoofdstad en grootste stad van Angola, aan de Atlantische kust. Portugese kolonisten stichtten het in 1576."
      }
    ]
  },
  BEN: {
    name: "Benin",
    questions: [
      {
        question: "Wat is de officiële taal van Benin?",
        answer: "Frans",
        explanation: "Frans is de officiële taal van Benin, een erfenis van de Franse koloniale overheersing, maar lokale talen als Fon en Yoruba worden in het dagelijks leven veel gesproken."
      },
      {
        question: "Klopt het dat ritmische trommels een rol spelen bij ceremonies?",
        answer: "Waar",
        explanation: "Trommels zijn centraal bij ceremonies in Benin, waaronder vodun-rituelen en maskerades. De rijke trommeltradities van de regio gaan terug tot het oude koninkrijk Dahomey."
      },
      {
        question: "Klopt het dat men graag gefrituurde pindaknabbels eet?",
        answer: "Waar",
        explanation: "Gefrituurde pindasnacks, zoals kuli-kuli, zijn een populaire West-Afrikaanse lekkernij. Ze worden gemaakt door olie uit gemalen pinda’s te persen en de pasta dan te vormen en te frituren."
      },
      {
        question: "Van welke religie geldt Benin als de bakermat?",
        answer: "Voodoo",
        explanation: "Vodun (voodoo) is ontstaan in de regio rond Benin en is daar een officieel erkende religie. In de stad Ouidah wordt elk jaar op 10 januari een groot Vodun-festival gehouden."
      },
      {
        question: "Hoe heet het beroemde vissersdorp dat geheel op palen in het meer staat?",
        answer: "Ganvié",
        explanation: "Ganvié is een dorp op het Nokouémeer waar de huizen op palen staan. Het is naar verluidt eeuwen geleden gebouwd door mensen die ontsnapten aan slavenjagers, en wordt het “Venetië van Afrika” genoemd."
      },
      {
        question: "Klopt het dat Benin in West-Afrika ligt?",
        answer: "Waar",
        explanation: "Benin ligt in West-Afrika, tussen Togo en Nigeria, met een korte kust aan de Golf van Guinea. Porto-Novo is de hoofdstad en Cotonou de grootste stad."
      }
    ]
  },
  BWA: {
    name: "Botswana",
    questions: [
      {
        question: "Klopt het dat men in Botswana Engels en Setswana spreekt?",
        answer: "Waar",
        explanation: "Engels is de officiële taal van Botswana en Setswana is de nationale taal die de meeste mensen spreken. Burgers heten Batswana."
      },
      {
        question: "Klopt het dat mensen dansen op traditionele stampritmes?",
        answer: "Waar",
        explanation: "Traditionele Tswana-dans omvat ritmisch stampen, klappen en zingen, vaak met rammelaars aan de benen. Hij wordt op festivals en bij vieringen uitgevoerd."
      },
      {
        question: "Wat is Seswaa voor een traditioneel gerecht?",
        answer: "Langzaam gegaard gepluisd rundvlees",
        explanation: "Seswaa is rund- of geitenvlees dat zacht wordt gekookt en dan tot draden wordt fijngestampt, met alleen zout als kruid. Het wordt met maïspap geserveerd bij bruiloften en feesten."
      },
      {
        question: "Hoe heet de traditionele dorpsbijeenkomst onder een boom?",
        answer: "Kgotla",
        explanation: "De kgotla is een traditionele ontmoetingsplaats waar de gemeenschap, onder leiding van het hoofd, kwesties bespreekt. Het weerspiegelt de Botswaanse traditie van open overleg en consensus."
      },
      {
        question: "Hoe heet de unieke binnenlandse rivierdelta vol wilde dieren?",
        answer: "De Okavangodelta",
        explanation: "De Okavangodelta is een binnendelta waar een rivier zich uitspreidt tot een enorm moeras in plaats van naar zee te stromen. Hij overstroomt in het droge seizoen en trekt veel wilde dieren aan, en UNESCO plaatste hem in 2014 op de lijst."
      },
      {
        question: "Klopt het dat er veel olifanten in Botswana voorkomen?",
        answer: "Waar",
        explanation: "Botswana is de thuisbasis van ongeveer 130.000 olifanten, een van de grootste populaties ter wereld. Veel ervan zwerven in het noorden rond, vooral rond het Chobe National Park."
      }
    ]
  },
  BFA: {
    name: "Burkina Faso",
    questions: [
      {
        question: "Wat is de officiële taal van Burkina Faso?",
        answer: "Frans",
        explanation: "Frans is de officiële taal van Burkina Faso. De meest gesproken lokale talen zijn Mooré, Dioula en Fulfulde."
      },
      {
        question: "Hoe heet de houten xylofoon met kalebassen eronder?",
        answer: "De balafon",
        explanation: "De balafon is een houten xylofoon met kalebasresonatoren onder de toetsen. Hij komt veel voor in West-Afrika, waaronder Burkina Faso."
      },
      {
        question: "Wat is Tô voor een gerecht?",
        answer: "Een stevige brij van gekookt gierst- of maïsmeel",
        explanation: "Tô is een dikke pap van gierst-, sorghum- of maïsmeel, geserveerd met saus. Het is een basis van de Burkinese keuken."
      },
      {
        question: "Welk groot festival vindt plaats in de hoofdstad?",
        answer: "FESPACO",
        explanation: "FESPACO wordt elke twee jaar gehouden in Ouagadougou en is het grootste Afrikaanse filmfestival. De hoofdprijs is de Gouden Hengst van Yennenga."
      },
      {
        question: "Wat betekent de naam Burkina Faso?",
        answer: "Land van de oprechte mensen",
        explanation: "“Burkina Faso” werd in 1984 aangenomen ter vervanging van Opper-Volta. Het combineert woorden uit twee lokale talen en wordt meestal vertaald als “land van de oprechte (eerlijke) mensen”."
      },
      {
        question: "Wat is de hoofdstad van Burkina Faso?",
        answer: "Ouagadougou",
        explanation: "Ouagadougou (“Ouaga”) is de hoofdstad en grootste stad van Burkina Faso. Het staat bekend om zijn fietsen en brommers, en als gastheer van FESPACO."
      }
    ]
  },
  BDI: {
    name: "Burundi",
    questions: [
      {
        question: "Klopt het dat de koninklijke trommelaars op grote houten trommels spelen?",
        answer: "Waar",
        explanation: "De koninklijke trommelaars van Burundi spelen op grote houten trommels, vaak in groepen, en de traditie is door UNESCO erkend (2014). De trommels waren ooit heilige symbolen van de monarchie."
      },
      {
        question: "Klopt het dat mannen traditionele krijgersdansen uitvoeren?",
        answer: "Waar",
        explanation: "Burundese mannen voeren energieke krijgersdansen uit, vaak met speren en schilden. De verwante Intore-traditie is ook bekend in het naburige Rwanda."
      },
      {
        question: "Klopt het dat men gegrilde vis uit het meer eet?",
        answer: "Waar",
        explanation: "Verse vis uit het Tanganyikameer, waaronder kleine sardineachtige ndagala, is een gangbaar gerecht en wordt vaak gegrild of gebakken. Bujumbura ligt aan het meer."
      },
      {
        question: "Aan welk groot en diep Afrikaans meer ligt Burundi?",
        answer: "Het Tanganyikameer",
        explanation: "Burundi ligt aan de noordoostkust van het Tanganyikameer, het langste zoetwatermeer ter wereld en het op één na diepste, met ongeveer 1.470 m. Vier landen delen het."
      },
      {
        question: "Klopt het dat het landschap uit groene heuvels bestaat?",
        answer: "Waar",
        explanation: "Burundi staat bekend om groene glooiende heuvels, met boerderijen en koffie- en theeplantages. Het is een hoog, dichtbevolkt land."
      },
      {
        question: "Wat is de hoofdstad van Burundi?",
        answer: "Gitega",
        explanation: "Gitega werd in 2019 de politieke hoofdstad van Burundi, ter vervanging van Bujumbura, dat de grootste stad en het economische centrum blijft."
      }
    ]
  },
  CAF: {
    name: "Centraal-Afrikaanse Republiek",
    questions: [
      {
        question: "Welke taal spreekt men naast het Frans in de Centraal-Afrikaanse Republiek?",
        answer: "Sango",
        explanation: "Sango is de nationale taal van de Centraal-Afrikaanse Republiek en wordt door de meeste mensen gesproken als gemeenschappelijke taal. Frans is ook een officiële taal."
      },
      {
        question: "Klopt het dat de zang van de bospygmeeën op de UNESCO-lijst staat?",
        answer: "Waar",
        explanation: "De meerstemmige zang van de Aka (vaak pygmeeën genoemd) is een door UNESCO erkende traditie. Veel stemmen vlechten zich in ingewikkelde, geïmproviseerde patronen in elkaar."
      },
      {
        question: "Klopt het dat men gehaktballen in cassavesaus eet?",
        answer: "Waar",
        explanation: "Cassave is een basisvoedsel in de Centraal-Afrikaanse Republiek, en vleesgerechten worden vaak geserveerd met sauzen of pasta op basis van cassave. Gehaktballetjes in cassavesaus zijn een lokale favoriet."
      },
      {
        question: "Hoe jagen bosbewoners traditioneel in het oerwoud?",
        answer: "Met gevlochten netten",
        explanation: "Bosvolken als de Aka gebruiken geweven netten om wild bij groepsjachten te drijven en te vangen. Mannen, vrouwen en kinderen doen allemaal mee."
      },
      {
        question: "Klopt het dat een groot deel van het land met tropisch regenwoud is bedekt?",
        answer: "Niet waar",
        explanation: "De bewering is onjuist: het grootste deel van de Centraal-Afrikaanse Republiek is savanne en bosland. Tropisch regenwoud bedekt alleen een kleiner gebied in het zuidwesten."
      },
      {
        question: "Welk zeldzaam dier leeft in deze bossen?",
        answer: "De bosolifant",
        explanation: "De bosolifant leeft in de regenwouden van het zuidwesten, zoals Dzanga-Sangha. Hij is kleiner dan de savanneolifant en ernstig bedreigd."
      }
    ]
  },
  COM: {
    name: "Comoren",
    questions: [
      {
        question: "Welke drie officiële talen kent de eilandengroep Comoren?",
        answer: "Comorisch, Frans en Arabisch",
        explanation: "De Comoren hebben drie officiële talen: Comorees (Shikomori), Frans en Arabisch. Comorees is nauw verwant aan het Swahili."
      },
      {
        question: "Klopt het dat de lokale muziek Arabische en Afrikaanse invloeden combineert?",
        answer: "Waar",
        explanation: "Comorese muziek mengt Afrikaanse, Arabische en Swahili-kustinvloeden, zoals in twarab, een stijl verwant aan de taarab van Zanzibar. Het weerspiegelt de handelsgeschiedenis van de eilanden."
      },
      {
        question: "Met welke dure specerij bereidt men graag vis op de eilanden?",
        answer: "Vanille",
        explanation: "De Comoren zijn een belangrijke producent van vanille, evenals ylang-ylang en kruidnagel. Vanille is een gewaardeerd ingrediënt in de lokale keuken, ook in visgerechten."
      },
      {
        question: "Klopt het dat men een ’Groot Huwelijk’ viert dat meerdere dagen duurt?",
        answer: "Waar",
        explanation: "De Grand Mariage (of Anda) is een groot, duur bruiloftsfeest dat meerdere dagen duurt. Het geeft de man en zijn familie sociale status."
      },
      {
        question: "Hoe heet de actieve vulkaan op het hoofdeiland?",
        answer: "Karthala",
        explanation: "De Karthala, op Grande Comore, is een actieve vulkaan van ongeveer 2.360 meter hoog en qua volume een van de grootste actieve vulkanen ter wereld. Hij is de laatste decennia meerdere keren uitgebarsten."
      },
      {
        question: "Klopt het dat de Comoren een tropische eilandengroep zijn?",
        answer: "Waar",
        explanation: "De Comoren zijn een tropische archipel in de Indische Oceaan, tussen Madagaskar en het Afrikaanse vasteland. De hoofdeilanden zijn Grande Comore, Mohéli en Anjouan."
      }
    ]
  },
  COG: {
    name: "Congo-Brazzaville",
    questions: [
      {
        question: "Wat is de officiële taal van Congo-Brazzaville?",
        answer: "Frans",
        explanation: "Frans is de officiële taal van de Republiek Congo, en Lingala en Kituba worden veel gesproken als verbindende talen."
      },
      {
        question: "Klopt het dat Congolese rumba een populaire dansmuziek is?",
        answer: "Waar",
        explanation: "De Congolese rumba, populair in heel Centraal-Afrika, werd in 2021 op de UNESCO-erfgoedlijst gezet (gedeeld met de DRC). Het is een levendige, gitaargedreven dansmuziek."
      },
      {
        question: "Wat is Saka-Saka voor een gerecht?",
        answer: "Gestoomde cassavebladeren bereid met pindapasta",
        explanation: "Saka-saka wordt gemaakt van cassavebladeren, fijngestampt en gestoofd met palmolie en vaak pindapasta, soms met vis of vlees. Het is een basisgerecht."
      },
      {
        question: "Hoe heet de subcultuur van mannen die extreem elegante pakken dragen?",
        answer: "De Sapeurs",
        explanation: "La Sape (Société des Ambianceurs et des Personnes Élégantes) is een subcultuur van mannen die opzichtige designerpakken in felle kleuren dragen. Het is het sterkst in Brazzaville en Kinshasa."
      },
      {
        question: "Welke grote rivier stroomt langs de hoofdstad?",
        answer: "De Congo-rivier",
        explanation: "De Congorivier stroomt langs Brazzaville, dat tegenover Kinshasa aan het water ligt, de twee dichtstbijzijnde hoofdsteden ter wereld op Rome en het Vaticaan na. Het is de op één na langste rivier van Afrika en de diepste ter wereld."
      },
      {
        question: "Klopt het dat de laaglandgorilla in de beschermde bossen leeft?",
        answer: "Waar",
        explanation: "De regenwouden van de Republiek Congo, zoals in de nationale parken Odzala-Kokoua en Nouabalé-Ndoki, zijn de thuisbasis van westelijke laaglandgorilla’s."
      }
    ]
  },
  COD: {
    name: "Congo-Kinshasa (DRC)",
    questions: [
      {
        question: "Wat is de officiële taal van de Democratische Republiek Congo?",
        answer: "Frans",
        explanation: "Frans is de officiële taal van de DRC. De vier nationale talen zijn Lingala, Swahili, Kikongo en Tshiluba."
      },
      {
        question: "Klopt het dat gitaarorkesten meeslepende rumbamuziek spelen?",
        answer: "Waar",
        explanation: "De Congolese rumba en zijn gitaargedreven spin-offs, zoals soukous, zijn centraal in de muziek van de DRC. Sterren zijn onder meer Franco, Tabu Ley Rochereau en Papa Wemba."
      },
      {
        question: "Wat voor gerecht is poulet moambé?",
        answer: "Kip gekookt in een romige palmnotensaus",
        explanation: "Poulet moambé is kip gekookt in een romige saus van palmnoten, vaak geserveerd met rijst of cassave. Het wordt gezien als een nationaal gerecht."
      },
      {
        question: "Klopt het dat de modecultuur van de Sapeurs door de straten flaneert?",
        answer: "Waar",
        explanation: "De Sapeurs van Kinshasa paraderen in kleurrijke, elegante outfits door de straten. De subcultuur wordt gedeeld met Brazzaville aan de overkant van de rivier."
      },
      {
        question: "Welk dier dat lijkt op een kruising tussen een zebra en een giraf leeft in de bossen?",
        answer: "De okapi",
        explanation: "De okapi ziet er door zijn gestreepte benen uit als een mix van zebra en giraf, maar is eigenlijk een verwant van de giraf. Hij leeft alleen in de regenwouden van de DRC en is bedreigd."
      },
      {
        question: "Klopt het dat de DRC het op één na grootste regenwoud ter wereld heeft?",
        answer: "Waar",
        explanation: "Het regenwoud van het Congobekken is na de Amazone het op één na grootste tropische regenwoud ter wereld, en de DRC bezit het grootste deel. Het is essentieel voor biodiversiteit en klimaat."
      }
    ]
  },
  DJI: {
    name: "Djibouti",
    questions: [
      {
        question: "Welke twee talen worden gesproken in Djibouti?",
        answer: "Arabisch en Frans",
        explanation: "Arabisch en Frans zijn de officiële talen van Djibouti. Veel mensen spreken thuis ook Somalisch en Afar."
      },
      {
        question: "Klopt het dat nomaden traditionele woestijnliederen zingen?",
        answer: "Waar",
        explanation: "Nomadische Afar- en Somalische gemeenschappen hebben rijke mondelinge tradities van gezongen poëzie en liederen, vaak over veeteelt, liefde en geschiedenis."
      },
      {
        question: "Klopt het dat men pittige lamsstoofpot met platbrood eet?",
        answer: "Niet waar",
        explanation: "De bewering is onjuist: het kenmerkende gerecht van Djibouti is skoudehkaris, een gekruid rijstgerecht met lam of geit, geen stoofpot met plat brood."
      },
      {
        question: "Welke geurige specerij zit er in de traditionele thee?",
        answer: "Kardemom",
        explanation: "De gekruide thee van Djibouti (shaah) wordt op smaak gebracht met kardemom en vaak kruidnagel en kaneel. Het toont de invloed van de Somalische en Arabische keuken."
      },
      {
        question: "Hoe heet het extreem zoute meer dat het laagste punt van Afrika is?",
        answer: "Het Assalmeer",
        explanation: "Het Assalmeer ligt zo’n 155 m onder zeeniveau, het laagste punt van Afrika, en is een van de zoutste meren op aarde. De witte zoutkorst glinstert in de zon."
      },
      {
        question: "Klopt het dat je in Djibouti kunt zwemmen met walvishaaien?",
        answer: "Waar",
        explanation: "Walvishaaien verzamelen zich voor de kust van Djibouti, vooral in de Golf van Tadjoura tussen ongeveer oktober en februari. Het is een van de beste plekken ter wereld om met ze te zwemmen."
      }
    ]
  },
  GNQ: {
    name: "Equatoriaal-Guinea",
    questions: [
      {
        question: "Wat is de enige Spaanstalige landstaal in Afrika?",
        answer: "Spaans",
        explanation: "Spaans is een officiële taal van Equatoriaal-Guinea, het enige Spaanstalige land in Afrika. Frans en Portugees zijn ook officieel."
      },
      {
        question: "Klopt het dat men bij verhalen een houten harpcither bespeelt?",
        answer: "Waar",
        explanation: "De mvet is een harp-citer met kalebasresonatoren, bespeeld door het Fang-volk terwijl ze epische verhalen voordragen. Het is een belangrijk onderdeel van de mondelinge traditie."
      },
      {
        question: "Klopt het dat men vis eet die gekookt is in pikante pindasaus?",
        answer: "Waar",
        explanation: "Op pinda’s gebaseerde sauzen komen veel voor in Equatoriaal-Guinea, en vis gekookt in een pittige pindasaus is een populair gerecht. Het weerspiegelt de Centraal-Afrikaanse keuken van de regio."
      },
      {
        question: "Klopt het dat men maskerdansen uitvoert om het dorp te beschermen?",
        answer: "Niet waar",
        explanation: "De bewering is onjuist: het beschermen van het dorp met maskerdansen is geen algemeen erkende nationale traditie van Equatoriaal-Guinea. De Fang-vertelkunst met de mvet is een bekendere culturele vorm."
      },
      {
        question: "Ligt de hoofdstad Malabo op een eiland of op het vasteland?",
        answer: "Op een tropisch eiland",
        explanation: "Malabo, de hoofdstad, ligt op Bioko, een tropisch eiland in de Golf van Guinea. Bioko ligt veel dichter bij Kameroen dan bij het vasteland van het land, Río Muni."
      },
      {
        question: "Klopt het dat het land in Midden-Afrika ligt?",
        answer: "Waar",
        explanation: "Equatoriaal-Guinea ligt in Centraal-Afrika, aan de Golf van Guinea, en grenst aan Kameroen en Gabon. Het omvat het vasteldeel Río Muni en meerdere eilanden."
      }
    ]
  },
  ERI: {
    name: "Eritrea",
    questions: [
      {
        question: "Wat is de meest gesproken taal in Eritrea?",
        answer: "Tigrinya",
        explanation: "Tigrinya is de meest gesproken taal in Eritrea, gevolgd door Tigre. Eritrea heeft geen officiële taal, maar Tigrinya, Arabisch en Engels worden voor het werk gebruikt."
      },
      {
        question: "Klopt het dat men de houten lier krar bespeelt?",
        answer: "Waar",
        explanation: "De krar is een houten lier met vijf of zes snaren die in Eritrea en Ethiopië wordt gespeeld. Hij begeleidt liederen en verhalen."
      },
      {
        question: "Op wat voor pannenkoek serveert men het eten?",
        answer: "Op een grote Injera pannenkoek",
        explanation: "Eritrese maaltijden, zoals pittige stoofpotten (zigni), worden geserveerd op een grote injera-pannenkoek van teff en met de hand gegeten. Mensen delen vaak één schaal."
      },
      {
        question: "Klopt het dat het koffiebranden ter plekke gebeurt bij de koffieceremonie?",
        answer: "Waar",
        explanation: "Bij de Eritrese koffieceremonie worden groene bonen ter plekke boven houtskool gebrand voor de gasten, daarna gemalen en gezet. Tijdens het ritueel brandt wierook."
      },
      {
        question: "Aan welke warme zee ligt Eritrea?",
        answer: "De Rode Zee",
        explanation: "Eritrea ligt aan de Rode Zee, met een lange kust en de Dahlak-archipel. De havenstad Massawa is een historisch handelscentrum."
      },
      {
        question: "Om welke unieke architectuurstijl staat de hoofdstad Asmara bekend?",
        answer: "Art-Deco architectuur",
        explanation: "Asmara is beroemd om zijn art-deco-, modernistische en futuristische gebouwen uit de Italiaanse koloniale tijd van de jaren 30. UNESCO plaatste de stad in 2017 op de lijst."
      }
    ]
  },
  SWZ: {
    name: "Eswatini (Swaziland)",
    questions: [
      {
        question: "Wat voor staatsvorm heeft het land Eswatini?",
        answer: "Een koninkrijk",
        explanation: "Eswatini is een koninkrijk, geregeerd door een koning, en een van de laatste absolute monarchieën in Afrika. Tot 2018 heette het Swaziland."
      },
      {
        question: "Klopt het dat mannen een stampdans met schilden en speren dansen?",
        answer: "Waar",
        explanation: "Swazi-mannen voeren stampende dansen uit zoals de sibhaca, vaak met schilden en speren, vooral bij ceremonies. De dansers bewegen op het ritme en in teams."
      },
      {
        question: "Klopt het dat men maïsmeelpap met zure melk eet?",
        answer: "Waar",
        explanation: "Maïspap is het basisvoedsel van Eswatini, vaak gegeten met zure melk (emasi) of stoofpotten. De combinatie is eenvoudig en vullend."
      },
      {
        question: "Hoe heet het festival waar duizenden jonge vrouwen dansen met riet?",
        answer: "Het rietdansfestival",
        explanation: "Umhlanga, de Rietdans, wordt aan het eind van de zomer gehouden, wanneer tienduizenden ongehuwde jonge vrouwen riet snijden en dansen voor de koning en de koninginmoeder. Het is een van de grootste culturele evenementen van het land."
      },
      {
        question: "Klopt het dat het land door een traditionele koning wordt geregeerd?",
        answer: "Waar",
        explanation: "Eswatini wordt geregeerd door koning Mswati III, een traditionele koning die sinds 1986 veel macht heeft. De koninginmoeder (Ndlovukati) deelt de ceremoniële gezag."
      },
      {
        question: "Wat is de hoofdstad van Eswatini?",
        answer: "Mbabane",
        explanation: "Mbabane is de administratieve hoofdstad van Eswatini. De wetgevende en koninklijke hoofdstad is Lobamba."
      }
    ]
  },
  GAB: {
    name: "Gabon",
    questions: [
      {
        question: "Wat is de officiële taal van Gabon?",
        answer: "Frans",
        explanation: "Frans is de officiële taal van Gabon. Fang, Myene en andere lokale talen worden ook gesproken."
      },
      {
        question: "Klopt het dat men bij rituelen een heilige harp bespeelt?",
        answer: "Waar",
        explanation: "De ngombi, een gebogen harp, wordt gespeeld bij Bwiti-rituelen, een spirituele traditie in Gabon. De muziek begeleidt ceremonies van initiatie en genezing."
      },
      {
        question: "Wat is Poulet Nyembwe voor een gerecht?",
        answer: "Kip gekookt in gestampte palmnoten",
        explanation: "Poulet nyembwe is kip gekookt in een dikke saus van gestampte palmnoten. Het wordt vaak het nationale gerecht van Gabon genoemd en geserveerd met rijst of cassave."
      },
      {
        question: "Welke medicinale plant wordt gebruikt bij initiaties?",
        answer: "Iboga",
        explanation: "Iboga is een struik waarvan de wortelschors wordt gebruikt bij Bwiti-initiatieceremonies. Het is een krachtige psychoactieve plant en kan gevaarlijk zijn, dus hij hoort thuis in een traditionele rituele context."
      },
      {
        question: "Welke grote zoogdieren kun je in de zee zien ’surfen’ op de golven?",
        answer: "Nijlpaarden",
        explanation: "Nijlpaarden zijn te zien terwijl ze in de golven “surfen” in het Loango National Park, een ongewone aanblik omdat ze meestal in rivieren en meren leven. Het is een van de beroemde attracties van het park."
      },
      {
        question: "Klopt het dat meer dan 80% van Gabon met regenwoud is bedekt?",
        answer: "Waar",
        explanation: "Regenwoud bedekt ongeveer 88% van Gabon, een van de hoogste percentages ter wereld. Een groot deel ervan wordt in nationale parken beschermd."
      }
    ]
  },
  GMB: {
    name: "Gambia",
    questions: [
      {
        question: "Wat is de officiële taal van Gambia?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Gambia, een erfenis van de Britse overheersing. Mandinka, Wolof en Fula worden veel gesproken."
      },
      {
        question: "Hoe heet de grote kalebasharp van de verhalenverteller?",
        answer: "De kora",
        explanation: "De kora is een harp-luit met 21 snaren en een groot kalebaslichaam. Griots bespelen hem om liederen en verhalen in West-Afrika te begeleiden."
      },
      {
        question: "Wat is Domoda voor een gerecht?",
        answer: "Een rijke pinda-stoofpot geserveerd met rijst",
        explanation: "Domoda is een rijke stoofpot van aardnoten (pindakaas), vlees en groenten, geserveerd met rijst. Het wordt gezien als het nationale gerecht van Gambia."
      },
      {
        question: "Hoe noemt men de traditionele rondtrekkende zangers en dichters?",
        answer: "Griots",
        explanation: "Griots (of jalis) zijn West-Afrikaanse mondelinge historici, zangers en dichters die de geschiedenis van families en gemeenschappen levend houden via zang. Ze bespelen vaak de kora."
      },
      {
        question: "Klopt het dat Gambia het kleinste land op het vasteland van Afrika is?",
        answer: "Waar",
        explanation: "Gambia is het kleinste land op het Afrikaanse vasteland, een smalle strook van ongeveer 11.000 km² omringd door Senegal behalve aan de kust."
      },
      {
        question: "Welke rivier stroomt dwars door het hele land?",
        answer: "De Gambia-rivier",
        explanation: "De Gambiarivier loopt door het hele land, dat de oevers volgt, en stroomt bij Banjul in de Atlantische Oceaan. Het land wordt vrijwel volledig door de rivier bepaald."
      }
    ]
  },
  GIN: {
    name: "Guinee",
    questions: [
      {
        question: "Wat is de officiële taal van Guinee?",
        answer: "Frans",
        explanation: "Frans is de officiële taal van Guinee. Lokale talen zijn onder meer Susu, Pular en Maninka."
      },
      {
        question: "Van welk bekend percussie-instrument geldt Guinee als bakermat?",
        answer: "De djembé",
        explanation: "De djembé, een bekervormige trom, wordt sterk geassocieerd met de Mandinka van Guinee en Mali. Guinee is beroemd om zijn drummers en dansgroepen."
      },
      {
        question: "Wat is poulet yassa voor een gerecht?",
        answer: "Kip bereid met veel gefruite uien, citroen en mosterd",
        explanation: "Poulet yassa is kip gemarineerd en gekookt met veel ui, citroen en mosterd. Het komt oorspronkelijk uit de Casamance-regio in Senegal en is ook populair in Guinee."
      },
      {
        question: "Klopt het dat Guinee vroeger bij het oude Mali-rijk hoorde?",
        answer: "Waar",
        explanation: "Delen van het huidige Guinee maakten deel uit van het middeleeuwse Mali-rijk, geleid door heersers als Soendjata Keita. Niani, aan de Guinese kant van de grens, wordt vaak als vroege hoofdstad gezien."
      },
      {
        question: "Waarom noemt men het bergland de ’watertoren’ van West-Afrika?",
        answer: "Omdat er grote rivieren ontspringen",
        explanation: "Het Fouta Djallon-hoogland is de bron van grote rivieren, waaronder de Niger, de Senegal en de Gambia. Daarom heet de regio de “watertoren van West-Afrika”."
      },
      {
        question: "Wat is de hoofdstad van Guinee?",
        answer: "Conakry",
        explanation: "Conakry is de hoofdstad en grootste stad van Guinee, een haven gebouwd op een schiereiland aan de Atlantische kust."
      }
    ]
  },
  GNB: {
    name: "Guinee-Bissau",
    questions: [
      {
        question: "Wat is de officiële taal van Guinee-Bissau?",
        answer: "Portugees",
        explanation: "Portugees is de officiële taal van Guinee-Bissau, al gebruiken de meeste mensen Kriol, een op het Portugees gebaseerde creooltaal, als gemeenschappelijke taal."
      },
      {
        question: "Klopt het dat gumbé-muziek de nationale trommelmuziek is?",
        answer: "Waar",
        explanation: "Gumbé is een ritmische stijl gebaseerd op trommelen, vooral met kalebastrommels, en wordt gezien als de nationale muziek van Guinee-Bissau. Hij wordt vaak op festivals en carnavals gespeeld."
      },
      {
        question: "Wat is Caldo de Mancarra?",
        answer: "Een traditionele pindasoep geserveerd met rijst",
        explanation: "Caldo de mancarra is een dikke pindasoep, meestal met kip of vis, geserveerd met rijst. Pinda’s (aardnoten) zijn een basisgewas."
      },
      {
        question: "Klopt het dat men een kleurrijk carnaval in de straten viert?",
        answer: "Waar",
        explanation: "Het carnaval van Guinee-Bissau, met maskers, kostuums en trommelen, wordt op straat gehouden, vooral in de hoofdstad, rond februari. Het is een van de grootste feesten van het land."
      },
      {
        question: "Hoe heet de prachtige tropische eilandengroep voor de kust?",
        answer: "De Bijagós-archipel",
        explanation: "De Bijagós-archipel is een groep van ongeveer 88 eilanden voor de kust, een UNESCO-biosfeerreservaat. Hij staat bekend om zijn stranden, zeeschildpadden en de eigen Bijagó-cultuur."
      },
      {
        question: "Klopt het dat er nijlpaarden in het zoute zeewater bij de eilanden zwemmen?",
        answer: "Waar",
        explanation: "Zoutwaternijlpaarden leven op de Bijagós, wat zeldzaam is omdat nijlpaarden meestal zoetwater verkiezen. Het eiland Orango is een beroemde plek om ze te zien."
      }
    ]
  },
  CIV: {
    name: "Ivoorkust",
    questions: [
      {
        question: "Wat is de officiële taal van Ivoorkust?",
        answer: "Frans",
        explanation: "Frans is de officiële taal van Ivoorkust, met Dioula als veelgebruikte handelstaal."
      },
      {
        question: "Welke energieke feestmuziek en dansstijl is hier ontstaan?",
        answer: "Coupé-Décalé",
        explanation: "Coupé-décalé is een energieke dansmuziek die in het begin van de jaren 2000 ontstond onder de Ivoriaanse diaspora in Parijs. Het combineert lokale ritmes met invloeden uit de Congolese muziek."
      },
      {
        question: "Wat voor bijgerecht is attiéké?",
        answer: "Gestoomde, geraspte, gefermenteerde cassave",
        explanation: "Attiéké is een couscousachtig bijgerecht van geraspte, gefermenteerde cassave, geserveerd met gegrilde vis of kip en tomaten-uiensaus. Het is een basis in Ivoorkust."
      },
      {
        question: "Klopt het dat dansers houten maskers dragen bij traditionele rituelen?",
        answer: "Waar",
        explanation: "Houten maskers worden gebruikt bij traditionele rituelen, waaronder die van de Dan en de Guro. De zaouli-maskerdans van de Guro is een door UNESCO erkende traditie die bekendstaat om zijn snelle voetenwerk."
      },
      {
        question: "Van welk ingrediënt voor chocolade is Ivoorkust ’s werelds grootste producent?",
        answer: "Cacaobonen",
        explanation: "Ivoorkust is de grootste producent van cacaobonen ter wereld, goed voor ongeveer 40% van het wereldtotaal, het belangrijkste ingrediënt van chocolade."
      },
      {
        question: "Wat is de officiële hoofdstad met de reusachtige basiliek?",
        answer: "Yamoussoukro",
        explanation: "Yamoussoukro is de officiële hoofdstad van Ivoorkust, en heeft de enorme Basiliek van Onze-Lieve-Vrouwe van de Vrede, een van de grootste kerken ter wereld. Abidjan is de economische hoofdstad en grootste stad."
      }
    ]
  },
  CPV: {
    name: "Kaapverdië",
    questions: [
      {
        question: "Welke twee talen spreekt men op de Kaapverdische eilanden?",
        answer: "Portugees en Kaapverdisch Creools",
        explanation: "Portugees is de officiële taal van Kaapverdië, maar de meeste mensen spreken in het dagelijks leven Kaapverdisch Creools (Kabuverdianu)."
      },
      {
        question: "Hoe heet de melancholische zangstijl bekend door Cesária Évora?",
        answer: "Morna",
        explanation: "Morna is een langzame, melancholische muziekstijl, vaak over verlangen en de zee. Cesária Évora, de “barrevoetse diva”, maakte hem wereldberoemd, en UNESCO plaatste hem in 2019 op de lijst."
      },
      {
        question: "Wat voor gerecht is cachupa?",
        answer: "Een rijk stoofgerecht van maïs, bonen en vlees of vis",
        explanation: "Cachupa is het nationale gerecht van Kaapverdië, een langzaam gegaarde stoofpot van maïs, bonen en vlees of vis. Restjes worden vaak gebakken als ontbijt."
      },
      {
        question: "Op welk eiland viert men een bruisend straatcarnaval?",
        answer: "São Vicente",
        explanation: "Het eiland São Vicente, vooral de stad Mindelo, is beroemd om zijn levendige carnaval, dat door het Braziliaanse carnaval werd beïnvloed. Het wordt vóór de vastentijd gehouden."
      },
      {
        question: "Hoe heet de hoge zwarte vulkaan op het eiland Fogo?",
        answer: "Pico do Fogo",
        explanation: "De Pico do Fogo, met ongeveer 2.829 m, is het hoogste punt van Kaapverdië en een actieve vulkaan op het eiland Fogo. Hij barstte voor het laatst uit in 2014–15."
      },
      {
        question: "Klopt het dat de eilanden vulkanisch van oorsprong zijn?",
        answer: "Waar",
        explanation: "De eilanden van Kaapverdië zijn door vulkanische activiteit gevormd, in de Atlantische Oceaan zo’n 570 km voor de kust van West-Afrika. Sommige, zoals Sal en Boa Vista, zijn vlak en zanderig, terwijl andere bergachtig zijn."
      }
    ]
  },
  CMR: {
    name: "Kameroen",
    questions: [
      {
        question: "Welke twee Europese talen zijn officieel in Kameroen?",
        answer: "Frans en Engels",
        explanation: "Frans en Engels zijn allebei officiële talen van Kameroen vanwege de geschiedenis onder Frans en Brits bestuur. De Franstaligen vormen de meerderheid."
      },
      {
        question: "Welke populaire dansmuziekstijl werd beroemd door Manu Dibango?",
        answer: "Makossa",
        explanation: "Makossa is een dansmuziek uit Douala die beroemd werd door Manu Dibango’s hit “Soul Makossa” uit 1972. Het nummer beïnvloedde disco en latere popartiesten."
      },
      {
        question: "Wat voor nationaal gerecht is ndolé?",
        answer: "Een stoofpot van bitterbladeren, pinda’s en garnalen of vlees",
        explanation: "Ndolé is een stoofpot van bitterblad, gemalen pinda’s en garnalen, vis of vlees. Het wordt algemeen gezien als het nationale gerecht van Kameroen."
      },
      {
        question: "Klopt het dat men een waterfestival viert om de riviergoden te eren?",
        answer: "Waar",
        explanation: "De Ngondo is een jaarlijks festival van het Sawa-volk in Douala, rond de Wouririvier. Mensen eren de watergeesten met rituelen en ceremonies."
      },
      {
        question: "Hoe heet de hoogste actieve vulkaan van West-Afrika?",
        answer: "Mount Cameroon",
        explanation: "De Kameroenberg is een actieve vulkaan die zo’n 4.040 m nabij de kust oprijst. Het is de hoogste top van West- en Centraal-Afrika, en hij barstte voor het laatst uit in 2012."
      },
      {
        question: "Waarom noemt men Kameroen ’Afrika in het klein’?",
        answer: "Vanwege de enorme variatie in landschappen en culturen",
        explanation: "Kameroen heeft stranden, regenwouden, savannes, bergen en halfwoestijn, en meer dan 250 etnische groepen. Die diversiteit levert de bijnaam “Afrika in het klein” op."
      }
    ]
  },
  LSO: {
    name: "Lesotho",
    questions: [
      {
        question: "Wat voor staatsvorm heeft het bergland Lesotho?",
        answer: "Een koninkrijk",
        explanation: "Lesotho is een koninkrijk, een constitutionele monarchie met een koning als staatshoofd. Het wordt volledig door Zuid-Afrika omringd."
      },
      {
        question: "Naar welk instrument luistert men graag in de famomuziek?",
        answer: "De accordeon",
        explanation: "De accordeon is het hoofdinstrument van famo, een populaire Basotho-muziekstijl. Hij wordt vaak begeleid door trommels en zang in het Sesotho."
      },
      {
        question: "Wat is Papa voor een gerecht?",
        answer: "Een stevige maïsmeel-pap geserveerd met groenten",
        explanation: "Papa is een stevige maïsmeelpap, een basisvoedsel dat met groenten, stoofpot of vlees wordt gegeten. Het is het dagelijkse eten van Lesotho."
      },
      {
        question: "Hoe heet de traditionele, spitse, strooien hoed van Lesotho?",
        answer: "De mokorotlo",
        explanation: "De mokorotlo is een kegelvormige strohoed die het nationale symbool van de Basotho is. De vorm staat op de vlag van Lesotho en op autokentekens."
      },
      {
        question: "Klopt het dat het hele land hoger dan 1.000 meter boven de zeespiegel ligt?",
        answer: "Waar",
        explanation: "Lesotho is het enige land ter wereld dat volledig boven 1.000 m ligt, met het laagste punt rond 1.400 m. Het heet het “Koninkrijk in de Lucht”."
      },
      {
        question: "Door welk land wordt Lesotho aan alle kanten omsloten?",
        answer: "Zuid-Afrika",
        explanation: "Lesotho is een enclave die volledig door Zuid-Afrika wordt omringd. Het heeft geen andere buur."
      }
    ]
  },
  LBR: {
    name: "Liberia",
    questions: [
      {
        question: "Wat is de officiële taal van Liberia?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Liberia, al worden er veel lokale talen gesproken. Mensen spreken vaak een lokale vorm die Liberiaans Engels heet."
      },
      {
        question: "Klopt het dat jongeren graag luisteren naar de lokale hiphopstijl hipco?",
        answer: "Waar",
        explanation: "Hipco is een hiphopstijl uit Liberia met teksten in Liberiaans Engels. Het is populair bij jongeren."
      },
      {
        question: "Wat is Dumboy voor een gerecht?",
        answer: "Gestampte cassave-ballen geserveerd in een scherpe soep",
        explanation: "Dumboy wordt gemaakt van gestampte cassave (vergelijkbaar met fufu) en geserveerd met een pittige soep. Het is een basis in de Liberiaanse keuken."
      },
      {
        question: "Door wie werd Liberia in de 19e eeuw gesticht?",
        answer: "Door vrijgemaakte Amerikaanse slaven",
        explanation: "Liberia werd in 1822 gesticht door de American Colonization Society met bevrijde Afro-Amerikanen. Het werd in 1847 onafhankelijk, en de hoofdstad Monrovia is vernoemd naar de Amerikaanse president James Monroe."
      },
      {
        question: "Welk zeldzaam, schuw zoogdier leeft in de dichte bossen?",
        answer: "Het dwergnijlpaard",
        explanation: "Het dwergnijlpaard is een zeldzaam, schuw, nachtdier dat in Liberia’s dichte bossen leeft, zoals in het Sapo National Park. Het is bedreigd, met nog maar enkele duizenden dieren."
      },
      {
        question: "Wat is de hoofdstad van Liberia?",
        answer: "Monrovia",
        explanation: "Monrovia is de hoofdstad en grootste stad van Liberia aan de Atlantische kust, vernoemd naar de Amerikaanse president James Monroe."
      }
    ]
  },
  LBY: {
    name: "Libië",
    questions: [
      {
        question: "Wat is de officiële taal van Libië?",
        answer: "Arabisch",
        explanation: "Arabisch is de officiële taal van Libië. Berbertalen (Amazigh) worden ook door minderheden gesproken."
      },
      {
        question: "Klopt het dat muzikanten in de woestijn op fluiten en trommels spelen?",
        answer: "Waar",
        explanation: "In de Libische woestijn maken de Toearegs en Tebu muziek met fluiten, trommels en snaarinstrumenten. Het weerspiegelt de nomadische tradities van de Sahara."
      },
      {
        question: "Wat voor traditioneel gerecht is bazeen?",
        answer: "Een stevige gerstedeegbal opgediend met vleessaus",
        explanation: "Bazeen is een koepel van gerstemeeldeeg die gekookt wordt en met tomatensaus, vlees en eieren wordt geserveerd. Het is een klassiek Libisch gerecht."
      },
      {
        question: "Hoeveel glaasjes thee schenkt men traditioneel achter elkaar in?",
        answer: "3 glaasjes thee",
        explanation: "In Libië en de Sahara wordt thee in drie rondes geschonken, met verschillende sterkte en zoetheid. Een gezegde vergelijkt de glaasjes met levensfasen."
      },
      {
        question: "Welke grote woestijn bedekt het grootste deel van het land?",
        answer: "De Sahara-woestijn",
        explanation: "De Sahara bedekt zo’n 90% van Libië. De meeste mensen wonen langs de Middellandse Zeekust."
      },
      {
        question: "Hoe heten de indrukwekkende Romeinse ruïnes aan de kust?",
        answer: "Leptis Magna",
        explanation: "Leptis Magna is een Romeinse stad aan de kust van Libië, de geboorteplaats van keizer Septimius Severus. UNESCO plaatste het in 1982 op de lijst als een van de best bewaarde Romeinse sites."
      }
    ]
  },
  MWI: {
    name: "Malawi",
    questions: [
      {
        question: "Welke twee talen zijn officieel in Malawi?",
        answer: "Engels en Chichewa",
        explanation: "Engels en Chichewa zijn de officiële talen van Malawi, en Chichewa is de nationale taal die de meeste mensen spreken."
      },
      {
        question: "Klopt het dat gemaskerde mannen van het Gule Wamkulu-genootschap dansen?",
        answer: "Waar",
        explanation: "Gule Wamkulu is een maskerdans van het Chewa-volk, uitgevoerd door een geheim genootschap. UNESCO erkende het als meesterwerk van immaterieel erfgoed."
      },
      {
        question: "Wat voor gerecht is nsima?",
        answer: "Een dikke maïsmeel-pap gegeten met vis of vlees",
        explanation: "Nsima is een dikke pap van maïsmeel, het basisvoedsel van Malawi. Het wordt met de hand gegeten met groenten, bonen, vis of vlees."
      },
      {
        question: "Welke bijnaam heeft Malawi vanwege haar gastvrije bevolking?",
        answer: "Het Warme Hart van Afrika",
        explanation: "Malawi heet “het Warme Hart van Afrika” vanwege de vriendelijke, gastvrije mensen."
      },
      {
        question: "Welk deel van het land wordt ingenomen door het Malawimeer?",
        answer: "Ongeveer een vijfde van het landoppervlak",
        explanation: "Het Malawimeer beslaat ruwweg een vijfde van het oppervlak van Malawi. Het is een van de grote meren van Afrika en een door UNESCO erkend park."
      },
      {
        question: "Klopt het dat er veel kleurrijke cichliden in het meer leven?",
        answer: "Waar",
        explanation: "Het Malawimeer heeft honderden soorten kleurrijke cichliden, waarvan de meeste nergens anders voorkomen. Het heeft meer vissoorten dan enig ander meer ter wereld."
      }
    ]
  },
  MLI: {
    name: "Mali",
    questions: [
      {
        question: "Wat is de officiële taal van Mali?",
        answer: "Frans",
        explanation: "Frans is de officiële taal van Mali. Bambara is de meest gesproken taal in het dagelijks leven."
      },
      {
        question: "Welke gitaar-muziekstijl uit Mali werd wereldberoemd?",
        answer: "Woestijnblues",
        explanation: "Woestijnblues is een gitaarmuziekstijl uit Mali, beroemd gemaakt door artiesten als Ali Farka Touré en Tinariwen. Het combineert traditionele ritmes met blues."
      },
      {
        question: "Wat voor gerecht is tigadèguèna?",
        answer: "Een heerlijke pindasaus-stoofpot geserveerd met rijst",
        explanation: "Tigadèguèna is een stoofpot met pindasaus en vlees of vis, geserveerd met rijst. Het wordt vaak het nationale gerecht van Mali genoemd."
      },
      {
        question: "Op wat voor hulpmiddelen dansen de gemaskerde Dogon-dansers?",
        answer: "Op hoge houten stelten",
        explanation: "De Dogon van Mali dansen op festivals op hoge houten stelten, met maskers op. Ze wonen in de Bandiagara-escarpment, een UNESCO-Werelderfgoed."
      },
      {
        question: "Waarom is de Grote Moskee van Djenné zo bijzonder?",
        answer: "Het is het grootste lemen bouwwerk ter wereld",
        explanation: "De Grote Moskee van Djenné is het grootste lemen bouwwerk (adobe) ter wereld. Elk jaar bepleistert de gemeenschap hem samen tijdens een festival opnieuw."
      },
      {
        question: "Welke legendarische historische handelsstad ligt in Mali?",
        answer: "Timbuktu",
        explanation: "Timboektoe was een legendarisch handels- en kenniscentrum aan de rand van de Sahara, bloeiend in de 15e en 16e eeuw. Het is een UNESCO-Werelderfgoed dat bekendstaat om zijn oude manuscripten."
      }
    ]
  },
  MRT: {
    name: "Mauritanië",
    questions: [
      {
        question: "Wat is de officiële taal van Mauritanië?",
        answer: "Arabisch",
        explanation: "Arabisch is de officiële taal van Mauritanië, en mensen spreken een lokale variant, Hassaniya. Frans wordt ook veel gebruikt."
      },
      {
        question: "Hoe heet de traditionele, hoekige, houten harp die door vrouwen wordt bespeeld?",
        answer: "De ardin",
        explanation: "De ardin is een harp die door vrouwen wordt bespeeld, met een kenmerkende klank. Hij hoort bij de griot-muziektraditie van Mauritanië."
      },
      {
        question: "Klopt het dat men aan de kust graag verse vis met rijst eet?",
        answer: "Waar",
        explanation: "Vis en rijst staan centraal in de kustkeuken van Mauritanië. De Atlantische kust is rijk aan vis, die vers wordt gegeten."
      },
      {
        question: "Klopt het dat men gastvrij drie glaasjes thee inschenkt?",
        answer: "Waar",
        explanation: "Thee wordt in drie rondes glaasjes geserveerd, elk zoeter en milder dan de vorige. Thee delen is een centraal gastvrijheidsritueel."
      },
      {
        question: "Wat vervoert de kilometerslange vrachttrein door de woestijn?",
        answer: "IJzererts",
        explanation: "De ijzerertstrein, zo’n 2 km lang, vervoert ijzererts uit de mijnen bij Zouérat naar de haven van Nouadhibou. Het is een van de langste en zwaarste treinen ter wereld."
      },
      {
        question: "Welk beroemd nationaal park aan de kust trekt miljoenen trekvogels?",
        answer: "Banc d’Arguin",
        explanation: "Nationaal Park Banc d’Arguin trekt miljoenen trekvogels uit Europa, Siberië en Groenland aan. Het is een UNESCO-Werelderfgoed."
      }
    ]
  },
  MUS: {
    name: "Mauritius",
    questions: [
      {
        question: "Welke drie talen worden gesproken op het eiland Mauritius?",
        answer: "Creools, Frans en Engels",
        explanation: "Mauritius heeft drie hoofdtalen: Creools, Frans en Engels. Engels is officieel, Frans wordt in de media gebruikt en Creools wordt door de meeste mensen gesproken."
      },
      {
        question: "Hoe heet de vrolijke, traditionele trommeldans van het eiland?",
        answer: "De sega",
        explanation: "De sega is een levendige muziek- en dansstraditie die is ontstaan onder tot slaaf gemaakte Afrikanen, uitgevoerd met de ravanne-trom. UNESCO plaatste hem in 2014 op de lijst."
      },
      {
        question: "Wat voor populair straatvoedsel is dholl puri?",
        answer: "Gefrituurde platbroodjes gevuld met geel erwtenmeel",
        explanation: "Dholl puri is een dun platbrood gevuld met gemalen gele spliterwten, geserveerd met curry en chutney. Het is een geliefd Mauritiaans straatgerecht."
      },
      {
        question: "Welke iconische uitgestorven vogel leefde vroeger alleen op dit eiland?",
        answer: "De Dodo",
        explanation: "De dodo was een loopvogel zonder vliegvermogen die alleen op Mauritius leefde. Hij stierf in de 17e eeuw uit door jacht en ingevoerde dieren, en staat op het nationale wapen."
      },
      {
        question: "Wat voor kleurrijke zandduinen kun je zien in Chamarel?",
        answer: "Zandduinen in 7 verschillende kleuren",
        explanation: "De Zeven Gekleurde Aarden bij Chamarel zijn duinen met lagen rood, bruin, paars, groen, blauw, purper en geel zand. De kleuren komen van verweerd vulkanisch gesteente en vermengen zich niet."
      },
      {
        question: "In welke oceaan ligt Mauritius?",
        answer: "De Indische Oceaan",
        explanation: "Mauritius ligt in de Indische Oceaan, ten oosten van Madagaskar. Het is een vulkanisch eiland omringd door koraalriffen."
      }
    ]
  },
  MOZ: {
    name: "Mozambique",
    questions: [
      {
        question: "Wat is de officiële taal van Mozambique?",
        answer: "Portugees",
        explanation: "Portugees is de officiële taal van Mozambique, en veel lokale talen zoals Makhuwa en Tsonga worden ook gesproken."
      },
      {
        question: "Hoe heet de traditionele houten marimba uit Mozambique?",
        answer: "De timbila",
        explanation: "De timbila is een xylofoon van het Chopi-volk, met houten toetsen en kalebasresonatoren. UNESCO erkende hem als meesterwerk van immaterieel erfgoed."
      },
      {
        question: "Met welke pittige pepermarinade bereidt men gegrilde garnalen en kip?",
        answer: "Piri-piri",
        explanation: "Piri-piri (of peri-peri) is een hete chilisaus gemaakt van Afrikaanse vogelpepertjes, knoflook en citroen. Hij wordt gebruikt om gegrilde garnalen en kip te marineren, een klassieker met Portugese invloed."
      },
      {
        question: "Van welke donkere houtsoort maken ambachtslieden houtsnijwerk?",
        answer: "Ebbenhout",
        explanation: "Ambachtslieden in Mozambique snijden ebbenhout, met name Afrikaans zwart hout (mpingo). Het Makonde-volk is vooral beroemd om zijn beeldhouwkunst."
      },
      {
        question: "Hoe heet de paradijselijke eilandengroep voor de kust?",
        answer: "De Bazaruto-archipel",
        explanation: "De Bazaruto-archipel is een groep eilanden voor de kust, met wit zand en koraalriffen, beschermd als mariene nationaal park."
      },
      {
        question: "Welk zeldzaam zeezoogdier (zeekoe) zwemt in de kustwateren?",
        answer: "De doejong",
        explanation: "De doejong is een zachtaardig zeezoogdier, vaak “zeekoe” genoemd, dat zeegras graast. De wateren rond Bazaruto bevatten een van de laatste populaties in de westelijke Indische Oceaan."
      }
    ]
  },
  NAM: {
    name: "Namibië",
    questions: [
      {
        question: "Wat is de officiële taal van Namibië?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Namibië, al worden Afrikaans, Oshiwambo en Duits ook veel gesproken."
      },
      {
        question: "Klopt het dat stammen traditionele liederen zonder instrumenten zingen?",
        answer: "Waar",
        explanation: "Veel Namibische gemeenschappen zingen traditionele liederen a capella, met harmonie en ritmisch handgeklap in plaats van instrumenten."
      },
      {
        question: "Wat voor straatvoedsel is kapana?",
        answer: "Vers gegrild en gekruid vlees op de markt",
        explanation: "Kapana is vlees dat boven kolen wordt gegrild op markten en heet wordt verkocht, bestrooid met kruiden. Het is een populair straatgerecht, vooral in Katutura in Windhoek."
      },
      {
        question: "Waarom smeren Himba-vrouwen hun huid en haar in met okerpasta?",
        answer: "Ter bescherming tegen de zon en uit schoonheidsideaal",
        explanation: "Himba-vrouwen bedekken hun huid en haar met otjize, een pasta van boterolie en rode oker. Het beschermt tegen zon en insecten, en de rode kleur is een schoonheidsideaal."
      },
      {
        question: "Hoe noemt men de beroemde vallei met rode zandduinen?",
        answer: "De Sossusvlei",
        explanation: "Sossusvlei is een kleipan omringd door enorme rode duinen in de Namibwoestijn. Sommige duinen zijn meer dan 300 m hoog."
      },
      {
        question: "Welk is het snelste landdier dat veel in Namibië voorkomt?",
        answer: "Het jachtluipaard",
        explanation: "De cheeta kan sprinten met ongeveer 100 km/u, waarmee hij het snelste landdier is. Namibië heeft een van de grootste cheetapopulaties ter wereld."
      }
    ]
  },
  NER: {
    name: "Niger",
    questions: [
      {
        question: "Wat is de officiële taal van Niger?",
        answer: "Frans",
        explanation: "Frans is de officiële taal van Niger, terwijl Hausa en Zarma de meest gesproken lokale talen zijn."
      },
      {
        question: "Klopt het dat nomaden in de woestijn opzwepende gitaarmuziek maken?",
        answer: "Waar",
        explanation: "Toeareg-muzikanten uit Niger, zoals Bombino, spelen opzwepende elektrische gitaarmuziek die bekendstaat als “woestijnblues”. Het mengt traditionele ritmes met rockinvloeden."
      },
      {
        question: "Wat eet men als basisvoedsel bereid met stoofpot?",
        answer: "Gierst",
        explanation: "Gierst is een basisvoedsel van Niger, meestal bereid als pap of deeg en gegeten met sauzen. Het groeit goed in het droge klimaat van de Sahel."
      },
      {
        question: "Hoe heet het feest waar jonge Wodaabe-mannen zich opmaken?",
        answer: "Het Guérewol-festival",
        explanation: "Guérewol is een jaarlijks festival van het Wodaabe-volk, waarbij jonge mannen zich opmaken en dansen om vrouwen te imponeren. De vrouwen kiezen de winnaar."
      },
      {
        question: "Welk beschermd natuurreservaat ligt in het Aïr-gebergte?",
        answer: "Het natuurreservaat Aïr en Ténéré",
        explanation: "Het natuurreservaat Aïr en Ténéré is een van de grootste beschermde gebieden van Afrika en beschermt woestijnlandschappen en dieren. UNESCO plaatste het in 1991 op de lijst."
      },
      {
        question: "Welk zeldzaam giraffenras leeft in het wild in Niger?",
        answer: "De West-Afrikaanse giraf",
        explanation: "De West-Afrikaanse giraf overleeft in het wild alleen in Niger, nabij Kouré. Hij was bijna verloren, maar door natuurbehoud is het aantal gegroeid tot enkele honderden."
      }
    ]
  },
  UGA: {
    name: "Oeganda",
    questions: [
      {
        question: "Welke twee officiële talen kent Oeganda?",
        answer: "Engels en Swahili",
        explanation: "Engels en Swahili zijn de officiële talen van Oeganda, waarbij Swahili in 2005 werd toegevoegd. Luganda is de meest gesproken lokale taal."
      },
      {
        question: "Klopt het dat men traditionele muziek speelt op eensnarige instrumenten?",
        answer: "Waar",
        explanation: "Oeganda heeft traditionele snaarinstrumenten zoals de endingidi, een viool met één snaar en buisvormig lichaam, en de adungu-harp. Ze begeleiden zang en dans."
      },
      {
        question: "Wat voor nationaal gerecht is matooke?",
        answer: "Gestoomde en geprakte groene kookbananen",
        explanation: "Matooke zijn gestoomde, geprakte groene bakbananen, een basisvoedsel en nationaal gerecht van Oeganda. Het wordt geserveerd met stoofpotten of pindasaus."
      },
      {
        question: "Welke bijnaam gaf Winston Churchill aan Oeganda?",
        answer: "De Parel van Afrika",
        explanation: "Winston Churchill noemde Oeganda “de Parel van Afrika” na zijn bezoek in 1907 en prees de natuurlijke schoonheid. De bijnaam is blijven hangen."
      },
      {
        question: "Welke zeldzame mensaap leeft beschermd in het Bwindi-woud?",
        answer: "De berggorilla",
        explanation: "Het Bwindi Impenetrable Forest is de thuisbasis van ruwweg de helft van de resterende berggorilla’s ter wereld. Bezoekers kunnen met een vergunning op trektocht om ze te zien."
      },
      {
        question: "In welk reusachtig meer ontspringt de rivier de Nijl?",
        answer: "Het Victoriameer",
        explanation: "De Witte Nijl begint bij het Victoriameer, nabij Jinja in Oeganda. Het is het grootste meer van Afrika en wordt gedeeld door Oeganda, Kenia en Tanzania."
      }
    ]
  },
  RWA: {
    name: "Rwanda",
    questions: [
      {
        question: "Welke taal spreekt men naast het Frans in Rwanda?",
        answer: "Kinyarwanda",
        explanation: "Kinyarwanda wordt door bijna alle Rwandezen gesproken en is een officiële taal naast Frans, Engels en Swahili."
      },
      {
        question: "Hoe heet de elegante balletachtige traditionele krijgersdans?",
        answer: "De Intore-dans",
        explanation: "De Intore is een sierlijke dans van “de uitverkorenen”, ooit door krijgers uitgevoerd. Dansers springen en dragen speren en schilden op het ritme van trommels."
      },
      {
        question: "Wat voor spiesjes eet men veel op straat?",
        answer: "Geitenvleesspiesjes",
        explanation: "Brochettes zijn spiesjes van gegrild geitenvlees die populair straateten en barhapjes zijn in Rwanda. Ze worden vaak met een drankje en gebakken bananen gegeten."
      },
      {
        question: "Hoe heet de jaarlijkse ceremonie waarbij baby-gorilla’s een naam krijgen?",
        answer: "Kwita Izina",
        explanation: "Kwita Izina is een jaarlijkse ceremonie, sinds 2005, waarbij pasgeboren berggorilla’s een naam krijgen. Het viert het behoud van de soort."
      },
      {
        question: "Welke bekende bijnaam heeft het bergachtige land Rwanda?",
        answer: "Het Land van de Duizend Heuvels",
        explanation: "Rwanda heet het “Land van de Duizend Heuvels” vanwege zijn heuvelachtige, groene landschap."
      },
      {
        question: "Wat is de schone en georganiseerde hoofdstad van Rwanda?",
        answer: "Kigali",
        explanation: "Kigali is de hoofdstad van Rwanda en staat bekend als schoon en veilig. Plastic zakken zijn verboden en iedereen doet mee aan een gemeenschappelijke schoonmaakdag, Umuganda, eenmaal per maand."
      }
    ]
  },
  STP: {
    name: "Sao Tomé en Principe",
    questions: [
      {
        question: "Wat is de officiële taal van São Tomé en Principe?",
        answer: "Portugees",
        explanation: "Portugees is de officiële taal van São Tomé en Principe. Veel mensen spreken Forro, een op het Portugees gebaseerde creooltaal."
      },
      {
        question: "Klopt het dat je vrolijke dansmuziek op straat hoort?",
        answer: "Waar",
        explanation: "São Tomé heeft een levendige muziekscene met dansstijlen als socopé en ússua, gespeeld op festivals en op straat."
      },
      {
        question: "Wat voor traditioneel visgerecht is calulu?",
        answer: "Vis gekookt met verse kruiden, groenten en palmolie",
        explanation: "Calulu is een stoofpot van vis (of vlees) gekookt met verse kruiden, groenten en palmolie. Het is een klassiek gerecht van de eilanden."
      },
      {
        question: "Hoe heet het middeleeuwse straattheater dat men opvoert?",
        answer: "Tchiloli",
        explanation: "Tchiloli is een theatertraditie gebaseerd op een Portugees toneelstuk uit de 16e eeuw, uitgevoerd in kostuums met maskers. Het is een unieke mix van Europese en Afrikaanse cultuur."
      },
      {
        question: "Hoe heet de steile vulkanische rotstoren die boven de jungle uitsteekt?",
        answer: "Pico Cão Grande",
        explanation: "Pico Cão Grande (“Grote Hondentop”) is een vulkanische plug die zo’n 370 m boven het regenwoud uitsteekt. Het is een iconisch oriëntatiepunt van São Tomé."
      },
      {
        question: "Om welk gewas stonden de eilanden vroeger bekend als de ’Chocolade-eilanden’?",
        answer: "Cacao",
        explanation: "São Tomé en Principe was ooit een van de grootste cacaoproducenten ter wereld, wat het de bijnaam “Chocolade-eilanden” opleverde. Cacao is nog steeds een belangrijk gewas."
      }
    ]
  },
  SEN: {
    name: "Senegal",
    questions: [
      {
        question: "Wat is de officiële taal van Senegal?",
        answer: "Frans",
        explanation: "Frans is de officiële taal van Senegal, een erfenis van de koloniale tijd, en Wolof is de meest gesproken taal."
      },
      {
        question: "Welke populaire dansmuziek werd beroemd door Youssou N’Dour?",
        answer: "Mbalax",
        explanation: "Mbalax is een populaire Senegalese dansmuziek die Wolof-ritmes, gespeeld op sabar-trommels, combineert met moderne instrumenten. Youssou N’Dour is de grootste ster."
      },
      {
        question: "Wat voor nationaal gerecht is thieboudienne?",
        answer: "Een heerlijke maaltijd van vis, rijst en groenten",
        explanation: "Thieboudienne (ceebu jën) is vis gekookt met rijst en groenten in een tomatensaus. Het is het nationale gerecht van Senegal, en UNESCO plaatste het in 2021 op de lijst."
      },
      {
        question: "Welke gastvrijheidscultuur staat centraal in de Senegalese samenleving?",
        answer: "Teranga",
        explanation: "Teranga is het Wolof-woord voor gastvrijheid en staat centraal in het Senegalese leven. Het nationale voetbalteam heet zelfs de “Leeuwen van Teranga”."
      },
      {
        question: "Hoe heet het bijzondere meer dat een felroze kleur heeft?",
        answer: "Lac Rose",
        explanation: "Lac Rose (het Retbameer) is roze door zoutminnende algen die een rood pigment produceren. Het is erg zout, en arbeiders oogsten er zout."
      },
      {
        question: "Wat is de hoofdstad die op het westelijkste puntje van Afrika ligt?",
        answer: "Dakar",
        explanation: "Dakar ligt op het schiereiland Cap-Vert, het westelijkste punt van het Afrikaanse vasteland. Het is de hoofdstad en grootste stad van Senegal."
      }
    ]
  },
  SYC: {
    name: "Seychellen",
    questions: [
      {
        question: "Welke drie talen zijn officieel op de Seychellen?",
        answer: "Seychellencreools, Frans en Engels",
        explanation: "Seychellencreools, Frans en Engels zijn de drie officiële talen van de Seychellen. Creools wordt door de meeste mensen gesproken."
      },
      {
        question: "Hoe heet de traditionele trommeldans op het strand?",
        answer: "De moutya",
        explanation: "De moutya is een sensuele trommel- en dansstraditie, gemaakt door tot slaaf gemaakte Afrikanen, traditioneel uitgevoerd rond een vuur op het strand."
      },
      {
        question: "Welk ingrediënt maakt de lokale viscurry zo romig?",
        answer: "Verse kokosmelk",
        explanation: "Viscurry op de Seychellen wordt meestal romig gemaakt met verse kokosmelk, samen met kruiden als kurkuma en gember. Het is een hoeksteen van de Creoolse keuken."
      },
      {
        question: "Hoe heet de reusachtige dubbele kokosnoot die hier groeit?",
        answer: "De coco de mer",
        explanation: "De coco de mer is het grootste zaad ter wereld, tot ongeveer 25 kg zwaar, en groeit alleen op Praslin en Curieuse. Zijn thuis, de Vallée de Mai, is een UNESCO-locatie."
      },
      {
        question: "Welk reusachtig dier leeft in grote getale op het atol Aldabra?",
        answer: "De reuzenschildpad",
        explanation: "Aldabra-atol is de thuisbasis van ongeveer 100.000 Aldabra-reuzenschildpadden, de grootste populatie reuzenschildpadden ter wereld. Het atol is een UNESCO-Werelderfgoed omdat de natuur er zo weinig is verstoord."
      },
      {
        question: "Uit hoeveel eilanden bestaat de Seychellen ongeveer (10 of ruim 100)?",
        answer: "Meer dan 100 eilanden",
        explanation: "De Seychellen hebben 115 eilanden verspreid over een enorm gebied van de Indische Oceaan, verdeeld in de granieten binneneilanden en lage koraaleilanden aan de buitenkant. Slechts een handvol, zoals Mahé, Praslin en La Digue, heeft een noemenswaardige bevolking."
      }
    ]
  },
  SLE: {
    name: "Sierra Leone",
    questions: [
      {
        question: "Wat is de officiële taal van Sierra Leone?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Sierra Leone, maar de meeste mensen gebruiken Krio, een op het Engels gebaseerde creooltaal, als gemeenschappelijke taal. Mende en Temne worden ook veel gesproken."
      },
      {
        question: "Klopt het dat men gitaarmuziek speelt bij het drinken van palmwijn?",
        answer: "Waar",
        explanation: "Palmwijngitaarmuziek, een zachte, ritmische stijl die hoort bij maringa en andere lokale tradities, is populair in Sierra Leone. Het wordt vaak gespeeld terwijl mensen palmwijn delen."
      },
      {
        question: "Klopt het dat men gekookte cassavebladeren met pinda’s en rijst eet?",
        answer: "Waar",
        explanation: "Cassavebladeren worden gekookt tot een stoofpot (vaak plassas genoemd) met palmolie, vis of vlees en soms pinda’s, en geserveerd over rijst. Het is een van de geliefdste gerechten van het land."
      },
      {
        question: "Wat voor kleurrijke optocht viert men tijdens feestdagen?",
        answer: "Een lantaarnoptocht",
        explanation: "Sierra Leone staat bekend om zijn lantaarnoptochten met Kerst, wanneer mensen met enorme, verlichte papieren lantaarns door de straten trekken. Freetown houdt grote vieringen."
      },
      {
        question: "Om welke kostbare edelsteen staat de geschiedenis van het land bekend?",
        answer: "Diamanten",
        explanation: "De geschiedenis van Sierra Leone is nauw verbonden met diamanten. De handel erin hielp de burgeroorlog (1991–2002) aan te wakkeren en schiep de term “bloeddiamanten”, en ze worden nu gereguleerd via het Kimberley-proces."
      },
      {
        question: "Wat is de hoofdstad van Sierra Leone?",
        answer: "Freetown",
        explanation: "Freetown, de hoofdstad van Sierra Leone, werd in 1792 gesticht als thuis voor bevrijde tot slaaf gemaakten. Het heeft een natuurlijke haven aan de Atlantische kust."
      }
    ]
  },
  SOM: {
    name: "Somalië",
    questions: [
      {
        question: "Wat is de officiële taal van Somalië?",
        answer: "Somalisch",
        explanation: "Somalisch is de belangrijkste taal van Somalië, sinds 1972 in het Latijnse alfabet geschreven, en Arabisch is ook een officiële taal."
      },
      {
        question: "Klopt het dat men in Somalië veel van poëzie en verskunst houdt?",
        answer: "Waar",
        explanation: "Poëzie is centraal in de Somalische cultuur en wordt gebruikt voor vermaak, verhalen vertellen, politiek debat en zelfs het beslechten van geschillen. Veel gedichten worden mondeling doorgegeven."
      },
      {
        question: "Welke fruitsoort serveert men traditioneel bij de warme rijstmaaltijd?",
        answer: "Een banaan",
        explanation: "Een rijpe banaan wordt in Somalië traditioneel naast rijstgerechten gegeten. Het zoete fruit past goed bij gekruide rijst en vlees."
      },
      {
        question: "Welke bijnaam heeft Somalië vanwege haar rijke dichttraditie?",
        answer: "De Natie van Dichters",
        explanation: "Somalië heet “de Natie van Dichters” omdat mondelinge poëzie zo centraal staat in de cultuur. Bekwame dichters worden hoog gewaardeerd."
      },
      {
        question: "Klopt het dat Somalië de langste kustlijn van het Afrikaanse vasteland heeft?",
        answer: "Waar",
        explanation: "Somalië heeft de langste kustlijn op het Afrikaanse vasteland, zo’n 3.300 km langs de Indische Oceaan en de Golf van Aden."
      },
      {
        question: "Wat is de hoofdstad van Somalië?",
        answer: "Mogadishu",
        explanation: "Mogadishu is de hoofdstad en grootste stad van Somalië, een oude havenstad aan de kust van de Indische Oceaan."
      }
    ]
  },
  SDN: {
    name: "Soedan",
    questions: [
      {
        question: "Wat is de officiële taal van Soedan?",
        answer: "Arabisch",
        explanation: "Arabisch is de meest gesproken taal en een officiële taal van Soedan, samen met Engels. In de verschillende regio’s van het land worden veel andere talen gesproken."
      },
      {
        question: "Hoe heet het traditionele houten snaarinstrument?",
        answer: "De tambour",
        explanation: "De tambour (of tambura) is een traditioneel houten snaarinstrument, vaak omschreven als een lier. Het wordt gebruikt in de volks- en Nubische muziek in Soedan."
      },
      {
        question: "Wat voor gerecht is ful medames?",
        answer: "Geprakte tuinbonen overgoten met olijfolie en kruiden",
        explanation: "Ful medames is langzaam gegaarde geprakte tuinbonen, overgoten met olijfolie en kruiden als komijn, en gegeten met brood. Het is een populair ontbijt in heel Soedan en Egypte."
      },
      {
        question: "Klopt het dat de bruid bij bruiloften een speciale dans uitvoert?",
        answer: "Waar",
        explanation: "Soedanese bruiloften omvatten uitgebreide gebruiken, zoals de jirtig-ceremonie met henna, geurige rook en een dans van de bruid. Deze rituelen weerspiegelen de Soedanese tradities van feest en schoonheid."
      },
      {
        question: "Staan er in Soedan meer of minder piramides dan in Egypte?",
        answer: "Meer piramides",
        explanation: "Soedan heeft meer piramides dan Egypte, naar veel tellingen meer dan 200, gebouwd door de Koesjitische koningen van Nubië, bijvoorbeeld bij Meroë. Ze zijn kleiner en steiler dan de Egyptische."
      },
      {
        question: "Welke twee rivieren (Blauwe en Witte) komen bij Khartoem samen?",
        answer: "De Blauwe Nijl en de Witte Nijl",
        explanation: "De Blauwe Nijl (uit Ethiopië) en de Witte Nijl (uit het Victoriameer) komen samen bij Khartoem en vormen samen de hoofdrivier de Nijl. De plek van samenkomst heet de Mogran."
      }
    ]
  },
  SSD: {
    name: "Zuid-Soedan",
    questions: [
      {
        question: "Wat is de officiële taal van Zuid-Soedan?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Zuid-Soedan, al gebruiken de meeste mensen Juba-Arabisch als gemeenschappelijke taal. Dinka en Nuer behoren tot de belangrijkste lokale talen."
      },
      {
        question: "Klopt het dat de verschillende stammen traditionele sprongdansen uitvoeren?",
        answer: "Waar",
        explanation: "Veel Zuid-Soedanese groepen, zoals de Dinka, voeren hoogspringdansen uit op festivals en bij ceremonies. De dansen tonen kracht, jeugd en gemeenschapsgeest."
      },
      {
        question: "Wat eet men als belangrijk basisvoedsel?",
        answer: "Gierst- of maïsdeeg",
        explanation: "Deeg van gierst of sorghum, op sommige plaatsen asida of kisra genoemd, is een basisvoedsel in Zuid-Soedan. Mensen eten het met stoofpotten of soepen."
      },
      {
        question: "Welke dieren spelen de centrale rol in rijkdom en status van stammen?",
        answer: "Runderen / Vee",
        explanation: "Vee staat centraal in het leven van groepen als de Dinka en Nuer. Het staat voor rijkdom, wordt als bruidsprijs betaald en komt voor in liederen en namen."
      },
      {
        question: "Hoe heet het reusachtige moerasgebied gevormd door de Nijl?",
        answer: "Het Sudd-moeras",
        explanation: "De Sudd is een van de grootste wetlands ter wereld, gevormd doordat de Witte Nijl zich uitspreidt in een enorm moeras. Het is rijk aan papyrus, vogels en wilde dieren."
      },
      {
        question: "In welk jaar werd Zuid-Soedan onafhankelijk (het jongste land ter wereld)?",
        answer: "In 2011",
        explanation: "Zuid-Soedan werd op 9 juli 2011 onafhankelijk, na een referendum, en scheidde zich af van Soedan. Het is het jongste land ter wereld."
      }
    ]
  },
  TGO: {
    name: "Togo",
    questions: [
      {
        question: "Wat is de officiële taal van Togo?",
        answer: "Frans",
        explanation: "Frans is de officiële taal van Togo. Ewe en Kabiye zijn nationale talen en worden veel gesproken."
      },
      {
        question: "Klopt het dat men bij feesten traditionele trommels bespeelt?",
        answer: "Waar",
        explanation: "Trommels zijn centraal bij Togolese vieringen, met dansen en ritmes die per etnische groep verschillen. Muziek en dans markeren bruiloften, festivals en rituelen."
      },
      {
        question: "Wat voor gerecht is fufu?",
        answer: "Gestampte deegbal van yam of cassave gegeten met soep",
        explanation: "Fufu is een deeg dat wordt gemaakt door gekookte yam, cassave of bakbanaan te stampen. Je eet het door een stuk af te scheuren, in soep of saus te dopen en door te slikken."
      },
      {
        question: "Bij welk heilig object viert men het traditionele nieuwjaarsfeest?",
        answer: "De Heilige Steen",
        explanation: "Het Epe-Ekpe-festival, gehouden door het Guin-volk in september, draait om het gooien van een heilige steen, die wordt gebruikt om het komende jaar te voorspellen. Het wordt gevierd in Aného en het nabijgelegen Glidji."
      },
      {
        question: "Hoe heten de unieke, traditionele, lemen kasteelachtige huizen in het noorden?",
        answer: "Takienta",
        explanation: "De takienta (of Tata Somba) zijn versterkte lemen huizen van het Batammariba-volk in het noorden van Togo. Ze staan in het Koutammakou-landschap, een UNESCO-Werelderfgoed."
      },
      {
        question: "Wat is de hoofdstad van Togo?",
        answer: "Lomé",
        explanation: "Lomé is de hoofdstad en grootste stad van Togo, een haven aan de Golf van Guinea vlak bij de grens met Ghana."
      }
    ]
  },
  TCD: {
    name: "Tsjaad",
    questions: [
      {
        question: "Welke twee talen zijn officieel in Tsjaad?",
        answer: "Frans en Arabisch",
        explanation: "Frans en Arabisch zijn de twee officiële talen van Tsjaad. Mensen spreken ook veel lokale talen, zoals Sara."
      },
      {
        question: "Klopt het dat tamtamtrommels de dorpsdansen begeleiden?",
        answer: "Waar",
        explanation: "Trommels, waaronder tom-toms, worden gebruikt om dansen te begeleiden bij dorpsvieringen in Tsjaad. Ze bepalen het ritme voor zang, dans en ceremonies."
      },
      {
        question: "Wat eet men als traditionele deegbal die in saus wordt gedoopt?",
        answer: "Gierstdeeg",
        explanation: "Het basisvoedsel is een bal van gierstdeeg, gedoopt in een saus van groenten, okra of vlees. Het wordt met de hand gegeten en is dagelijks eten voor veel Tsjadiërs."
      },
      {
        question: "Wat doen jonge mannen met hun gezicht tijdens het Gerewol-feest?",
        answer: "Ze schminken hun gezicht fel en maken hun tanden en ogen wit",
        explanation: "Bij Gerewol schminken Wodaabe-mannen hun gezicht, dragen ze uitgebreide versieringen en benadrukken ze hun witte tanden en ogen tijdens het dansen. Vrouwen kiezen de aantrekkelijkste man."
      },
      {
        question: "Wat gebeurt er met het grote Tsjaadmeer in tijden van droogte?",
        answer: "Het krimpt sterk in omvang",
        explanation: "Het Tsjaadmeer is dramatisch gekrompen, met wel zo’n 90% sinds de jaren 60, door droogte, irrigatie en klimaatverandering. Dit heeft miljoenen mensen getroffen die ervan afhankelijk zijn."
      },
      {
        question: "Klopt het dat er in de woestijn indrukwekkende rotsbogen te zien zijn?",
        answer: "Waar",
        explanation: "Het Ennedi-plateau in de Tsjadische Sahara heeft indrukwekkende zandsteenbogen en rotsformaties, evenals prehistorische rotskunst. UNESCO plaatste het in 2016 op de lijst."
      }
    ]
  },
  TUN: {
    name: "Tunesië",
    questions: [
      {
        question: "Wat is de officiële taal van Tunesië?",
        answer: "Arabisch",
        explanation: "Arabisch is de officiële taal van Tunesië, gesproken in het lokale Tunesische dialect. Frans wordt veel gebruikt in zaken en media."
      },
      {
        question: "Klopt het dat men van klassieke Arabische malouf-muziek houdt?",
        answer: "Waar",
        explanation: "Malouf is een klassieke Andalusisch-Arabische muziektraditie die met moslims uit Spanje naar Noord-Afrika kwam. Het is een gekoesterd onderdeel van de Tunesische cultuur."
      },
      {
        question: "Wat voor ingrediënt is harissa?",
        answer: "Een scherpe rode peperpasta met knoflook en kruiden",
        explanation: "Harissa is een hete chilipasta met knoflook, karwij, koriander en olijfolie. Het is een basis van de Tunesische keuken en wordt bij de meeste gerechten geserveerd."
      },
      {
        question: "Welke beroemde oude ruïnestad van de Carthagers ligt in Tunesië?",
        answer: "Carthago",
        explanation: "Carthago werd gesticht door Feniciërs (volgens de traditie in 814 voor Christus) nabij het huidige Tunis en werd een machtige rivaal van Rome. Rome verwoestte het in 146 voor Christus, en de ruïnes zijn een UNESCO-locatie."
      },
      {
        question: "Voor welke beroemde Hollywoodfilmreeks diende het woestijndorp als filmset?",
        answer: "Star Wars",
        explanation: "Scènes van Tatooine in Star Wars werden in Tunesië gefilmd, op plaatsen als Matmata en nabij Tataouine, wat de naam van de planeet inspireerde. Sommige sets zijn nog te bezoeken."
      },
      {
        question: "Klopt het dat Tunesië aan de Middellandse Zee ligt?",
        answer: "Waar",
        explanation: "Tunesië ligt aan de Middellandse Zee, met kusten in het noorden en oosten. Kaap Angela is het noordelijkste punt van Afrika."
      }
    ]
  },
  ZMB: {
    name: "Zambia",
    questions: [
      {
        question: "Wat is de officiële taal van Zambia?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Zambia, en mensen spreken ook lokale talen zoals Bemba, Nyanja en Tonga."
      },
      {
        question: "Welke populaire gitaarstijl hoor je in Zambia?",
        answer: "Kalindula",
        explanation: "Kalindula is een gitaargedreven populaire muziekstijl uit Zambia, bekend om de stuiterende baslijnen. Hij werd in de jaren 70 beroemd."
      },
      {
        question: "Wat voor nationaal gerecht is nshima?",
        answer: "Een dikke maïsmeel-pap gegeten met de rechterhand",
        explanation: "Nshima is een dikke pap van maïsmeel en het basisvoedsel van Zambia. Mensen rollen een bal in hun rechterhand en dopen die in een groente-, vis- of vleessaus."
      },
      {
        question: "In wat voor kleur boot vaart de koning tijdens het Kuomboka-feest?",
        answer: "Een grote zwarte boot",
        explanation: "De Kuomboka is een ceremonie van het Lozi-volk, waarbij de koning (Litunga) per koninklijke boot van zijn overstroomde vlakten naar hoger gelegen grond vaart. De boot, bekroond met een model van een olifant, wordt door tientallen roeiers voortbewogen."
      },
      {
        question: "Hoe heten de reusachtige watervallen op de grens van Zambia en Zimbabwe?",
        answer: "De Victoriawatervallen",
        explanation: "De Victoriawatervallen, Mosi-oa-Tunya (“de rook die dondert”) genoemd, liggen in de Zambezi tussen Zambia en Zimbabwe. Ze zijn ongeveer 1,7 km breed en 108 m hoog, een van de grootste watervallen ter wereld."
      },
      {
        question: "Welke grote rivier geeft haar naam aan het land Zambia?",
        answer: "De Zambezi-rivier",
        explanation: "Zambia is vernoemd naar de Zambezi, die een groot deel van de zuidgrens vormt. Het land werd in 1964 onafhankelijk en heette eerder Noord-Rhodesië."
      }
    ]
  },
  ZWE: {
    name: "Zimbabwe",
    questions: [
      {
        question: "Welke twee talen worden het meest gesproken in Zimbabwe?",
        answer: "Engels en Shona",
        explanation: "Engels en Shona zijn de meest gesproken talen in Zimbabwe, samen met Ndebele. De grondwet van 2013 erkent 16 officiële talen."
      },
      {
        question: "Hoe heet de heilige duimpiano met metalen toetsen?",
        answer: "De mbira",
        explanation: "De mbira is een “duimpiano” met metalen toetsen, bespeeld bij Shona-spirituele ceremonies om voorouders aan te roepen. Het is een van de bekendste instrumenten van Zimbabwe, en UNESCO erkende de traditie in 2020."
      },
      {
        question: "Wat voor gerecht is sadza?",
        answer: "Een dikke maïsmeel-pap geserveerd met groenten en vlees",
        explanation: "Sadza is een stevige pap van maïsmeel en het basisvoedsel van Zimbabwe. Het wordt gegeten met een bijgerecht van groenten, bonen of vlees."
      },
      {
        question: "Om welke ambachtelijke kunstvorm staat Zimbabwe wereldberoemd bekend?",
        answer: "Stenen beeldhouwkunst",
        explanation: "Zimbabwe is beroemd om de Shona-beeldhouwkunst in steen, gesneden uit speksteen en serpentijn. De stukken tonen vaak spirituele thema’s en worden over de hele wereld verzameld."
      },
      {
        question: "Hoe heten de indrukwekkende middeleeuwse stenen ruïnes?",
        answer: "Groot Zimbabwe",
        explanation: "Groot Zimbabwe is een ruïnestad uit de middeleeuwen, gebouwd van steen tussen de 11e en 15e eeuw. Het was de hoofdstad van een machtig koninkrijk, en de naam van het land komt ervan."
      },
      {
        question: "Klopt het dat Zimbabwe en Zambia samen de Victoriawatervallen delen?",
        answer: "Waar",
        explanation: "De Victoriawatervallen liggen in de Zambezi op de grens van Zimbabwe en Zambia. De steden Victoria Falls (Zimbabwe) en Livingstone (Zambia) liggen aan weerszijden."
      }
    ]
  },
  USA: {
    name: "Verenigde Staten",
    questions: [
      {
        question: "Klopt het dat er in de VS naast Engels ook op grote schaal Spaans wordt gesproken?",
        answer: "Waar",
        explanation: "Spaans wordt thuis door meer dan 40 miljoen mensen in de VS gesproken, wat het verreweg de meest voorkomende taal na Engels maakt. Het is vooral wijdverbreid in staten als Californië, Texas, Florida en New York."
      },
      {
        question: "In welke stad in Louisiana is het muziekgenre Jazz ontstaan?",
        answer: "New Orleans",
        explanation: "Jazz ontstond rond het begin van de 20e eeuw in New Orleans uit Afro-Amerikaanse, Creoolse en brassbandtradities. Louis Armstrong was een van de beroemdste muzikanten van de stad."
      },
      {
        question: "Welke zoete, gebakken taart met appeltjes geldt als nationaal symbool?",
        answer: "Apple Pie",
        explanation: "Apple pie is een symbool van Amerika geworden, dankzij het gezegde “as American as apple pie”. Het is een zoete gebakken taart met een deegkorst en gekruide appelvulling."
      },
      {
        question: "Op welke donderdag in november viert men Thanksgiving?",
        answer: "De 4e donderdag van november",
        explanation: "Thanksgiving wordt gevierd op de vierde donderdag van november. Het is een oogstfeest dat traditioneel wordt gekoppeld aan een bijeenkomst van Pilgrims en indianen in 1621, met kalkoen als klassieke maaltijd."
      },
      {
        question: "Welke reusachtige, diepe kloof in Arizona is door een rivier uitgesleten?",
        answer: "De Grand Canyon",
        explanation: "De Grand Canyon in Arizona werd over miljoenen jaren uitgesleten door de Coloradorivier. Hij is ongeveer 446 km lang, tot 29 km breed en meer dan 1,8 km diep."
      },
      {
        question: "Hoeveel witte sterren staan er op de vlag van de VS?",
        answer: "50 sterren",
        explanation: "De Amerikaanse vlag heeft 50 witte sterren, één voor elke staat, en 13 strepen voor de oorspronkelijke kolonies. De versie met 50 sterren is sinds 1960 in gebruik, nadat Hawaï toetrad."
      }
    ]
  },
  MEX: {
    name: "Mexico",
    questions: [
      {
        question: "Klopt het dat er in Mexico naast het Spaans ook inheemse Maya- en Nahuatltalen worden gesproken?",
        answer: "Waar",
        explanation: "Mexico erkent tientallen inheemse talen, waaronder Nahuatl en Yucateeks Maya, naast het Spaans. Miljoenen mensen spreken ze nog steeds als moedertaal."
      },
      {
        question: "Hoe heet een traditioneel Mexicaans straatorkestje met grote sombreros?",
        answer: "Mariachi",
        explanation: "Mariachi is een traditionele Mexicaanse bandstijl met violen, trompetten en gitaren, gespeeld door muzikanten in charro-kleding met sombrero’s met brede rand. UNESCO plaatste hem in 2011 op de lijst."
      },
      {
        question: "Wat is een taco?",
        answer: "Een opgerolde of gevouwen maïstortilla met vulling",
        explanation: "Een taco is een tortilla, meestal van maïs, gevouwen of gerold om vullingen als gegrild vlees, ui en salsa. Varianten zijn onder meer al pastor en carnitas."
      },
      {
        question: "Hoe heet de feestdag waarop men overleden dierbaren herdenkt met altaren?",
        answer: "Día de los Muertos",
        explanation: "Día de los Muertos, op 1–2 november, eert overleden dierbaren met altaren (ofrendas), goudsbloemen en suikerschedels. Het is een vrolijke viering, en UNESCO plaatste het in 2008 op de lijst."
      },
      {
        question: "Welke felgekleurde oranje vlinders vliegen naar Mexico om te overwinteren?",
        answer: "De monarchvlinder",
        explanation: "Monarchvlinders trekken duizenden kilometers van Canada en de VS om te overwinteren in de dennenbossen van Michoacán in Mexico. Ze arriveren rond de tijd van Día de los Muertos."
      },
      {
        question: "Hoe heet de beroemde oude Mayapiramide in Chichén Itzá?",
        answer: "El Castillo",
        explanation: "El Castillo, of de Tempel van Kukulcán, in Chichén Itzá is een Maya-trappenpiramide van ongeveer 24 m hoog. Tijdens de equinoxen lijkt de schaduw van een slang langs de trap te glijden."
      }
    ]
  },
  CAN: {
    name: "Canada",
    questions: [
      {
        question: "Welke twee talen zijn officieel in Canada?",
        answer: "Engels en Frans",
        explanation: "Engels en Frans zijn de twee officiële talen van Canada op federaal niveau. Frans is de hoofdtaal in Quebec."
      },
      {
        question: "Klopt het dat inheemse volkeren trommelmuziek maken bij de powwowbijeenkomst?",
        answer: "Waar",
        explanation: "Op powwows komen inheemse volken van Noord-Amerika samen om te dansen, zingen en trommelen. De trommelcirkel bepaalt het ritme, en dansers dragen traditionele klederdracht."
      },
      {
        question: "Wat zit er op het Canadese patatgerecht poutine?",
        answer: "Verse kaascurds en warme jus",
        explanation: "Poutine zijn frietjes met verse kaasstolsels en hete jus. Het werd in de jaren 50 in Quebec bedacht en is een Canadees icoon geworden."
      },
      {
        question: "Welke snelle sport op het ijs met een puck is de nationale wintersport?",
        answer: "IJshockey",
        explanation: "IJshockey is de nationale wintersport van Canada, terwijl lacrosse de nationale zomersport is. Het land is gepassioneerd over de NHL en olympisch ijshockey."
      },
      {
        question: "Welk blad staat centraal afgebeeld op de Canadese vlag?",
        answer: "Het Esdoornblad",
        explanation: "De Canadese vlag toont in het midden een rood esdoornblad met 11 punten. Hij werd in 1965 aangenomen."
      },
      {
        question: "Klopt het dat Canada qua oppervlakte, na Rusland, het grootste land ter wereld is?",
        answer: "Waar",
        explanation: "Canada is na Rusland het op één na grootste land ter wereld qua oppervlakte, met bijna 10 miljoen km². Het heeft ook de langste kustlijn ter wereld."
      }
    ]
  },
  JAM: {
    name: "Jamaica",
    questions: [
      {
        question: "Klopt het dat men op Jamaica Engels en de creooltaal Patois spreekt?",
        answer: "Waar",
        explanation: "Engels is de officiële taal van Jamaica, terwijl de meeste mensen ook Jamaicaans Patois spreken, een op het Engels gebaseerde creooltaal met Afrikaanse invloeden."
      },
      {
        question: "Welke legendarische zanger maakte de Reggae-muziek wereldberoemd?",
        answer: "Bob Marley",
        explanation: "Bob Marley bracht met The Wailers reggae naar de wereld met nummers als “One Love” en “No Woman, No Cry”. UNESCO plaatste reggae in 2018 op de lijst van immaterieel erfgoed."
      },
      {
        question: "Wat voor pittige bereiding van specerijen gebruikt men voor jerk chicken?",
        answer: "Een vurige marinade met piment en pepers",
        explanation: "Jerk is een pittige marinade van piment, Scotch bonnet-pepers, tijm en andere kruiden, gebruikt voor kip en varkensvlees. Traditioneel wordt het vlees boven pimenthout gegaard."
      },
      {
        question: "Welke religieuze en culturele beweging met dreadlocks ontstond op Jamaica?",
        answer: "Rastafari",
        explanation: "Rastafari ontstond in de jaren 30 in Jamaica, geïnspireerd door de Ethiopische keizer Haile Selassie. Aanhangers dragen vaak dreadlocks en volgen een dieet dat ital heet."
      },
      {
        question: "Om welk kwaliteitsproduct staan de Blue Mountains in Jamaica bekend?",
        answer: "Exclusieve koffie",
        explanation: "Jamaicaanse Blue Mountain-koffie wordt op grote hoogte verbouwd en staat bekend om zijn milde, zachte smaak, waardoor het een van de duurste koffies ter wereld is. Een groot deel wordt naar Japan geëxporteerd."
      },
      {
        question: "Welke op Jamaica geboren sprinter is de snelste man ooit op de 100 meter?",
        answer: "Usain Bolt",
        explanation: "Usain Bolt, geboren in Jamaica, zette in 2009 het wereldrecord op de 100 m neer op 9,58 seconden, en het record op de 200 m op 19,19. Hij won acht olympische gouden medailles."
      }
    ]
  },
  CUB: {
    name: "Cuba",
    questions: [
      {
        question: "Wat is de officiële taal van Cuba?",
        answer: "Spaans",
        explanation: "Spaans is de officiële taal van Cuba."
      },
      {
        question: "Welke Cubaanse muziekstijl werd wereldberoemd door oude muzikanten?",
        answer: "Buena Vista Social Club",
        explanation: "De Buena Vista Social Club was een groep veteraan-Cubaanse muzikanten die son cubano speelden. Hun album uit 1997 en film uit 1999 maakten de stijl wereldberoemd."
      },
      {
        question: "Wat voor nationaal gerecht is ropa vieja?",
        answer: "Gestoofd en geplozen rundvlees in tomatensaus",
        explanation: "Ropa vieja betekent “oude kleren” en is geplozen rundvlees gestoofd in tomatensaus met paprika’s en ui. Het wordt algemeen beschouwd als het nationale gerecht van Cuba."
      },
      {
        question: "Wat voor opvallende oude auto’s rijden er nog volop in de straten van Havana?",
        answer: "Kleurrijke Amerikaanse oldtimers uit de jaren 50",
        explanation: "De straten van Havana staan vol Amerikaanse auto’s uit de jaren 50, omdat de import na de revolutie van 1959 en het Amerikaanse embargo werd beperkt. Cubanen houden ze al tientallen jaren rijdend."
      },
      {
        question: "Welk piepklein vogeltje (de kleinste ter wereld) leeft op Cuba?",
        answer: "De bijenkolibrie",
        explanation: "De bijenkolibrie, slechts zo’n 5–6 cm lang, is de kleinste vogel ter wereld. Hij leeft alleen op Cuba."
      },
      {
        question: "Om welk handgerold tabaksproduct staat Cuba wereldberoemd bekend?",
        answer: "Cubaanse sigaren",
        explanation: "Cubaanse sigaren worden met de hand gerold van tabak uit regio’s als Vuelta Abajo. Merken als Cohiba en Montecristo zijn wereldberoemd."
      }
    ]
  },
  CRI: {
    name: "Costa Rica",
    questions: [
      {
        question: "Welke bekende nationale slogan gebruiken inwoners als groet en motto?",
        answer: "Pura Vida!",
        explanation: "Pura vida betekent “puur leven”, en Costa Ricanen gebruiken het als groet, als manier om te bedanken en als algemeen positief motto."
      },
      {
        question: "Klopt het dat men van Latijns-Amerikaanse dansmuziek zoals salsa en bachata houdt?",
        answer: "Waar",
        explanation: "Costa Ricanen houden van Latijns-Amerikaanse dansmuziek, zoals salsa en bachata, en dansen vaak met elkaar. Salsaclubs zijn een vast onderdeel van het uitgaansleven."
      },
      {
        question: "Wat zit er in het traditionele ontbijtgerecht gallo pinto?",
        answer: "Rijst en zwarte bonen gemengd met kruiden",
        explanation: "Gallo pinto is rijst en zwarte bonen geroerbakt met ui, paprika en koriander, vaak op smaak gebracht met Salsa Lizano. Het is het klassieke Costa Ricaanse ontbijt."
      },
      {
        question: "In welk jaar schafte Costa Rica haar hele leger definitief af?",
        answer: "In 1948",
        explanation: "Costa Rica schafte op 1 december 1948 zijn leger af, na een burgeroorlog, en legde dit vast in de grondwet van 1949. Het geld ging naar onderwijs en gezondheidszorg."
      },
      {
        question: "Welk traag zoogdier dat ondersteboven in de bomen hangt is een icoon van het land?",
        answer: "De luiaard",
        explanation: "Luiaards zijn langzaam bewegende, boombewonende zoogdieren die ondersteboven aan takken hangen. Costa Rica heeft twee- en drietenige luiaards, en ze zijn een nationaal icoon."
      },
      {
        question: "Klopt het dat ruim een kwart van het land uit beschermde nationale parken bestaat?",
        answer: "Waar",
        explanation: "Ruwweg een kwart van het land van Costa Rica is beschermd als nationaal park of reservaat, een van de hoogste percentages ter wereld. Dat helpt de rijke biodiversiteit te behouden."
      }
    ]
  },
  ATG: {
    name: "Antigua en Barbuda",
    questions: [
      {
        question: "Wat is de officiële taal van Antigua en Barbuda?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Antigua en Barbuda, waar ook Antiguaans Creools veel wordt gesproken."
      },
      {
        question: "Klopt het dat men trommels bespeelt die zijn gemaakt van stalen olievaten (steelpan)?",
        answer: "Waar",
        explanation: "Steelbands spelen op trommels van olievaten, een traditie die in Trinidad begon en zich over het Caribisch gebied verspreidde, ook naar Antigua. Steelbands treden op bij het carnaval en lokale evenementen."
      },
      {
        question: "Wat eet men als traditionele maïsmeelstoofpot?",
        answer: "Fungie en Pepperpot",
        explanation: "Fungie is een maïsmeeldeeg, vergelijkbaar met polenta, geserveerd met pepperpot, een stoofpot van groenten en vlees. Samen vormen ze het nationale gerecht."
      },
      {
        question: "Klopt het dat men in de zomer een kleurrijk straatcarnaval viert?",
        answer: "Waar",
        explanation: "Het carnaval van Antigua vindt plaats eind juli en begin augustus met parades, muziek en kostuums. Het markeert de emancipatie van tot slaaf gemaakte mensen."
      },
      {
        question: "Hoeveel zandstranden beweert het eiland Antigua exact te hebben?",
        answer: "365 stranden",
        explanation: "Antigua beweert 365 stranden te hebben, “één voor elke dag van het jaar”. Het is een populaire toeristische bluf in plaats van een exact aantal."
      },
      {
        question: "Klopt het dat Antigua en Barbuda tropische eilanden in de Caraïben zijn?",
        answer: "Waar",
        explanation: "Antigua en Barbuda zijn tropische eilanden in de Bovenwindse Eilanden van het Caribisch gebied. Antigua is heuvelachtig en Barbuda is laag en vlak."
      }
    ]
  },
  BHS: {
    name: "Bahama’s",
    questions: [
      {
        question: "Wat is de officiële taal van de Bahama’s?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van de Bahama’s, gesproken met een kenmerkend Bahamaans dialect."
      },
      {
        question: "Hoe heet de feestelijke straatparade met koebellen en trommels?",
        answer: "Junkanoo",
        explanation: "Junkanoo is een straatparade met uitbundige kostuums, muziek en dans, gehouden op tweede kerstdag en nieuwjaarsdag. Geitenvelltrommels, koebellen en fluitjes zorgen voor de soundtrack."
      },
      {
        question: "Wat voor zeevrucht gebruikt men in de frisse conchsalade?",
        answer: "De koninginschelp",
        explanation: "De verse schelpensalade wordt gemaakt van koninginneschelp, rauw in blokjes met limoensap, ui, paprika en tomaat. Het is een Bahamaanse klassieker die bij kraampjes aan zee wordt geserveerd."
      },
      {
        question: "Klopt het dat dansers prachtige verenkostuums aantrekken?",
        answer: "Waar",
        explanation: "Junkanoo-dansers dragen kleurrijke kostuums met veren en crêpepapier, vaak weken in de maak. Ze strijden in groepen om prijzen."
      },
      {
        question: "Op welk bijzonder strand kun je zwemmen met dieren?",
        answer: "Pig Beach",
        explanation: "Pig Beach, op Big Major Cay in de Exuma’s, is de thuisbasis van verwilderde varkens die naar de boten van bezoekers zwemmen. Het is een beroemde toeristische attractie."
      },
      {
        question: "Klopt het dat de staat uit honderden koraaleilandjes bestaat?",
        answer: "Waar",
        explanation: "De Bahama’s bestaan uit zo’n 700 eilanden en meer dan 2.000 kleine eilandjes en rotsen, vaak koraaleilandjes. Slechts ongeveer 30 zijn bewoond."
      }
    ]
  },
  BRB: {
    name: "Barbados",
    questions: [
      {
        question: "Wat is de officiële taal op Barbados?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Barbados, gesproken naast een lokaal dialect dat Bajan heet."
      },
      {
        question: "Welke wereldberoemde popzangeres werd geboren op Barbados?",
        answer: "Rihanna",
        explanation: "Rihanna werd in 1988 geboren in Saint Michael, Barbados. Het land noemde haar in 2021 een nationale held, het jaar waarin het een republiek werd."
      },
      {
        question: "Welke bijzondere vis serveert men traditioneel met cou-cou?",
        answer: "Vliegende vis",
        explanation: "Vliegende vis is de partner van het nationale gerecht en wordt geserveerd met cou-cou, een prak van maïsmeel en okra. Barbados staat bekend als het “Land van de Vliegende Vis”."
      },
      {
        question: "Hoe heet het historische zomerse oogstfeest?",
        answer: "Crop Over",
        explanation: "Crop Over is het zomerfeest van Barbados, dat begon als viering van het einde van de suikerrietoogst. Het eindigt met de Grand Kadooment, een straatparade in kostuums."
      },
      {
        question: "Welke mooie grot vol ondergrondse meren ligt op Barbados?",
        answer: "Harrison’s Cave",
        explanation: "Harrison’s Cave is een kalksteengrot met beekjes, poelen en watervallen, die bezoekers per tram bezichtigen. Het is een van de topattracties van Barbados."
      },
      {
        question: "Klopt het dat Barbados in het Caribisch gebied ligt?",
        answer: "Waar",
        explanation: "Barbados ligt in het Caribisch gebied, als meest oostelijke eiland, aan de Atlantische Oceaan."
      }
    ]
  },
  BLZ: {
    name: "Belize",
    questions: [
      {
        question: "Welke officiële taal heeft Belize, als enige land in Midden-Amerika?",
        answer: "Engels",
        explanation: "Belize is het enige Midden-Amerikaanse land waar Engels de officiële taal is, een erfenis van de Britse koloniale tijd. Belizaans Kriol en Spaans worden ook veel gesproken."
      },
      {
        question: "Klopt het dat mensen dansen op de trommelmuziek van de Garifuna?",
        answer: "Waar",
        explanation: "De Garifuna zijn nakomelingen van Afrikaanse en inheemse volken, beroemd om hun trommelen en punta-muziek. UNESCO erkende hun taal, dans en muziek in 2001."
      },
      {
        question: "Waarin kookt men de rijst en bonen voor extra smaak?",
        answer: "In kokosmelk",
        explanation: "Belizanen koken rijst en bonen in kokosmelk, wat het gerecht extra smaak geeft. Het wordt vaak met gestoofde kip geserveerd."
      },
      {
        question: "In welke maand viert men Garifuna Settlement Day?",
        answer: "In november",
        explanation: "Garifuna Settlement Day wordt op 19 november gevierd, ter herinnering aan de aankomst van de Garifuna in Belize in 1832. Het is een nationale feestdag met trommels, dans en eten."
      },
      {
        question: "Hoe heet het reusachtige, ronde onderwaterzinkgat voor de kust?",
        answer: "The Great Blue Hole",
        explanation: "De Great Blue Hole is een gigantisch mariene zinkgat voor de kust, ongeveer 300 m breed en 120 m diep, bij Lighthouse Reef. Het is een beroemde duiklocatie en onderdeel van het Belize Barrier Reef."
      },
      {
        question: "Welk groot roofdier sluipt door de jungle van Belize?",
        answer: "De Jaguar",
        explanation: "De jaguar is de grootste kat van Amerika en leeft in de jungle van Belize. Belize creëerde het eerste jaguarreservaat ter wereld, het Cockscomb Basin Wildlife Sanctuary."
      }
    ]
  },
  DMA: {
    name: "Dominica",
    questions: [
      {
        question: "Wat is de officiële taal van het natuureiland Dominica?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Dominica, al spreken veel mensen ook Kwéyòl, een op het Frans gebaseerde creooltaal."
      },
      {
        question: "Klopt het dat muzikanten een mix van soca en calypso maken?",
        answer: "Waar",
        explanation: "De muziek van Dominica combineert soca, calypso en lokale stijlen als bouyon. Het speelt een grote rol bij carnaval en festivals."
      },
      {
        question: "Waarom noemt men Dominica het ’Natuureiland’?",
        answer: "Vanwege de 365 rivieren, regenwouden en vulkanen",
        explanation: "Dominica heet het “Natuureiland” vanwege zijn regenwouden, vulkanen, watervallen en talrijke rivieren. Er wordt vaak gezegd dat het 365 rivieren heeft, één voor elke dag van het jaar."
      },
      {
        question: "Klopt het dat men een vrolijk straatcarnaval viert?",
        answer: "Waar",
        explanation: "Dominica viert een levendig carnaval, bekend als Mas Domnik, in de dagen vóór de vastentijd. Het kent kostuums, calypso en parades."
      },
      {
        question: "Hoe heet het hete vulkanische meer midden in de natuur?",
        answer: "Boiling Lake",
        explanation: "Het Kokende Meer is een overstroomde vulkanische schacht, een van de grootste hete meren ter wereld, in Morne Trois Pitons National Park. Je moet er een zware wandeling voor maken."
      },
      {
        question: "Klopt het dat het eiland overdekt is met groen nevelwoud?",
        answer: "Waar",
        explanation: "Dominica is bedekt met weelderig regenwoud en nevelwoud, vooral in de bergen. Een groot deel is beschermd in nationale parken."
      }
    ]
  },
  DOM: {
    name: "Dominikaanse Republiek",
    questions: [
      {
        question: "Wat is de officiële taal van de Dominikaanse Republiek?",
        answer: "Spaans",
        explanation: "Spaans is de officiële taal van de Dominicaanse Republiek."
      },
      {
        question: "Welke twee populaire dansstijlen zijn hier ontstaan?",
        answer: "Merengue en Bachata",
        explanation: "Merengue en bachata komen beide uit de Dominicaanse Republiek. UNESCO plaatste merengue in 2016 en bachata in 2019 op de lijst."
      },
      {
        question: "Hoe noemt men het traditionele lunchgerecht van rijst, bonen en vlees?",
        answer: "La Bandera",
        explanation: "La Bandera (“de vlag”) is witte rijst, rode bonen en gestoofd vlees, vaak met salade en gebakken bakbanaan. De kleuren lijken op de nationale vlag, en het is de traditionele lunch."
      },
      {
        question: "Wat voor maskers dragen mensen tijdens het carnaval?",
        answer: "Uitbundige duivelsmaskers",
        explanation: "Tijdens carnaval dragen mensen duivelsmaskers, bekend als Diablos Cojuelos (“hinkende duivels”), met hoorns en felle kleuren. Het carnaval van La Vega is bijzonder beroemd."
      },
      {
        question: "Welke reusachtige zeedieren komen elk voorjaar in de baai van Samaná?",
        answer: "Bultrugwalvissen",
        explanation: "Bultruggen komen elke winter vanuit het noorden naar de warme wateren van de Baai van Samaná om te paren en kalfjes te krijgen, en blijven tot ongeveer maart. Walvistochten zijn een grote attractie."
      },
      {
        question: "Met welk land deelt de Dominikaanse Republiek het eiland?",
        answer: "Haïti",
        explanation: "De Dominicaanse Republiek deelt het eiland Hispaniola met Haïti en beslaat de oostelijke twee derde. Santo Domingo, de hoofdstad, is de oudste door Europeanen gestichte stad van Amerika."
      }
    ]
  },
  SLV: {
    name: "El Salvador",
    questions: [
      {
        question: "Wat is de officiële taal in El Salvador?",
        answer: "Spaans",
        explanation: "Spaans is de officiële taal van El Salvador. De inheemse Nahuat-taal (Pipil) is bijna uitgestorven."
      },
      {
        question: "Klopt het dat mensen graag naar vrolijke cumbiamuziek luisteren?",
        answer: "Waar",
        explanation: "Cumbia is een populaire dansmuziek in El Salvador, net als in een groot deel van Latijns-Amerika. Het wordt op feesten en festivals gespeeld."
      },
      {
        question: "Wat zijn pupusas voor een lekkernij?",
        answer: "Dikke maïskoekjes gevuld met kaas, bonen of vlees",
        explanation: "Pupusas zijn dikke maïstortilla’s gevuld met kaas, bonen of varkensvlees, geserveerd met curtido (gepekelde kool). Het is het nationale gerecht van El Salvador."
      },
      {
        question: "In welke maand viert men de Fiestas Augustinas?",
        answer: "In augustus",
        explanation: "De Fiestas Agostinas worden begin augustus in San Salvador gehouden ter ere van de Goddelijke Verlosser van de Wereld. Ze omvatten parades, muziek en kermissen."
      },
      {
        question: "Welke bijnaam heeft El Salvador vanwege haar landschap?",
        answer: "Het Land van de Vulkanen",
        explanation: "El Salvador heet het “Land van de Vulkanen” omdat het meer dan 20 vulkanen heeft. Verschillende zijn actief, en ze bepalen het landschap."
      },
      {
        question: "Klopt het dat El Salvador het kleinste land van Midden-Amerika is?",
        answer: "Waar",
        explanation: "El Salvador, met ongeveer 21.000 km², is het kleinste land van Midden-Amerika. Het is ook het enige zonder Caribische kust."
      }
    ]
  },
  GRD: {
    name: "Grenada",
    questions: [
      {
        question: "Wat is de officiële taal op Grenada?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Grenada, en er wordt ook een op het Frans gebaseerd patois gesproken."
      },
      {
        question: "Klopt het dat men van vrolijke calypso- en socamuziek houdt?",
        answer: "Waar",
        explanation: "Calypso en soca zijn erg populair in Grenada, vooral tijdens het Spicemas-carnaval in augustus. De muziek is vrolijk en ritmisch."
      },
      {
        question: "Wat voor nationaal gerecht is oil down?",
        answer: "Een rijke stoofpot van broodvrucht, kokosmelk en vlees of vis",
        explanation: "Oil down is een eenpansgerecht van broodvrucht, gezouten vlees, kip, dumplings en kokosmelk, gekookt tot de melk in olie verandert. Het is het nationale gerecht van Grenada."
      },
      {
        question: "Welke geurige bijnaam heeft het eiland Grenada?",
        answer: "Het Specerijen-eiland",
        explanation: "Grenada heet het “Specerijeneiland” vanwege nootmuskaat, foelie, kruidnagel en kaneel. De specerijen groeien goed in de rijke vulkanische bodem van het eiland."
      },
      {
        question: "Welke specerij staat afgebeeld op de nationale vlag?",
        answer: "De nootmuskaat",
        explanation: "Een nootmuskaat staat op de vlag van Grenada, in de groene driehoek links. Het symboliseert het belang van de specerij voor het eiland."
      },
      {
        question: "Klopt het dat er veel nootmuskaatbomen op het eiland groeien?",
        answer: "Waar",
        explanation: "Nootmuskaatbomen groeien overal op Grenada, waardoor het een van de grootste producenten ter wereld is. Orkaan Ivan vernietigde in 2004 de meeste bomen, en de sector is bezig met herstel."
      }
    ]
  },
  GTM: {
    name: "Guatemala",
    questions: [
      {
        question: "Klopt het dat men naast het Spaans ook 22 Maya-talen spreekt?",
        answer: "Waar",
        explanation: "Guatemala erkent 22 Maya-talen, evenals Xinca en Garifuna, naast het Spaans. Veel Guatemalteken spreken een Maya-taal als moedertaal."
      },
      {
        question: "Welk houten percussie-instrument wordt met stokken bespeeld?",
        answer: "De marimba",
        explanation: "De marimba is een houten slaginstrument met toetsen en resonatoren, bespeeld met mallets, en het nationale instrument van Guatemala. Hij wordt vaak door meerdere muzikanten tegelijk gespeeld."
      },
      {
        question: "Wat voor traditioneel gerecht is pepián?",
        answer: "Een hartige Maya-stoofpot van geroosterde zaden en vlees",
        explanation: "Pepián is een dikke stoofpot van vlees met geroosterde zaden, chilipepers en kruiden, met Maya- en Spaanse wortels. Het wordt gezien als het nationale gerecht van Guatemala."
      },
      {
        question: "Waarmee maakt men prachtige, versierde tapijten op straat voor Pasen?",
        answer: "Met gekleurd zaagsel en bloemen",
        explanation: "Tijdens de Goede Week, vooral in Antigua Guatemala, maken mensen alfombras, tapijten van gekleurd zaagsel, bloemen en dennennaalden. Religieuze processies lopen eroverheen."
      },
      {
        question: "Welke felgekleurde vogel met een lange staart is het symbool en de munt van het land?",
        answer: "De quetzal",
        explanation: "De quetzal is een vogel met glinsterende groene veren en een lange staart, heilig voor de Maya’s. Het is de nationale vogel van Guatemala en de munteenheid is naar hem vernoemd."
      },
      {
        question: "Hoe heet het prachtige bergmeer omringd door vulkanen?",
        answer: "Het Meer van Atitlán",
        explanation: "Het Atitlánmeer is een diep meer in een vulkaankrater, omringd door drie vulkanen. Het wordt vaak omschreven als een van de mooiste meren ter wereld."
      }
    ]
  },
  HTI: {
    name: "Haïti",
    questions: [
      {
        question: "Welke twee officiële talen heeft Haïti?",
        answer: "Haïtiaans Creools en Frans",
        explanation: "Haïtiaans Creools en Frans zijn de officiële talen van Haïti. Bijna iedereen spreekt Creools, terwijl Frans vooral in formele contexten wordt gebruikt."
      },
      {
        question: "Hoe heet de bekende Haïtiaanse dansmuziekstijl?",
        answer: "Compas",
        explanation: "Compas (of konpa) is Haïti’s populaire dansmuziek, met een vast ritme en gitaren en blazers. Hij ontstond in de jaren 50."
      },
      {
        question: "Wat voor populair gerecht is griot?",
        answer: "Gefrituurd gekruid varkensvlees geserveerd met pikante koolsalade",
        explanation: "Griot is gemarineerd varkensvlees dat tot het krokant is gebakken, geserveerd met pikliz, een pittige gepekelde koolsalade. Het wordt gezien als het nationale gerecht van Haïti."
      },
      {
        question: "In welk jaar werd Haïti de eerste onafhankelijke zwarte republiek?",
        answer: "In 1804",
        explanation: "Haïti werd in 1804 onafhankelijk na een succesvolle slavenopstand. Het was de eerste onafhankelijke zwarte republiek, en de eerste in Latijns-Amerika en het Caribisch gebied."
      },
      {
        question: "Hoe heet het reusachtige stenen bergfort op de bergtop?",
        answer: "Citadelle Laferrière",
        explanation: "De Citadelle Laferrière is een enorm vestingwerk op een bergtop, gebouwd in het begin van de 19e eeuw onder koning Henri Christophe. Het is een van de grootste forten van Amerika en een UNESCO-Werelderfgoed."
      },
      {
        question: "Klopt het dat Haïti het eiland Hispaniola deelt met de Dominikaanse Republiek?",
        answer: "Waar",
        explanation: "Haïti beslaat het westelijke derde deel van het eiland Hispaniola, en de Dominicaanse Republiek de oostelijke twee derde."
      }
    ]
  },
  HND: {
    name: "Honduras",
    questions: [
      {
        question: "Wat is de officiële taal in Honduras?",
        answer: "Spaans",
        explanation: "Spaans is de officiële taal van Honduras. Inheemse talen en Garifuna worden ook gesproken."
      },
      {
        question: "Klopt het dat mensen dansen op de trommelritmes van de Garifuna?",
        answer: "Waar",
        explanation: "De Garifuna-gemeenschappen aan de Caribische kust van Honduras zijn beroemd om hun trommelgedreven muziek en dans, zoals punta. UNESCO erkende de Garifuna-cultuur in 2001."
      },
      {
        question: "Wat voor gerecht is een baleada?",
        answer: "Een opgevouwen maïstortilla gevuld met bonen, kaas en ei",
        explanation: "Een baleada is een gevouwen tortilla (traditioneel van tarwemeel) gevuld met gebakken bonen, kaas en room, soms met ei of vlees. Het is een favoriet Hondurees straatgerecht."
      },
      {
        question: "Welke oude historische Maya-stad met stenen beelden staat in Honduras?",
        answer: "Copán",
        explanation: "Copán is een oude Maya-stad, beroemd om zijn gesneden stenen stèles en hiërogliefentrap. Het was tussen de 5e en 9e eeuw een belangrijk centrum, en UNESCO plaatste het in 1980 op de lijst."
      },
      {
        question: "Met welke reusachtige vissen kun je duiken bij de Baai-eilanden?",
        answer: "Walvishaaien",
        explanation: "De Baai-eilanden, zoals Roatán en Utila, staan bekend om duiken en om walvishaaien, de grootste vis ter wereld. Ze maken deel uit van het Mesoamerikaanse barrièrerif."
      },
      {
        question: "Wat is de hoofdstad van Honduras?",
        answer: "Tegucigalpa",
        explanation: "Tegucigalpa is de hoofdstad van Honduras, in de bergen. De naam zou volgens velen “zilveren heuvels” betekenen."
      }
    ]
  },
  NIC: {
    name: "Nicaragua",
    questions: [
      {
        question: "Wat is de officiële taal van Nicaragua?",
        answer: "Spaans",
        explanation: "Spaans is de officiële taal van Nicaragua. Aan de Caribische kust spreekt men ook Miskito en Creools Engels."
      },
      {
        question: "Klopt het dat men op het platteland de marimba op schoot bespeelt?",
        answer: "Waar",
        explanation: "In Nicaragua wordt traditionele marimbamuziek gespeeld, waaronder de marimba de arco, die muzikanten zittend op hun schoot houden. Het is een vast onderdeel van de volksmuziek."
      },
      {
        question: "Wat voor gerecht is een nacatamal?",
        answer: "Een pakketje van deeg, vlees en groenten gestoomd in bananenblad",
        explanation: "Een nacatamal is een pakketje van maïsdeeg gevuld met varkensvlees, rijst, aardappel en groenten, gewikkeld in bakbananenblad en gekookt. Het wordt meestal op zondag en feestdagen gegeten."
      },
      {
        question: "Hoe heet het traditionele, satirische straattheaterstuk?",
        answer: "El Güegüense",
        explanation: "El Güegüense is een satirisch toneelstuk uit de koloniale tijd, dat Spaanse en inheemse elementen combineert met maskers, dans en muziek. UNESCO erkende het in 2005."
      },
      {
        question: "Hoe heet het grote eiland met twee vulkanen midden in het meer?",
        answer: "Ometepe",
        explanation: "Ometepe is een eiland gevormd door twee vulkanen, Concepción en Maderas, in het Nicaraguameer. Het is een van de grootste vulkanische eilanden in een zoetwatermeer."
      },
      {
        question: "Klopt het dat Nicaragua qua oppervlakte het grootste land van Midden-Amerika is?",
        answer: "Waar",
        explanation: "Nicaragua, met ongeveer 130.000 km², is het grootste land van Midden-Amerika. Het heeft ook het grootste meer van de regio."
      }
    ]
  },
  PAN: {
    name: "Panama",
    questions: [
      {
        question: "Wat is de officiële taal in Panama?",
        answer: "Spaans",
        explanation: "Spaans is de officiële taal van Panama, al wordt Engels veel gebruikt in zaken en rond het kanaal."
      },
      {
        question: "Welk instrument hoor je veel in de Típico volksmuziek?",
        answer: "De accordeon",
        explanation: "De accordeon is het hoofdinstrument in típico, de volksmuziek van Panama, vaak met trommels en zang. Het wordt op festivals en vieringen gespeeld."
      },
      {
        question: "Wat voor gerecht is sancocho?",
        answer: "Een traditionele rijke kippensoep met yuca en maïs",
        explanation: "Sancocho is een stevige kippensoep met yuca, maïs en culantro. Het is het nationale gerecht van Panama en wordt geacht een middel tegen een kater te zijn."
      },
      {
        question: "Hoe noemt men de bont beschilderde oude bussen in de stad?",
        answer: "Diablos Rojos",
        explanation: "De Diablos Rojos (“Rode Duivels”) waren hergebruikte Amerikaanse schoolbussen, in wilde kleuren geschilderd. Veel zijn vervangen door moderne bussen, maar ze blijven een cultureel icoon."
      },
      {
        question: "Welke twee grote oceanen worden door het Panamakanaal verbonden?",
        answer: "De Atlantische Oceaan en de Stille Oceaan",
        explanation: "Het Panamakanaal verbindt de Atlantische Oceaan (via de Caribische Zee) met de Stille Oceaan. Het opende in 1914 en bespaart schepen een lange omweg rond Zuid-Amerika."
      },
      {
        question: "Klopt het dat de beroemde Panamahoed oorspronkelijk uit Panama komt?",
        answer: "Niet waar",
        explanation: "De Panamahoed komt uit Ecuador, waar hij van toquillastro wordt geweven. Hij kreeg zijn naam omdat hij vanuit Panama, een belangrijk handelscentrum, werd verscheept en door arbeiders bij de bouw van het Panamakanaal werd gedragen."
      }
    ]
  },
  KNA: {
    name: "Saint Kitts en Nevis",
    questions: [
      {
        question: "Wat is de officiële taal van Saint Kitts en Nevis?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Saint Kitts en Nevis."
      },
      {
        question: "Klopt het dat muziekbands tijdens het festival Sugar Mas op olievaten spelen?",
        answer: "Waar",
        explanation: "Tijdens Sugar Mas, het nationale carnaval van eind december tot in januari, spelen steelbands op trommels van olievaten. De muziek is levendig, en het carnaval kent parades en wedstrijden."
      },
      {
        question: "Klopt het dat men gezouten vis met dumplings en weegbree eet?",
        answer: "Waar",
        explanation: "Gezouten vis met pittige bakbanaan en kokosdumplings is het nationale gerecht van Saint Kitts en Nevis. Het combineert zoute, zoete en pittige smaken."
      },
      {
        question: "Klopt het dat men rond de kerstperiode feest viert met parades?",
        answer: "Waar",
        explanation: "Sugar Mas wordt rond Kerst en Nieuwjaar gehouden, met parades, verklede feestvierders en muziek. Het is het belangrijkste culturele festival van de eilanden."
      },
      {
        question: "Hoe heet het historische Britse fort op de heuvel?",
        answer: "Brimstone Hill Fortress",
        explanation: "Brimstone Hill Fortress is een enorm Brits fort uit de 18e eeuw op een vulkanische heuvel, bijgenaamd het “Gibraltar van West-Indië”. UNESCO plaatste het in 1999 op de lijst."
      },
      {
        question: "Klopt het dat dit de kleinste onafhankelijke staat van heel Amerika is?",
        answer: "Waar",
        explanation: "Saint Kitts en Nevis is de kleinste soevereine staat van Amerika, zowel qua oppervlakte als bevolking. De twee eilanden samen zijn ongeveer 260 km²."
      }
    ]
  },
  LCA: {
    name: "Saint Lucia",
    questions: [
      {
        question: "Wat is de officiële taal van Saint Lucia?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Saint Lucia, en veel mensen spreken ook Kwéyòl, een op het Frans gebaseerde creooltaal."
      },
      {
        question: "Klopt het dat men op het eiland van vrolijke socamuziek houdt?",
        answer: "Waar",
        explanation: "Socamuziek is erg populair in Saint Lucia, vooral tijdens het carnaval in juli. Het is vrolijk, ritmisch en gemaakt om op te dansen."
      },
      {
        question: "Wat is het nationale gerecht bereid met groene bananen?",
        answer: "Gekookte groene banaan met gezouten kabeljauw",
        explanation: "Het nationale gerecht is green fig (onrijpe, gekookte bananen) en saltfish. Plaatselijke mensen noemen groene bananen “figs”."
      },
      {
        question: "Welk internationaal muziekfestival trekt jaarlijks duizenden bezoekers?",
        answer: "Het Saint Lucia Jazz Festival",
        explanation: "Het Saint Lucia Jazz & Arts Festival wordt elk jaar in mei gehouden en trekt internationale muzikanten en veel bezoekers."
      },
      {
        question: "Hoe heten de twee beroemde steile groene vulkaanpieken aan zee?",
        answer: "De Pitons",
        explanation: "De Pitons, Gros Piton en Petit Piton, zijn twee steile vulkanische pieken die recht uit zee oprijzen. UNESCO plaatste ze in 2004 op de Werelderfgoedlijst."
      },
      {
        question: "Klopt het dat Saint Lucia het enige land is dat naar een historische vrouw is vernoemd?",
        answer: "Waar",
        explanation: "Saint Lucia is vernoemd naar Sint Lucia van Syracuse en is het enige soevereine land dat naar een historische vrouw is vernoemd."
      }
    ]
  },
  VCT: {
    name: "Saint Vincent en de Grenadines",
    questions: [
      {
        question: "Wat is de officiële taal van Saint Vincent en de Grenadines?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Saint Vincent en de Grenadines, waar ook een lokale creooltaal wordt gesproken."
      },
      {
        question: "Klopt het dat muzikanten bij feestelijkheden op olievattrommels spelen?",
        answer: "Waar",
        explanation: "Steelpanbands, die spelen op instrumenten van olievaten, treden op bij vieringen in Saint Vincent en de Grenadines. Ze zijn een groot deel van carnaval en lokale festivals."
      },
      {
        question: "Hoe bereidt men de broodvrucht in het nationale gerecht?",
        answer: "Geroosterd over open vuur en geserveerd met gebakken vis",
        explanation: "Broodvrucht wordt boven open vuur geroosterd en geserveerd met gebakken jackfish in het nationale gerecht. De boom werd in de 18e eeuw naar het Caribisch gebied gebracht."
      },
      {
        question: "Hoe heet het Caribische zomercarnaval op de eilanden?",
        answer: "Vincy Mas",
        explanation: "Vincy Mas is het zomercarnaval van Saint Vincent in het Caribisch gebied, gehouden eind juni en in juli. Het omvat calypso- en socawedstrijden en kostuumparades."
      },
      {
        question: "Hoe heet de actieve vulkaan op het hoofdeiland Saint Vincent?",
        answer: "La Soufrière",
        explanation: "La Soufrière is de actieve vulkaan op het eiland Saint Vincent, ongeveer 1.234 m hoog. In april 2021 had hij een grote uitbarsting waardoor duizenden mensen moesten evacueren."
      },
      {
        question: "Uit hoeveel eilandjes bestaat het land ongeveer (3 of meer dan 30)?",
        answer: "32 tropische eilandjes",
        explanation: "Het land bestaat uit het hoofdeiland Saint Vincent en zo’n 32 eilanden en kleine eilandjes in de Grenadines. Slechts een paar daarvan zijn bewoond."
      }
    ]
  },
  TTO: {
    name: "Trinidad en Tobago",
    questions: [
      {
        question: "Wat is de officiële taal van Trinidad en Tobago?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Trinidad en Tobago, gesproken met een lokale creoolse invloed. Ook Hindi en Spaans zijn te horen."
      },
      {
        question: "Welk muziekinstrument gemaakt van stalen olievaten is hier uitgevonden?",
        answer: "De Steelpan",
        explanation: "De steelpan werd in de jaren 30 en 40 in Trinidad uitgevonden, gemaakt van weggegooide olievaten. Het is het nationale instrument, en de “Panorama”-steelbandwedstrijd is een hoogtepunt van het carnaval."
      },
      {
        question: "Wat voor populair straatvoedsel is doubles?",
        answer: "Gefrituurde platbroodjes gevuld met kerrie-kikkererwten",
        explanation: "Doubles zijn twee zachte gebakken platbroodjes (bara) gevuld met gekruide kikkererwten (channa), meestal met pepersaus en tamarindechutney. Het is straatvoedsel met Indiase wortels, meestal als ontbijt gegeten."
      },
      {
        question: "In welke hoofdstad viert men een van de grootste carnavals ter wereld?",
        answer: "Port of Spain",
        explanation: "Het carnaval van Port of Spain, gehouden op de maandag en dinsdag vóór Aswoensdag, is een van de grootste ter wereld. Het draait om kostuums (mas), soca, calypso en steelbands."
      },
      {
        question: "Hoe heet het reusachtige natuurlijke meer dat uit asfalt bestaat?",
        answer: "Pitch Lake",
        explanation: "Pitch Lake bij La Brea is het grootste natuurlijke asfaltmeer ter wereld, ruim 40 hectare groot. Het wordt al eeuwen gebruikt, onder meer door Sir Walter Raleigh, die er in 1595 zijn schepen mee dichtte."
      },
      {
        question: "Welke felrode vogel is de nationale vogel van Trinidad?",
        answer: "De Rode Ibis",
        explanation: "De scharlakenrode ibis is de nationale vogel van Trinidad. De felrode kleur komt van de schaaldieren die hij eet, en hij is het best te zien in het Caroni Bird Sanctuary."
      }
    ]
  },
  BRA: {
    name: "Brazilië",
    questions: [
      {
        question: "Wat is de officiële taal van Brazilië?",
        answer: "Portugees",
        explanation: "Portugees is de officiële taal van Brazilië, dat het grootste Portugeestalige land ter wereld is. Er worden ook zo’n 200 inheemse talen gesproken."
      },
      {
        question: "Welke twee beroemde muziek- en dansstijlen zijn in Brazilië ontstaan?",
        answer: "Samba en Bossa Nova",
        explanation: "Samba ontstond in het begin van de 20e eeuw in Rio de Janeiro, met Afro-Braziliaanse wortels. Bossanova kwam eind jaren 50 op, met artiesten als João Gilberto en Tom Jobim (“The Girl from Ipanema”)."
      },
      {
        question: "Wat voor nationaal gerecht is feijoada?",
        answer: "Een stoofpot",
        explanation: "Feijoada is een stoofpot van zwarte bonen met stukken varkens- en rundvlees, geserveerd met rijst, boerenkool, farofa en schijfjes sinaasappel. Het wordt gezien als het nationale gerecht van Brazilië en wordt traditioneel op zaterdag gegeten."
      },
      {
        question: "In welke stad trekt het allergrootste Carnaval ter wereld door de straten?",
        answer: "Rio de Janeiro",
        explanation: "Het carnaval van Rio de Janeiro trekt miljoenen mensen. De sambascholen strijden in het Sambadrome in de dagen vóór Aswoensdag."
      },
      {
        question: "Welke reusachtige rivier stroomt door het regenwoud van Brazilië?",
        answer: "De Amazone-rivier",
        explanation: "De Amazone is qua waterdebiet de grootste rivier ter wereld, zo’n 6.400 km lang. Hij stroomt door het grootste tropische regenwoud ter wereld, waarvan ongeveer 60% in Brazilië ligt."
      },
      {
        question: "Hoe heet het beroemde grote standbeeld van Jezus op de berg Corcovado?",
        answer: "Christus de Verlosser",
        explanation: "Christus de Verlosser (Cristo Redentor) is een standbeeld van 30 m uit 1931 op de berg Corcovado boven Rio. Het is gemaakt van gewapend beton bedekt met speksteen en werd in 2007 uitgeroepen tot een van de nieuwe zeven wereldwonderen."
      }
    ]
  },
  ARG: {
    name: "Argentinië",
    questions: [
      {
        question: "Hoe noemen Argentijnen informeel hun vrienden in de spreektaal?",
        answer: "Che",
        explanation: "Che is een Argentijns tussenwerpsel dat zoiets betekent als “hé” of “maat”. Ernesto Guevara kreeg zijn bijnaam “Che” omdat hij het woord zo vaak gebruikte."
      },
      {
        question: "Welke hartstochtelijke en passievolle dans is ontstaan in Buenos Aires?",
        answer: "De Tango",
        explanation: "De tango ontstond aan het eind van de 19e eeuw in de havenwijken van Buenos Aires en Montevideo. UNESCO erkende hem in 2009 als immaterieel erfgoed, samen met Uruguay."
      },
      {
        question: "Hoe noemt men de traditionele Argentijnse barbecue op open vuur?",
        answer: "Een asado",
        explanation: "Een asado is een barbecue van rundvlees en worst, gegrild boven gloeiende kolen op een parrilla. Het is meer dan een maaltijd: het is een langzame, sociale gelegenheid voor familie en vrienden."
      },
      {
        question: "Hoe heet de oppeppende kruidenthee die men drinkt met een metalen rietje (Bombilla)?",
        answer: "Mate",
        explanation: "Mate is een kruidenthee van de yerba mate-plant, gedronken uit een kalebas door een metalen rietje (bombilla). Hij bevat cafeïne en wordt in een kring doorgegeven als teken van vriendschap."
      },
      {
        question: "Hoe heet de ruige, koude regio in het uiterste zuiden vol gletsjers?",
        answer: "Patagonië",
        explanation: "Patagonië is de koude, winderige zuidpunt van Zuid-Amerika, gedeeld door Argentinië en Chili. De Perito Moreno-gletsjer in Nationaal Park Los Glaciares is een van de bekendste bezienswaardigheden."
      },
      {
        question: "Uit welk land kwam paus Franciscus?",
        answer: "Argentinië",
        explanation: "Paus Franciscus (Jorge Bergoglio) werd in 1936 in Buenos Aires geboren en in 2013 gekozen als eerste paus uit Latijns-Amerika. Hij overleed in april 2025."
      }
    ]
  },
  PER: {
    name: "Peru",
    questions: [
      {
        question: "Welke inheemse Inca-taal wordt naast het Spaans veel gesproken?",
        answer: "Quechua",
        explanation: "Quechua was de taal van het Inca-rijk en wordt nog steeds door miljoenen Peruanen gesproken. Het is sinds 1975 officieel erkend naast het Spaans."
      },
      {
        question: "Welk traditioneel houten of rieten instrument hoor je veel in de Andesmuziek?",
        answer: "De panfluit",
        explanation: "De panfluit (zampoña of siku) is een van de bekendste instrumenten uit de Andesmuziek, vaak samen met de quena-fluit en de charango. De klank roept direct de Andes op."
      },
      {
        question: "Wat voor nationaal gerecht is ceviche?",
        answer: "Rauwe verse vis gemarineerd en ’gegaard’ in frisse limoensap",
        explanation: "Ceviche is rauwe verse vis die in limoensap met chilipeper, ui en koriander “gaargemaakt” wordt. Het is het nationale gerecht van Peru, en UNESCO erkende de ceviche-traditie in 2023."
      },
      {
        question: "Hoe heet de mystieke oude Inca-stad verborgen hoog in de bergen?",
        answer: "Machu Picchu",
        explanation: "Machu Picchu ligt op zo’n 2.400 m hoogte en werd rond 1450 gebouwd voor een Inca-heerser. Het werd wereldberoemd door de expeditie van Hiram Bingham in 1911 en staat sinds 1983 op de UNESCO-lijst."
      },
      {
        question: "Welk hoefdier dat zachte wol levert leeft veel in de Peruaanse Andes?",
        answer: "De alpaca",
        explanation: "Alpaca’s worden gefokt voor hun zachte wol, terwijl lama’s vooral lastdieren zijn. Peru heeft de meeste alpaca’s ter wereld, en beide behoren tot de kameelachtigen."
      },
      {
        question: "Hoe heet het hoogste bevaarbare meer ter wereld, op de grens met Bolivia?",
        answer: "Het Titicacameer",
        explanation: "Het Titicacameer ligt op zo’n 3.800 m hoogte en is het hoogste bevaarbare meer ter wereld. Peru en Bolivia delen het, en op de Uros-eilanden wonen mensen op drijvende rietbundels."
      }
    ]
  },
  COL: {
    name: "Colombia",
    questions: [
      {
        question: "Wat is de officiële taal van Colombia?",
        answer: "Spaans",
        explanation: "Spaans is de officiële taal van Colombia. Het land erkent ook tientallen inheemse talen."
      },
      {
        question: "Welke vrolijke volksmuziek met accordeon en trommels is ontzettend populair?",
        answer: "Vallenato",
        explanation: "Vallenato is volksmuziek van de Caribische kust, gespeeld met een accordeon, een trommel (caja) en een schraper (guacharaca). UNESCO erkende hem in 2015, en cumbia is een andere populaire stijl."
      },
      {
        question: "Wat voor gerecht zijn arepas?",
        answer: "Ronde dikke maïskoekjes die je belegt met kaas of vlees",
        explanation: "Arepa’s zijn ronde maïskoeken die worden gegrild of gebakken en dan gevuld, bijvoorbeeld met kaas of vlees. Ze zijn een basisvoedsel in Colombia en Venezuela."
      },
      {
        question: "In welke Colombiaanse stad vindt het beroemde jaarlijkse Bloemenfestival plaats?",
        answer: "Medellín",
        explanation: "De Feria de las Flores in Medellín wordt elk jaar in augustus gehouden. Het hoogtepunt is de optocht van silleteros, die enorme bloemstukken op hun rug dragen."
      },
      {
        question: "Welke bijzondere, heel hoge palmen groeien in de Cocoravallei?",
        answer: "De waspalm",
        explanation: "De Quindío-waspalm is de nationale boom van Colombia en de hoogste palm ter wereld, tot ongeveer 60 m. Hij groeit in de Cocoravallei bij Salento."
      },
      {
        question: "Om welke lekkere drank en snijbloemen staat Colombia wereldwijd bekend?",
        answer: "Koffie",
        explanation: "Colombia staat bekend om zijn milde arabicakoffie, en het koffielandschap staat sinds 2011 op de UNESCO-lijst. Het is, na Nederland, ook de op één na grootste exporteur van snijbloemen ter wereld."
      }
    ]
  },
  CHL: {
    name: "Chili",
    questions: [
      {
        question: "Wat is de officiële taal van het langgerekte land Chili?",
        answer: "Spaans",
        explanation: "Spaans is de officiële taal van Chili. Het land is zo’n 4.300 km lang maar gemiddeld maar ongeveer 175 km breed, en sommige mensen spreken ook Mapudungun."
      },
      {
        question: "Welke traditionele nationale dans beeldt de hofmakerij van een haan uit?",
        answer: "De Cueca",
        explanation: "De cueca is de nationale dans van Chili, waarbij dansers met zakdoeken zwaaien om een haan na te bootsen die een hen het hof maakt. Hij wordt vooral in september gedanst."
      },
      {
        question: "Wat voor ovengerecht is pastel de choclo?",
        answer: "Een hartige maïsstoofschotel gevuld met gehakt en ei",
        explanation: "Pastel de choclo is een ovenschotel met een bovenlaag van gepureerde suikermaïs op een vulling van gehakt (pino), kip, ei, olijven en rozijnen. Het is een zomergerecht en wordt vaak in een kleipot gebakken."
      },
      {
        question: "Op welke datum vieren Chilenen hun nationale feestdag Dieciocho?",
        answer: "18 september",
        explanation: "Dieciocho, op 18 en 19 september, herdenkt de eerste nationale regering van Chili in 1810. Mensen eten empanadas, dansen de cueca en bezoeken fondas (tijdelijke feestkraampjes)."
      },
      {
        question: "Hoe heet de kurkdroge woestijn in het noorden van Chili?",
        answer: "De Atacama-woestijn",
        explanation: "De Atacama is de droogste niet-poolwoestijn ter wereld, met plekken waar het jarenlang niet regent. Door de droge lucht en heldere hemel staan er ook belangrijke sterrenwachten."
      },
      {
        question: "Hoe heet het eiland in de oceaan dat bij Chili hoort en vol reusachtige stenen beelden staat?",
        answer: "Paaseiland",
        explanation: "Paaseiland (Rapa Nui) ligt zo’n 3.500 km van het Chileense vasteland en heeft bijna 900 moai-beelden. Het volk van Rapa Nui sneed ze tussen ongeveer 1250 en 1500 uit vulkanisch gesteente."
      }
    ]
  },
  BOL: {
    name: "Bolivia",
    questions: [
      {
        question: "Klopt het dat er in Bolivia naast Spaans ook inheemse talen worden erkend?",
        answer: "Waar",
        explanation: "De Boliviaanse grondwet van 2009 erkent 36 inheemse talen als officieel, naast het Spaans. Quechua, Aymara en Guaraní zijn de grootste."
      },
      {
        question: "Van welk dier maakte men vroeger de klankkast van het gitaartje charango?",
        answer: "Van het schild van een gordeldier",
        explanation: "De klankkast van de charango, een kleine Andesluit, werd traditioneel gemaakt van het schild van een gordeldier. Tegenwoordig is hij meestal van hout, omdat gordeldieren beschermd zijn."
      },
      {
        question: "Wat voor gevulde, hartige deegbroodjes koopt men op straat?",
        answer: "Salteñas",
        explanation: "Salteñas zijn gebakken deegtaschjes met een sappige, gekruide vulling van vlees of kip, aardappel en erwten. Mensen eten ze meestal ’s ochtends bij straatkraampjes."
      },
      {
        question: "In welke stad vindt het beroemde Carnaval met duivelsmaskers plaats?",
        answer: "Oruro",
        explanation: "De carnaval van Oruro is beroemd om de Diablada, de duiveldans met uitbundige maskers. UNESCO erkende hem in 2001."
      },
      {
        question: "Hoe heet ’s werelds allergrootste spiegelgladde zoutvlakte?",
        answer: "Salar de Uyuni",
        explanation: "De Salar de Uyuni is de grootste zoutvlakte ter wereld, zo’n 10.000 km². In het regenseizoen bedekt een dun laagje water hem en verandert hij in een gigantische spiegel."
      },
      {
        question: "Welke twee steden delen de titel van hoofdstad in Bolivia?",
        answer: "La Paz en Sucre",
        explanation: "Sucre is de constitutionele hoofdstad en de zetel van het hooggerechtshof, terwijl La Paz de zetel van de regering is. La Paz ligt op ruim 3.600 m, waarmee het de hoogstgelegen regeringszetel ter wereld is."
      }
    ]
  },
  ECU: {
    name: "Ecuador",
    questions: [
      {
        question: "Wat is de officiële taal van Ecuador?",
        answer: "Spaans",
        explanation: "Spaans is de officiële taal van Ecuador, en Kichwa en Shuar hebben een erkende status in het land."
      },
      {
        question: "Klopt het dat mensen in de bergen graag naar melancholische pasillomuziek luisteren?",
        answer: "Waar",
        explanation: "De pasillo is een langzame, weemoedige muziekstijl afgeleid van de wals en gezien als nationaal genre van Ecuador. Zanger Julio Jaramillo is de bekendste stem ervan."
      },
      {
        question: "Wat voor populaire soep is encebollado?",
        answer: "Een hartige vis- en tonijnsoep bereid met yuca en uien",
        explanation: "Encebollado is een stevige soep van tonijn, yuca en gepekelde rode ui, met limoen en koriander. Het is het nationale gerecht van Ecuador en wordt vaak als ontbijt of tegen een kater gegeten."
      },
      {
        question: "Welk eeuwenoud Inca-zonnefeest viert men in juni?",
        answer: "Inti Raymi",
        explanation: "Inti Raymi is een oud Inca-zonnefeest, gevierd rond de juni-zonnewende. Andesgemeenschappen in Ecuador vieren het nog steeds, onder meer in Cotacachi."
      },
      {
        question: "Welke beroemde eilandengroep vol unieke dieren hoort bij Ecuador?",
        answer: "De Galápagoseilanden",
        explanation: "De Galápagoseilanden liggen zo’n 1.000 km ten westen van Ecuador. Charles Darwin bezocht ze in 1835, en ze zijn beroemd om reuzenschildpadden, zeeleguanen en blauwvoetgenten."
      },
      {
        question: "Naar welke geografische, denkbeeldige lijn is het land vernoemd?",
        answer: "De Evenaar",
        explanation: "Het land is vernoemd naar de evenaar, want ecuador is het Spaanse woord daarvoor. De evenaar loopt vlak ten noorden van de hoofdstad Quito."
      }
    ]
  },
  GUY: {
    name: "Guyana",
    questions: [
      {
        question: "Welke officiële taal heeft Guyana, als enig land op het Zuid-Amerikaanse vasteland?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Guyana, het enige Engelstalige land op het Zuid-Amerikaanse vasteland. De meeste mensen spreken ook Guyanees Creools."
      },
      {
        question: "Welke muziekstijl mixt Indiase en Caraïbische ritmes?",
        answer: "Chutney-Soca",
        explanation: "Chutney-soca combineert Indiase chutneymuziek met Caribische soca. Het weerspiegelt de grote Indo-Guyanese bevolking van Guyana."
      },
      {
        question: "Wat voor traditioneel stoofgerecht is pepperpot?",
        answer: "Een inheems stoofgerecht",
        explanation: "Pepperpot is een stoofpot van vlees met cassareep (ingedikt cassavesap), kaneel en scherpe pepers, met inheemse wortels. Het wordt vooral met Kerst gegeten en blijft dagenlang goed."
      },
      {
        question: "Hoe heet het nationale feest op de dag van de Republiek?",
        answer: "Mashramani",
        explanation: "Mashramani, op 23 februari, markeert de republiekdag van Guyana (1970). De naam betekent ongeveer “viering na gedane arbeid”, met parades, kostuums en muziek."
      },
      {
        question: "Hoe heet de indrukwekkende, reusachtige waterval in de jungle?",
        answer: "De Kaieteur-waterval",
        explanation: "De Kaieteur-waterval in de Potarorivier heeft een enkele val van zo’n 226 m, bijna vijf keer zo hoog als de Niagarawatervallen. Hij ligt diep in het regenwoud."
      },
      {
        question: "Wat is de hoofdstad van Guyana?",
        answer: "Georgetown",
        explanation: "Georgetown is de hoofdstad en grootste stad van Guyana, aan de monding van de Demerararivier. Het staat bekend om zijn houten koloniale gebouwen."
      }
    ]
  },
  PRY: {
    name: "Paraguay",
    questions: [
      {
        question: "Welke inheemse taal wordt door vrijwel iedereen gesproken naast Spaans?",
        answer: "Guaraní",
        explanation: "Guaraní is naast het Spaans een officiële taal van Paraguay en wordt door bijna iedereen gesproken. Veel mensen mengen de twee tot jopara."
      },
      {
        question: "Welk instrument zonder frets wordt in Paraguay virtuoos bespeeld?",
        answer: "De Paraguayaanse harp",
        explanation: "De Paraguayaanse harp (arpa paraguaya) heeft ongeveer 36 snaren en wordt met de vingernagels bespeeld. Het is het bekendste volksinstrument van het land."
      },
      {
        question: "Wat voor bijzonder gerecht is sopa paraguaya?",
        answer: "Een gebakken hartige maïscake met kaas en uien",
        explanation: "Sopa paraguaya is ondanks de naam geen soep maar een compact maïsbrood met kaas en ui. Het is een van de nationale gerechten van Paraguay."
      },
      {
        question: "Hoe heet de ijskoude kruidenthee die iedereen op straat drinkt?",
        answer: "Tereré",
        explanation: "Tereré is koude yerba mate, gedronken uit een hoorn of beker door een metalen rietje, vaak met geneeskrachtige kruiden. Het is een sociaal ritueel in de hete Paraguayaanse zomers."
      },
      {
        question: "Hoe heet de grote droge wildernisregio in het westen van Paraguay?",
        answer: "De Gran Chaco",
        explanation: "De Gran Chaco is een uitgestrekt, droog laagland in het westen van Paraguay, dat doorloopt in Bolivia en Argentinië. Er wonen weinig mensen, maar wel mennonietenkolonies."
      },
      {
        question: "Wat is de hoofdstad van Paraguay?",
        answer: "Asunción",
        explanation: "Asunción, in 1537 gesticht aan de Paraguayrivier, is een van de oudste steden van Zuid-Amerika. Het heet de “Moeder der Steden”."
      }
    ]
  },
  SUR: {
    name: "Suriname",
    questions: [
      {
        question: "Wat is de officiële landstaal van Suriname?",
        answer: "Nederlands",
        explanation: "Nederlands is de officiële taal van Suriname, een erfenis uit de koloniale tijd. Het land is lid van de Nederlandse Taalunie, terwijl het Sranan Tongo de gewone omgangstaal is."
      },
      {
        question: "Welke vrolijke Surinaamse dansmuziek heeft koperblazers en slagwerk?",
        answer: "Kaseko",
        explanation: "Kaseko is een Surinaamse muziekstijl met Afro-Surinaamse wortels, gespeeld met koperblazers en veel slagwerk. Hij klinkt vrolijk en wordt op feesten vaak gedanst."
      },
      {
        question: "Wat voor platbrood eet men traditioneel bij kerriekip en kouseband?",
        answer: "Roti",
        explanation: "Roti is een Indiaas platbrood dat in Suriname wordt gegeten met kerrie van kip, aardappel en kousenband (kouseband). Het werd een Surinaamse favoriet via de Hindoestaanse gemeenschap."
      },
      {
        question: "Op welke datum viert men Keti Koti (afschaffing van de slavernij)?",
        answer: "1 juli",
        explanation: "Keti Koti (“verbroken ketenen”) op 1 juli herdenkt en viert de afschaffing van de slavernij in 1863. In Suriname volgde daarna een periode van verplichte arbeid tot 1873, en ook in Nederland wordt het herdacht."
      },
      {
        question: "Hoeveel procent van Suriname bestaat ongeveer uit maagdelijk tropisch regenwoud?",
        answer: "Ruim 90% van het landoppervlak",
        explanation: "Meer dan 90% van Suriname is bedekt met tropisch regenwoud, waardoor het een van de meest beboste landen ter wereld is. Het Centraal Suriname Natuurreservaat staat sinds 2000 op de UNESCO-lijst."
      },
      {
        question: "Wat is de houten hoofdstad van Suriname aan de rivier?",
        answer: "Paramaribo",
        explanation: "Paramaribo ligt aan de Surinamerivier en staat bekend om zijn houten koloniale gebouwen. De historische binnenstad staat sinds 2002 op de UNESCO-lijst, en een moskee en een synagoge staan er naast elkaar."
      }
    ]
  },
  URY: {
    name: "Uruguay",
    questions: [
      {
        question: "Wat is de officiële taal van Uruguay?",
        answer: "Spaans",
        explanation: "Spaans is de officiële taal van Uruguay. Bij de Braziliaanse grens hoor je ook portuñol, een mix van Spaans en Portugees."
      },
      {
        question: "Hoe heet de traditionele meeslepende trommelmuziek op straat?",
        answer: "Candombe",
        explanation: "Candombe is Afro-Uruguayaanse trommelmuziek, gespeeld op drie soorten trommels tijdens straatoptochten (llamadas). UNESCO erkende het in 2009."
      },
      {
        question: "Wat voor reusachtig nationaal gerecht is chivito?",
        answer: "Een rijke biefstuk-sandwich met ham, kaas, ei en mayonaise",
        explanation: "Een chivito is een enorme sandwich met dunne biefstuk, ham, kaas, ei, sla en mayonaise. Ondanks de naam (“geitje”) zit er normaal gesproken geen geit in."
      },
      {
        question: "Hoeveel dagen duurt het lange kleurrijke carnaval van Montevideo?",
        answer: "Meer dan 40 dagen",
        explanation: "Het carnaval van Montevideo duurt meer dan 40 dagen, meestal in januari en februari, en geldt als het langste ter wereld. Typische onderdelen zijn murga-koren en candombe-optochten."
      },
      {
        question: "Welk is het grootste knaagdier ter wereld dat in het wild in Uruguay leeft?",
        answer: "De capibara",
        explanation: "De capibara is het grootste knaagdier ter wereld, tot zo’n 65 kg zwaar. Hij leidt een semi-aquatisch bestaan in Zuid-Amerika, onder meer in Uruguay."
      },
      {
        question: "Wat is de hoofdstad van Uruguay?",
        answer: "Montevideo",
        explanation: "Montevideo is de hoofdstad en grootste stad van Uruguay, een haven aan de Río de la Plata. Bijna de helft van alle Uruguayanen woont er."
      }
    ]
  },
  VEN: {
    name: "Venezuela",
    questions: [
      {
        question: "Wat is de officiële taal van Venezuela?",
        answer: "Spaans",
        explanation: "Spaans is de officiële taal van Venezuela, en de grondwet erkent ook tientallen inheemse talen."
      },
      {
        question: "Welke instrumenten begeleiden de joropomuziek op de vlaktes?",
        answer: "Harp, viersnarige gitaar en maracas",
        explanation: "Joropo is de muziek van de Venezolaanse vlakten (llanos), gespeeld met de arpa llanera (harp), de cuatro (een kleine gitaar met vier snaren) en maracas. Het is ook een snelle nationale dans."
      },
      {
        question: "Wat zit er in het nationale gerecht Pabellón Criollo?",
        answer: "Rijst, zwarte bonen, geplozen rundvlees en gebakken banaan",
        explanation: "Pabellón criollo bestaat uit rijst, zwarte bonen, geplozen gestoofd rundvlees (carne mechada) en gebakken bakbanaan. De kleurrijke combinatie lijkt op een vlag, wat de naam verklaart."
      },
      {
        question: "Hoe noemen de dansers zich die in rode pakken met maskers dansen?",
        answer: "De Dansende Duivels van Yare",
        explanation: "De Diablos Danzantes van Yare zijn dansers in rode kostuums en maskers die op Sacramentsdag de strijd tussen goed en kwaad uitbeelden. UNESCO erkende de traditie in 2012."
      },
      {
        question: "Hoe heet ’s werelds hoogste vrije waterval, die in Venezuela ligt?",
        answer: "Angel Falls",
        explanation: "Angel Falls is met 979 m in totaal (807 m in één ononderbroken val) de hoogste waterval ter wereld. Hij ligt in Nationaal Park Canaima en is vernoemd naar piloot Jimmie Angel."
      },
      {
        question: "Wat is de hoofdstad van Venezuela?",
        answer: "Caracas",
        explanation: "Caracas is de hoofdstad van Venezuela, in een bergvallei op ongeveer 900 m hoogte. Het is de geboorteplaats van de bevrijder Simón Bolívar."
      }
    ]
  },
  AUS: {
    name: "Australië",
    questions: [
      {
        question: "Welk informeel Engels woord gebruikt een Australiër voor een goede vriend?",
        answer: "Mate",
        explanation: "“Mate” is Australisch voor een goede vriend en wordt gebruikt in de bekende groet “G’day mate!”. Het weerspiegelt de informele, vriendelijke Australische stijl."
      },
      {
        question: "Hoe heet het traditionele houten blaasinstrument van de Aboriginals?",
        answer: "De didgeridoo",
        explanation: "De didgeridoo is een houten blaasinstrument van de Aboriginals in Noord-Australië, meestal een uitgeholde eucalyptustak. Spelers gebruiken cirkelademhaling om de klank zonder pauze vol te houden."
      },
      {
        question: "Wat voor broodbeleg is vegemite?",
        answer: "Een donkerbruin zoutig gistextract",
        explanation: "Vegemite is een zoute, donkerbruine smeerpasta van gistextract en bestaat sinds 1923. Australiërs smeren het dun op brood of toast."
      },
      {
        question: "Hoe noemen Australiërs hun informele barbecue in het weekend?",
        answer: "Een barbie",
        explanation: "Een “barbie” is Australisch jargon voor een barbecue. Australiërs voegen graag -ie toe aan woorden, zoals arvo (middag) en brekkie (ontbijt)."
      },
      {
        question: "Hoe heet ’s werelds grootste koraalrif voor de noordoostkust?",
        answer: "Het Great Barrier Reef",
        explanation: "Het Great Barrier Reef voor de noordoostkust is het grootste koraalrifsysteem ter wereld, zo’n 2.300 km lang en zelfs vanuit de ruimte zichtbaar. UNESCO plaatste het in 1981 op de lijst."
      },
      {
        question: "Welke twee bekende dieren staan afgebeeld op het staatswapen?",
        answer: "De Kangoeroe en de Emoe",
        explanation: "Het Australische wapen toont een kangoeroe en een emoe als schildhouders. Er wordt vaak gezegd dat ze zijn gekozen omdat geen van beide makkelijk achteruit kan lopen, als symbool van vooruitgang."
      }
    ]
  },
  NZL: {
    name: "Nieuw-Zeeland",
    questions: [
      {
        question: "Welke inheemse taal is naast het Engels een officiële taal?",
        answer: "Māori",
        explanation: "Māori is sinds 1987 een officiële taal van Nieuw-Zeeland, naast Engels en de Nieuw-Zeelandse gebarentaal."
      },
      {
        question: "Hoe heet de indrukwekkende, traditionele Māori-uitdagingsdans van het nationale rugbyteam?",
        answer: "De haka",
        explanation: "De haka is een traditionele Māori-krijgsdans met stampen, gebaren en schreeuwen. De All Blacks voeren hem voor wedstrijden uit, meestal de Ka Mate of Kapa o Pango."
      },
      {
        question: "Hoe noemt men de maaltijd die in een hete, ondergrondse oven wordt gegaard?",
        answer: "Hāngī",
        explanation: "Een hāngī is een maaltijd die urenlang gaart in een kuil in de grond, met verhitte stenen en bedekt met aarde. Vlees en groenten komen er rokerig en mals uit."
      },
      {
        question: "Welke bijnaam hebben de inwoners van Nieuw-Zeeland gekregen?",
        answer: "Kiwi’s",
        explanation: "Nieuw-Zeelanders heten “Kiwi’s”, naar de nationale vogel. Het woord wordt ook gebruikt voor de kiwivrucht, die er voor de export naar is vernoemd."
      },
      {
        question: "Welke nachtelijke loopvogel met een lange snavel is het nationale symbool?",
        answer: "De kiwi",
        explanation: "De kiwi is een nachtactieve vogel zonder vliegvermogen, met een lange snavel en neusgaten aan de punt. Hij is een nationaal symbool en wordt bedreigd door ingevoerde roofdieren."
      },
      {
        question: "Welke beroemde filmtrilogie werd in het prachtige landschap opgenomen?",
        answer: "The Lord of the Rings",
        explanation: "The Lord of the Rings, en later The Hobbit, werden door regisseur Peter Jackson in Nieuw-Zeeland opgenomen. De Hobbiton-set bij Matamata is nu een toeristische attractie."
      }
    ]
  },
  FJI: {
    name: "Fiji",
    questions: [
      {
        question: "Welk woord gebruikt iedereen op Fiji om je te verwelkomen?",
        answer: "Bula!",
        explanation: "“Bula!” betekent letterlijk “leven” en is de standaardgroet in Fiji, meestal met een brede glimlach. Fijisch, Engels en Fiji-Hindi zijn de officiële talen."
      },
      {
        question: "Klopt het dat bewoners traditionele groepsdansen met waaiers of speren uitvoeren?",
        answer: "Waar",
        explanation: "De meke is een traditionele dans met zang die verhalen vertelt. Mannen dansen vaak met speren en vrouwen met waaiers."
      },
      {
        question: "Wat voor eilandgerecht is kokoda?",
        answer: "Rauwe vis gemarineerd in frisse kokosmelk en limoensap",
        explanation: "Kokoda is rauwe vis gemarineerd in limoensap en kokosroom met ui en chilipeper. Het lijkt op ceviche en is een nationaal gerecht."
      },
      {
        question: "Uit welk natuurlijk materiaal drinkt men het traditionele drankje kava?",
        answer: "Uit een halve kokosnoot",
        explanation: "Kava (yaqona) wordt gemaakt van de gestampte wortel van een peperplant en gedronken uit een halve kokosnoot (bilo). Het heeft een licht verdovend effect en hoort bij ceremonies."
      },
      {
        question: "Uit hoeveel eilanden bestaat Fiji ongeveer (3 of meer dan 300)?",
        answer: "Meer dan 300 eilanden",
        explanation: "Fiji bestaat uit zo’n 330 eilanden, waarvan ongeveer 110 bewoond zijn, plus meer dan 500 eilandjes. De meeste mensen wonen op de hoofdeilanden Viti Levu en Vanua Levu."
      },
      {
        question: "Klopt het dat het zeewater rond Fiji helderblauw is, met koraalriffen?",
        answer: "Waar",
        explanation: "De zee rond Fiji is helderblauw, met koraalriffen en lagunes. Dat maakt het een populaire bestemming voor duikers en snorkelaars."
      }
    ]
  },
  WSM: {
    name: "Samoa",
    questions: [
      {
        question: "Hoe zeg je ’dankjewel’ in het Samoaans?",
        answer: "Fa’afetai",
        explanation: "“Fa’afetai” betekent “dank je” in het Samoaans, en “fa’afetai tele lava” betekent “hartelijk dank”. Beleefdheid is een belangrijk onderdeel van de Samoaanse cultuur."
      },
      {
        question: "Hoe heet de traditionele klap- en slapdans op het eigen lichaam?",
        answer: "Pati Pati",
        explanation: "De fa’ataupati is een Samoaanse klapdans waarbij mannen op het ritme op hun eigen lichaam slaan. Hij wordt vaak pati pati genoemd en bij vieringen uitgevoerd."
      },
      {
        question: "Wat voor traditioneel gerecht is palusami?",
        answer: "Taro-bladeren gevuld met romige kokoscrème gegaard in de oven",
        explanation: "Palusami is taroblad gevuld met kokosroom (en soms ui), gegaard in een grondoven (umu). Het is een klassiek Samoaans gerecht."
      },
      {
        question: "Hoe heten de traditionele grote lichaams-tatoeages bij mannen?",
        answer: "Pe’a",
        explanation: "De pe’a is de traditionele mannentatoeage van middel tot knieën, met de hand aangebracht door een meester-tatoeëerder (tufuga). Het is een initiatie en een teken van moed en status."
      },
      {
        question: "Hoe heet het reusachtige, diepe, groene natuurlijke zwemgat dat met de zee is verbonden?",
        answer: "To Sua Ocean Trench",
        explanation: "De To Sua Ocean Trench is een diep zinkgat van zo’n 30 m, met de zee verbonden door een lavatunnel. Bezoekers dalen af via een ladder om in het groenblauwe water te zwemmen."
      },
      {
        question: "In welke grote oceaan ligt de eilandstaat Samoa?",
        answer: "De Stille Oceaan",
        explanation: "Samoa ligt in de Stille Oceaan. In 2011 sprong het land over de datumgrens en sloeg het 30 december van dat jaar over, om beter aan te sluiten bij handelspartners als Australië."
      }
    ]
  },
  KIR: {
    name: "Kiribati",
    questions: [
      {
        question: "Klopt het dat men in Kiribati Engels en Kiribatisch spreekt?",
        answer: "Waar",
        explanation: "Engels en Kiribati (Gilbertees) zijn de talen van Kiribati. Engels is officieel, terwijl Kiribati de dagelijkse taal is."
      },
      {
        question: "Klopt het dat dansers vogelachtige hoofdbewegingen maken?",
        answer: "Waar",
        explanation: "In Kiribatische dans bootsen uitvoerders vaak de bewegingen van een fregatvogel na, met snelle hoofd- en armbewegingen. De dansen vertellen verhalen en worden bij vieringen uitgevoerd."
      },
      {
        question: "Wat eet men als basisvoedsel dat met kokos wordt bereid?",
        answer: "Taro-wortel en vis",
        explanation: "Taro (reuzenmoerastaro, babai) en vis, vaak met kokos, vormen de basis van het Kiribatische dieet. Op de koraalatollen groeit weinig anders."
      },
      {
        question: "Wat is er uniek aan de geografische ligging van Kiribati?",
        answer: "Alle vier de halfronden",
        explanation: "Kiribati ligt in alle vier de halfronden, omdat het zowel de evenaar als de 180e meridiaan doorkruist. Het is het enige land dat tegelijk in het noordelijk, zuidelijk, oostelijk en westelijk halfrond ligt."
      },
      {
        question: "Hoe heet het bekende koraalatol dat naar een feestdag is vernoemd?",
        answer: "Kersteiland",
        explanation: "Kiritimati, ofwel Christmas Island, is het grootste koraalatol ter wereld qua landoppervlak. Kapitein Cook gaf het in 1777 zijn naam omdat hij het op kerstavond bereikte."
      },
      {
        question: "Klopt het dat Kiribati uit heel lage koraaleilandjes bestaat?",
        answer: "Waar",
        explanation: "Kiribati bestaat uit 33 lage koraalatollen waarvan de hoogste punten maar een paar meter boven zeeniveau liggen. Daardoor is het land erg kwetsbaar voor stijgende zeeën."
      }
    ]
  },
  MHL: {
    name: "Marshalleilanden",
    questions: [
      {
        question: "Wat zijn de twee officiële talen op de Marshalleilanden?",
        answer: "Engels en Marshallees",
        explanation: "Engels en Marshallees zijn de officiële talen van de Marshalleilanden. Marshallees is een Micronesische taal."
      },
      {
        question: "Klopt het dat ouderen oude gezangen voor de jeugd zingen?",
        answer: "Waar",
        explanation: "Ouderen op de Marshalleilanden geven legenden en geschiedenis door via zang en spreekzang. Deze mondelinge traditie is waardevol omdat er lange tijd geen geschreven bronnen waren."
      },
      {
        question: "Klopt het dat men graag verse vis eet die met kokosnoot is gekookt?",
        answer: "Waar",
        explanation: "Verse vis, vaak met kokos, hoort bij de dagelijkse keuken, naast broodvrucht en pandanus. Op de atollen is zeevoedsel de belangrijkste eiwitbron."
      },
      {
        question: "Hoe heet het grote feest ter ere van de eerste verjaardag van een kind?",
        answer: "Kemem",
        explanation: "Kemem is het grote feest voor de eerste verjaardag van een kind. Het was ooit een belangrijke mijlpaal, omdat een baby die een jaar oud werd een geslaagde start had gemaakt."
      },
      {
        question: "Voor welke grote proeven werd het Bikini-atol vroeger gebruikt?",
        answer: "Kernproeven",
        explanation: "De VS gebruikten Bikini-atol tussen 1946 en 1958 voor 23 kernproeven. De bewoners werden verhuisd, en de bikini is naar het atol vernoemd."
      },
      {
        question: "Waarvan maakten zeevaarders vroeger kaarten om de golven te lezen?",
        answer: "Van houten stokjes en schelpjes",
        explanation: "Zeevaarders maakten stick charts van stokjes en schelpen om golf- en deiningspatronen voor te stellen. Ze namen ze niet mee op reis maar leerden ze vooraf uit hun hoofd."
      }
    ]
  },
  FSM: {
    name: "Micronesia",
    questions: [
      {
        question: "Wat is de officiële taal in de eilandstaat Micronesia?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van Micronesië, maar mensen spreken ook lokale talen als Chuukees, Pohnpeaans, Yapees en Kosraeaans."
      },
      {
        question: "Klopt het dat mannen dansen uitvoeren met houten slagstokken?",
        answer: "Waar",
        explanation: "Mannen op Yap en andere eilanden dansen met houten stokken die ze in ritme tegen elkaar slaan. De dansen horen bij festivals en vertellen verhalen."
      },
      {
        question: "Wat voor grote wortelgewassen verbouwt men voor traditionele maaltijden?",
        answer: "Yam-wortels",
        explanation: "Yams (en taro) zijn belangrijke wortelgewassen op de eilanden. Yap is ook beroemd om zijn stenen geld, enorme schijven die rai heten."
      },
      {
        question: "Hoe heet de geheimzinnige oude stenen ruïnestad gebouwd op het water?",
        answer: "Nan Madol",
        explanation: "Nan Madol, op Pohnpei, is een stad van basaltzuilen op kunstmatige eilandjes in een rif. Het dateert van ongeveer 1200–1500 en heet het “Venetië van de Stille Oceaan”."
      },
      {
        question: "Klopt het dat Micronesia uit honderden kleine eilandjes bestaat?",
        answer: "Waar",
        explanation: "Micronesië bestaat uit 607 eilanden en eilandjes, verdeeld over vier staten (Yap, Chuuk, Pohnpei en Kosrae). De meeste zijn klein en laag."
      },
      {
        question: "Welke reusachtige roggen zwemmen rond de koraalriffen?",
        answer: "Mantaroggen",
        explanation: "Mantaroggen, enorme roggen met een spanwijdte van enkele meters, glijden langs de riffen, vooral rond Yap. Duikers komen er speciaal voor."
      }
    ]
  },
  NRU: {
    name: "Nauru",
    questions: [
      {
        question: "Welke twee talen spreekt men in Nauru?",
        answer: "Engels en Nauruaans",
        explanation: "Engels en Nauruaans zijn de talen van Nauru. Nauruaans is een Micronesische taal, gesproken door bijna iedereen."
      },
      {
        question: "Klopt het dat men op zondag traditionele hymnes in de kerk zingt?",
        answer: "Waar",
        explanation: "Op Nauru zingen mensen op zondag traditionele gezangen in de kerk. Het merendeel van de bevolking is christelijk."
      },
      {
        question: "Klopt het dat men vis eet die met verse kokosnoot is bereid?",
        answer: "Waar",
        explanation: "Vis met verse kokos is een basis van de Nauruaanse keuken. Kokosnoten zijn een van de weinige gewassen die er goed groeien."
      },
      {
        question: "Hoe groot is de eilandrepubliek Nauru ongeveer (21 km² of 5.000 km²)?",
        answer: "Slechts 21 km²",
        explanation: "Nauru is maar 21 km² groot en daarmee de kleinste eilandrepubliek ter wereld. Na Vaticaanstad en Monaco is het het op twee na kleinste land."
      },
      {
        question: "Welke delfstof bracht het eilandje vroeger tijdelijk grote rijkdom?",
        answer: "Fosfaat",
        explanation: "Fosfaat (uit vogelmest) bracht Nauru in de 20e eeuw tijdelijk grote rijkdom, maar de voorraden raakten grotendeels uitgeput. Daarna kreeg het land met ernstige economische problemen te maken."
      },
      {
        question: "Klopt het dat Nauru in de Stille Oceaan ligt?",
        answer: "Waar",
        explanation: "Nauru ligt in de Stille Oceaan, net ten zuiden van de evenaar en ten noordoosten van Australië. Het is een erg geïsoleerd eiland."
      }
    ]
  },
  PLW: {
    name: "Palau",
    questions: [
      {
        question: "Wat is de officiële taal op Palau?",
        answer: "Engels",
        explanation: "Engels en Palaus zijn de officiële talen van Palau. In sommige staten hebben ook Sonsorolees, Tobiaans en Japans een erkende status."
      },
      {
        question: "Klopt het dat mannen dansen uitvoeren op het dorpsplein?",
        answer: "Waar",
        explanation: "Mannen voeren dansen uit op het dorpsplein en bij de bai tijdens festivals. De dansen vertellen verhalen uit het verleden van de eilanden."
      },
      {
        question: "Klopt het dat men traditionele maaltijden eet die met kokosmelk zijn bereid?",
        answer: "Waar",
        explanation: "Kokosmelk is een basisingrediënt in de Palause keuken, naast taro en vis. Het maakt de gerechten rijk en romig."
      },
      {
        question: "Hoe heten de houten ontmoetingshuizen voor de dorpsoudsten?",
        answer: "Bai",
        explanation: "Een bai is een traditioneel houten vergaderhuis voor dorpsoudsten, versierd met beschilderde verhalenplanken. Het wordt zonder spijkers gebouwd."
      },
      {
        question: "Wat is er zo bijzonder aan het beroemde Kwallenmeer (Jellyfish Lake)?",
        answer: "Het zit vol met miljoenen ongevaarlijke kwallen die niet steken",
        explanation: "Jellyfish Lake zit vol met miljoenen gouden kwallen waarvan de angels zo zwak zijn dat ze mensen geen kwaad doen. Je kunt er tussen zwemmen."
      },
      {
        question: "Klopt het dat Palau het eerste land ter wereld was dat zijn zeewater tot haaienreservaat uitriep?",
        answer: "Waar",
        explanation: "Palau werd in 2009 het eerste land ter wereld dat zijn wateren tot haaienreservaat verklaarde. In 2020 werd bijna 80% van het zeegebied beschermd."
      }
    ]
  },
  PNG: {
    name: "Papoea-Nieuw-Guinea",
    questions: [
      {
        question: "Welke bekende creooltaal spreekt men naast het Engels?",
        answer: "Tok Pisin",
        explanation: "Tok Pisin is een op het Engels gebaseerde creooltaal en een van de drie officiële talen, naast Engels en Hiri Motu. Het dient als gemeenschappelijke taal tussen groepen."
      },
      {
        question: "Hoe heet de houten, zandlopervormige trom van de stammen?",
        answer: "De Kundu-trommel",
        explanation: "De kundu is een zandlopervormige houten trom met een vel van reptielenhuid. Hij wordt gebruikt bij ceremonies en dansen."
      },
      {
        question: "Hoe noemt men de ondergrondse stoomoven waarin stammen koken?",
        answer: "Een mumu",
        explanation: "Een mumu is een grondoven waarin hete stenen, bananenbladeren en voedsel als varken en zoete aardappel worden gestapeld. Het eten gaart langzaam in de stoom."
      },
      {
        question: "Hoe heten de grote feestelijke bijeenkomsten waar stammen samenkomen?",
        answer: "Sing-singfeesten",
        explanation: "Op sing-singfeesten komen stammen samen om te zingen, dansen en lichaamsbeschildering en veren te showen. Beroemde voorbeelden zijn de shows in Goroka en Mount Hagen."
      },
      {
        question: "Hoeveel verschillende talen worden er ongeveer in het land gesproken?",
        answer: "Meer dan 800 verschillende talen",
        explanation: "Papoea-Nieuw-Guinea heeft meer dan 800 talen en is daarmee het taalrijkste land ter wereld. Veel ervan worden door slechts enkele duizenden mensen gesproken."
      },
      {
        question: "Welke felgekleurde vogel is het nationale symbool?",
        answer: "De paradijsvogel",
        explanation: "De paradijsvogel is het nationale symbool van Papoea-Nieuw-Guinea en staat op de vlag. Het land heeft veel soorten, met spectaculair gekleurde veren."
      }
    ]
  },
  SLB: {
    name: "Salomonseilanden",
    questions: [
      {
        question: "Wat is de officiële taal van de Salomonseilanden?",
        answer: "Engels",
        explanation: "Engels is de officiële taal van de Salomonseilanden, maar bijna iedereen spreekt Pijin, een creooltaal. Er worden ook zo’n 70 lokale talen gesproken."
      },
      {
        question: "Van welk natuurlijk materiaal maken muzikanten panfluitmuziek?",
        answer: "Bamboe",
        explanation: "Panfluitmuziek op de Salomonseilanden wordt met bamboe gemaakt. Vooral het ’Are’are-volk is beroemd om zijn panfluitensembles."
      },
      {
        question: "Wat voor deeggerecht eet men dat in bananenblad is gegaard?",
        answer: "Cassavedeeg",
        explanation: "Dit gerecht van geraspte cassave (of taro) wordt vaak met kokosroom gemengd, in bladeren gewikkeld en in een grondoven gegaard. Het is zacht en vullend."
      },
      {
        question: "Met welk glimmend materiaal versieren houtsnijders hun kunstwerken?",
        answer: "Parelmoer",
        explanation: "Houtsnijders versieren hun werk met parelmoer, vaak van nautilusschelp, bijvoorbeeld op kano’s en kommen. De glanzende inleg is een kenmerk van de Salomonse kunst."
      },
      {
        question: "Hoe heet de grootste zoutwaterlagune ter wereld, die bij de eilanden ligt?",
        answer: "De Marovo-lagune",
        explanation: "Het Marovo-lagune is een van de grootste zoutwaterlagunes ter wereld, omsloten door een dubbele barrière van riffen. Het staat bekend om zijn koraal en rijke zeeleven."
      },
      {
        question: "Klopt het dat de eilandengroep in de Stille Oceaan ligt?",
        answer: "Waar",
        explanation: "De Salomonseilanden liggen in de Stille Oceaan, ten oosten van Papoea-Nieuw-Guinea. Guadalcanal werd in de Tweede Wereldoorlog beroemd door de gevechten die daar werden uitgevochten."
      }
    ]
  },
  TON: {
    name: "Tonga",
    questions: [
      {
        question: "Wat voor staatsvorm heeft Tonga?",
        answer: "Een koninkrijk",
        explanation: "Tonga is een koninkrijk, een constitutionele monarchie. Het is het enige koninkrijk in de Stille Oceaan."
      },
      {
        question: "Hoe heet de traditionele zang- en dansstijl die op de UNESCO-lijst staat?",
        answer: "Lakalaka",
        explanation: "De lakalaka is een Tongaanse traditie van gezongen toespraken gecombineerd met dans, door UNESCO erkend als immaterieel erfgoed. Grote groepen voeren hem meestal uit bij belangrijke vieringen."
      },
      {
        question: "Wat voor nationaal gerecht is lu pulu?",
        answer: "Vlees en kokoscrème ingepakt en gegaard in taro-bladeren",
        explanation: "Lu pulu is vlees (vaak corned beef) met kokosroom en ui, ingepakt in tarobladeren en gegaard in een grondoven. Het is een nationaal gerecht."
      },
      {
        question: "Wat dragen inwoners om hun middel gewikkeld bij feestelijke gelegenheden?",
        answer: "Traditioneel geweven matten",
        explanation: "De ta’ovala is een geweven mat die als teken van respect bij formele gelegenheden om het middel wordt gedragen. Hij hoort bij de traditionele kleding."
      },
      {
        question: "Klopt het dat Tonga het enige land in de Stille Oceaan is dat nooit door Europeanen is gekoloniseerd?",
        answer: "Waar",
        explanation: "Tonga is het enige land in de Stille Oceaan dat nooit door een Europese macht is gekoloniseerd. Het was van 1900 tot 1970 een Brits beschermde staat, maar behield zijn eigen monarchie."
      },
      {
        question: "Welke reusachtige walvissen komen elk jaar paren in de warme wateren van Tonga?",
        answer: "Bultrugwalvissen",
        explanation: "Bultruggen komen van juli tot oktober naar het warme water van Tonga om te paren en kalfjes te krijgen. Tonga is een van de weinige plekken waar je met ze kunt zwemmen."
      }
    ]
  },
  TUV: {
    name: "Tuvalu",
    questions: [
      {
        question: "Welke twee talen spreekt men in Tuvalu?",
        answer: "Engels en Tuvaluaans",
        explanation: "Tuvaluaans en Engels zijn de talen van Tuvalu. Tuvaluaans is een Polynesische taal."
      },
      {
        question: "Op wat voor voorwerpen drumt men tijdens de traditionele fatele-dans?",
        answer: "Op grote houten kisten of dozen",
        explanation: "Bij de fatele slaan mensen ritmes op houten kisten of dozen terwijl ze zingen en dansen. De “trom” is eigenlijk een doos."
      },
      {
        question: "Welk traditioneel gewas bereidt men met verse kokoscrème?",
        answer: "Moerastaro",
        explanation: "Pulaka (moerastaro) groeit in kuilen op de atollen en wordt gekookt met verse kokosroom. Het is een basisvoedsel in Tuvalu."
      },
      {
        question: "Aan welke bekende internetextensie verdient het land jaarlijks geld?",
        answer: "De extensie ’.tv’",
        explanation: "Tuvalu verdient geld aan de internetdomeinextensie .tv, die het aan een bedrijf verhuurt. Dat levert elk jaar miljoenen op, een flink deel van het nationale inkomen."
      },
      {
        question: "Waarom wordt Tuvalu ernstig bedreigd door klimaatverandering?",
        answer: "Omdat de koraaleilanden heel laag liggen en de zeespiegel stijgt",
        explanation: "De koraaleilanden van Tuvalu liggen maar een paar meter boven zeeniveau, dus stijgende zeeën en overstromingen bedreigen het land. Zout water beschadigt ook de grond en het drinkwater."
      },
      {
        question: "Klopt het dat Tuvalu uit smalle, lage koraaleilandjes bestaat?",
        answer: "Waar",
        explanation: "Tuvalu bestaat uit negen lage koraalatollen en eilanden, op sommige plekken maar een paar tientallen meters breed. Het is een van de kleinste en laagste landen ter wereld."
      }
    ]
  },
  VUT: {
    name: "Vanuatu",
    questions: [
      {
        question: "Welke drie talen zijn officieel in Vanuatu?",
        answer: "Bislama, Engels en Frans",
        explanation: "Bislama, Engels en Frans zijn de officiële talen van Vanuatu. Er worden ook zo’n 100 lokale talen gesproken."
      },
      {
        question: "Waarmee maken vrouwen unieke, ritmische klanken bij de ’Water Music’?",
        answer: "Door met hun handen op het zeewater te slaan",
        explanation: "Bij de “watermuziek” slaan vrouwen met hun handen op het wateroppervlak om ritmische, trommelachtige geluiden te maken. De traditie komt van de eilanden van Vanuatu."
      },
      {
        question: "Wat voor nationaal gerecht is laplap?",
        answer: "Geraspte yuca/bananenpuree gegaard met kokoscrème op hete stenen",
        explanation: "Laplap is een gerecht van geraspte wortelgroenten (yam, cassave of taro) met kokosroom, in bladeren gewikkeld en gegaard op hete stenen in een grondoven. Het is het nationale gerecht."
      },
      {
        question: "Welke extreme sport is ontstaan uit de traditionele lianensprongen van torens?",
        answer: "Bungeejumpen",
        explanation: "Bungeejumpen is afgeleid van Naghol, het “landduiken” op Pentecost Island, waarbij mannen met lianen aan hun enkels van houten torens springen. Het ritueel hoort bij de yamsoogst."
      },
      {
        question: "Welke zeer actieve vulkaan op het eiland Tanna kun je van dichtbij bekijken?",
        answer: "Mount Yasur",
        explanation: "Mount Yasur op Tanna is al eeuwenlang bijna continu actief en barst regelmatig uit. Bezoekers kunnen tot de kraterrand lopen, maar de toegang hangt af van het alarmniveau."
      },
      {
        question: "Klopt het dat Vanuatu een tropische eilandengroep is?",
        answer: "Waar",
        explanation: "Vanuatu is een tropische eilandengroep van meer dan 80 eilanden in de Stille Oceaan. Het ligt in de Ring van Vuur en wordt vaak getroffen door cyclonen en vulkaanuitbarstingen."
      }
    ]
  },
};
