/**
 * Přibližné souřadnice pro hrubý odhad vzdálenosti, stačí na desítky kilometrů. Slug státu je stejný jako v sazbách.
 * Zápis „šířka,délka“, u měst za dvojtečkou jména, podle kterých se poznají ve vyplněném místě.
 * Stát má víc bodů tam, kde by jeden vyšel zbytečně daleko: bere se vždy nejbližší, aby varování nechodila zbytečně.
 */
export const CESKO = `
50.08,14.43:Praha|Prague 49.20,16.61:Brno 49.82,18.26:Ostrava 49.74,13.37:Plzeň 50.77,15.06:Liberec 49.59,17.25:Olomouc
48.97,14.47:České Budějovice 50.21,15.83:Hradec Králové 50.66,14.03:Ústí nad Labem 50.04,15.78:Pardubice 49.22,17.67:Zlín
50.78,14.21:Děčín 50.23,12.87:Karlovy Vary 49.40,15.59:Jihlava 50.50,13.64:Most 50.41,14.90:Mladá Boleslav 50.03,15.20:Kolín
49.85,18.55:Karviná 49.78,18.43:Havířov 49.68,18.35:Frýdek-Místek 49.94,17.90:Opava 49.61,17.99:Nový Jičín 49.47,17.11:Prostějov
49.45,17.45:Přerov 49.07,17.46:Uherské Hradiště 49.34,17.99:Vsetín 49.47,17.97:Valašské Meziříčí 49.30,17.39:Kroměříž
49.28,16.99:Vyškov 48.76,16.88:Břeclav 48.85,17.13:Hodonín 48.86,16.05:Znojmo 49.36,16.64:Blansko 49.21,15.88:Třebíč
49.56,15.94:Žďár nad Sázavou 49.61,15.58:Havlíčkův Brod 49.43,15.22:Pelhřimov 49.41,14.66:Tábor 49.14,15.00:Jindřichův Hradec
49.31,14.15:Písek 49.26,13.90:Strakonice 49.02,14.00:Prachatice 48.81,14.32:Český Krumlov 49.39,13.30:Klatovy
49.44,12.93:Domažlice 49.75,13.00:Stříbro 49.80,12.64:Tachov 50.08,12.37:Cheb 50.18,12.64:Sokolov 49.96,12.70:Mariánské Lázně
50.46,13.42:Chomutov 50.64,13.82:Teplice 50.35,13.80:Louny 50.33,13.54:Žatec 50.53,14.13:Litoměřice 50.69,14.54:Česká Lípa
50.72,15.17:Jablonec nad Nisou 50.60,15.34:Semily 50.44,15.35:Jičín 50.56,15.91:Trutnov 50.42,16.16:Náchod
50.16,16.27:Rychnov nad Kněžnou 49.98,16.39:Ústí nad Orlicí 49.76,16.47:Svitavy 49.95,15.79:Chrudim 49.95,15.27:Kutná Hora
49.78,14.69:Benešov 49.69,14.01:Příbram 49.96,14.07:Beroun 50.14,14.10:Kladno 50.23,14.09:Slaný 50.35,14.47:Mělník
50.19,15.04:Nymburk 50.10,13.73:Rakovník 50.23,17.20:Jeseník 49.97,16.97:Šumperk 49.78,16.92:Mohelnice 50.09,17.69:Bruntál
50.09,17.69:Krnov 49.67,18.67:Třinec 49.74,18.63:Český Těšín
`
/** Odkud a kam se z Česka létá. */
export const LETISTE_CR = `50.10,14.26 49.15,16.69 49.70,18.11 50.01,15.74 50.20,12.91`

