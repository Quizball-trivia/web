"use client";

import { useCallback } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import type { Locale } from "@/lib/i18n/locale-config";
import type { MessageKey } from "@/lib/i18n/messages";
import { fill as fillText } from "@/features/flair/copy";
import type { RoadHelpline, RoadItemId, RoadSlot } from "./road";

/** Item names for the Road's own set; titles and badges take their names from the flair copy. */
type NamedItem = Exclude<RoadItemId, "season-regular" | "road-finisher" | "road-badge">;

export interface RoadCopy {
  season: string;
  roadLevel: string;
  nextItem: string;
  xpLeft: string;
  /** "~{n} games" by plural category (Intl.PluralRules); `other` is the fallback. */
  games: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
  allItems: string;
  roadComplete: string;
  complete: string;
  xpOf: string;
  unlocked: string;
  collected: string;
  equip: string;
  equipSoon: string;
  coins: string;
  coinsNote: string;
  helpline: string;
  helplineNote: string;
  start: string;
  startNote: string;
  stamp: string;
  neverSold: string;
  levels: string;
  prev: string;
  next: string;
  you: string;
  locked: string;
  viewRoad: string;
  guestPitch: string;
  signUp: string;
  free: string;
  admitOne: string;
  lv: string;
  slots: Record<RoadSlot, string>;
  items: Record<NamedItem, string>;
  helplines: Record<RoadHelpline, string>;
  badgeUpgrades: string;
}

const en: RoadCopy = {
  season: "Season 3",
  roadLevel: "Level {n}",
  nextItem: "Next item: {item} (L{level})",
  xpLeft: "{n} XP left",
  games: { one: "~{n} game", other: "~{n} games" },
  allItems: "Every pass item is yours",
  roadComplete: "Season Pass complete",
  complete: "Complete",
  xpOf: "{xp} / {need} XP",
  unlocked: "Unlocked",
  collected: "Collected",
  equip: "Equip",
  equipSoon: "Pass items can be equipped once the Season Pass opens",
  coins: "{n} coins",
  coinsNote: "Coins for the store",
  helpline: "50/50 helpline",
  helplineNote: "For Kick Off · 100 coins instead if you haven't played Kick Off this season",
  start: "Start",
  startNote: "Every player starts here",
  stamp: "Season 3 Pass",
  neverSold: "Earned by level or with Premium · never sold on its own",
  levels: "Levels {from}–{to}",
  prev: "Previous levels",
  next: "Next levels",
  you: "You",
  locked: "Locked",
  viewRoad: "View Season Pass",
  guestPitch: "Play to unlock Season 3 rewards — free",
  signUp: "Sign up free",
  free: "Free",
  admitOne: "Admit one",
  lv: "L{n}",
  slots: { ball: "Ball", tifo: "Tifo", card_animation: "Card animation", celebration: "Celebration", frame: "Frame", stadium: "Stadium", badge: "Badge", title: "Title" },
  items: {
    "road-ball": "Floodlight Ball",
    "road-tifo": "Rising Star",
    "road-card-move": "Rainbow Header",
    "road-celebration": "Floodlight Slide",
    "road-ball-live": "Comet Ball",
    "road-card-move-gold": "Golden Juggle",
    "road-celebration-live": "Sky Scissor",
    "halfway-hero": "Halfway Hero",
    "road-tifo-live": "Floodlights On",
    "road-frame": "Season Pass Frame",
    "season3-road": "Season Pass Ball · S3",
    "road-stadium": "Season 3 Stadium",
    "road-finisher-look": "Pass Finisher Look",
    "road-finisher-celebration": "Finisher's Lift",
  },
  helplines: { fifty: "50/50", fans: "Ask the Fans", freeze: "Freeze Frame", second: "Second Ball" },
  badgeUpgrades: "Grades up: Silver at level 25, Gold at level 45",
};

