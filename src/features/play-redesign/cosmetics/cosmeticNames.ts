import type { Locale } from "@/lib/i18n/locale-config";
import { BUNDLES, findItem, type CosmeticKind } from "./locker";

/*
 * Quiz Match cosmetic names in every language but English (English is the registries' own: locker.ts and
 * zoneMatch.tifos.ts). The store's rows carry the same names (supabase 20261205200000_season3_item_names_i18n), so the
 * crate reels, unlocks and the Collection, which read the server's names, agree with the shop. The brand (Quizball)
 * stays as it is.
 */
type NameKind = CosmeticKind | "bundle";
type NameTable = Record<NameKind, Record<string, string>>;

const de: NameTable = {
  celebration: {
    classic: "Klassischer Sprung", heart: "Händeherz", aeroplane: "Flugzeug", shaka: "Shaka-Gruß", phone: "Anruf",
    robot: "Der Roboter", samba: "Sambaschritte", dab: "Doppel-Dab", zen: "Zen auf Knien", cradle: "Babywiege",
    ear: "Hand ans Ohr", sky: "Zum Himmel", archer: "Der Bogenschütze", siu: "Sprung mit Drehung", cornerflag: "Eckfahne",
  },
  tifo: {
    "matchday-mix": "Spieltags-Mix", "flag-wave": "Fahnenmeer", "paper-rain": "Papierregen", "scarf-twirl": "Schalwirbel",
    "big-clap": "Großer Applaus", hoops: "Ringel", "scarf-wall": "Schalwand", "torch-wave": "Lichterwelle",
    "twelfth-man": "Der zwölfte Mann", "sinister-eyes": "Finstere Augen", inferno: "Inferno", lookout: "Der Ausguck",
    "devil-reveal": "Der Teufel erscheint", "roaring-lion": "Brüllender Löwe", "boxer-victory": "Boxersieg",
    "cannon-goal": "Kanone aufs Tor", "giant-scarf": "Riesenschal", "matrix-save": "Matrix-Parade",
    "power-hero": "Aufgeladener Held", "lions-cup": "Pokal der Löwen",
  },
  ball: {
    classic: "Klassiker", classicred: "Klassisch Rot", classicblue: "Klassisch Blau", classicgreen: "Klassisch Grün",
    classicblack: "Klassisch Schwarz", quizball: "Quizball", winter: "Leuchtender Winter", pixels18: "Pixel '18",
    white74: "Ganz in Weiß '74", streaks16: "Schlieren '16", silverstream00: "Silberne Triaden '00", triads78: "Dreiecke '78",
    aztec86: "Mosaik '86", lions90: "Medaillons '90", tricolour98: "Drei Farben '98", propeller06: "Propeller '06",
    triangles10: "Elf Streifen '10", ribbons14: "Windrad '14", waves22: "Wellen '22", flow26: "Strömung '26",
    snoworange: "Schnee-Orange", orbits94: "Umlaufbahnen '94", silversweep04: "Silberbögen '04", dots08: "Punkte '08",
    brushstrokes12: "Pinselstriche '12", lines20: "Linien '20", wings24: "Flügel '24", leather: "Geschnürtes Leder",
    zigzag54: "Zickzack '54", amber66: "Bernsteinfelder '66", flame02: "Flamme '02", goldribbons14: "Goldenes Windrad '14",
    redpixels18: "Rote Pixel '18", starfinal: "Sternennacht", redstars08: "Rote Sterne '08", laceup30: "Schnürball '30",
    goldfinal06: "Goldfinale '06", goldfinal10: "Goldstreifen '10", goldwaves22: "Goldwellen '22",
    goldflow26: "Goldströmung '26", silverstars11: "Silbersterne '11", explorer: "Entdecker-Ball", perfect: "Perfekter Ball",
    season3: "Saison-3-Ball",
  },
  bundle: { worldClassics: "Weltklassiker", vintageClassics: "Vintage-Klassiker", partyMoves: "Partyjubel" },
};

