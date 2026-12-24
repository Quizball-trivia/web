/**
 * The store search's vocabulary: what a player may mean (a club, a country, a colour, an era, a kind of item), with the
 * words people type for it in our 9 languages. Search-only: none of it is ever shown, so the store's names stay neutral
 * (no club names or crests on screen). Items carry these ids in `itemConcepts.ts`.
 *
 * Ids: `club:`, `country:` (ISO region, or GB-ENG), `city:`, `player:`, `creator:`, `colour:`, `tournament:`, `style:`,
 * `type:`, `venue:` (the real stadium a home stadium is drawn from: its everyday names, search-only).
 * Years and decades are not listed: `year:1986` comes from the query's numbers, `decade:1980` from "80s" and friends.
 */

export type ColourId =
  | "white" | "black" | "red" | "blue" | "navy" | "sky-blue" | "claret" | "green" | "yellow" | "gold" | "orange"
  | "pink" | "purple" | "teal" | "mint" | "silver" | "copper" | "coral" | "grey";

export interface ConceptDef {
  id: string;
  /** Lower-case words in any of the 9 languages, `|`-separated; normalised (accents, case) when the index is built. */
  aliases: string;
  /** Clubs and national teams: their colours (the item-concepts script tags the team's shirt with them). */
  colours?: readonly ColourId[];
}

const def = (id: string, aliases: string, colours?: readonly ColourId[]): ConceptDef => ({ id, aliases, colours });

