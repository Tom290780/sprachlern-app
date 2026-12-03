// Lerninhalte: Grundwortschatz (nach Häufigkeit und Nützlichkeit geordnet), Grammatik-Tipps, Hangul.
// Format Konzepte: "Deutsch|Beispielsatz Deutsch". Zeilen mit "#" beginnen eine neue Einheit.
// Format Sprachen: "Wort|Beispielsatz|Notiz (optional)" – gleiche Reihenfolge wie die Konzepte.

const UNIT_TITLES = [
  ['Erste Schritte', 'Begrüßen, danken, bitten'],
  ['Ich und du', 'Personen und die wichtigsten Verben'],
  ['Zahlen', 'Von eins bis hundert'],
  ['Essen und Trinken', 'Bestellen im Café und Restaurant'],
  ['Wichtige Verben', 'Die Verben für fast jeden Satz'],
  ['Zeit', 'Heute, morgen, immer, nie'],
  ['Orte und Wege', 'Sich zurechtfinden'],
  ['Beschreiben', 'Die wichtigsten Adjektive'],
  ['Familie und Welt', 'Menschen, Länder, Sprachen'],
  ['Fragen und Verbinden', 'Fragewörter und kleine Wörter mit großer Wirkung']
];

const RAW_DE = `#
Hallo|Hallo, ich bin Anna.
Tschüss|Tschüss, bis morgen!
Gute Nacht|Gute Nacht, Paul!
danke|Danke für den Kaffee.
bitte|Einen Tee, bitte.
ja|Ja, das stimmt.
nein|Nein, danke.
Entschuldigung|Entschuldigung, wo ist der Bahnhof?
Wie geht's?|Hallo, wie geht's?
gut|Mir geht es gut.
#
ich|Ich spreche Deutsch.
du|Du bist mein Freund.
er|Er ist müde.
sie (eine Frau)|Sie ist Ärztin.
wir|Wir lernen zusammen.
sein|Ich bin Student.
haben|Ich habe einen Hund.
heißen / Name|Ich heiße Anna.
Mann|Der Mann ist groß.
Frau|Die Frau liest ein Buch.
Kind|Das Kind spielt.
Freund|Er ist mein Freund.
#
eins|Ich habe ein Auto.
zwei|Zwei Kaffee, bitte.
drei|Ich habe drei Kinder.
vier|Es ist vier Uhr.
fünf|Bitte warte fünf Minuten.
sechs|Das Kind ist sechs Jahre alt.
sieben|Die Woche hat sieben Tage.
acht|Ich arbeite acht Stunden.
neun|Der Zug kommt um neun.
zehn|Das kostet zehn Euro.
hundert|Hundert Leute sind hier.
#
Wasser|Ein Glas Wasser, bitte.
Kaffee|Ich trinke Kaffee.
Brot|Das Brot ist frisch.
essen|Wir essen um sieben.
trinken|Was möchtest du trinken?
Tee|Der Tee ist heiß.
Milch|Kaffee mit Milch, bitte.
Apfel|Der Apfel ist rot.
Fleisch|Ich esse kein Fleisch.
Restaurant|Das Restaurant ist voll.
lecker|Das ist sehr lecker!
Rechnung|Die Rechnung, bitte.
#
machen|Was machst du?
gehen|Ich gehe zum Bahnhof.
kommen|Woher kommst du?
sehen|Ich sehe das Meer.
wollen|Ich will schlafen.
können|Kannst du mir helfen?
sprechen|Bitte sprich langsam.
verstehen|Ich verstehe nicht.
wissen|Ich weiß das.
geben|Gib mir das Buch.
nehmen|Ich nehme den Bus.
lernen|Ich lerne jeden Tag.
mögen|Ich mag Musik.
brauchen|Ich brauche Hilfe.
wohnen|Ich wohne in Berlin.
#
heute|Heute ist Montag.
morgen|Bis morgen!
gestern|Gestern war ich müde.
jetzt|Ich habe jetzt Zeit.
Tag|Einen schönen Tag!
Woche|Nächste Woche habe ich Urlaub.
Jahr|Ich lerne seit einem Jahr.
Zeit|Ich habe keine Zeit.
Stunde|Eine Stunde ist genug.
immer|Er ist immer pünktlich.
oft|Ich koche oft.
nie|Ich rauche nie.
#
Haus|Das Haus ist alt.
Stadt|Die Stadt ist schön.
Straße|Die Straße ist lang.
Bahnhof|Der Bahnhof ist dort.
hier|Ich wohne hier.
dort|Dort ist ein Café.
links|Gehen Sie nach links.
rechts|Das Hotel ist rechts.
wo|Wo ist die Toilette?
Hotel|Ich suche ein Hotel.
Arbeit|Ich gehe zur Arbeit.
Schule|Die Kinder sind in der Schule.
#
groß|Das Zimmer ist groß.
klein|Der Hund ist klein.
neu|Mein Handy ist neu.
alt|Mein Auto ist alt.
schlecht|Das Wetter ist schlecht.
schön|Das Foto ist schön.
viel|Ich habe viel Arbeit.
wenig|Ich habe wenig Geld.
teuer|Das ist zu teuer.
billig|Das Essen hier ist billig.
heiß|Heute ist es heiß.
kalt|Im Winter ist es kalt.
müde|Ich bin sehr müde.
#
Mutter|Meine Mutter kocht gern.
Vater|Mein Vater arbeitet viel.
Bruder|Ich habe einen jüngeren Bruder.
Schwester|Meine Schwester studiert.
Familie|Meine Familie ist groß.
Leute|Die Leute sind nett.
Land|Deutschland ist ein schönes Land.
Sprache|Ich lerne eine neue Sprache.
#
was|Was ist das?
wer|Wer ist das?
wann|Wann kommst du?
warum|Warum bist du traurig?
wie|Wie komme ich zum Bahnhof?
und|Brot und Butter
aber|Es ist klein, aber schön.
oder|Tee oder Kaffee?
mit|Ich komme mit dir.
nicht|Das ist nicht gut.
sehr|Das ist sehr gut.
auch|Ich auch!`;