const el: NameTable = {
  celebration: {
    classic: "Κλασικό άλμα", heart: "Καρδιά με τα χέρια", aeroplane: "Αεροπλάνο", shaka: "Σάκα", phone: "Τηλεφώνημα",
    robot: "Το ρομπότ", samba: "Βήματα σάμπα", dab: "Διπλό dab", zen: "Ζεν γονάτισμα", cradle: "Νανούρισμα",
    ear: "Χέρι στο αυτί", sky: "Στον ουρανό", archer: "Ο τοξότης", siu: "Άλμα και στροφή", cornerflag: "Σημαιάκι κόρνερ",
  },
  tifo: {
    "matchday-mix": "Μείγμα αγωνιστικής", "flag-wave": "Κύμα σημαιών", "paper-rain": "Βροχή από χαρτάκια",
    "scarf-twirl": "Κασκόλ στον αέρα", "big-clap": "Μεγάλο χειροκρότημα", hoops: "Ρίγες", "scarf-wall": "Τείχος από κασκόλ",
    "torch-wave": "Κύμα από φακούς", "twelfth-man": "Ο 12ος παίκτης", "sinister-eyes": "Απειλητικά μάτια",
    inferno: "Κόλαση", lookout: "Ο παρατηρητής", "devil-reveal": "Ο διάβολος εμφανίζεται",
    "roaring-lion": "Λιοντάρι που βρυχάται", "boxer-victory": "Η νίκη του μποξέρ", "cannon-goal": "Κανόνι στο δίχτυ",
    "giant-scarf": "Γιγάντιο κασκόλ", "matrix-save": "Απόκρουση Matrix", "power-hero": "Υπερφορτωμένος ήρωας",
    "lions-cup": "Το κύπελλο των λιονταριών",
  },
  ball: {
    classic: "Κλασική", classicred: "Κλασική κόκκινη", classicblue: "Κλασική μπλε", classicgreen: "Κλασική πράσινη",
    classicblack: "Κλασική μαύρη", quizball: "Quizball", winter: "Φωσφοριζέ χειμώνας", pixels18: "Πίξελ '18",
    white74: "Ολόλευκη '74", streaks16: "Ραβδώσεις '16", silverstream00: "Ασημένιες τριάδες '00", triads78: "Τρίγωνα '78",
    aztec86: "Μωσαϊκό '86", lions90: "Μενταγιόν '90", tricolour98: "Τρία χρώματα '98", propeller06: "Έλικα '06",
    triangles10: "Έντεκα ρίγες '10", ribbons14: "Ανεμομυλάκι '14", waves22: "Κύματα '22", flow26: "Ροή '26",
    snoworange: "Πορτοκαλί του χιονιού", orbits94: "Τροχιές '94", silversweep04: "Ασημένιες καμπύλες '04",
    dots08: "Βούλες '08", brushstrokes12: "Πινελιές '12", lines20: "Γραμμές '20", wings24: "Φτερά '24",
    leather: "Δερμάτινη με κορδόνι", zigzag54: "Ζιγκζάγκ '54", amber66: "Κεχριμπαρένια πάνελ '66", flame02: "Φλόγα '02",
    goldribbons14: "Χρυσό ανεμομυλάκι '14", redpixels18: "Κόκκινα πίξελ '18", starfinal: "Έναστρη νύχτα",
    redstars08: "Κόκκινα αστέρια '08", laceup30: "Με κορδόνι '30", goldfinal06: "Χρυσός τελικός '06",
    goldfinal10: "Χρυσές ρίγες '10", goldwaves22: "Χρυσά κύματα '22", goldflow26: "Χρυσή ροή '26",
    silverstars11: "Ασημένια αστέρια '11", explorer: "Μπάλα Εξερευνητή", perfect: "Τέλεια Μπάλα", season3: "Μπάλα Σεζόν 3",
  },
  bundle: { worldClassics: "Παγκόσμια κλασικά", vintageClassics: "Κλασικά άλλων εποχών", partyMoves: "Κινήσεις για πάρτι" },
};

const es: NameTable = {
  celebration: {
    classic: "Salto clásico", heart: "Corazón con las manos", aeroplane: "Avión", shaka: "Saludo shaka", phone: "Llamada",
    robot: "El robot", samba: "Pasos de samba", dab: "Doble dab", zen: "Rodilla zen", cradle: "La cunita",
    ear: "Mano a la oreja", sky: "Al cielo", archer: "El flechazo", siu: "Salto y giro", cornerflag: "Banderín de córner",
  },
  tifo: {
    "matchday-mix": "Mezcla de jornada", "flag-wave": "Banderas al viento", "paper-rain": "Lluvia de papelitos",
    "scarf-twirl": "Bufandas al aire", "big-clap": "Gran aplauso", hoops: "Franjas", "scarf-wall": "Muro de bufandas",
    "torch-wave": "Ola de linternas", "twelfth-man": "El jugador número 12", "sinister-eyes": "Ojos siniestros",
    inferno: "Infierno", lookout: "El vigía", "devil-reveal": "Aparece el diablo", "roaring-lion": "León rugiente",
    "boxer-victory": "Victoria del boxeador", "cannon-goal": "Cañonazo a la red", "giant-scarf": "Bufanda gigante",
    "matrix-save": "Parada Matrix", "power-hero": "Héroe potenciado", "lions-cup": "La copa de los leones",
  },
  ball: {
    classic: "Clásico", classicred: "Clásico rojo", classicblue: "Clásico azul", classicgreen: "Clásico verde",
    classicblack: "Clásico negro", quizball: "Quizball", winter: "Invierno fluorescente", pixels18: "Píxeles '18",
    white74: "Todo blanco '74", streaks16: "Trazos '16", silverstream00: "Tríadas plateadas '00", triads78: "Triángulos '78",
    aztec86: "Mosaico '86", lions90: "Medallones '90", tricolour98: "Tres colores '98", propeller06: "Hélice '06",
    triangles10: "Once franjas '10", ribbons14: "Molinillo '14", waves22: "Olas '22", flow26: "Flujo '26",
    snoworange: "Naranja nieve", orbits94: "Órbitas '94", silversweep04: "Curvas plateadas '04", dots08: "Puntos '08",
    brushstrokes12: "Pinceladas '12", lines20: "Líneas '20", wings24: "Alas '24", leather: "Cuero con cordones",
    zigzag54: "Zigzag '54", amber66: "Paneles ámbar '66", flame02: "Llama '02", goldribbons14: "Molinillo dorado '14",
    redpixels18: "Píxeles rojos '18", starfinal: "Noche estrellada", redstars08: "Estrellas rojas '08",
    laceup30: "Con cordón '30", goldfinal06: "Final dorada '06", goldfinal10: "Franjas doradas '10",
    goldwaves22: "Olas doradas '22", goldflow26: "Flujo dorado '26", silverstars11: "Estrellas plateadas '11",
    explorer: "Balón Explorador", perfect: "Balón Perfecto", season3: "Balón Temporada 3",
  },
  bundle: { worldClassics: "Clásicos mundiales", vintageClassics: "Clásicos vintage", partyMoves: "Pasos de fiesta" },
};