const de: RoadCopy = {
  season: "Saison 3",
  roadLevel: "Stufe {n}",
  nextItem: "Nächstes Item: {item} (St. {level})",
  xpLeft: "noch {n} XP",
  games: { one: "~{n} Spiel", other: "~{n} Spiele" },
  allItems: "Alle Saisonpass-Items gehören dir",
  roadComplete: "Saisonpass geschafft",
  complete: "Geschafft",
  xpOf: "{xp} / {need} XP",
  unlocked: "Freigeschaltet",
  collected: "Erhalten",
  equip: "Anlegen",
  equipSoon: "Saisonpass-Items kannst du anlegen, sobald der Saisonpass startet",
  coins: "{n} Münzen",
  coinsNote: "Münzen für den Shop",
  helpline: "50:50-Joker",
  helplineNote: "Für Kick Off · stattdessen 100 Münzen, wenn du diese Saison kein Kick Off gespielt hast",
  start: "Start",
  startNote: "Hier startet jeder",
  stamp: "Saisonpass · Saison 3",
  neverSold: "Über Stufen oder mit Premium erhältlich · nie einzeln verkauft",
  levels: "Stufen {from}–{to}",
  prev: "Vorherige Stufen",
  next: "Nächste Stufen",
  you: "Du",
  locked: "Gesperrt",
  viewRoad: "Zum Saisonpass",
  guestPitch: "Spiel und schalte Belohnungen der Saison 3 frei – gratis",
  signUp: "Gratis registrieren",
  free: "Gratis",
  admitOne: "Einlass für eine Person",
  lv: "St. {n}",
  slots: { ball: "Ball", tifo: "Tifo", card_animation: "Karten-Animation", celebration: "Torjubel", frame: "Rahmen", stadium: "Stadion", badge: "Abzeichen", title: "Titel" },
  items: {
    "road-ball": "Flutlicht-Ball",
    "road-tifo": "Aufsteigender Stern",
    "road-card-move": "Regenbogen-Kopfball",
    "road-celebration": "Flutlicht-Rutscher",
    "road-ball-live": "Kometen-Ball",
    "road-card-move-gold": "Goldene Jonglage",
    "road-celebration-live": "Himmelsschere",
    "halfway-hero": "Held der Mittellinie",
    "road-tifo-live": "Flutlicht an",
    "road-frame": "Saisonpass-Rahmen",
    "season3-road": "Saisonpass-Ball · S3",
    "road-stadium": "Saison-3-Stadion",
    "road-finisher-look": "Look „Ziel erreicht“",
    "road-finisher-celebration": "Pokal in die Höhe",
  },
  helplines: { fifty: "50:50", fans: "Frag die Fans", freeze: "Standbild", second: "Zweiter Ball" },
  badgeUpgrades: "Steigt auf: Silber auf Stufe 25, Gold auf Stufe 45",
};