export const CLUBS: readonly ConceptDef[] = [
  def("club:real-madrid", "real madrid|real|rmcf|los blancos|blancos|merengues|merengue|madridista|madridistas|hala madrid|los vikingos|реал мадрид|реал|сливочные|ρεαλ μαδριτης|ρεαλ|ρεάλ μαδρίτης|ρεάλ|რეალ მადრიდი|რეალი|რეალ", ["white"]),
  def("club:atletico", "atletico madrid|atletico de madrid|atletico|atleti|colchoneros|rojiblancos|атлетико мадрид|атлетико|ατλετικο μαδριτης|ατλέτικο|ატლეტიკო მადრიდი|ატლეტიკო", ["red", "white"]),
  def("club:barcelona", "barcelona|barca|barça|fc barcelona|fcb|blaugrana|cules|culers|барселона|барса|μπαρτσελονα|μπαρτσα|μπαρτσελόνα|μπάρτσα|ბარსელონა|ბარსა", ["blue", "claret"]),
  def("club:milan", "ac milan|milan|rossoneri|милан|μιλαν|μίλαν|მილანი|მილან", ["red", "black"]),
  def("club:inter", "inter|inter milan|internazionale|nerazzurri|интер|ιντερ|ίντερ|ინტერი|ინტერ", ["blue", "black"]),
  def("club:juventus", "juventus|juve|bianconeri|old lady|vecchia signora|ювентус|юве|γιουβεντους|γιουβέντους|იუვენტუსი|იუვე", ["black", "white"]),
  def("club:napoli", "napoli|ssc napoli|partenopei|наполи|ναπολι|νάπολι|ნაპოლი", ["sky-blue"]),
  def("club:roma", "as roma|roma|giallorossi|рома|ρομα|ρόμα|რომა", ["claret", "yellow"]),
  def("club:liverpool", "liverpool|lfc|the reds|reds|ynwa|you ll never walk alone|ливерпуль|λιβερπουλ|λίβερπουλ|ლივერპული|ლივერპულ", ["red"]),
  def("club:man-united", "manchester united|man united|man utd|mufc|united|red devils|манчестер юнайтед|юнайтед|мю|μαντσεστερ γιουναιτεντ|γιουνάιτεντ|მანჩესტერ იუნაიტედი|იუნაიტედი", ["red"]),
  def("club:man-city", "manchester city|man city|mcfc|city|citizens|cityzens|sky blues|манчестер сити|сити|μαντσεστερ σιτι|σίτι|მანჩესტერ სიტი|სიტი", ["sky-blue"]),
  def("club:arsenal", "arsenal|gunners|the gunners|afc|арсенал|αρσεναλ|άρσεναλ|არსენალი|არსენალ", ["red", "white"]),
  def("club:chelsea", "chelsea|the blues|blues|cfc|челси|τσελσι|τσέλσι|ჩელსი", ["blue"]),
  def("club:tottenham", "tottenham|tottenham hotspur|spurs|thfc|тоттенхэм|тоттенхем|τοτεναμ|τότεναμ|ტოტენჰემი|ტოტენჰემ", ["white", "navy"]),
  def("club:newcastle", "newcastle|newcastle united|magpies|toon|ньюкасл|νιουκαστλ|νιούκαστλ|ნიუკასლი", ["black", "white"]),
  def("club:celtic", "celtic|bhoys|the hoops|hoops|селтик|σελτικ|σέλτικ|სელტიკი", ["green", "white"]),
  def("club:bayern", "bayern|bayern munich|bayern munchen|fc bayern|bavarians|бавария|μπαγερν|μπάγερν|ბაიერნი|ბავარია", ["red"]),
  def("club:dortmund", "dortmund|borussia dortmund|borussia|bvb|die schwarzgelben|дортмунд|боруссия|ντορτμουντ|ντόρτμουντ|დორტმუნდი|ბორუსია", ["yellow", "black"]),
  def("club:psg", "psg|paris saint germain|paris sg|paris st germain|пари сен жермен|псж|παρι σεν ζερμεν|πσζ|პარი სენ ჟერმენი|პსჟ", ["navy", "red"]),
  def("club:marseille", "marseille|olympique de marseille|olympique marseille|om|марсель|μασσαλια|μαρσέιγ|მარსელი", ["white", "sky-blue"]),
  def("club:lens", "rc lens|lens|sang et or|ланс|λανς|ლანსი", ["red", "yellow"]),
  def("club:ajax", "ajax|ajax amsterdam|godenzonen|аякс|αγιαξ|άγιαξ|აიაქსი", ["red", "white"]),
  def("club:benfica", "benfica|sl benfica|aguias|encarnados|бенфика|μπενφικα|μπενφίκα|ბენფიკა", ["red"]),
  def("club:porto", "porto|fc porto|dragoes|portistas|порту|πορτο|πόρτο|პორტუ|პორტო", ["blue", "white"]),
  def("club:sporting", "sporting|sporting cp|sporting lisbon|sporting lisboa|leoes|спортинг|σπορτινγκ|σπόρτινγκ|სპორტინგი", ["green", "white"]),
  def("club:galatasaray", "galatasaray|gala|cimbom|aslanlar|галатасарай|γαλατασαραι|γαλατασαράι|გალატასარაი", ["red", "yellow"]),
  def("club:fenerbahce", "fenerbahce|fener|sari kanaryalar|kanaryalar|фенербахче|φενερμπαχτσε|φενέρμπαχτσε|ფენერბაჰჩე", ["yellow", "navy"]),
  def("club:boca", "boca juniors|boca|xeneizes|xeneize|бока хуниорс|бока|μποκα τζουνιορς|μπόκα|ბოკა ჯუნიორსი|ბოკა", ["blue", "yellow"]),
  def("club:river", "river plate|river|millonarios|ривер плейт|ривер|ριβερ πλειτ|ρίβερ|რივერ პლეიტი|რივერი", ["white", "red"]),
  def("club:dinamo-tbilisi", "dinamo tbilisi|dinamo|dynamo tbilisi|dynamo|динамо тбилиси|динамо|ντιναμο τιφλιδας|ντινάμο|დინამო თბილისი|დინამო", ["blue", "white"]),
  def("club:flamengo", "flamengo|mengao|mengão|rubro negro|фламенго|φλαμενγκο|φλαμένγκο|ფლამენგო", ["red", "black"]),
  def("club:besiktas", "besiktas|beşiktaş|bjk|kara kartal|kara kartallar|бешикташ|μπεσικτας|μπεσίκτας|ბეშიქთაში", ["white", "black"]),
  def("club:aston-villa", "aston villa|villa|avfc|the villans|villans|астон вилла|αστον βιλα|άστον βίλα|ასტონ ვილა", ["claret", "sky-blue"]),
  def("club:corinthians", "corinthians|timao|timão|коринтианс|κορινθιανς|κορίνθιανς|კორინთიანსი", ["white", "black"]),
  def("club:betis", "real betis|betis|verdiblancos|бетис|μπετις|μπέτις|ბეტისი", ["green", "white"]),
  def("club:athletic", "athletic club|athletic bilbao|athletic|los leones|атлетик бильбао|атлетик|αθλετικ μπιλμπαο|αθλέτικ|ათლეტიკ ბილბაო|ათლეტიკი", ["red", "white"]),
  def("club:copenhagen", "fc copenhagen|copenhagen|fc kobenhavn|kobenhavn|fck|копенгаген|κοπεγχαγη|κοπεγχάγη|კოპენჰაგენი", ["white", "blue"]),
  def("club:brondby", "brondby|brøndby|брондбю|μπροντμπι|μπρόντμπι|ბრონდბი", ["yellow", "blue"]),
];