const id: NameTable = {
  celebration: {
    classic: "Lompatan klasik", heart: "Hati dengan tangan", aeroplane: "Pesawat", shaka: "Salam shaka", phone: "Telepon",
    robot: "Robot", samba: "Langkah samba", dab: "Dab ganda", zen: "Lutut zen", cradle: "Ayunan buaian",
    ear: "Tangan di telinga", sky: "Ke arah langit", archer: "Pemanah", siu: "Lompatan dan putaran", cornerflag: "Bendera sudut",
  },
  tifo: {
    "matchday-mix": "Campuran hari pertandingan", "flag-wave": "Lambaian bendera", "paper-rain": "Hujan konfeti",
    "scarf-twirl": "Putaran syal", "big-clap": "Tepuk tangan meriah", hoops: "Lingkaran", "scarf-wall": "Tembok syal",
    "torch-wave": "Gelombang cahaya", "twelfth-man": "Pemain ke-12", "sinister-eyes": "Tatapan menyeramkan",
    inferno: "Neraka", lookout: "Pengintai", "devil-reveal": "Iblis muncul", "roaring-lion": "Singa mengaum",
    "boxer-victory": "Kemenangan petinju", "cannon-goal": "Tendangan meriam", "giant-scarf": "Syal raksasa",
    "matrix-save": "Penyelamatan ala Matrix", "power-hero": "Pahlawan penuh tenaga", "lions-cup": "Piala Singa",
  },
  ball: {
    classic: "Klasik", classicred: "Klasik merah", classicblue: "Klasik biru", classicgreen: "Klasik hijau",
    classicblack: "Klasik hitam", quizball: "Quizball", winter: "Musim dingin neon", pixels18: "Piksel ’18",
    white74: "Serba putih ’74", streaks16: "Jejak ’16", silverstream00: "Triad perak ’00", triads78: "Segitiga ’78",
    aztec86: "Mozaik ’86", lions90: "Medali ’90", tricolour98: "Tiga warna ’98", propeller06: "Baling-baling ’06",
    triangles10: "Sebelas garis ’10", ribbons14: "Kincir ’14", waves22: "Ombak ’22", flow26: "Aliran ’26",
    snoworange: "Salju oranye", orbits94: "Orbit ’94", silversweep04: "Lengkung perak ’04", dots08: "Bintik ’08",
    brushstrokes12: "Sapuan kuas ’12", lines20: "Garis ’20", wings24: "Sayap ’24", leather: "Kulit bertali",
    zigzag54: "Zigzag ’54", amber66: "Panel amber ’66", flame02: "Api ’02", goldribbons14: "Kincir emas ’14",
    redpixels18: "Piksel merah ’18", starfinal: "Malam berbintang", redstars08: "Bintang merah ’08", laceup30: "Bertali ’30",
    goldfinal06: "Final emas ’06", goldfinal10: "Pita Emas ’10", goldwaves22: "Gelombang Emas ’22",
    goldflow26: "Aliran Emas ’26", silverstars11: "Bintang Perak ’11", explorer: "Bola Penjelajah",
    perfect: "Bola Sempurna", season3: "Bola Musim 3",
  },
  bundle: { worldClassics: "Klasik Dunia", vintageClassics: "Klasik Vintage", partyMoves: "Gerakan Pesta" },
};