const el: RoadCopy = {
  season: "Σεζόν 3",
  roadLevel: "Επίπεδο {n}",
  nextItem: "Επόμενο αντικείμενο: {item} (Ε{level})",
  xpLeft: "απομένουν {n} XP",
  games: { one: "~{n} παιχνίδι", other: "~{n} παιχνίδια" },
  allItems: "Όλα τα αντικείμενα του πάσου είναι δικά σου",
  roadComplete: "Το Πάσο σεζόν ολοκληρώθηκε",
  complete: "Ολοκληρώθηκε",
  xpOf: "{xp} / {need} XP",
  unlocked: "Ξεκλειδώθηκε",
  collected: "Παραλήφθηκε",
  equip: "Εξόπλισε",
  equipSoon: "Τα αντικείμενα του πάσου εξοπλίζονται μόλις ανοίξει το Πάσο σεζόν",
  coins: "{n} νομίσματα",
  coinsNote: "Νομίσματα για το κατάστημα",
  helpline: "Βοήθεια 50/50",
  helplineNote: "Για το Kick Off · 100 νομίσματα αντί γι' αυτό αν δεν έπαιξες Kick Off αυτή τη σεζόν",
  start: "Αρχή",
  startNote: "Όλοι ξεκινούν από εδώ",
  stamp: "Πάσο σεζόν 3",
  neverSold: "Κερδίζεται με επίπεδα ή με Premium · δεν πωλείται μεμονωμένα",
  levels: "Επίπεδα {from}–{to}",
  prev: "Προηγούμενα επίπεδα",
  next: "Επόμενα επίπεδα",
  you: "Εσύ",
  locked: "Κλειδωμένο",
  viewRoad: "Δες το Πάσο σεζόν",
  guestPitch: "Παίξε και ξεκλείδωσε ανταμοιβές της Σεζόν 3 — δωρεάν",
  signUp: "Δωρεάν εγγραφή",
  free: "Δωρεάν",
  admitOne: "Είσοδος ενός ατόμου",
  lv: "Ε{n}",
  slots: { ball: "Μπάλα", tifo: "Τίφο", card_animation: "Κίνηση κάρτας", celebration: "Πανηγυρισμός", frame: "Κορνίζα", stadium: "Γήπεδο", badge: "Σήμα", title: "Τίτλος" },
  items: {
    "road-ball": "Μπάλα προβολέων",
    "road-tifo": "Ανερχόμενο αστέρι",
    "road-card-move": "Ουράνιο τόξο στο κεφάλι",
    "road-celebration": "Γλίστρημα προβολέων",
    "road-ball-live": "Μπάλα κομήτης",
    "road-card-move-gold": "Χρυσό τζαγκλ",
    "road-celebration-live": "Ψαλίδι στον ουρανό",
    "halfway-hero": "Ήρωας της σέντρας",
    "road-tifo-live": "Ανάβουν οι προβολείς",
    "road-frame": "Κορνίζα Πάσου σεζόν",
    "season3-road": "Μπάλα Πάσου σεζόν · S3",
    "road-stadium": "Στάδιο Σεζόν 3",
    "road-finisher-look": "Εμφάνιση «Ολοκλήρωση πάσου»",
    "road-finisher-celebration": "Σήκωμα κούπας",
  },
  helplines: { fifty: "50/50", fans: "Ρώτα τους οπαδούς", freeze: "Πάγωμα", second: "Δεύτερη μπάλα" },
  badgeUpgrades: "Αναβαθμίζεται: Ασημένιο στο επίπεδο 25, Χρυσό στο 45",
};

const es: RoadCopy = {
  season: "Temporada 3",
  roadLevel: "Nivel {n}",
  nextItem: "Próximo objeto: {item} (N{level})",
  xpLeft: "faltan {n} XP",
  games: { one: "~{n} partida", other: "~{n} partidas" },
  allItems: "Todos los objetos del pase son tuyos",
  roadComplete: "Pase de temporada completado",
  complete: "Completado",
  xpOf: "{xp} / {need} XP",
  unlocked: "Desbloqueado",
  collected: "Recibido",
  equip: "Equipar",
  equipSoon: "Los objetos del pase se podrán equipar cuando abra el Pase de temporada",
  coins: "{n} monedas",
  coinsNote: "Monedas para la tienda",
  helpline: "Comodín 50/50",
  helplineNote: "Para Kick Off · 100 monedas en su lugar si no has jugado Kick Off esta temporada",
  start: "Salida",
  startNote: "Todos empiezan aquí",
  stamp: "Pase de la temporada 3",
  neverSold: "Se gana por nivel o con Premium · nunca se vende por separado",
  levels: "Niveles {from}–{to}",
  prev: "Niveles anteriores",
  next: "Niveles siguientes",
  you: "Tú",
  locked: "Bloqueado",
  viewRoad: "Ver el Pase de temporada",
  guestPitch: "Juega y desbloquea recompensas de la Temporada 3, gratis",
  signUp: "Regístrate gratis",
  free: "Gratis",
  admitOne: "Entrada individual",
  lv: "N{n}",
  slots: { ball: "Balón", tifo: "Tifo", card_animation: "Animación de carta", celebration: "Celebración", frame: "Marco", stadium: "Estadio", badge: "Insignia", title: "Título" },
  items: {
    "road-ball": "Balón Focos",
    "road-tifo": "Estrella Naciente",
    "road-card-move": "Arcoíris de cabeza",
    "road-celebration": "Deslizada Focos",
    "road-ball-live": "Balón Cometa",
    "road-card-move-gold": "Toques de oro",
    "road-celebration-live": "Tijera al Cielo",
    "halfway-hero": "Héroe de medio campo",
    "road-tifo-live": "Se Encienden los Focos",
    "road-frame": "Marco del Pase de temporada",
    "season3-road": "Balón del Pase de temporada · S3",
    "road-stadium": "Estadio Temporada 3",
    "road-finisher-look": "Look Pase completado",
    "road-finisher-celebration": "Levantar la Copa",
  },
  helplines: { fifty: "50/50", fans: "Pregunta a la grada", freeze: "Congelar", second: "Segunda pelota" },
  badgeUpgrades: "Sube de grado: Plata en el nivel 25, Oro en el 45",
};