/** National teams. Each country's name in all 9 languages comes from Intl at index time; these are the extras. */
export const COUNTRIES: readonly ConceptDef[] = [
  def("country:AR", "argentina|albiceleste|argentine|argentinian|argentino", ["sky-blue", "white"]),
  def("country:BR", "brazil|brasil|selecao|seleção|canarinha|canarinho|verde amarela|brazilian|brasileiro|brasileno|brésil", ["yellow", "green", "blue"]),
  def("country:FR", "france|les bleus|bleus|french|francais|equipe de france", ["blue"]),
  def("country:DE", "germany|die mannschaft|mannschaft|german|deutschland|nationalelf|west germany", ["white", "black"]),
  def("country:NL", "netherlands|holland|oranje|dutch|голландия|ολλανδια|ჰოლანდია", ["orange"]),
  def("country:GE", "georgia|sakartvelo|საქართველოს|crusaders|jvarosnebi|ჯვაროსნები|georgian|ქართული|ქართველები|грузия", ["white", "red"]),
  def("country:IT", "italy|azzurri|squadra azzurra|italian|italia", ["blue"]),
  def("country:GB-ENG", "england|three lions|english|inglaterra|angleterre|inghilterra|ingiltere|англия|αγγλια|αγγλία|ინგლისი", ["white"]),
  def("country:GB-SCT", "scotland|scottish|tartan army|escocia|escócia|ecosse|écosse|scozia|schottland|iskocya|iskoçya|skotlandia|шотландия|σκωτια|σκωτία|შოტლანდია|اسكتلندا", ["navy"]),
  def("country:GB-WLS", "wales|welsh|cymru|gales|pays de galles|galles|galler|уэльс|ουαλια|ουαλία|უელსი|ويلز", ["red"]),
  def("country:GB-NIR", "northern ireland|irlanda del norte|irlanda do norte|irlande du nord|irlanda del nord|nordirland|kuzey irlanda|irlandia utara|северная ирландия|βορεια ιρλανδια|βόρεια ιρλανδία|ჩრდილოეთ ირლანდია|أيرلندا الشمالية", ["green"]),
  def("country:IN", "india|blue tigers|indian", ["blue"]),
  def("country:CL", "chile|la roja|chilean|chileno", ["red"]),
  def("country:PE", "peru|la blanquirroja|blanquirroja|peruvian|peruano", ["white", "red"]),
  def("country:HR", "croatia|vatreni|croatian|hrvatska", ["red", "white"]),
  def("country:JP", "japan|samurai blue|japanese|nippon", ["blue"]),
  def("country:MX", "mexico|el tri|mexican|mexicano", ["green"]),
  def("country:MA", "morocco|atlas lions|moroccan|marruecos", ["red", "green"]),
  def("country:NG", "nigeria|super eagles|nigerian", ["green", "white"]),
  def("country:PT", "portugal|portuguese|selecao das quinas|seleção das quinas", ["red", "green"]),
  def("country:ES", "spain|la roja|la furia roja|furia roja|spanish|espanol|español|españa", ["red"]),
  def("country:UY", "uruguay|la celeste|uruguayan|charruas", ["sky-blue"]),
  def("country:TR", "turkey|turkiye|türkiye|ay yildizlilar|turkish|turk|milli takim", ["red", "white"]),
  def("country:GR", "greece|hellas|ellada|greek|ethniki|piratiko", ["blue", "white"]),
  def("country:RU", "russia|sbornaya|russian"),
  def("country:KR", "korea|south korea|korean"),
  def("country:ZA", "south africa|bafana bafana|bafana"),
  def("country:QA", "qatar"),
  def("country:US", "usa|united states|usmnt|america|american", ["white", "navy"]),
  def("country:CA", "canada"),
  def("country:CH", "switzerland|swiss|nati"),
  def("country:CO", "colombia|cafeteros|los cafeteros|colombian", ["yellow"]),
  def("country:NO", "norway|norwegian"),
  def("country:SK", "slovakia|slovak"),
  def("country:CZ", "czechia|czech republic|czech"),
  def("country:DK", "denmark|danish|danish dynamite"),
  def("country:EG", "egypt|pharaohs|egyptian"),
];