const ar: NameTable = {
  celebration: {
    classic: "قفزة كلاسيكية", heart: "قلب باليدين", aeroplane: "طائرة", shaka: "تحية شاكا", phone: "مكالمة هاتفية",
    robot: "الروبوت", samba: "خطوات السامبا", dab: "داب مزدوج", zen: "وضعية الزن", cradle: "المهد",
    ear: "اليد على الأذن", sky: "نحو السماء", archer: "رامي السهام", siu: "قفزة ودوران", cornerflag: "راية الركنية",
  },
  tifo: {
    "matchday-mix": "مزيج يوم المباراة", "flag-wave": "موجة الأعلام", "paper-rain": "مطر قصاصات الورق",
    "scarf-twirl": "دوامة الأوشحة", "big-clap": "تصفيق كبير", hoops: "الأطواق", "scarf-wall": "جدار الأوشحة",
    "torch-wave": "موجة الأضواء", "twelfth-man": "الرجل الثاني عشر", "sinister-eyes": "نظرة شريرة",
    inferno: "الجحيم", lookout: "المراقب", "devil-reveal": "ظهور الشيطان", "roaring-lion": "أسد يزأر",
    "boxer-victory": "انتصار الملاكم", "cannon-goal": "قذيفة صاروخية", "giant-scarf": "وشاح عملاق",
    "matrix-save": "تصدي ماتريكس", "power-hero": "بطل مفعم بالطاقة", "lions-cup": "كأس الأسود",
  },
  ball: {
    classic: "كلاسيكي", classicred: "كلاسيكي أحمر", classicblue: "كلاسيكي أزرق", classicgreen: "كلاسيكي أخضر",
    classicblack: "كلاسيكي أسود", quizball: "Quizball", winter: "شتاء متوهج", pixels18: "بكسلات ’18",
    white74: "أبيض بالكامل ’74", streaks16: "خطوط متتابعة ’16", silverstream00: "خطوط فضية متوازية ’00", triads78: "مثلثات ’78",
    aztec86: "فسيفساء ’86", lions90: "ميداليات ’90", tricolour98: "ثلاثة ألوان ’98", propeller06: "مروحة ’06",
    triangles10: "أحد عشر شريطًا ’10", ribbons14: "دوامة ’14", waves22: "أمواج ’22", flow26: "تدفق ’26",
    snoworange: "ثلج برتقالي", orbits94: "مدارات ’94", silversweep04: "انحناءات فضية ’04", dots08: "نقاط ’08",
    brushstrokes12: "ضربات فرشاة ’12", lines20: "خطوط ’20", wings24: "أجنحة ’24", leather: "جلد مخيط",
    zigzag54: "متعرج ’54", amber66: "ألواح كهرمانية ’66", flame02: "لهب ’02", goldribbons14: "دوامة ذهبية ’14",
    redpixels18: "بكسلات حمراء ’18", starfinal: "ليلة مرصعة بالنجوم", redstars08: "نجوم حمراء ’08", laceup30: "برباط ’30",
    goldfinal06: "الختام الذهبي ’06", goldfinal10: "خطوط ذهبية ’10", goldwaves22: "موجات ذهبية ’22",
    goldflow26: "تدفق ذهبي ’26", silverstars11: "نجوم فضية ’11", explorer: "كرة المستكشف",
    perfect: "الكرة المثالية", season3: "كرة الموسم 3",
  },
  bundle: { worldClassics: "كلاسيكيات عالمية", vintageClassics: "كلاسيكيات عتيقة", partyMoves: "خطوات احتفالية" },
};