export const STATY = `
albanie 41.33,19.82:Tirana|Tirane
andorra 42.51,1.52
belgie 50.85,4.35:Brusel|Brussels|Bruxelles 51.22,4.40:Antverpy|Antwerpen 50.63,5.57:Lutych|Liege
bosna-a-hercegovina 43.86,18.41:Sarajevo 44.77,17.19:Banja Luka
cerna-hora 42.43,19.26:Podgorica
chorvatsko 45.81,15.98:Záhřeb|Zagreb 45.33,14.44:Rijeka 43.51,16.44:Split 42.65,18.09:Dubrovník|Dubrovnik 44.87,13.85:Pula
dansko 55.68,12.57:Kodaň|Copenhagen 56.16,10.20:Aarhus 55.40,10.39:Odense 54.77,11.87
francie 48.86,2.35:Paříž|Paris 48.57,7.75:Štrasburk|Strasbourg 45.76,4.84:Lyon 43.30,5.37:Marseille 43.70,7.27:Nice 43.60,1.44:Toulouse 44.84,-0.58:Bordeaux 47.22,-1.55:Nantes 50.63,3.06:Lille
gibraltar 36.14,-5.35
italie 41.90,12.50:Řím|Rome|Roma 45.46,9.19:Milán|Milan|Milano 45.44,12.32:Benátky|Venice|Venezia 46.50,11.35:Bolzano 45.44,10.99:Verona 45.07,7.69:Turín|Torino 44.49,11.34:Bologna 43.77,11.26:Florencie|Florence|Firenze 40.85,14.27:Neapol|Naples|Napoli 45.65,13.78:Terst|Trieste 44.41,8.93:Janov|Genova 41.12,16.87:Bari 38.12,13.36:Palermo 37.50,15.09:Catania 39.22,9.12:Cagliari
kosovo 42.66,21.17:Priština|Pristina
lichtenstejnsko 47.14,9.52:Vaduz
lucembursko 49.61,6.13
madarsko 47.50,19.04:Budapešť|Budapest 47.69,17.63:Győr 47.53,21.64:Debrecín|Debrecen 46.25,20.15:Szeged
malta 35.90,14.51:Valletta
monako 43.74,7.42
nemecko 52.52,13.40:Berlín|Berlin 51.05,13.74:Drážďany|Dresden 48.14,11.58:Mnichov|München|Munich 48.57,13.43:Pasov|Passau 49.45,11.08:Norimberk|Nürnberg|Nuremberg 49.02,12.10:Řezno|Regensburg 51.34,12.37:Lipsko|Leipzig 50.83,12.92:Saská Kamenice|Chemnitz 50.90,14.81:Žitava|Zittau 50.11,8.68:Frankfurt 48.78,9.18:Stuttgart 50.94,6.96:Kolín nad Rýnem|Köln|Cologne 51.23,6.78:Düsseldorf 53.55,9.99:Hamburk|Hamburg 52.37,9.73:Hannover 53.08,8.80:Brémy|Bremen 50.32,11.92:Hof
nizozemsko 52.37,4.90:Amsterdam|Amsterodam 51.92,4.48:Rotterdam 51.44,5.47:Eindhoven
norsko 59.91,10.75:Oslo 60.39,5.32:Bergen 63.43,10.40:Trondheim 69.65,18.96:Tromsø
polsko 52.23,21.01:Varšava|Warsaw|Warszawa 51.11,17.04:Vratislav|Wroclaw 50.26,19.02:Katovice|Katowice 50.06,19.94:Krakov|Krakow 49.75,18.63:Těšín|Cieszyn 50.44,16.24:Kudowa 50.09,18.22:Racibórz 52.41,16.93:Poznaň|Poznan 51.76,19.46:Lodž|Lodz 54.35,18.65:Gdaňsk|Gdansk 53.43,14.55:Štětín|Szczecin 50.90,15.74:Jelenia Góra
rakousko 48.21,16.37:Vídeň|Wien|Vienna 48.31,14.29:Linec|Linz 48.77,14.98:Gmünd 48.73,16.04:Retz 47.80,13.04:Salcburk|Salzburg 47.27,11.40:Innsbruck 47.07,15.44:Štýrský Hradec|Graz 46.62,14.31:Klagenfurt
san-marino 43.94,12.45
severni-makedonie 41.99,21.43:Skopje
slovensko 48.15,17.11:Bratislava 48.85,17.23:Skalica 49.22,18.74:Žilina 48.89,18.04:Trenčín 49.44,18.79:Čadca 48.31,18.09:Nitra 48.74,19.15:Banská Bystrica 49.06,20.30:Poprad 49.00,21.24:Prešov 48.72,21.26:Košice 48.38,17.59:Trnava
slovinsko 46.05,14.51:Lublaň|Ljubljana 46.55,15.65:Maribor
spicberky-a-jan-mayen 78.22,15.63
srbsko 44.79,20.45:Bělehrad|Belgrade|Beograd 45.27,19.83:Novi Sad
svedsko 59.33,18.07:Stockholm 57.71,11.97:Göteborg 55.60,13.00:Malmö
svycarsko 47.38,8.54:Curych|Zürich|Zurich 46.95,7.45:Bern 46.20,6.14:Ženeva|Geneva 47.56,7.59:Basilej|Basel 46.00,8.95:Lugano
vatikan 41.90,12.45
velka-britanie 51.51,-0.13:Londýn|London 52.49,-1.89:Birmingham 53.48,-2.24:Manchester 55.95,-3.19:Edinburgh 54.60,-5.93:Belfast
spanelsko 40.42,-3.70:Madrid 41.39,2.17:Barcelona 39.47,-0.38:Valencie|Valencia 36.72,-4.42:Málaga 37.39,-5.98:Sevilla 39.57,2.65:Mallorca|Palma 43.26,-2.93:Bilbao 28.29,-16.63:Tenerife
portugalsko 38.72,-9.14:Lisabon|Lisbon|Lisboa 41.15,-8.61:Porto 37.02,-7.93:Faro 32.65,-16.91:Madeira|Funchal 37.74,-25.67:Azory
recko 37.98,23.73:Athény|Athens 40.64,22.94:Soluň|Thessaloniki 35.34,25.13:Kréta|Heraklion 36.43,28.22:Rhodos
irsko 53.35,-6.26:Dublin 51.90,-8.47:Cork
island 64.14,-21.94:Reykjavík|Reykjavik
finsko 60.17,24.94:Helsinky|Helsinki 65.01,25.47:Oulu
estonsko 59.44,24.75:Tallinn
lotyssko 56.95,24.11:Riga
litva 54.69,25.28:Vilnius
belorusko 53.90,27.57:Minsk
ukrajina 50.45,30.52:Kyjev|Kyiv|Kiev 49.84,24.03:Lvov|Lviv 48.62,22.29:Užhorod 46.48,30.72:Oděsa|Odesa 49.99,36.23:Charkov|Kharkiv
moldavsko 47.01,28.86:Kišiněv|Chisinau
rumunsko 44.43,26.10:Bukurešť|Bucharest 46.77,23.59:Kluž|Cluj 45.75,21.21:Temešvár|Timisoara 47.05,21.92:Oradea
bulharsko 42.70,23.32:Sofie|Sofia 43.21,27.91:Varna 42.50,27.47:Burgas
turecko 41.01,28.98:Istanbul 39.93,32.86:Ankara 36.90,30.70:Antalya 38.42,27.14:Izmir
kypr 35.17,33.36:Nikósie|Nicosia 34.92,33.63:Larnaka|Larnaca
rusko 55.76,37.62:Moskva|Moscow 59.93,30.34:Petrohrad 54.71,20.51:Kaliningrad 53.20,50.15:Samara 56.84,60.61:Jekatěrinburg 54.99,73.37:Omsk 55.03,82.92:Novosibirsk 52.29,104.30:Irkutsk 62.03,129.73:Jakutsk 43.12,131.89:Vladivostok 53.01,158.65:Kamčatka
faerske-ostrovy 62.01,-6.77
alandy 60.10,19.94
guernsey 49.45,-2.54
jersey 49.19,-2.11
ostrov-man 54.15,-4.48
gronsko 64.17,-51.74 76.53,-68.70

gruzie 41.72,44.79:Tbilisi
armenie 40.18,44.51:Jerevan
azerbajdzan 40.41,49.87:Baku
kazachstan 43.24,76.95:Almaty 51.17,71.43:Astana 43.65,51.17:Aktau
uzbekistan 41.30,69.24:Taškent 39.65,66.96:Samarkand
kyrgyzstan 42.87,74.59
tadzikistan 38.56,68.77
turkmenistan 37.96,58.33
afghanistan 34.53,69.17
izrael 32.07,34.78:Tel Aviv 31.77,35.21:Jeruzalém|Jerusalem
libanon 33.89,35.50
syrie 33.51,36.29
jordansko 31.96,35.95:Ammán|Amman
irak 33.31,44.37:Bagdád 36.19,44.01:Erbíl|Erbil
iran 35.69,51.39:Teherán
kuvajt 29.38,47.99
bahrajn 26.23,50.59
katar 25.29,51.53:Dauhá|Doha
spojene-arabske-emiraty 25.20,55.27:Dubaj|Dubai 24.45,54.38:Abú Dhabí|Abu Dhabi
oman 23.59,58.41
saudska-arabie 24.71,46.68:Rijád|Riyadh 21.49,39.19:Džidda|Jeddah 26.43,50.10
jemen 15.37,44.19 12.79,45.02
egypt 30.04,31.24:Káhira|Cairo 31.20,29.92:Alexandrie 27.26,33.81:Hurghada 27.92,34.33:Šarm
libye 32.89,13.19 32.12,20.07
tunisko 36.81,10.18:Tunis
alzirsko 36.75,3.06 35.70,-0.63
maroko 33.57,-7.59:Casablanca 34.02,-6.84:Rabat 31.63,-7.99:Marrákeš|Marrakech 35.76,-5.83:Tanger

mauretanie 18.08,-15.98
senegal 14.72,-17.47
gambie 13.45,-16.58
guinea-bissau 11.86,-15.60
guinea 9.64,-13.58
sierra-leone 8.47,-13.23
liberie 6.30,-10.80
pobrezi-slonoviny 5.36,-4.01
ghana 5.60,-0.19
togo 6.17,1.23
benin 6.37,2.39
nigerie 6.52,3.38 9.08,7.40 12.00,8.52
niger 13.51,2.13
mali 12.64,-8.00
burkina-faso 12.37,-1.52
kapverdy 14.93,-23.51 16.74,-22.94
cad 12.13,15.06
kamerun 4.05,9.77 3.85,11.50
stredoafricka-republika 4.39,18.56
rovnikova-guinea 3.75,8.78
gabon 0.42,9.47
konzska-republika -4.26,15.24
konzska-demokraticka-republika -4.44,15.27 -11.66,27.48
svaty-tomas-a-princuv-ostrov 0.34,6.73
angola -8.84,13.23
namibie -22.56,17.08
botswana -24.65,25.91
jihoafricka-republika -26.20,28.05:Johannesburg -33.92,18.42:Kapské Město|Cape Town -29.86,31.02:Durban
lesotho -29.31,27.48
svazijsko -26.32,31.14
mosambik -25.97,32.57 -15.12,39.27
zimbabwe -17.83,31.05
zambie -15.39,28.32
malawi -13.96,33.79
tanzanie -6.79,39.21 -3.37,36.68
kena -1.29,36.82:Nairobi -4.04,39.67:Mombasa
uganda 0.35,32.58
rwanda -1.94,30.06
burundi -3.38,29.36
somalsko 2.05,45.32
dzibutsko 11.59,43.15
etiopie 9.03,38.74
eritrea 15.32,38.93
sudan 15.50,32.56
jizni-sudan 4.85,31.58
madagaskar -18.88,47.51
mauricius -20.16,57.50
seychely -4.62,55.45
komory -11.70,43.26
mayotte -12.78,45.23
reunion -20.88,55.45
svata-helena-ascension-a-tristan-da-cunha -15.93,-5.72 -7.94,-14.36

pakistan 33.68,73.05 24.86,67.01 31.55,74.34
indie 28.61,77.21:Dillí|Delhi 19.08,72.88:Bombaj|Mumbai 12.97,77.59:Bangalore 13.08,80.27:Čennaí|Chennai 22.57,88.36:Kalkata 15.50,73.83:Goa
nepal 27.72,85.32
bhutan 27.47,89.64
banglades 23.81,90.41
sri-lanka 6.93,79.86
maledivy 4.18,73.51
myanmar 16.87,96.20
thajsko 13.76,100.50:Bangkok 7.88,98.39:Phuket 18.79,98.98
laos 17.98,102.63
vietnam 21.03,105.85:Hanoj|Hanoi 10.82,106.63:Saigon|Ho Či Minovo 16.05,108.20:Da Nang
kambodza 11.56,104.92
malajsie 3.14,101.69:Kuala Lumpur 5.42,100.33 1.55,110.34
singapur 1.35,103.82
brunej 4.89,114.94
indonesie -6.21,106.85:Jakarta -8.65,115.22:Bali|Denpasar 3.59,98.67 -2.53,140.72
filipiny 14.60,120.98:Manila 10.32,123.89
vychodni-timor -8.56,125.57
cina 39.90,116.41:Peking|Beijing 31.23,121.47:Šanghaj|Shanghai 23.13,113.26:Kanton|Guangzhou 22.54,114.06:Šen-čen|Shenzhen 30.57,104.07 43.83,87.62
hongkong 22.32,114.17
macao 22.20,113.54
tchaj-wan 25.03,121.57
mongolsko 47.89,106.91 48.01,91.64
korejska-lidove-demokraticka-republika 39.04,125.76
korejska-republika 37.57,126.98:Soul|Seoul 35.18,129.08:Pusan|Busan
japonsko 35.68,139.69:Tokio|Tokyo 34.69,135.50:Ósaka|Osaka 43.06,141.35 33.59,130.40 26.21,127.68
britske-indickooceanske-uzemi -7.31,72.41
vanocni-ostrov -10.45,105.69
kokosove-ostrovy -12.19,96.83
hearduv-ostrov-a-mcdonaldovy-ostrovy -53.10,73.51
francouzska-jizni-a-antarkticka-uzemi -49.35,70.22
bouvetuv-ostrov -54.42,3.36

kanada 43.65,-79.38:Toronto 45.50,-73.57:Montreal 45.42,-75.70:Ottawa 49.90,-97.14:Winnipeg 50.45,-104.62:Regina 51.05,-114.07:Calgary 53.55,-113.49:Edmonton 49.28,-123.12:Vancouver 44.65,-63.57:Halifax 47.56,-52.71
spojene-staty-americke 40.71,-74.01:New York 42.36,-71.06:Boston 38.91,-77.04:Washington 25.76,-80.19:Miami 33.75,-84.39:Atlanta 41.88,-87.63:Chicago 32.78,-96.80:Dallas 29.76,-95.37:Houston 39.74,-104.99:Denver 40.76,-111.89:Salt Lake City 33.45,-112.07:Phoenix 36.17,-115.14:Las Vegas 34.05,-118.24:Los Angeles 37.77,-122.42:San Francisco 47.61,-122.33:Seattle 61.22,-149.90:Aljaška|Anchorage 21.31,-157.86:Havaj|Honolulu
saint-pierre-a-miquelon 46.78,-56.18
bermudy 32.29,-64.78
mexiko 19.43,-99.13:Mexico City 20.67,-103.35:Guadalajara 25.69,-100.32:Monterrey 21.16,-86.85:Cancún|Cancun 22.89,-109.92 31.69,-106.42 32.51,-117.04:Tijuana
guatemala 14.63,-90.51
belize 17.50,-88.20
salvador 13.69,-89.22
honduras 14.07,-87.19
nikaragua 12.11,-86.24
kostarika 9.93,-84.09
panama 8.98,-79.52
kuba 23.11,-82.37:Havana
bahamy 25.04,-77.35
jamajka 17.97,-76.79
haiti 18.59,-72.31
dominikanska-republika 18.49,-69.93 18.56,-68.37:Punta Cana
portoriko 18.47,-66.11
americke-panenske-ostrovy 18.34,-64.93
britske-panenske-ostrovy 18.43,-64.62
anguilla 18.22,-63.07
antigua-a-barbuda 17.12,-61.85
svaty-krystof-a-nevis 17.30,-62.73
montserrat 16.79,-62.19
guadeloupe 16.27,-61.53
dominika 15.30,-61.39
martinik 14.60,-61.07
svata-lucie 14.01,-60.99
svaty-vincent-a-grenadiny 13.16,-61.23
barbados 13.10,-59.62
grenada 12.06,-61.75
trinidad-a-tobago 10.66,-61.51
aruba 12.52,-70.03
curacao 12.12,-68.93
kajmanske-ostrovy 19.29,-81.37
turks-a-caicos 21.46,-71.14
svaty-martin 18.07,-63.08
svaty-martin-francouzska-cast 18.07,-63.08
svaty-martin-nizozemska-cast 18.04,-63.11
svaty-bartolomej 17.90,-62.85
karibske-nizozemsko-bonaire-svaty-eustach-a-saba 12.15,-68.27 17.49,-62.98
karibik-ostrovni-staty 18.49,-69.93 18.22,-63.07 12.52,-70.03 13.10,-59.62 17.97,-76.79 10.66,-61.51 25.04,-77.35 19.29,-81.37
francouzska-zamorska-uzemi 4.92,-52.31 16.27,-61.53 14.60,-61.07 -12.78,45.23 -20.88,55.45 -22.27,166.46 -17.54,-149.57 46.78,-56.18 -13.28,-176.17 17.90,-62.85
venezuela 10.48,-66.90
kolumbie 4.71,-74.07 10.39,-75.48
ekvador -0.18,-78.47 -2.17,-79.92 -0.74,-90.31
peru -12.05,-77.04
bolivie -16.49,-68.12 -17.81,-63.16
chile -33.45,-70.67 -53.16,-70.92
argentina -34.60,-58.38 -31.42,-64.18 -54.80,-68.30
uruguay -34.90,-56.19
paraguay -25.26,-57.58
brazilie -23.55,-46.63:São Paulo|Sao Paulo -22.91,-43.17:Rio de Janeiro -15.79,-47.88 -12.97,-38.50 -8.05,-34.88 -3.12,-60.02:Manaus -9.97,-67.81
guyana 6.80,-58.16
surinam 5.85,-55.20
francouzska-guyana 4.92,-52.31
falklandy -51.70,-57.85
jizni-georgie-a-jizni-sandwichovy-ostrovy -54.28,-36.51

australie -33.87,151.21:Sydney -37.81,144.96:Melbourne -35.28,149.13:Canberra -27.47,153.03:Brisbane -34.93,138.60:Adelaide -12.46,130.85:Darwin -31.95,115.86:Perth
australie-a-oceanie -33.87,151.21 -31.95,115.86 -12.46,130.85 -9.44,147.18 -36.85,174.76
novy-zeland -36.85,174.76:Auckland -41.29,174.78:Wellington -43.53,172.64
papua-nova-guinea -9.44,147.18
salamounovy-ostrovy -9.43,159.96
vanuatu -17.73,168.32
nova-kaledonie -22.27,166.46
fidzi -18.14,178.44
tonga -21.14,-175.20
samoa -13.83,-171.77
zapadni-samoa -13.83,-171.77
americka-samoa -14.28,-170.70
tuvalu -8.52,179.20
kiribati 1.45,173.00 1.87,-157.40
nauru -0.55,166.92
marshallovy-ostrovy 7.09,171.38
mikronesie 6.92,158.16 7.45,151.85
palau 7.50,134.62
guam 13.48,144.75
severni-mariany 15.18,145.75
spolecenstvi-severnich-marian 15.18,145.75
norfolk -29.04,167.95
cookovy-ostrovy -21.21,-159.78
niue -19.05,-169.87
tokelau -9.38,-171.22
wallis-a-futuna -13.28,-176.17
francouzska-polynesie -17.54,-149.57 -8.91,-140.10
pitcairnovy-ostrovy -25.07,-130.10
pitcairnuv-ostrov -25.07,-130.10
velikonocni-ostrov -27.11,-109.35
ostrov-wake 19.28,166.65
midwayske-ostrovy 28.21,-177.38
`