const RAW = {};

RAW.en = `hello|Hello, I am Anna.
bye|Bye, see you tomorrow!
good night|Good night, Paul!
thank you / thanks|Thank you for the coffee.
please|A tea, please.
yes|Yes, that's right.
no|No, thank you.
excuse me / sorry|Excuse me, where is the station?
how are you?|Hi, how are you?
good / well|I am well.|Bei Befinden sagt man „well“, sonst „good“.
I|I speak German.|„I“ wird immer großgeschrieben.
you|You are my friend.|„you“ = du, ihr und Sie.
he|He is tired.
she|She is a doctor.
we|We learn together.
to be|I am a student.|I am, you are, he/she is, we are
to have|I have a dog.|I have, he/she has
to be called / name|My name is Anna.|Wörtlich: Mein Name ist …
man|The man is tall.
woman|The woman is reading a book.
child|The child is playing.|Mehrzahl: children
friend|He is my friend.
one|I have one car.
two|Two coffees, please.
three|I have three children.
four|It is four o'clock.
five|Please wait five minutes.
six|The child is six years old.
seven|A week has seven days.
eight|I work eight hours.
nine|The train comes at nine.
ten|That costs ten euros.
hundred|A hundred people are here.
water|A glass of water, please.
coffee|I drink coffee.
bread|The bread is fresh.
to eat|We eat at seven.
to drink|What would you like to drink?
tea|The tea is hot.
milk|Coffee with milk, please.
apple|The apple is red.
meat|I don't eat meat.
restaurant|The restaurant is full.
delicious|This is really delicious!
bill|The bill, please.|Amerikanisch: check
to do / to make|What are you doing?|do = tun, make = herstellen
to go|I am going to the station.
to come|Where do you come from?
to see|I see the sea.
to want|I want to sleep.
can|Can you help me?
to speak|Please speak slowly.
to understand|I don't understand.
to know|I know that.
to give|Give me the book.
to take|I take the bus.
to learn|I learn every day.
to like|I like music.
to need|I need help.
to live|I live in Berlin.
today|Today is Monday.
tomorrow|See you tomorrow!
yesterday|Yesterday I was tired.
now|I have time now.
day|Have a nice day!
week|Next week I'm on holiday.
year|I have been learning for a year.
time|I have no time.
hour|One hour is enough.
always|He is always on time.
often|I often cook.
never|I never smoke.
house|The house is old.
city / town|The city is beautiful.
street|The street is long.
station|The station is over there.
here|I live here.
there|There is a café over there.
left|Turn left.
right|The hotel is on the right.
where|Where is the toilet?
hotel|I am looking for a hotel.
work|I am going to work.
school|The children are at school.
big|The room is big.
small|The dog is small.
new|My phone is new.
old|My car is old.
bad|The weather is bad.
beautiful|The photo is beautiful.
a lot / much|I have a lot of work.
little|I have little money.
expensive|That is too expensive.
cheap|The food here is cheap.
hot|It is hot today.
cold|It is cold in winter.
tired|I am very tired.
mother|My mother likes to cook.
father|My father works a lot.
brother|I have a younger brother.
sister|My sister is at university.
family|My family is big.
people|The people are nice.
country|Germany is a beautiful country.
language|I am learning a new language.
what|What is that?
who|Who is that?
when|When are you coming?
why|Why are you sad?
how|How do I get to the station?
and|bread and butter
but|It is small but beautiful.
or|Tea or coffee?
with|I am coming with you.
not|That is not good.|Verneinung meist mit do: I don't …
very|That is very good.
also / too|Me too!`;