const it: NameTable = {
  celebration: {
    classic: "Salto classico", heart: "Cuore con le mani", aeroplane: "Aereo", shaka: "Saluto shaka", phone: "Telefonata",
    robot: "Il robot", samba: "Passo di samba", dab: "Doppio dab", zen: "Ginocchio zen", cradle: "La culla",
    ear: "Mano all’orecchio", sky: "Verso il cielo", archer: "L’arciere", siu: "Salto e giravolta", cornerflag: "Bandierina del corner",
  },
  tifo: {
    "matchday-mix": "Mix della giornata", "flag-wave": "Onda di bandiere", "paper-rain": "Pioggia di coriandoli",
    "scarf-twirl": "Vortice di sciarpe", "big-clap": "Grande applauso", hoops: "Cerchi", "scarf-wall": "Muro di sciarpe",
    "torch-wave": "Onda di luci", "twelfth-man": "Il dodicesimo uomo", "sinister-eyes": "Sguardo sinistro",
    inferno: "Inferno", lookout: "La vedetta", "devil-reveal": "Il diavolo appare", "roaring-lion": "Leone ruggente",
    "boxer-victory": "Vittoria del pugile", "cannon-goal": "Cannonata in porta", "giant-scarf": "Sciarpa gigante",
    "matrix-save": "Parata Matrix", "power-hero": "Eroe scatenato", "lions-cup": "La coppa dei Lions",
  },
  ball: {
    classic: "Classico", classicred: "Classico rosso", classicblue: "Classico blu", classicgreen: "Classico verde",
    classicblack: "Classico nero", quizball: "Quizball", winter: "Inverno fluo", pixels18: "Pixel ’18",
    white74: "Tutto bianco ’74", streaks16: "Strisce ’16", silverstream00: "Triadi argentate ’00", triads78: "Triangoli ’78",
    aztec86: "Mosaico ’86", lions90: "Medaglioni ’90", tricolour98: "Tricolore ’98", propeller06: "Elica ’06",
    triangles10: "Undici strisce ’10", ribbons14: "Girandola ’14", waves22: "Onde ’22", flow26: "Flusso ’26",
    snoworange: "Neve arancione", orbits94: "Orbite ’94", silversweep04: "Curve argentate ’04", dots08: "Pois ’08",
    brushstrokes12: "Pennellate ’12", lines20: "Linee ’20", wings24: "Ali ’24", leather: "Pelle allacciata",
    zigzag54: "Zigzag ’54", amber66: "Pannelli ambrati ’66", flame02: "Fiamma ’02", goldribbons14: "Girandola dorata ’14",
    redpixels18: "Pixel rossi ’18", starfinal: "Notte stellata", redstars08: "Stelle rosse ’08", laceup30: "Allacciatura ’30",
    goldfinal06: "Finale dorata ’06", goldfinal10: "Strisce dorate ’10", goldwaves22: "Onde dorate ’22",
    goldflow26: "Flusso dorato ’26", silverstars11: "Stelle argentate ’11", explorer: "Pallone esploratore",
    perfect: "Pallone perfetto", season3: "Pallone stagione 3",
  },
  bundle: { worldClassics: "Classici mondiali", vintageClassics: "Classici vintage", partyMoves: "Passi di festa" },
};

const fr: NameTable = {
  celebration: {
    classic: "Saut classique", heart: "Cœur avec les mains", aeroplane: "Avion", shaka: "Salut shaka", phone: "Coup de fil",
    robot: "Le robot", samba: "Pas de samba", dab: "Double dab", zen: "Genou zen", cradle: "Le berceau",
    ear: "Main à l’oreille", sky: "Vers le ciel", archer: "L’archer", siu: "Saut et vrille", cornerflag: "Drapeau de corner",
  },
  tifo: {
    "matchday-mix": "Mix de la journée", "flag-wave": "Vague de drapeaux", "paper-rain": "Pluie de papelitos",
    "scarf-twirl": "Tourbillon d’écharpes", "big-clap": "Grand clapping", hoops: "Cerceaux", "scarf-wall": "Mur d’écharpes",
    "torch-wave": "Vague de lumières", "twelfth-man": "Le douzième homme", "sinister-eyes": "Regard sinistre",
    inferno: "Enfer", lookout: "La vigie", "devil-reveal": "Le diable surgit", "roaring-lion": "Lion rugissant",
    "boxer-victory": "Victoire du boxeur", "cannon-goal": "Canon au but", "giant-scarf": "Écharpe géante",
    "matrix-save": "Arrêt Matrix", "power-hero": "Héros survolté", "lions-cup": "La coupe des Lions",
  },
  ball: {
    classic: "Classique", classicred: "Classique rouge", classicblue: "Classique bleu", classicgreen: "Classique vert",
    classicblack: "Classique noir", quizball: "Quizball", winter: "Hiver fluo", pixels18: "Pixels ’18",
    white74: "Tout blanc ’74", streaks16: "Traînées ’16", silverstream00: "Triades argentées ’00", triads78: "Triangles ’78",
    aztec86: "Mosaïque ’86", lions90: "Médaillons ’90", tricolour98: "Trois couleurs ’98", propeller06: "Hélice ’06",
    triangles10: "Onze bandes ’10", ribbons14: "Moulinet ’14", waves22: "Vagues ’22", flow26: "Flux ’26",
    snoworange: "Orange neige", orbits94: "Orbites ’94", silversweep04: "Courbes argentées ’04", dots08: "Pois ’08",
    brushstrokes12: "Coups de pinceau ’12", lines20: "Lignes ’20", wings24: "Ailes ’24", leather: "Cuir lacé",
    zigzag54: "Zigzag ’54", amber66: "Panneaux ambre ’66", flame02: "Flamme ’02", goldribbons14: "Moulinet doré ’14",
    redpixels18: "Pixels rouges ’18", starfinal: "Nuit étoilée", redstars08: "Étoiles rouges ’08", laceup30: "Lacé ’30",
    goldfinal06: "Finale dorée ’06", goldfinal10: "Bandes dorées ’10", goldwaves22: "Vagues dorées ’22",
    goldflow26: "Flux doré ’26", silverstars11: "Étoiles argentées ’11", explorer: "Ballon Explorateur",
    perfect: "Ballon Parfait", season3: "Ballon Saison 3",
  },
  bundle: { worldClassics: "Classiques mondiaux", vintageClassics: "Classiques vintage", partyMoves: "Pas de fête" },
};