export const CITIES: readonly ConceptDef[] = [
  def("city:madrid", "madrid|мадрид|μαδριτη|μαδρίτη|მადრიდი|მადრიდის"),
  def("city:london", "london|londres|londra|londyn|лондон|λονδινο|λονδίνο|ლონდონი|ლონდონის"),
  def("city:manchester", "manchester|манчестер|μαντσεστερ|μάντσεστερ|მანჩესტერი|მანჩესტერის"),
  def("city:milan", "milan|milano|milán|mailand|милан|μιλανο|μιλάνο|მილანი|მილანის"),
  def("city:turin", "turin|torino|turín|turim|турин|τορινο|τορίνο|ტურინი|ტურინის"),
  def("city:naples", "naples|napoli|nápoles|neapel|napoles|неаполь|ναπολη|νάπολη|ნეაპოლი|ნეაპოლის"),
  def("city:rome", "rome|roma|rom|рим|ρωμη|ρώμη|რომი|რომის"),
  def("city:munich", "munich|münchen|munchen|múnich|munique|münih|мюнхен|μοναχο|μόναχο|მიუნხენი|მიუნხენის"),
  def("city:paris", "paris|parís|париж|παρισι|παρίσι|პარიზი|პარიზის"),
  def("city:lisbon", "lisbon|lisboa|lisbonne|lissabon|lizbon|лиссабон|λισαβονα|λισαβόνα|ლისაბონი|ლისაბონის"),
  def("city:istanbul", "istanbul|estambul|istambul|stambul|стамбул|κωνσταντινουπολη|ιστανμπουλ|სტამბოლი|სტამბოლის"),
  def("city:buenos-aires", "buenos aires|буэнос айрес|μπουενος αιρες|ბუენოს აირესი|ბუენოს აირესის"),
  def("city:rio", "rio|rio de janeiro|рио|рио де жанейро|ριο|ρίο|რიო|რიო დე ჟანეირო"),
  def("city:sao-paulo", "sao paulo|são paulo|san pablo|сан паулу|σαο παολο|σάο πάολο|სან პაულუ|სან პაულო"),
  def("city:birmingham", "birmingham|бирмингем|μπερμιγχαμ|μπέρμιγχαμ|ბირმინგემი|ბირმინგემის"),
  def("city:seville", "seville|sevilla|sevilha|siviglia|севилья|σεβιλη|σεβίλλη|სევილია|სევილიის"),
  def("city:bilbao", "bilbao|бильбао|μπιλμπαο|μπιλμπάο|ბილბაო|ბილბაოს"),
  def("city:glasgow", "glasgow|глазго|γλασκωβη|γλασκώβη|გლაზგო|გლაზგოს"),
  def("city:tbilisi", "tbilisi|tiflis|тбилиси|τιφλιδα|τιφλίδα|თბილისი|თბილისის"),
  def("city:amsterdam", "amsterdam|ámsterdam|амстердам|αμστερνταμ|άμστερνταμ|ამსტერდამი|ამსტერდამის"),
];