RAW.fr = `bonjour|Bonjour, je suis Anna.|Für „Hallo“ unter Freunden: salut
au revoir|Au revoir, à demain !
bonne nuit|Bonne nuit, Paul !
merci|Merci pour le café.
s'il vous plaît|Un thé, s'il vous plaît.|Zu Freunden: s'il te plaît
oui|Oui, c'est ça.
non|Non, merci.
excusez-moi|Excusez-moi, où est la gare ?
ça va ?|Salut, ça va ?
bien|Je vais bien.
je|Je parle allemand.|Vor Vokal: j' (j'ai, j'aime)
tu|Tu es mon ami.
il|Il est fatigué.
elle|Elle est médecin.
nous|Nous apprenons ensemble.
être|Je suis étudiant.|je suis, tu es, il est, nous sommes
avoir|J'ai un chien.|j'ai, tu as, il a, nous avons
s'appeler|Je m'appelle Anna.
l'homme|L'homme est grand.|männlich: un homme
la femme|La femme lit un livre.
l'enfant|L'enfant joue.
l'ami|C'est mon ami.|weiblich: l'amie
un / une|J'ai une voiture.
deux|Deux cafés, s'il vous plaît.
trois|J'ai trois enfants.
quatre|Il est quatre heures.
cinq|Attends cinq minutes, s'il te plaît.
six|L'enfant a six ans.|Alter mit avoir: Ich „habe“ sechs Jahre.
sept|Une semaine a sept jours.
huit|Je travaille huit heures.
neuf|Le train arrive à neuf heures.
dix|Ça coûte dix euros.
cent|Cent personnes sont ici.
l'eau|Un verre d'eau, s'il vous plaît.|weiblich: une eau
le café|Je bois du café.
le pain|Le pain est frais.
manger|Nous mangeons à sept heures.
boire|Qu'est-ce que tu veux boire ?
le thé|Le thé est chaud.
le lait|Un café au lait, s'il vous plaît.
la pomme|La pomme est rouge.
la viande|Je ne mange pas de viande.
le restaurant|Le restaurant est plein.
délicieux|C'est vraiment délicieux !
l'addition|L'addition, s'il vous plaît.
faire|Qu'est-ce que tu fais ?
aller|Je vais à la gare.|je vais, tu vas, il va, nous allons
venir|Tu viens d'où ?
voir|Je vois la mer.
vouloir|Je veux dormir.
pouvoir|Tu peux m'aider ?
parler|Parle lentement, s'il te plaît.
comprendre|Je ne comprends pas.
savoir|Je sais ça.
donner|Donne-moi le livre.
prendre|Je prends le bus.
apprendre|J'apprends tous les jours.
aimer|J'aime la musique.
avoir besoin de|J'ai besoin d'aide.
habiter|J'habite à Berlin.
aujourd'hui|Aujourd'hui, c'est lundi.
demain|À demain !
hier|Hier, j'étais fatigué.
maintenant|J'ai le temps maintenant.
le jour / la journée|Bonne journée !
la semaine|La semaine prochaine, je suis en vacances.
l'an / l'année|J'apprends depuis un an.
le temps|Je n'ai pas le temps.|le temps = auch „das Wetter“
l'heure|Une heure, c'est assez.
toujours|Il est toujours à l'heure.
souvent|Je cuisine souvent.
jamais|Je ne fume jamais.
la maison|La maison est vieille.
la ville|La ville est belle.
la rue|La rue est longue.
la gare|La gare est là-bas.
ici|J'habite ici.
là-bas|Il y a un café là-bas.
à gauche|Tournez à gauche.
à droite|L'hôtel est à droite.
où|Où sont les toilettes ?
l'hôtel|Je cherche un hôtel.
le travail|Je vais au travail.
l'école|Les enfants sont à l'école.
grand|La chambre est grande.|weiblich: grande
petit|Le chien est petit.|weiblich: petite
nouveau / neuf|Mon téléphone est neuf.
vieux|Ma voiture est vieille.|weiblich: vieille
mauvais|Il fait mauvais.
beau / belle|La photo est belle.
beaucoup|J'ai beaucoup de travail.
peu|J'ai peu d'argent.
cher|C'est trop cher.
pas cher|La nourriture ici n'est pas chère.
chaud|Il fait chaud aujourd'hui.
froid|Il fait froid en hiver.
fatigué|Je suis très fatigué.
la mère|Ma mère aime cuisiner.
le père|Mon père travaille beaucoup.
le frère|J'ai un petit frère.
la sœur|Ma sœur fait des études.
la famille|Ma famille est grande.
les gens|Les gens sont gentils.
le pays|L'Allemagne est un beau pays.
la langue|J'apprends une nouvelle langue.
quoi / que|Qu'est-ce que c'est ?
qui|Qui est-ce ?
quand|Quand est-ce que tu viens ?
pourquoi|Pourquoi tu es triste ?
comment|Comment je vais à la gare ?
et|du pain et du beurre
mais|C'est petit, mais beau.
ou|Thé ou café ?
avec|Je viens avec toi.
ne … pas|Ce n'est pas bon.|Das Verb steht zwischen ne und pas.
très|C'est très bon.
aussi|Moi aussi !`;