const ka: NameTable = {
  celebration: {
    classic: "კლასიკური ნახტომი", heart: "ხელებით გული", aeroplane: "თვითმფრინავი", shaka: "შაკა", phone: "სატელეფონო ზარი",
    robot: "რობოტი", samba: "სამბას ნაბიჯები", dab: "ორმაგი დაბი", zen: "ზენ დაჩოქება", cradle: "აკვნის რწევა",
    ear: "ხელი ყურთან", sky: "ცისკენ", archer: "მშვილდოსანი", siu: "ნახტომი და ბრუნი", cornerflag: "კუთხის დროშა",
  },
  tifo: {
    "matchday-mix": "მატჩის დღის მიქსი", "flag-wave": "დროშების ფრიალი", "paper-rain": "ქაღალდის წვიმა",
    "scarf-twirl": "შარფების ტრიალი", "big-clap": "დიდი ტაში", hoops: "ზოლები", "scarf-wall": "შარფების კედელი",
    "torch-wave": "ფარნების ტალღა", "twelfth-man": "მეთორმეტე მოთამაშე", "sinister-eyes": "ბოროტი თვალები",
    inferno: "ჯოჯოხეთი", lookout: "მზვერავი", "devil-reveal": "ეშმაკის გამოჩენა", "roaring-lion": "მღრიალე ლომი",
    "boxer-victory": "მოკრივის გამარჯვება", "cannon-goal": "ზარბაზანი კარში", "giant-scarf": "გიგანტური შარფი",
    "matrix-save": "მატრიცის მოგერიება", "power-hero": "გაძლიერებული გმირი", "lions-cup": "ლომების თასი",
  },
  ball: {
    classic: "კლასიკური", classicred: "კლასიკური წითელი", classicblue: "კლასიკური ლურჯი", classicgreen: "კლასიკური მწვანე",
    classicblack: "კლასიკური შავი", quizball: "Quizball", winter: "კაშკაშა ზამთარი", pixels18: "პიქსელები '18",
    white74: "სრულიად თეთრი '74", streaks16: "შტრიხები '16", silverstream00: "ვერცხლისფერი ტრიადები '00",
    triads78: "სამკუთხედები '78", aztec86: "მოზაიკა '86", lions90: "მედალიონები '90", tricolour98: "სამი ფერი '98",
    propeller06: "პროპელერი '06", triangles10: "თერთმეტი ზოლი '10", ribbons14: "ფრფენა '14", waves22: "ტალღები '22",
    flow26: "ნაკადი '26", snoworange: "თოვლის ნარინჯისფერი", orbits94: "ორბიტები '94",
    silversweep04: "ვერცხლისფერი რკალები '04", dots08: "წერტილები '08", brushstrokes12: "ფუნჯის მონასმები '12",
    lines20: "ხაზები '20", wings24: "ფრთები '24", leather: "ზონრიანი ტყავი", zigzag54: "ზიგზაგი '54",
    amber66: "ქარვისფერი პანელები '66", flame02: "ალი '02", goldribbons14: "ოქროს ფრფენა '14",
    redpixels18: "წითელი პიქსელები '18", starfinal: "ვარსკვლავიანი ღამე", redstars08: "წითელი ვარსკვლავები '08",
    laceup30: "ზონრიანი '30", goldfinal06: "ოქროს ფინალი '06", goldfinal10: "ოქროს ზოლები '10",
    goldwaves22: "ოქროს ტალღები '22", goldflow26: "ოქროს ნაკადი '26", silverstars11: "ვერცხლის ვარსკვლავები '11",
    explorer: "მკვლევრის ბურთი", perfect: "იდეალური ბურთი", season3: "მე-3 სეზონის ბურთი",
  },
  bundle: { worldClassics: "მსოფლიო კლასიკა", vintageClassics: "ვინტაჟური კლასიკა", partyMoves: "საზეიმო მოძრაობები" },
};