const fr: RoadCopy = {
  season: "Saison 3",
  roadLevel: "Niveau {n}",
  nextItem: "Prochain objet : {item} (N{level})",
  xpLeft: "encore {n} XP",
  games: { one: "~{n} partie", other: "~{n} parties" },
  allItems: "Tous les objets du pass sont à toi",
  roadComplete: "Pass de saison terminé",
  complete: "Terminée",
  xpOf: "{xp} / {need} XP",
  unlocked: "Débloqué",
  collected: "Reçu",
  equip: "Équiper",
  equipSoon: "Les objets du pass pourront être équipés à l’ouverture du Pass de saison",
  coins: "{n} pièces",
  coinsNote: "Des pièces pour la boutique",
  helpline: "Joker 50/50",
  helplineNote: "Pour Kick Off · 100 pièces à la place si tu n’as pas joué à Kick Off cette saison",
  start: "Départ",
  startNote: "Tout le monde commence ici",
  stamp: "Pass de la saison 3",
  neverSold: "Gagné par niveau ou avec Premium · jamais vendu à l’unité",
  levels: "Niveaux {from}–{to}",
  prev: "Niveaux précédents",
  next: "Niveaux suivants",
  you: "Toi",
  locked: "Verrouillé",
  viewRoad: "Voir le Pass de saison",
  guestPitch: "Joue pour débloquer les récompenses de la saison 3, gratuitement",
  signUp: "Inscription gratuite",
  free: "Gratuit",
  admitOne: "Entrée une personne",
  lv: "N{n}",
  slots: { ball: "Ballon", tifo: "Tifo", card_animation: "Animation de carte", celebration: "Célébration", frame: "Cadre", stadium: "Stade", badge: "Badge", title: "Titre" },
  items: {
    "road-ball": "Ballon Projecteurs",
    "road-tifo": "Étoile Montante",
    "road-card-move": "Sombrero sur la tête",
    "road-celebration": "Glissade Projecteurs",
    "road-ball-live": "Ballon Comète",
    "road-card-move-gold": "Jongles en or",
    "road-celebration-live": "Ciseaux Célestes",
    "halfway-hero": "Héros du milieu",
    "road-tifo-live": "Projecteurs Allumés",
    "road-frame": "Cadre Pass de saison",
    "season3-road": "Ballon Pass de saison · S3",
    "road-stadium": "Stade Saison 3",
    "road-finisher-look": "Look Pass terminé",
    "road-finisher-celebration": "Coupe Brandie",
  },
  helplines: { fifty: "50/50", fans: "Demande aux fans", freeze: "Arrêt sur image", second: "Deuxième ballon" },
  badgeUpgrades: "Évolue : Argent au niveau 25, Or au 45",
};