/** Players whose look or moment an item nods to (the item names never say so for boots, celebrations and tifos). */
export const PLAYERS: readonly ConceptDef[] = [
  def("player:cristiano", "cristiano ronaldo|cristiano|cr7|ronaldo|siu|siuu|криштиану роналду|криштиану|роналду|κριστιανο ροναλντο|κριστιάνο|ρονάλντο|კრიშტიანუ რონალდუ|კრიშტიანუ|რონალდუ|რონალდო"),
  def("player:ronaldo-nazario", "ronaldo nazario|r9|il fenomeno|o fenomeno|fenomeno|phenomenon|ronaldo|роналдо|ρονάλντο|რონალდო"),
  def("player:messi", "messi|leo messi|lionel messi|la pulga|месси|μεσι|μέσι|მესი"),
  def("player:maradona", "maradona|diego maradona|el diego|d10s|марадона|μαραντονα|μαραντόνα|მარადონა"),
  def("player:pele", "pele|pelé|o rei|пеле|πελε|πελέ|პელე"),
  def("player:zidane", "zidane|zizou|зидан|ζινταν|ζιντάν|ზიდანი|ზიდან"),
  def("player:mbappe", "mbappe|mbappé|kylian|мбаппе|εμπαπε|μπαπέ|მბაპე"),
  def("player:haaland", "haaland|erling|холанд|холанн|χααλαντ|χάαλαντ|ჰაალანდი|ჰოლანდი"),
  def("player:neymar", "neymar|ney|неймар|νειμαρ|νεϊμάρ|ნეიმარი|ნეიმარ"),
  def("player:ronaldinho", "ronaldinho|dinho|роналдиньо|ροναλντινιο|ροναλντίνιο|რონალდინიო|რონალდინიუ"),
  def("player:beckham", "beckham|becks|бекхэм|бекхем|μπεκαμ|μπέκαμ|ბექჰემი|ბექჰემ"),
  def("player:ramos", "ramos|sergio ramos|рамос|ραμος|ράμος|რამოსი|რამოს"),
  def("player:valderrama", "valderrama|el pibe|вальдеррама|βαλντεραμα|βαλντεράμα|ვალდერამა"),
  def("player:gullit", "gullit|гуллит|γκουλιτ|γκούλιτ|გულიტი"),
  def("player:baggio", "baggio|баджо|μπατζιο|μπάτζιο|ბაჯო"),
  def("player:hamsik", "hamsik|hamšík|гамшик|χαμσικ|χάμσικ|ჰამშიკი"),
  def("player:cech", "cech|čech|petr cech|чех|τσεχ|ჩეხი"),
  def("player:vinicius", "vinicius|vinícius|vinicius jr|vinicius junior|vini|vini jr|винисиус|винисиус жуниор|βινισιους|βινίσιους|ვინისიუსი|ვინისიუს"),
  def("player:bellingham", "bellingham|jude bellingham|jude|беллингем|μπελινγκχαμ|μπέλινγκχαμ|ბელინგემი|ბელინგჰემი"),
  def("player:salah", "salah|mo salah|mohamed salah|салах|σαλαχ|σαλάχ|სალაჰი|სალაჰ"),
  def("player:henry", "henry|thierry henry|titi|анри|ανρι|ανρί|ანრი"),
  def("player:yamal", "yamal|lamine yamal|lamine|ямаль|γιαμαλ|γιαμάλ|იამალი|იამალ"),
];

/** YouTubers and streamers with an item made for their fans. */
export const CREATORS: readonly ConceptDef[] = [
  def("creator:sandrex", "sandrex|сандрекс|σαντρεξ|σάντρεξ|სანდრექსი|სანდრექს|mimino|мимино|μιμινο|მიმინო"),
];

export const COLOURS: readonly ConceptDef[] = [
  def("colour:white", "white|blanco|blanca|blancos|blancas|blanc|blanche|blancs|branco|branca|brancos|weiss|weiß|weisse|weiße|beyaz|белый|белая|белое|белые|белого|λευκο|λευκα|λευκος|λευκη|ασπρο|ασπρα|თეთრი|თეთრ"),
  def("colour:black", "black|negro|negra|negros|noir|noire|noirs|preto|preta|schwarz|schwarze|siyah|черный|черная|черное|черные|μαυρο|μαυρα|μαυρος|შავი"),
  def("colour:red", "red|rojo|roja|rojos|rouge|rouges|vermelho|vermelha|rot|rote|roter|kirmizi|красный|красная|красное|красные|κοκκινο|κοκκινα|κοκκινος|წითელი"),
  def("colour:blue", "blue|azul|azules|bleu|bleue|bleus|blau|blaue|mavi|синий|синяя|синее|синие|μπλε|γαλαζιο|ლურჯი"),
  def("colour:navy", "navy|navy blue|marino|azul marino|marine|bleu marine|marinho|azul marinho|marineblau|lacivert|темно синий|тёмно синий|μπλε σκουρο|ναυτικο μπλε|მუქი ლურჯი"),
  def("colour:sky-blue", "sky blue|light blue|sky|celeste|azul celeste|bleu ciel|ciel|azul claro|hellblau|himmelblau|acik mavi|gok mavisi|голубой|голубая|голубые|γαλανο|γαλαζιο|ცისფერი"),
  def("colour:claret", "claret|maroon|burgundy|garnet|granate|grana|bordeaux|grena|grená|bordo|weinrot|бордовый|бордовая|гранатовый|μπορντο|μπορντό|ბორდო|ბორდოსფერი"),
  def("colour:green", "green|verde|verdes|vert|verte|gruen|grün|grune|yesil|зеленый|зеленая|зеленые|πρασινο|πρασινα|მწვანე"),
  def("colour:yellow", "yellow|amarillo|amarilla|jaune|amarelo|amarela|gelb|gelbe|sari|желтый|желтая|желтые|κιτρινο|κιτρινα|ყვითელი"),
  def("colour:gold", "gold|golden|dorado|dorada|oro|dore|doree|dourado|dourada|ouro|goldene|altin|золотой|золотая|золотые|золото|χρυσο|χρυσα|χρυσος|ოქრო|ოქროს|ოქროსფერი"),
  def("colour:orange", "orange|naranja|laranja|turuncu|оранжевый|оранжевая|πορτοκαλι|ნარინჯისფერი|ფორთოხლისფერი"),
  def("colour:pink", "pink|rosa|rose|rosado|pembe|розовый|розовая|ροζ|ვარდისფერი"),
  def("colour:purple", "purple|violet|morado|violeta|roxo|lila|violett|mor|фиолетовый|μωβ|იისფერი"),
  def("colour:teal", "teal|turquoise|turquesa|turkis|türkis|turkuaz|бирюзовый|τιρκουαζ|ფირუზისფერი"),
  def("colour:mint", "mint|menta|menthe|minze|nane|мятный|μεντα|პიტნისფერი"),
  def("colour:silver", "silver|plata|plateado|argent|argente|prata|prateado|silber|gumus|серебряный|серебро|ασημι|ασημενιο|ვერცხლისფერი|ვერცხლი"),
  def("colour:copper", "copper|cobre|cuivre|kupfer|bakir|медный|медь|χαλκινο|სპილენძისფერი"),
  def("colour:coral", "coral|corail|koralle|mercan|коралловый|κοραλλι|მარჯნისფერი"),
  def("colour:grey", "grey|gray|gris|cinza|grau|gri|серый|γκρι|ნაცრისფერი"),
];