RAW.nl = `hallo|Hallo, ik ben Anna.
doei|Doei, tot morgen!|Höflicher: tot ziens
welterusten|Welterusten, Paul!
dank je|Dank je voor de koffie.|Höflich: dank u
alsjeblieft|Een thee, alsjeblieft.|Höflich: alstublieft
ja|Ja, dat klopt.
nee|Nee, dank je.
sorry|Sorry, waar is het station?|Höflich: pardon
hoe gaat het?|Hoi, hoe gaat het?
goed|Het gaat goed.
ik|Ik spreek Duits.
jij|Jij bent mijn vriend.|Unbetont: je
hij|Hij is moe.
zij|Zij is arts.|Unbetont: ze
wij|Wij leren samen.|Unbetont: we
zijn|Ik ben student.|ik ben, jij bent, hij is, wij zijn
hebben|Ik heb een hond.|ik heb, jij hebt, hij heeft, wij hebben
heten|Ik heet Anna.
de man|De man is lang.|lang = groß gewachsen
de vrouw|De vrouw leest een boek.
het kind|Het kind speelt.
de vriend|Hij is mijn vriend.
een|Ik heb één auto.|Als Zahl mit Akzenten: één
twee|Twee koffie, alsjeblieft.
drie|Ik heb drie kinderen.
vier|Het is vier uur.
vijf|Wacht vijf minuten, alsjeblieft.
zes|Het kind is zes jaar oud.
zeven|Een week heeft zeven dagen.
acht|Ik werk acht uur.
negen|De trein komt om negen uur.
tien|Dat kost tien euro.
honderd|Honderd mensen zijn hier.
het water|Een glas water, alsjeblieft.
de koffie|Ik drink koffie.
het brood|Het brood is vers.
eten|Wij eten om zeven uur.
drinken|Wat wil je drinken?
de thee|De thee is heet.
de melk|Koffie met melk, alsjeblieft.
de appel|De appel is rood.
het vlees|Ik eet geen vlees.
het restaurant|Het restaurant is vol.
lekker|Dat is heel lekker!
de rekening|De rekening, alsjeblieft.
doen / maken|Wat doe je?
gaan|Ik ga naar het station.
komen|Waar kom je vandaan?
zien|Ik zie de zee.
willen|Ik wil slapen.
kunnen|Kun je me helpen?
spreken|Spreek langzaam, alsjeblieft.
begrijpen|Ik begrijp het niet.
weten|Dat weet ik.
geven|Geef me het boek.
nemen|Ik neem de bus.
leren|Ik leer elke dag.
houden van|Ik houd van muziek.|Auch: Ik vind muziek leuk.
nodig hebben|Ik heb hulp nodig.
wonen|Ik woon in Berlijn.
vandaag|Vandaag is het maandag.
morgen|Tot morgen!
gisteren|Gisteren was ik moe.
nu|Ik heb nu tijd.
de dag|Fijne dag!
de week|Volgende week heb ik vakantie.
het jaar|Ik leer al een jaar.
de tijd|Ik heb geen tijd.
het uur|Een uur is genoeg.
altijd|Hij is altijd op tijd.
vaak|Ik kook vaak.
nooit|Ik rook nooit.
het huis|Het huis is oud.
de stad|De stad is mooi.
de straat|De straat is lang.
het station|Het station is daar.
hier|Ik woon hier.
daar|Daar is een café.
links|Ga naar links.
rechts|Het hotel is rechts.
waar|Waar is het toilet?
het hotel|Ik zoek een hotel.
het werk|Ik ga naar mijn werk.
de school|De kinderen zijn op school.
groot|De kamer is groot.
klein|De hond is klein.
nieuw|Mijn telefoon is nieuw.
oud|Mijn auto is oud.
slecht|Het weer is slecht.
mooi|De foto is mooi.
veel|Ik heb veel werk.
weinig|Ik heb weinig geld.
duur|Dat is te duur.
goedkoop|Het eten hier is goedkoop.
heet / warm|Het is heet vandaag.
koud|In de winter is het koud.
moe|Ik ben erg moe.
de moeder|Mijn moeder kookt graag.
de vader|Mijn vader werkt veel.
de broer|Ik heb een jongere broer.
de zus|Mijn zus studeert.
de familie|Mijn familie is groot.|Kernfamilie: het gezin
de mensen|De mensen zijn aardig.
het land|Duitsland is een mooi land.
de taal|Ik leer een nieuwe taal.
wat|Wat is dat?
wie|Wie is dat?
wanneer|Wanneer kom je?
waarom|Waarom ben je verdrietig?
hoe|Hoe kom ik bij het station?
en|brood en boter
maar|Het is klein, maar mooi.
of|Thee of koffie?
met|Ik kom met jou mee.
niet|Dat is niet goed.
heel / erg|Dat is heel goed.
ook|Ik ook!`;