const pt: NameTable = {
  celebration: {
    classic: "Salto clássico", heart: "Coração com as mãos", aeroplane: "Aviãozinho", shaka: "Sinal hang loose",
    phone: "Telefonema", robot: "O robô", samba: "Passos de samba", dab: "Dab duplo", zen: "Joelhos zen",
    cradle: "Embalar o bebê", ear: "Mão na orelha", sky: "Para o céu", archer: "O arqueiro", siu: "Salto e giro",
    cornerflag: "Bandeirinha de escanteio",
  },
  tifo: {
    "matchday-mix": "Mix do dia de jogo", "flag-wave": "Bandeiras ao vento", "paper-rain": "Chuva de papel",
    "scarf-twirl": "Cachecóis girando", "big-clap": "Grande aplauso", hoops: "Listras", "scarf-wall": "Muro de cachecóis",
    "torch-wave": "Onda de lanternas", "twelfth-man": "O 12º jogador", "sinister-eyes": "Olhos sinistros",
    inferno: "Inferno", lookout: "O vigia", "devil-reveal": "O diabo aparece", "roaring-lion": "Leão rugindo",
    "boxer-victory": "Vitória do boxeador", "cannon-goal": "Canhão no gol", "giant-scarf": "Cachecol gigante",
    "matrix-save": "Defesa Matrix", "power-hero": "Herói turbinado", "lions-cup": "A taça dos leões",
  },
  ball: {
    classic: "Clássica", classicred: "Clássica vermelha", classicblue: "Clássica azul", classicgreen: "Clássica verde",
    classicblack: "Clássica preta", quizball: "Quizball", winter: "Inverno neon", pixels18: "Pixelada '18",
    white74: "Toda branca '74", streaks16: "Riscos '16", silverstream00: "Tríades prateadas '00", triads78: "Triângulos '78",
    aztec86: "Mosaico '86", lions90: "Medalhões '90", tricolour98: "Três cores '98", propeller06: "Hélice '06",
    triangles10: "Onze listras '10", ribbons14: "Cata-vento '14", waves22: "Ondas '22", flow26: "Fluxo '26",
    snoworange: "Laranja neve", orbits94: "Órbitas '94", silversweep04: "Curvas prateadas '04", dots08: "Bolinhas '08",
    brushstrokes12: "Pinceladas '12", lines20: "Linhas '20", wings24: "Asas '24", leather: "Couro com cadarço",
    zigzag54: "Zigue-zague '54", amber66: "Painéis âmbar '66", flame02: "Chama '02", goldribbons14: "Cata-vento dourado '14",
    redpixels18: "Pixelada vermelha '18", starfinal: "Noite estrelada", redstars08: "Estrelas vermelhas '08",
    laceup30: "De cadarço '30", goldfinal06: "Final dourada '06", goldfinal10: "Listras douradas '10",
    goldwaves22: "Ondas douradas '22", goldflow26: "Fluxo dourado '26", silverstars11: "Estrelas prateadas '11",
    explorer: "Bola Exploradora", perfect: "Bola Perfeita", season3: "Bola Temporada 3",
  },
  bundle: { worldClassics: "Clássicos mundiais", vintageClassics: "Clássicos vintage", partyMoves: "Passos de festa" },
};

const ru: NameTable = {
  celebration: {
    classic: "Классический прыжок", heart: "Сердце руками", aeroplane: "Самолёт", shaka: "Шака", phone: "Звонок",
    robot: "Робот", samba: "Шаги самбы", dab: "Двойной дэб", zen: "Дзен на коленях", cradle: "Колыбель",
    ear: "Ладонь к уху", sky: "К небу", archer: "Лучник", siu: "Прыжок с разворотом", cornerflag: "Угловой флажок",
  },
  tifo: {
    "matchday-mix": "Микс игрового дня", "flag-wave": "Волна флагов", "paper-rain": "Бумажный дождь",
    "scarf-twirl": "Вращение шарфов", "big-clap": "Большие хлопки", hoops: "Полосы", "scarf-wall": "Стена шарфов",
    "torch-wave": "Волна фонариков", "twelfth-man": "Двенадцатый игрок", "sinister-eyes": "Зловещие глаза", inferno: "Ад",
    lookout: "Дозорный", "devil-reveal": "Появление дьявола", "roaring-lion": "Рычащий лев", "boxer-victory": "Победа боксёра",
    "cannon-goal": "Пушка по воротам", "giant-scarf": "Гигантский шарф", "matrix-save": "Сейв из «Матрицы»",
    "power-hero": "Заряженный герой", "lions-cup": "Кубок львов",
  },
  ball: {
    classic: "Классика", classicred: "Классический красный", classicblue: "Классический синий",
    classicgreen: "Классический зелёный", classicblack: "Классический чёрный", quizball: "Quizball", winter: "Яркая зима",
    pixels18: "Пиксели '18", white74: "Весь белый '74", streaks16: "Штрихи '16", silverstream00: "Серебряные триады '00",
    triads78: "Треугольники '78", aztec86: "Мозаика '86", lions90: "Медальоны '90", tricolour98: "Три цвета '98",
    propeller06: "Пропеллер '06", triangles10: "Одиннадцать полос '10", ribbons14: "Вертушка '14", waves22: "Волны '22",
    flow26: "Поток '26", snoworange: "Снежный оранжевый", orbits94: "Орбиты '94", silversweep04: "Серебряные дуги '04",
    dots08: "Точки '08", brushstrokes12: "Мазки '12", lines20: "Линии '20", wings24: "Крылья '24",
    leather: "Кожа со шнуровкой", zigzag54: "Зигзаг '54", amber66: "Янтарные панели '66", flame02: "Пламя '02",
    goldribbons14: "Золотая вертушка '14", redpixels18: "Красные пиксели '18", starfinal: "Звёздная ночь",
    redstars08: "Красные звёзды '08", laceup30: "Со шнуровкой '30", goldfinal06: "Золотой финал '06",
    goldfinal10: "Золотые полосы '10", goldwaves22: "Золотые волны '22", goldflow26: "Золотой поток '26",
    silverstars11: "Серебряные звёзды '11", explorer: "Мяч исследователя", perfect: "Идеальный мяч", season3: "Мяч 3-го сезона",
  },
  bundle: { worldClassics: "Мировая классика", vintageClassics: "Винтажная классика", partyMoves: "Праздничные движения" },
};