export const TOURNAMENTS: readonly ConceptDef[] = [
  def("tournament:world-cup", "world cup|wc|mundial|copa del mundo|copa do mundo|coupe du monde|weltmeisterschaft|wm|dunya kupasi|чемпионат мира|чм|мундиаль|μουντιαλ|παγκοσμιο κυπελλο|მსოფლიო ჩემპიონატი|მუნდიალი|მსოფლიოს თასი"),
  def("tournament:euro", "euro|euros|european championship|eurocopa|euro cup|championnat d europe|europameisterschaft|em|avrupa sampiyonasi|чемпионат европы|евро|ευρωπαικο|γιουρο|ευρω|ევრო|ევროპის ჩემპიონატი"),
  def("tournament:champions-league", "champions league|ucl|european cup|liga de campeones|champions|liga dos campeoes|ligue des champions|c1|sampiyonlar ligi|лига чемпионов|лч|кубок чемпионов|τσαμπιονς λιγκ|κυπελλο πρωταθλητριων|ჩემპიონთა ლიგა|ჩემპიონთა თასი"),
  def("tournament:cup-winners-cup", "cup winners cup|recopa|coupe des coupes|pokal der pokalsieger|kupa galipleri kupasi|кубок кубков|κυπελλο κυπελλουχων|თასების თასი"),
  def("tournament:final", "final|finals|finale|финал|τελικος|ფინალი"),
];

export const STYLES: readonly ConceptDef[] = [
  def("style:retro", "retro|rétro|vintage|classic|classics|old school|oldschool|throwback|old|nostalgia|nostalji|clasico|clásico|antiguo|classico|clássico|antigo|ancien|klassisch|klassiker|ретро|винтаж|классика|классический|ρετρο|ρετρό|κλασικο|βιντατζ|რეტრო|ვინტაჟი|კლასიკა"),
  def("style:neon", "neon|fluo|fluorescent|hi vis|hivis|high vis|volt|fosforlu|неон|неоновый|νεον|ფლუორესცენტური|ნეონი"),
  def("style:goalkeeper", "goalkeeper|keeper|gk|goalie|portero|arquero|guardameta|goleiro|goleira|gardien|torwart|torhuter|kaleci|вратарь|голкипер|τερματοφυλακας|γκολκιπερ|მეკარე"),
  def("style:training", "training|entrenamiento|treino|entrainement|trainings|antrenman|тренировка|тренировочная|προπονηση|ვარჯიში|სავარჯიშო"),
  def("style:street", "street|calle|rua|rue|strasse|sokak|улица|уличный|δρομου|ქუჩის|ქუჩა"),
  def("style:samba", "samba|самба|σαμπα|სამბა"),
  def("style:creator", "youtuber|youtube|creator|streamer|influencer|ютубер|блогер|стример|γιουτιουμπερ|youtuber|იუთუბერი|ბლოგერი|სტრიმერი|yayinci|yayıncı"),
];