const ka: RoadCopy = {
  season: "სეზონი 3",
  roadLevel: "დონე {n}",
  nextItem: "შემდეგი ნივთი: {item} (დ{level})",
  xpLeft: "დარჩა {n} XP",
  games: { other: "~{n} თამაში" },
  allItems: "საშვის ყველა ნივთი შენია",
  roadComplete: "სეზონის საშვი დასრულდა",
  complete: "დასრულდა",
  xpOf: "{xp} / {need} XP",
  unlocked: "გახსნილია",
  collected: "მიღებულია",
  equip: "მორგება",
  equipSoon: "საშვის ნივთების მორგება შესაძლებელი იქნება, როცა სეზონის საშვი გაიხსნება",
  coins: "{n} მონეტა",
  coinsNote: "მონეტები მაღაზიისთვის",
  helpline: "50/50 დახმარება",
  helplineNote: "Kick Off-ისთვის · თუ ამ სეზონში Kick Off არ გითამაშია, მის ნაცვლად 100 მონეტა",
  start: "სტარტი",
  startNote: "აქედან იწყებს ყველა",
  stamp: "სეზონი 3-ის საშვი",
  neverSold: "მოიპოვება დონით ან პრემიუმით · ცალკე არასდროს იყიდება",
  levels: "დონეები {from}–{to}",
  prev: "წინა დონეები",
  next: "შემდეგი დონეები",
  you: "შენ",
  locked: "დაკეტილია",
  viewRoad: "სეზონის საშვის ნახვა",
  guestPitch: "ითამაშე და გახსენი მე-3 სეზონის ჯილდოები — უფასოდ",
  signUp: "უფასო რეგისტრაცია",
  free: "უფასო",
  admitOne: "ერთი ადამიანის ბილეთი",
  lv: "დ{n}",
  slots: { ball: "ბურთი", tifo: "ტიფო", card_animation: "ბარათის ანიმაცია", celebration: "აღნიშვნა", frame: "ჩარჩო", stadium: "სტადიონი", badge: "ბეიჯი", title: "ტიტული" },
  items: {
    "road-ball": "პროჟექტორის ბურთი",
    "road-tifo": "ამომავალი ვარსკვლავი",
    "road-card-move": "ცისარტყელა თავზე",
    "road-celebration": "პროჟექტორის სრიალი",
    "road-ball-live": "კომეტის ბურთი",
    "road-card-move-gold": "ოქროს ჟონგლიორობა",
    "road-celebration-live": "ცის მაკრატელი",
    "halfway-hero": "შუა ხაზის გმირი",
    "road-tifo-live": "ინთება პროჟექტორები",
    "road-frame": "სეზონის საშვის ჩარჩო",
    "season3-road": "სეზონის საშვის ბურთი · S3",
    "road-stadium": "მე-3 სეზონის სტადიონი",
    "road-finisher-look": "„საშვის დამასრულებლის“ იერი",
    "road-finisher-celebration": "თასის აწევა",
  },
  helplines: { fifty: "50/50", fans: "ჰკითხე გულშემატკივრებს", freeze: "გაყინვა", second: "მეორე ბურთი" },
  badgeUpgrades: "ძლიერდება: ვერცხლი 25-ე დონეზე, ოქრო 45-ზე",
};

const pt: RoadCopy = {
  season: "Temporada 3",
  roadLevel: "Nível {n}",
  nextItem: "Próximo item: {item} (N{level})",
  xpLeft: "faltam {n} XP",
  games: { one: "~{n} partida", other: "~{n} partidas" },
  allItems: "Todos os itens do passe são seus",
  roadComplete: "Passe de temporada concluído",
  complete: "Concluída",
  xpOf: "{xp} / {need} XP",
  unlocked: "Desbloqueado",
  collected: "Recebido",
  equip: "Equipar",
  equipSoon: "Os itens do passe poderão ser equipados quando o Passe de temporada abrir",
  coins: "{n} moedas",
  coinsNote: "Moedas para a loja",
  helpline: "Ajuda 50/50",
  helplineNote: "Para o Kick Off · 100 moedas no lugar se você não jogou Kick Off nesta temporada",
  start: "Largada",
  startNote: "Todo mundo começa aqui",
  stamp: "Passe da temporada 3",
  neverSold: "Conquistado por nível ou com Premium · nunca vendido sozinho",
  levels: "Níveis {from}–{to}",
  prev: "Níveis anteriores",
  next: "Próximos níveis",
  you: "Você",
  locked: "Bloqueado",
  viewRoad: "Ver o Passe de temporada",
  guestPitch: "Jogue para liberar recompensas da Temporada 3, grátis",
  signUp: "Cadastre-se grátis",
  free: "Grátis",
  admitOne: "Entrada individual",
  lv: "N{n}",
  slots: { ball: "Bola", tifo: "Mosaico", card_animation: "Animação de carta", celebration: "Comemoração", frame: "Moldura", stadium: "Estádio", badge: "Insígnia", title: "Título" },
  items: {
    "road-ball": "Bola Refletores",
    "road-tifo": "Estrela Nascente",
    "road-card-move": "Lambreta na cabeça",
    "road-celebration": "Carrinho Refletores",
    "road-ball-live": "Bola Cometa",
    "road-card-move-gold": "Embaixadinhas de ouro",
    "road-celebration-live": "Tesoura no Céu",
    "halfway-hero": "Herói do meio-campo",
    "road-tifo-live": "Refletores Acesos",
    "road-frame": "Moldura do Passe de temporada",
    "season3-road": "Bola do Passe de temporada · S3",
    "road-stadium": "Estádio Temporada 3",
    "road-finisher-look": "Visual Fim do passe",
    "road-finisher-celebration": "Taça no Alto",
  },
  helplines: { fifty: "50/50", fans: "Pergunte à torcida", freeze: "Congelar", second: "Segunda bola" },
  badgeUpgrades: "Evolui: Prata no nível 25, Ouro no 45",
};