const tr: NameTable = {
  celebration: {
    classic: "Klasik Zıplama", heart: "Elle Kalp", aeroplane: "Uçak", shaka: "Shaka Selamı", phone: "Telefon",
    robot: "Robot", samba: "Samba Adımları", dab: "Çifte Dab", zen: "Zen Diz Çökme", cradle: "Beşik Sallama",
    ear: "El Kulakta", sky: "Gökyüzüne", archer: "Okçu", siu: "Zıpla ve Dön", cornerflag: "Korner Bayrağı",
  },
  tifo: {
    "matchday-mix": "Maç Günü Karması", "flag-wave": "Bayrak Dalgası", "paper-rain": "Kağıt Yağmuru",
    "scarf-twirl": "Atkı Çevirme", "big-clap": "Büyük Alkış", hoops: "Çizgiler", "scarf-wall": "Atkı Duvarı",
    "torch-wave": "Işık Dalgası", "twelfth-man": "12. Adam", "sinister-eyes": "Uğursuz Gözler", inferno: "Cehennem",
    lookout: "Gözcü", "devil-reveal": "Şeytan Belirir", "roaring-lion": "Kükreyen Aslan", "boxer-victory": "Boksörün Zaferi",
    "cannon-goal": "Kaleye Gülle", "giant-scarf": "Dev Atkı", "matrix-save": "Matrix Kurtarışı",
    "power-hero": "Güçlenen Kahraman", "lions-cup": "Aslanların Kupası",
  },
  ball: {
    classic: "Klasik", classicred: "Klasik Kırmızı", classicblue: "Klasik Mavi", classicgreen: "Klasik Yeşil",
    classicblack: "Klasik Siyah", quizball: "Quizball", winter: "Parlak Kış", pixels18: "Pikseller '18",
    white74: "Bembeyaz '74", streaks16: "Şeritler '16", silverstream00: "Gümüş Üçlüler '00", triads78: "Üçgenler '78",
    aztec86: "Mozaik '86", lions90: "Madalyonlar '90", tricolour98: "Üç Renk '98", propeller06: "Pervane '06",
    triangles10: "On Bir Şerit '10", ribbons14: "Fırıldak '14", waves22: "Dalgalar '22", flow26: "Akış '26",
    snoworange: "Kar Turuncusu", orbits94: "Yörüngeler '94", silversweep04: "Gümüş Kavisler '04", dots08: "Noktalar '08",
    brushstrokes12: "Fırça Darbeleri '12", lines20: "Çizgiler '20", wings24: "Kanatlar '24", leather: "Bağcıklı Deri",
    zigzag54: "Zikzak '54", amber66: "Kehribar Paneller '66", flame02: "Alev '02", goldribbons14: "Altın Fırıldak '14",
    redpixels18: "Kırmızı Pikseller '18", starfinal: "Yıldızlı Gece", redstars08: "Kırmızı Yıldızlar '08",
    laceup30: "Bağcıklı '30", goldfinal06: "Altın Final '06", goldfinal10: "Altın Şeritler '10",
    goldwaves22: "Altın Dalgalar '22", goldflow26: "Altın Akış '26", silverstars11: "Gümüş Yıldızlar '11",
    explorer: "Kâşif Topu", perfect: "Kusursuz Top", season3: "3. Sezon Topu",
  },
  bundle: { worldClassics: "Dünya Klasikleri", vintageClassics: "Eski Usul Klasikler", partyMoves: "Parti Hareketleri" },
};

export const COSMETIC_NAMES: Readonly<Record<Exclude<Locale, "en">, NameTable>> = { de, el, es, fr, it, id, ar, ka, pt, ru, tr };

/** The English (registry) name of a shop item or bundle; null for an id this build doesn't sell. */
function englishName(kind: NameKind, id: string): string | null {
  if (kind === "bundle") return BUNDLES.find((b) => b.id === id)?.name ?? null;
  return findItem(kind, id)?.name ?? null;
}

/** A Quiz Match cosmetic's name in `locale`, else its English name; null for an id this build doesn't know. */
export function cosmeticName(kind: NameKind, id: string, locale: string): string | null {
  const local = locale === "en" ? undefined : COSMETIC_NAMES[locale as Exclude<Locale, "en">]?.[kind]?.[id];
  return local ?? englishName(kind, id);
}