/**
 * Kinds of item. A store section's own title (in the viewer's language and English) is added at index time; these are
 * the other words players use. "kit" means the whole outfit: shirts, shorts, socks and boots.
 */
export const TYPES: readonly ConceptDef[] = [
  def("type:kit", "kit|kits|uniform|outfit|equipacion|equipación|equipamiento|uniforme|tenue|ausrustung|экипировка|εμφανιση|στολη|ფორმა|ეკიპირება"),
  def("type:jersey", "jersey|jerseys|shirt|shirts|tee|camiseta|camisetas|playera|remera|casaca|maillot|maillots|camisa|camisas|trikot|trikots|forma|formasi|футболка|майка|джерси|φανελα|φανέλα|μπλουζα|მაისური|მაისურები"),
  def("type:shorts", "shorts|short|pantalon corto|pantalones cortos|pantalon|pantaloneta|calcao|calção|calcoes|calções|hose|sort|şort|шорты|σορτς|σορτσακι|შორტები|შორტი"),
  def("type:socks", "socks|sock|medias|calcetines|chaussettes|meias|meiões|stutzen|socken|corap|çorap|getri|гетры|носки|καλτσες|κάλτσες|გეტრები|წინდები"),
  def("type:boots", "boots|boot|cleats|cleat|shoes|studs|botas|bota|botines|tacos|guayos|chuteiras|chuteira|crampons|chaussures|fussballschuhe|fußballschuhe|schuhe|krampon|бутсы|бутса|ποδοσφαιρικα παπουτσια|παπουτσια|ბუცები|ბუცი"),
  def("type:hair", "hair|haircut|hairstyle|pelo|peinado|corte de pelo|cabelo|penteado|cheveux|coiffure|frisur|haare|sac|saç|sac modeli|прическа|причёска|волосы|μαλλια|χτενισμα|თმა|ვარცხნილობა"),
  def("type:headwear", "hat|cap|headband|headwear|headguard|helmet|gorra|sombrero|casco|casquette|bonnet|bone|boné|chapeu|chapéu|mutze|mütze|kappe|sapka|şapka|кепка|шапка|шлем|καπελο|καπέλο|ქუდი|კეპი"),
  def("type:accessory", "accessory|accessories|accesorio|accesorios|accessoire|acessorio|acessório|zubehor|accessoires|aksesuar|аксессуар|аксессуары|αξεσουαρ|აქსესუარი"),
  def("type:earwear", "earring|earrings|pendiente|pendientes|arete|boucle d oreille|brinco|brincos|ohrring|ohrringe|kupe|серьга|серьги|σκουλαρικι|საყურე"),
  def("type:glasses", "glasses|sunglasses|shades|specs|gafas|lentes|anteojos|lunettes|oculos|óculos|brille|sonnenbrille|gozluk|gözlük|очки|γυαλια|γυαλιά|სათვალე"),
  def("type:facial-hair", "beard|moustache|mustache|goatee|stache|barba|bigote|perilla|barbe|bigode|cavanhaque|bart|schnurrbart|sakal|biyik|bıyık|борода|усы|γενια|γένια|μουστακι|წვერი|ულვაში"),
  def("type:frame", "frame|frames|border|marco|marcos|borde|cadre|cadres|bordure|moldura|molduras|rahmen|cerceve|çerçeve|рамка|рамки|πλαισιο|κορνιζα|ჩარჩო|ჩარჩოები"),
  def("type:celebration", "celebration|celebrations|celebrate|dance|dances|emote|emotes|goal celebration|celebracion|celebración|festejo|baile|bailes|celebration de but|celebrer|danse|comemoracao|comemoração|danca|dança|jubel|torjubel|tanz|sevinc|sevinç|gol sevinci|dans|празднование|танец|πανηγυρισμος|χορος|აღნიშვნა|ცეკვა"),
  def("type:tifo", "tifo|tifos|banner|banners|flag|flags|crowd|fans|ultras|choreo|coreografia|coreografía|bandera|pancarta|hinchada|aficion|afición|drapeau|banderole|tribune|bandeira|torcida|bandeirao|fahne|choreografie|kurve|bayrak|koreografi|tribun|тифо|баннер|флаг|фанаты|трибуна|τιφο|πανο|σημαια|οπαδοι|ტიფო|დროშა|გულშემატკივრები|ტრიბუნა"),
  def("type:stadium", "stadium|stadiums|ground|arena|home stadium|estadio|estadios|cancha|stade|stades|estadio|estádio|estádios|stadion|stadien|stadyum|stadyumlar|стадион|стадионы|γηπεδο|γήπεδο|σταδιο|στάδιο|სტადიონი|სტადიონები"),
  def("type:ball", "ball|balls|football|soccer ball|balon|balón|pelota|ballon|bola|fussball|fußball|top|топ|мяч|мячи|μπαλα|μπάλα|ბურთი|ბურთები"),
  def("type:card-animation", "card animation|animation|animations|trick|tricks|skill|skills|skill move|freestyle|juggling|animacion|animación|truco|trucos|regate|animacao|animação|truque|truques|geste technique|geste|trick|tricks|kunststuck|kunststück|animasyon|hareket|numara|анимация|трюк|трюки|финт|финты|κολπο|κολπα|ντριμπλα|ანიმაცია|ილეთი|ტრიუკი"),
  def("type:pack", "pack|packs|bundle|bundles|set|sets|paquete|paquetes|lote|pacote|pacotes|paket|paketi|набор|наборы|пак|πακετο|πακέτο|ნაკრები|პაკეტი"),
];

