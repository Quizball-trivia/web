/** Display names and alternate answers for the fixed, offline practice rosters. */
const names: Record<string, string> = {
  "Víctor Valdés": "فيكتور فالديز",
  "Dani Alves": "داني ألفيش",
  "Gerard Piqué": "جيرارد بيكيه",
  "Javier Mascherano": "خافيير ماسكيرانو",
  "Éric Abidal": "إريك أبيدال",
  "Sergio Busquets": "سيرجيو بوسكيتس",
  "Xavi": "تشافي",
  "Andrés Iniesta": "أندريس إنييستا",
  "Pedro": "بيدرو",
  "Lionel Messi": "ليونيل ميسي",
  "David Villa": "دافيد فيا",
  "Keylor Navas": "كيلور نافاس",
  "Dani Carvajal": "داني كارفاخال",
  "Raphaël Varane": "رافاييل فاران",
  "Sergio Ramos": "سيرخيو راموس",
  "Marcelo": "مارسيلو",
  "Casemiro": "كاسيميرو",
  "Toni Kroos": "توني كروس",
  "Luka Modrić": "لوكا مودريتش",
  "Isco": "إيسكو",
  "Karim Benzema": "كريم بنزيما",
  "Cristiano Ronaldo": "كريستيانو رونالدو",
  "Emiliano Martínez": "إيميليانو مارتينيز",
  "Nahuel Molina": "ناهويل مولينا",
  "Cristian Romero": "كريستيان روميرو",
  "Nicolás Otamendi": "نيكولاس أوتامندي",
  "Nicolás Tagliafico": "نيكولاس تاغليافيكو",
  "Rodrigo De Paul": "رودريغو دي بول",
  "Enzo Fernández": "إنزو فرنانديز",
  "Alexis Mac Allister": "أليكسيس ماك أليستر",
  "Julián Álvarez": "خوليان ألفاريز",
  "Ángel Di María": "أنخيل دي ماريا",
  "David Beckham": "ديفيد بيكهام",
  "Zinedine Zidane": "زين الدين زيدان",
  "Ronaldo Nazário": "رونالدو نازاريو",
  "Zlatan Ibrahimović": "زلاتان إبراهيموفيتش",
  "Andrea Pirlo": "أندريا بيرلو",
  "Thiago Alcântara": "تياغو ألكانتارا",
  "Alexis Sánchez": "أليكسيس سانشيز",
  "Luis Suárez": "لويس سواريز",
  "Philippe Coutinho": "فيليبي كوتينيو",
  "David Silva": "دافيد سيلفا",
  "Carlos Tévez": "كارلوس تيفيز",
  "Thierry Henry": "تييري هنري",
  "Samuel Eto'o": "صامويل إيتو",
  "Wesley Sneijder": "ويسلي شنايدر",
  "Paul Pogba": "بول بوغبا",
  "Arturo Vidal": "أرتورو فيدال",
  "Arjen Robben": "آريين روبن",
  "Kaká": "كاكا",
  "Robert Lewandowski": "روبرت ليفاندوفسكي",
  "James Rodríguez": "خاميس رودريغيز",
  "Cesc Fàbregas": "سيسك فابريغاس",
  "Edinson Cavani": "إدينسون كافاني",
  "Kylian Mbappé": "كيليان مبابي",
  "Erling Haaland": "إيرلينغ هالاند",
  "Neymar": "نيمار",
  "Gareth Bale": "غاريث بيل",
  "Khvicha Kvaratskhelia": "خفيتشا كفاراتسخيليا"
};

export function arabicDemoName(name: string): string {
  return names[name] ?? name;
}

export function arabicDemoAliases(name: string): string[] {
  const full = names[name];
  if (!full) return [];
  const surname = full.match(/(?:دي ماريا|دي بول|ماك أليستر|[^ ]+)$/u)?.[0];
  return surname && surname !== full ? [full, surname] : [full];
}