RAW.ko = `안녕하세요|안녕하세요, 저는 안나예요.|Unter Freunden: 안녕
안녕히 가세요|안녕히 가세요, 내일 봐요!|Zu jemandem, der geht. Wer selbst geht: 안녕히 계세요
잘 자요|잘 자요, 폴!
감사합니다|커피 감사합니다.|Etwas lockerer: 고마워요
주세요|차 한 잔 주세요.|Wörtlich: Bitte geben Sie mir …
네|네, 맞아요.
아니요|아니요, 괜찮아요.
실례합니다|실례합니다, 역이 어디예요?
잘 지내요?|안녕하세요, 잘 지내요?
잘|저는 잘 지내요.|잘 = gut (Adverb)
저 / 나|저는 독일어를 해요.|저 = höflich, 나 = unter Freunden
너|너는 내 친구야.|Nur unter engen Freunden
그|그는 피곤해요.|Im Alltag nennt man meist den Namen.
그녀|그녀는 의사예요.
우리|우리는 같이 공부해요.
이다|저는 학생이에요.|-이에요 nach Konsonant, -예요 nach Vokal
있다|저는 개가 있어요.|있다 = haben / es gibt / sich befinden
이름|제 이름은 안나예요.|Name
남자|그 남자는 키가 커요.
여자|여자가 책을 읽어요.
아이|아이가 놀아요.
친구|그는 제 친구예요.
하나 / 일|차가 하나 있어요.|하나 = koreanische Zahl, 일 = sino-koreanische Zahl
둘 / 이|커피 두 잔 주세요.|Vor Zählwörtern: 두
셋 / 삼|아이가 세 명 있어요.|Vor Zählwörtern: 세
넷 / 사|네 시예요.|Vor Zählwörtern: 네
다섯 / 오|오 분 기다려 주세요.|Minuten zählt man sino-koreanisch: 오 분
여섯 / 육|아이는 여섯 살이에요.
일곱 / 칠|일주일은 칠 일이에요.
여덟 / 팔|저는 여덟 시간 일해요.
아홉 / 구|기차가 아홉 시에 와요.
열 / 십|십 유로예요.
백|사람이 백 명 있어요.
물|물 한 잔 주세요.
커피|저는 커피를 마셔요.
빵|빵이 신선해요.
먹다|우리는 일곱 시에 먹어요.
마시다|뭐 마시고 싶어요?
차|차가 뜨거워요.|차 heißt auch „Auto“.
우유|우유 넣은 커피 주세요.
사과|사과가 빨개요.
고기|저는 고기를 안 먹어요.
식당|식당이 꽉 찼어요.
맛있다|정말 맛있어요!
계산서|계산서 주세요.
하다|뭐 해요?
가다|저는 역에 가요.
오다|어디에서 왔어요?
보다|저는 바다를 봐요.
원하다|자고 싶어요.|„Ich will …“ sagt man meist mit -고 싶다.
할 수 있다|도와줄 수 있어요?
말하다|천천히 말해 주세요.
이해하다|이해가 안 돼요.
알다|그거 알아요.
주다|그 책 주세요.
타다|저는 버스를 타요.|Für Verkehrsmittel: einsteigen, fahren
배우다|저는 매일 배워요.
좋아하다|저는 음악을 좋아해요.
필요하다|도움이 필요해요.
살다|저는 베를린에 살아요.
오늘|오늘은 월요일이에요.
내일|내일 봐요!
어제|어제 피곤했어요.
지금|지금 시간 있어요.
하루 / 날|좋은 하루 보내세요!
주 / 일주일|다음 주에 휴가예요.
년 / 해|일 년 동안 배웠어요.
시간|시간이 없어요.
시간 (Stunde)|한 시간이면 충분해요.|시간 = Zeit und Stunde
항상|그는 항상 시간을 잘 지켜요.
자주|저는 자주 요리해요.
절대|저는 절대 담배를 안 피워요.
집|그 집은 오래됐어요.
도시|도시가 아름다워요.
길|길이 길어요.|길 = Weg/Straße, 길다 = lang
역|역은 저기 있어요.
여기|저는 여기 살아요.
저기 / 거기|저기 카페가 있어요.
왼쪽|왼쪽으로 가세요.
오른쪽|호텔은 오른쪽에 있어요.
어디|화장실이 어디예요?
호텔|호텔을 찾고 있어요.
직장 / 일|직장에 가요.
학교|아이들은 학교에 있어요.
크다|방이 커요.
작다|개가 작아요.
새|제 핸드폰은 새 거예요.
오래되다|제 차는 오래됐어요.|Bei Menschen: 늙다
나쁘다|날씨가 나빠요.
예쁘다|사진이 예뻐요.|Auch: 아름답다
많다|일이 많아요.
적다 / 조금|돈이 조금밖에 없어요.
비싸다|너무 비싸요.
싸다|여기 음식은 싸요.
덥다|오늘은 더워요.|Wetter: 덥다. Dinge: 뜨겁다
춥다|겨울에는 추워요.
피곤하다|너무 피곤해요.
어머니 / 엄마|어머니는 요리를 좋아하세요.
아버지 / 아빠|아버지는 일을 많이 하세요.
남동생|남동생이 있어요.|Jüngerer Bruder. Älterer: 형 (für Männer), 오빠 (für Frauen)
여동생|여동생은 대학생이에요.|Jüngere Schwester. Ältere: 누나 (für Männer), 언니 (für Frauen)
가족|가족이 많아요.
사람들|사람들이 친절해요.
나라|독일은 아름다운 나라예요.
언어|새로운 언어를 배우고 있어요.
뭐 / 무엇|이게 뭐예요?
누구|저 사람은 누구예요?
언제|언제 와요?
왜|왜 슬퍼요?
어떻게|역에 어떻게 가요?
그리고 / 하고|빵하고 버터|Zwischen Nomen: -하고 / -와 / -과
하지만|작지만 예뻐요.|Am Verb: -지만
아니면|차 아니면 커피?
같이|너랑 같이 갈게.
안|그건 안 좋아요.|안 steht direkt vor dem Verb.
아주 / 정말|아주 좋아요.
도|저도요!|-도 wird an das Wort gehängt.`;