const ru: RoadCopy = {
  season: "Сезон 3",
  roadLevel: "Уровень {n}",
  nextItem: "Следующий предмет: {item} (ур. {level})",
  xpLeft: "осталось {n} XP",
  games: { one: "~{n} игра", few: "~{n} игры", many: "~{n} игр", other: "~{n} игры" },
  allItems: "Все предметы пропуска — твои",
  roadComplete: "Сезонный пропуск пройден",
  complete: "Пройдено",
  xpOf: "{xp} / {need} XP",
  unlocked: "Открыто",
  collected: "Получено",
  equip: "Надеть",
  equipSoon: "Предметы пропуска можно будет надеть, когда откроется Сезонный пропуск",
  coins: "{n} монет",
  coinsNote: "Монеты для магазина",
  helpline: "Подсказка 50/50",
  helplineNote: "Для Kick Off · вместо неё 100 монет, если ты не играл в Kick Off в этом сезоне",
  start: "Старт",
  startNote: "Здесь начинают все",
  stamp: "Пропуск сезона 3",
  neverSold: "Зарабатывается уровнями или с Премиумом · отдельно не продаётся",
  levels: "Уровни {from}–{to}",
  prev: "Предыдущие уровни",
  next: "Следующие уровни",
  you: "Ты",
  locked: "Закрыто",
  viewRoad: "Открыть Сезонный пропуск",
  guestPitch: "Играй и открывай награды 3-го сезона — бесплатно",
  signUp: "Регистрация бесплатно",
  free: "Бесплатно",
  admitOne: "Вход на одного",
  lv: "ур. {n}",
  slots: { ball: "Мяч", tifo: "Тифо", card_animation: "Анимация карточки", celebration: "Празднование", frame: "Рамка", stadium: "Стадион", badge: "Значок", title: "Титул" },
  items: {
    "road-ball": "Мяч «Прожектор»",
    "road-tifo": "Восходящая звезда",
    "road-card-move": "Радуга на голову",
    "road-celebration": "Подкат под прожекторами",
    "road-ball-live": "Мяч «Комета»",
    "road-card-move-gold": "Золотая чеканка",
    "road-celebration-live": "Ножницы в небе",
    "halfway-hero": "Герой центра поля",
    "road-tifo-live": "Прожекторы зажглись",
    "road-frame": "Рамка Сезонного пропуска",
    "season3-road": "Мяч Сезонного пропуска · S3",
    "road-stadium": "Стадион 3-го сезона",
    "road-finisher-look": "Образ «Пропуск пройден»",
    "road-finisher-celebration": "Кубок над головой",
  },
  helplines: { fifty: "50/50", fans: "Спроси болельщиков", freeze: "Стоп-кадр", second: "Второй мяч" },
  badgeUpgrades: "Растёт: серебро на 25-м уровне, золото на 45-м",
};