export const VENUES: readonly ConceptDef[] = [
  def("venue:bernabeu", "bernabeu|bernabéu|santiago bernabeu|santiago bernabéu|бернабеу|μπερναμπεου|μπερναμπέου|ბერნაბეუ"),
  def("venue:camp-nou", "camp nou|nou camp|campnou|камп ноу|καμπ νου|καμπ νόου|კამპ ნოუ"),
  def("venue:wembley", "wembley|уэмбли|γουεμπλει|γουέμπλεϊ|უემბლი"),
  def("venue:san-siro", "san siro|meazza|giuseppe meazza|сан сиро|σαν σιρο|σαν σίρο|სან სირო"),
  def("venue:allianz", "allianz arena|allianz|fussball arena|альянц арена|αλιαντς αρενα|ალიანც არენა"),
  def("venue:westfalen", "westfalenstadion|westfalen|signal iduna|signal iduna park|yellow wall|gelbe wand|вестфаленштадион|βεστφαλενσταντιον|ვესტფალენშტადიონი"),
  def("venue:maracana", "maracana|maracanã|маракана|μαρακανα|μαρακανά|მარაკანა"),
  def("venue:azteca", "azteca|estadio azteca|ацтека|αστεκα|αζτέκα|აცტეკა"),
  def("venue:bombonera", "bombonera|la bombonera|бомбонера|μπομπονερα|μπομπονέρα|ბომბონერა"),
  def("venue:luz", "estadio da luz|estádio da luz|da luz|да луш|эштадиу да луш|ντα λουζ|და ლუში"),
  def("venue:parc-des-princes", "parc des princes|parc|парк де пренс|παρκ ντε πρενς|პარკ დე პრენსი"),
  def("venue:velodrome", "velodrome|vélodrome|stade velodrome|велодром|βελοντρομ|ველოდრომი"),
  def("venue:karaiskakis", "karaiskakis|καραισκακη|καραϊσκάκη|караискакис|კარაისკაკისი"),
  def("venue:lusail", "lusail|лусаил|λουσαιλ|ლუსაილი"),
  def("venue:dinamo-arena", "dinamo arena|boris paichadze|paichadze|national stadium tbilisi|динамо арена|паичадзе|ντιναμο αρενα|დინამო არენა|ბორის პაიჭაძე|პაიჭაძე"),
];

export const STORE_CONCEPTS: readonly ConceptDef[] = [...CLUBS, ...COUNTRIES, ...CITIES, ...PLAYERS, ...CREATORS, ...COLOURS, ...TOURNAMENTS, ...STYLES, ...TYPES, ...VENUES];

/** The app languages: each country concept also answers to its name in all of them (Intl). */
export const SEARCH_LOCALES = ["en", "de", "el", "es", "fr", "it", "id", "ar", "ka", "pt", "ru", "tr"] as const;

/** Decades a query can name: "80s", "1980s", "80er", "años 80", "80-е", "80-იანები"… */
export const DECADES = [1930, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020] as const;
export function decadeAliases(decade: number): string[] {
  const yy = String(decade).slice(2);
  return [`${decade}s`, `${yy}s`, `${decade}er`, `${yy}er`, `${yy}ler`, `${yy}lar`, `${yy}x`, `${yy}х`, `anos ${yy}`, `años ${yy}`, `annees ${yy}`, `années ${yy}`, `${yy} е`, `${yy} х`, `${yy} ые`, `${yy} ων`, `${yy} იანები`, `${yy} იანი`];
}