const GRAMMAR = {
  en: [
    `Englisch kennt kein Du und Sie: „you“ passt immer. Höflichkeit zeigt man mit „please“, „thank you“ und „could you …?“.`,
    `Das wichtigste Verb ist „to be“: I am, you are, he/she/it is, we/they are. In der 3. Person Singular bekommen Verben ein -s: he works, she has.`,
    `Ab 13 enden die Zahlen auf -teen (thirteen), die Zehner auf -ty (twenty, thirty). Uhrzeiten: „It is four o'clock.“`,
    `Es gibt nur einen Artikel: „the“. Unbestimmt heißt er „a“, vor Vokal-Laut „an“ (an apple). Nomen haben kein grammatisches Geschlecht.`,
    `Verneinung und Fragen bildet man mit „do“: I don't understand. Do you speak German? Was gerade passiert, steht in der -ing-Form: I am learning.`,
    `Die einfache Vergangenheit endet oft auf -ed (I worked). Häufige Ausnahmen: was/were, had, went, came, saw.`,
    `Ortsangaben: „in“ für Städte und Länder (in Berlin), „at“ für Punkte (at the station), „on“ für Flächen und Straßenseiten (on the right).`,
    `Adjektive stehen vor dem Nomen und werden nie gebeugt: a big house, big houses. Steigerung: bigger, the biggest.`,
    `Besitz: my, your, his, her, our, their. Mit Apostroph: Anna's brother = Annas Bruder.`,
    `Fragewörter beginnen meist mit wh-: what, who, when, why, where. Ausnahme: how. Die Wortstellung ist fast immer Subjekt, Verb, Objekt.`
  ],
  fr: [
    `Es gibt Du und Sie: „tu“ unter Freunden, „vous“ höflich oder für mehrere Personen. „Bonjour“ sagt man den ganzen Tag, abends „bonsoir“.`,
    `Die zwei wichtigsten Verben sind être (sein) und avoir (haben). Vor Vokal wird je zu j': j'ai. Das Alter gibt man mit avoir an: j'ai 30 ans.`,
    `Zahlen ab 70 rechnen: 70 = soixante-dix (60+10), 80 = quatre-vingts (4×20), 90 = quatre-vingt-dix.`,
    `Nomen sind männlich (le, un) oder weiblich (la, une), Mehrzahl immer „les“. Bei unbestimmten Mengen steht der Teilungsartikel: du pain, de l'eau.`,
    `Regelmäßige Verben auf -er: je parle, tu parles, il parle, nous parlons, vous parlez, ils parlent. Die Formen je/tu/il/ils klingen gleich.`,
    `Die Vergangenheit bildet man meist mit avoir + Partizip: j'ai mangé. Bewegungsverben nehmen être: je suis allé.`,
    `Präpositionen: à Paris, en France (weibliche Länder), au Canada (männliche). à + le wird zu au: je vais au travail.`,
    `Adjektive stehen meist nach dem Nomen (une voiture rouge). Kurze häufige wie beau, petit, grand stehen davor. Sie richten sich nach dem Geschlecht: petit, petite.`,
    `Besitz richtet sich nach dem Nomen, nicht nach dem Besitzer: mon frère, ma sœur, mes parents.`,
    `Fragen kann man nur über die Satzmelodie stellen („Tu viens ?“) oder mit „est-ce que“: Est-ce que tu viens ? Verneinung: ne … pas, also je ne sais pas.`
  ],
  nl: [
    `Niederländisch ist mit Deutsch eng verwandt, viele Wörter erkennst du sofort. Höflich spricht man mit „u“, locker mit „jij/je“.`,
    `zijn (sein): ik ben, jij bent, hij is, wij zijn. Bei Fragen fällt das -t weg: jij bent, aber „ben jij …?“`,
    `Zahlen funktionieren wie im Deutschen: eenentwintig = einundzwanzig. Aussprache: „g“ ist ein rauer Kehllaut, ähnlich dem „ch“ in „Bach“.`,
    `Es gibt nur zwei Artikel: „de“ (männlich und weiblich) und „het“ (sächlich). Die Mehrzahl hat immer „de“. Lerne jedes Nomen mit seinem Artikel!`,
    `Gegenwart: Bei „ik“ steht nur der Stamm (ik werk), bei jij/hij kommt ein -t dazu (jij werkt). Die Mehrzahl endet auf -en (wij werken).`,
    `Die Vergangenheit bildet man meist mit hebben + Partizip: ik heb gewerkt. Mit Bewegung oft zijn: ik ben gegaan.`,
    `Die Satzstellung ist wie im Deutschen: Das Verb steht an zweiter Stelle, im Nebensatz am Ende (… omdat ik moe ben).`,
    `Adjektive vor dem Nomen bekommen meist ein -e: een mooie stad. Ausnahme: „een“ + het-Wort im Singular, also een mooi huis.`,
    `Besitz: mijn, jouw (je), zijn, haar, ons/onze, hun. Verwandtschaft: de broer = Bruder, de zus = Schwester.`,
    `Verneinung: „niet“ für Verben und Adjektive, „geen“ für Nomen (= kein): ik heb geen tijd. Fragewörter: wat, wie, waar, wanneer, waarom, hoe.`
  ],
  ko: [
    `Starte mit dem Hangul-Kurs unter „Lektionen“! Hangul ist eine Lautschrift mit nur 24 Grundzeichen und lässt sich in wenigen Stunden lernen. Höflichkeitsstufen sind wichtig: Endungen auf -요 sind höflich und alltagstauglich.`,
    `Das Verb steht immer am Satzende (Subjekt, Objekt, Verb). Partikel markieren die Rolle im Satz: 은/는 das Thema, 이/가 das Subjekt, 을/를 das Objekt.`,
    `Koreanisch hat zwei Zahlensysteme: koreanisch (하나, 둘, 셋 …) für Stückzahl, Alter und Stunden, sino-koreanisch (일, 이, 삼 …) für Minuten, Geld, Datum und Telefonnummern.`,
    `Bestellen ist leicht: Sache + Menge + 주세요, also 물 한 잔 주세요 (Wasser, ein Glas, bitte). Zählwörter: 잔 für Gläser, 개 für Dinge, 명 für Personen.`,
    `Höfliche Gegenwart: Stamm + 아요/어요. Hat die letzte Silbe ㅏ oder ㅗ, folgt 아요 (가다 → 가요), sonst 어요 (먹다 → 먹어요). Aus 하다 wird 해요.`,
    `Vergangenheit: 았어요/었어요 (가다 → 갔어요, 먹다 → 먹었어요), aus 하다 wird 했어요. Zeitangaben stehen meist am Satzanfang.`,
    `Orte: -에 = „in/nach“ (학교에 가요), -에서 = „an einem Ort etwas tun“ (집에서 먹어요). Wo ist …? = … 어디예요?`,
    `Adjektive sind im Koreanischen Verben: 크다 (groß sein) → 방이 커요 (das Zimmer ist groß). Vor einem Nomen: 큰 방 (ein großes Zimmer).`,
    `Familienwörter hängen vom eigenen Geschlecht ab: Ein Mann sagt 형 zum älteren Bruder, eine Frau 오빠. Statt „mein“ sagt man oft 우리 (unser): 우리 엄마.`,
    `Verneinung: 안 vor das Verb (안 먹어요) oder 못 für „kann nicht“ (못 가요). Fragen erkennt man an der steigenden Stimme, die Endung bleibt gleich: 가요? / 가요.`
  ]
};