const tr: RoadCopy = {
  season: "3. Sezon",
  roadLevel: "Seviye {n}",
  nextItem: "Sıradaki eşya: {item} ({level}. sv.)",
  xpLeft: "{n} XP kaldı",
  games: { other: "~{n} maç" },
  allItems: "Sezon Kartının tüm eşyaları senin",
  roadComplete: "Sezon Kartı tamamlandı",
  complete: "Tamamlandı",
  xpOf: "{xp} / {need} XP",
  unlocked: "Açıldı",
  collected: "Alındı",
  equip: "Kuşan",
  equipSoon: "Kart eşyaları, Sezon Kartı açılınca kuşanılabilecek",
  coins: "{n} jeton",
  coinsNote: "Mağaza için jeton",
  helpline: "50/50 jokeri",
  helplineNote: "Kick Off için · bu sezon Kick Off oynamadıysan yerine 100 jeton",
  start: "Başlangıç",
  startNote: "Herkes buradan başlar",
  stamp: "3. Sezon Kartı",
  neverSold: "Seviye atlayarak ya da Premium ile kazanılır · tek başına satılmaz",
  levels: "Seviyeler {from}–{to}",
  prev: "Önceki seviyeler",
  next: "Sonraki seviyeler",
  you: "Sen",
  locked: "Kilitli",
  viewRoad: "Sezon Kartını gör",
  guestPitch: "Oyna, 3. Sezon ödüllerini aç — ücretsiz",
  signUp: "Ücretsiz kaydol",
  free: "Ücretsiz",
  admitOne: "Tek kişilik giriş",
  lv: "{n}. sv.",
  slots: { ball: "Top", tifo: "Koreografi", card_animation: "Kart animasyonu", celebration: "Gol sevinci", frame: "Çerçeve", stadium: "Stadyum", badge: "Rozet", title: "Unvan" },
  items: {
    "road-ball": "Projektör Topu",
    "road-tifo": "Yükselen Yıldız",
    "road-card-move": "Kafaya Gökkuşağı",
    "road-celebration": "Projektör Kayışı",
    "road-ball-live": "Kuyruklu Yıldız Topu",
    "road-card-move-gold": "Altın Sektirme",
    "road-celebration-live": "Gökyüzü Makası",
    "halfway-hero": "Orta Saha Kahramanı",
    "road-tifo-live": "Işıklar Yandı",
    "road-frame": "Sezon Kartı Çerçevesi",
    "season3-road": "Sezon Kartı Topu · S3",
    "road-stadium": "3. Sezon Stadyumu",
    "road-finisher-look": "Kartı Bitiren Görünümü",
    "road-finisher-celebration": "Kupayı Kaldır",
  },
  helplines: { fifty: "50/50", fans: "Taraftara Sor", freeze: "Donmuş Kare", second: "İkinci Top" },
  badgeUpgrades: "Yükselir: 25. seviyede Gümüş, 45. seviyede Altın",
};

export const ROAD_COPY: Record<Locale, RoadCopy> = { en, de, el, es, fr, ka, pt, ru, tr };

/** "~4 games" in the viewer's plural form. */
export function gamesText(copy: RoadCopy, locale: string, n: number): string {
  const form = copy.games[new Intl.PluralRules(locale).select(n)] ?? copy.games.other;
  return form.replace("{n}", n.toLocaleString(locale));
}

export function useRoadCopy(): { copy: RoadCopy; locale: Locale } {
  const { locale } = useLocale();
  return { copy: ROAD_COPY[locale] ?? en, locale };
}

export { fill } from "@/features/flair/copy";

/** Road strings in the shared message files (seasonRoad.*, profileS3.roadLevel); English until a locale carries them. */
export const ROAD_TEXT_EN = {
  "seasonRoad.equipped": "Equipped",
  "seasonRoad.equipFailed": "Couldn't equip it. Try again.",
  "seasonRoad.notOwned": "That item isn't in your collection yet",
  "seasonRoad.arriving": "Arriving soon",
  "seasonRoad.byPass": "Unlocked with Premium",
  "seasonRoad.unavailable": "The Season Road isn't open right now.",
  "seasonRoad.loadFailed": "Couldn't load your Season Road.",
  "seasonRoad.retry": "Try again",
  "profileS3.roadLevel": "Road level {n}",
  "profileS3.roadXp": "{xp} XP",
  "profileS3.roadXpLeft": "{n} XP to level {level}",
} as const;
export type RoadTextKey = keyof typeof ROAD_TEXT_EN;

export function useRoadText(): (key: RoadTextKey, params?: Record<string, string | number>) => string {
  const { t } = useLocale();
  return useCallback(
    (key, params) => {
      const text = t(key as MessageKey, params);
      return text === key ? fillText(ROAD_TEXT_EN[key], params ?? {}) : text;
    },
    [t],
  );
}