// Hangul-Kurs: [Zeichen, Umschrift, Beispielsilbe, Hinweis]
const HANGUL = [
  { title: 'Grundvokale', items: [
    ['ㅏ','a','아','wie „a“ in „Mann“'],['ㅓ','eo','어','offenes „o“ wie in „Sonne“'],['ㅗ','o','오','geschlossenes „o“'],
    ['ㅜ','u','우','„u“'],['ㅡ','eu','으','ungerundetes „ü“, Lippen breit'],['ㅣ','i','이','„i“'],
    ['ㅐ','ae','애','„ä“'],['ㅔ','e','에','„e“, heute fast wie ㅐ']]},
  { title: 'Grundkonsonanten', items: [
    ['ㄱ','g/k','가','zwischen g und k'],['ㄴ','n','나','„n“'],['ㄷ','d/t','다','zwischen d und t'],['ㄹ','r/l','라','„r“ vor Vokal, „l“ am Silbenende'],
    ['ㅁ','m','마','„m“'],['ㅂ','b/p','바','zwischen b und p'],['ㅅ','s','사','„s“, vor ㅣ wie „sch“'],['ㅇ','– / ng','아','am Anfang stumm, am Ende „ng“'],
    ['ㅈ','j','자','zwischen „dsch“ und „tsch“'],['ㅎ','h','하','„h“']]},
  { title: 'Behauchte und doppelte Konsonanten', items: [
    ['ㅊ','ch','차','„tsch“ mit Luftstoß'],['ㅋ','k','카','„k“ mit Luftstoß'],['ㅌ','t','타','„t“ mit Luftstoß'],['ㅍ','p','파','„p“ mit Luftstoß'],
    ['ㄲ','kk','까','gespannt, ohne Luft'],['ㄸ','tt','따','gespannt, ohne Luft'],['ㅃ','pp','빠','gespannt, ohne Luft'],['ㅆ','ss','싸','scharfes „s“'],['ㅉ','jj','짜','gespannt „dz“']]},
  { title: 'Y- und W-Vokale', items: [
    ['ㅑ','ya','야','„ja“'],['ㅕ','yeo','여','„jo“, offen'],['ㅛ','yo','요','„jo“'],['ㅠ','yu','유','„ju“'],['ㅒ','yae','얘','„jä“'],['ㅖ','ye','예','„je“'],
    ['ㅘ','wa','와','„wa“'],['ㅝ','wo','워','„wo“'],['ㅚ','oe','외','„we“'],['ㅟ','wi','위','„wi“'],['ㅢ','ui','의','„ü-i“'],['ㅙ','wae','왜','„wä“'],['ㅞ','we','웨','„we“']]}
];
