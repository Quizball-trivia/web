import type { CampaignQuizLocale } from './campaignQuiz.routes';

export interface CampaignQuizGuide {
  eyebrow: string;
  heading: string;
  introduction: string;
  tips: string[];
  practiceSlug: string;
  practiceLabel: string;
}

type GuideLocale = Extract<CampaignQuizLocale, 'en' | 'es' | 'ka' | 'tr' | 'fr' | 'it' | 'id' | 'ar'>;

const GUIDES: Record<string, Partial<Record<GuideLocale, CampaignQuizGuide>>> = {
  'guess-the-player': {
    en: {
      eyebrow: 'Guess the player quiz tips',
      heading: 'How to guess a football player from the clues',
      introduction:
        'To guess the football player, treat every clue as a filter. Start with nationality, then use the club sequence. One unusual achievement can often confirm the answer.',
      tips: [
        'Start with nationality and position. Together they can remove most of the four choices before you use a club clue.',
        'Read clubs in order. A return spell, loan or move between leagues is often more useful than the biggest club in the list.',
        'Use trophies and records as confirmation. Distinctive achievements are strong clues, but check that they fit the full career.',
        'Replay with a fresh set. Repetition helps you connect players to career routes instead of memorising one answer.',
      ],
      practiceSlug: 'career-path',
      practiceLabel: 'Practise with the Football Career Path quiz',
    },
    es: {
      eyebrow: 'Consejos para Adivina el jugador',
      heading: 'Cómo adivinar el futbolista a partir de las pistas',
      introduction:
        'Usa cada pista como un filtro. La nacionalidad reduce las opciones, la secuencia de clubes las acota todavía más y un logro poco habitual suele revelar al jugador.',
      tips: [
        'Empieza por la nacionalidad y la posición. Juntas pueden descartar casi todas las opciones antes de mirar los clubes.',
        'Lee los clubes en orden. Una cesión, una segunda etapa o un cambio de liga suele ser más útil que el club más famoso.',
        'Usa títulos y récords para confirmar. Los logros especiales son buenas pistas, pero deben encajar con toda la trayectoria.',
        'Vuelve a jugar con un grupo nuevo. La repetición ayuda a relacionar futbolistas y carreras sin memorizar una sola respuesta.',
      ],
      practiceSlug: 'career-path',
      practiceLabel: 'Practica con el quiz de trayectorias de futbolistas',
    },
    ka: {
      eyebrow: '„გამოიცანი ფეხბურთელი“ — ქვიზის რჩევები',
      heading: 'როგორ გამოიცნო ფეხბურთელი მინიშნებებით',
      introduction:
        'ფეხბურთელის გამოსაცნობად ყოველი მინიშნება ვარიანტების შესავიწროებლად გამოიყენე. დაიწყე ეროვნებით, შემდეგ კი კლუბების მიმდევრობას დააკვირდი. ერთი უჩვეულო მიღწევა ხშირად პასუხის დადასტურებაში გეხმარება.',
      tips: [
        'ეროვნებითა და პოზიციით დაიწყე. მათი დახმარებით კლუბის მინიშნების გამოყენებამდე ოთხი ვარიანტიდან უმეტესობას გამორიცხავ.',
        'კლუბებს თანმიმდევრობით დააკვირდი. იმავე კლუბში დაბრუნება, იჯარა ან ლიგებს შორის გადასვლა ხშირად სიაში ყველაზე ცნობილი კლუბის ცოდნაზე სასარგებლოა.',
        'ტიტულები და რეკორდები პასუხის დასადასტურებლად გამოიყენე. გამორჩეული მიღწევები ძლიერი მინიშნებებია, მაგრამ გადაამოწმე, რომ ფეხბურთელის მთელ კარიერას შეესაბამება.',
        'ქვიზი ახალი მინიშნებებით თავიდან ითამაშე. განმეორება დაგეხმარება, ფეხბურთელები კარიერის გზებს დაუკავშირო და ერთი პასუხი არ დაიზეპირო.',
      ],
      practiceSlug: 'career-path',
      practiceLabel: 'ივარჯიშე ქვიზში „გამოიცანი ფეხბურთელი კარიერით“',
    },
    tr: {
      eyebrow: 'Futbolcu Bilmece için ipuçları',
      heading: 'İpuçlarından futbolcu tahmin etme',
      introduction:
        'Futbolcu tahmin ederken her ipucunu seçenekleri elemek için kullan. Önce milliyetine bak, sonra kulüp sırasını incele. Alışılmadık bir başarı çoğu zaman cevabı doğrulayabilir.',
      tips: [
        'Milliyet ve mevkiden başla. Bu ikisi, kulüp ipucuna geçmeden önce dört seçenekten çoğunu elemeni sağlayabilir.',
        'Kulüpleri sırasıyla oku. Bir takıma dönüş, kiralık dönem veya ligler arasındaki geçiş, listedeki en büyük kulüpten daha faydalı olabilir.',
        'Kupaları ve rekorları cevabı doğrulamak için kullan. Öne çıkan başarılar güçlü ipuçlarıdır; yine de futbolcunun kariyerinin tamamıyla uyuştuğundan emin ol.',
        'Yeni bir soru grubuyla tekrar oyna. Tekrar etmek, tek bir cevabı ezberlemek yerine futbolcularla kariyer yolları arasında bağlantı kurmana yardımcı olur.',
      ],
      practiceSlug: 'career-path',
      practiceLabel: 'Kariyerden Futbolcu Tahmin Etme ile pratik yap',
    },
    id: {
      eyebrow: "Tips kuis tebak pemain",
      heading: "Cara menebak pemain sepak bola dari petunjuk",
      introduction:
        "Untuk menebak pemain sepak bola, gunakan setiap petunjuk sebagai penyaring. Mulai dari negara asal, lalu lihat urutan klubnya. Satu pencapaian unik sering kali bisa memastikan jawabannya.",
      tips: [
        "Mulai dari negara asal dan posisi. Keduanya bisa membantu menyingkirkan sebagian besar dari empat pilihan sebelum kamu memakai petunjuk klub.",
        "Baca urutan klubnya. Kembali ke klub lama, masa pinjaman, atau pindah liga sering kali lebih berguna daripada klub terbesar dalam daftar.",
        "Gunakan trofi dan rekor untuk memastikan jawaban. Pencapaian yang khas adalah petunjuk kuat, tapi pastikan semuanya cocok dengan perjalanan kariernya.",
        "Main lagi dengan kumpulan baru. Pengulangan membantumu menghubungkan pemain dengan perjalanan kariernya, bukan sekadar menghafal satu jawaban.",
      ],
      practiceSlug: "career-path",
      practiceLabel: "Berlatih dengan kuis Jejak Karier",
    },
    ar: {
      eyebrow: "نصائح لاختبار خمن اللاعب",
      heading: "كيف تخمن لاعب كرة قدم من خلال التلميحات",
      introduction:
        "لتخمن لاعب كرة القدم، تعامل مع كل تلميح كعامل تصفية. ابدأ بالجنسية، ثم استخدم تسلسل الأندية. وقد يكفي إنجاز غير مألوف لتأكيد الإجابة.",
      tips: [
        "ابدأ بالجنسية والمركز. يمكنهما معًا استبعاد معظم الخيارات الأربعة قبل الاستعانة بتلميح النادي.",
        "اقرأ الأندية بالترتيب. غالبًا ما تكون العودة إلى نادٍ سابق أو الإعارة أو الانتقال بين الدوريات أكثر فائدة من أكبر نادٍ في القائمة.",
        "استخدم الألقاب والأرقام القياسية للتأكد. الإنجازات المميزة تلميحات قوية، لكن تحقق من توافقها مع مسيرة اللاعب كاملة.",
        "أعِد اللعب بمجموعة جديدة. يساعدك التكرار على ربط اللاعبين بمسارات مسيرتهم بدلًا من حفظ إجابة واحدة.",
      ],
      practiceSlug: "career-path",
      practiceLabel: "تدرّب على اختبار مسيرة اللاعب",
    },
    it: {
      eyebrow: "Consigli per il quiz Indovina il calciatore",
      heading: "Come indovinare un calciatore dagli indizi",
      introduction:
        "Per indovinare il calciatore, usa ogni indizio come filtro. Parti dalla nazionalità, poi segui la sequenza dei club. Un traguardo insolito spesso può confermare la risposta.",
      tips: [
        "Parti da nazionalità e ruolo. Insieme possono eliminare la maggior parte delle quattro opzioni prima ancora di usare un indizio sui club.",
        "Leggi i club in ordine. Un ritorno, un prestito o un passaggio tra campionati spesso è più utile del club più importante della lista.",
        "Usa trofei e record per confermare la risposta. I traguardi più particolari sono indizi utili, ma verifica che siano coerenti con tutta la carriera.",
        "Rigioca con una nuova serie di indizi. Ripetere ti aiuta a collegare i calciatori ai loro percorsi di carriera, invece di imparare a memoria una sola risposta.",
      ],
      practiceSlug: "career-path",
      practiceLabel: "Allenati con il quiz sul percorso di carriera nel calcio",
    },
    fr: {
      eyebrow: 'Conseils pour Devine le joueur',
      heading: 'Comment deviner le joueur de foot à partir des indices',
      introduction:
        'Pour deviner le joueur, utilise chaque indice comme un filtre. Commence par la nationalité, puis suis l’ordre des clubs. Un exploit peu courant suffit souvent à confirmer la réponse.',
      tips: [
        'Commence par la nationalité et le poste. Ensemble, ils peuvent écarter la plupart des quatre choix avant même un indice sur les clubs.',
        'Lis les clubs dans l’ordre. Un retour, un prêt ou un changement de championnat aide souvent plus que le plus grand club de la liste.',
        'Sers-toi des trophées et des records pour confirmer. Un exploit marquant est un bon indice, mais vérifie qu’il colle à toute la carrière.',
        'Rejoue avec une nouvelle série. La répétition t’aide à relier les joueurs à leur parcours, plutôt qu’à mémoriser une seule réponse.',
      ],
      practiceSlug: 'career-path',
      practiceLabel: 'Entraîne-toi avec le quiz Devine le joueur avec les clubs',
    },
  },
  'career-path': {
    en: {
      eyebrow: 'Career path quiz tips',
      heading: 'How to identify a player from their career path',
      introduction:
        'Do not try to remember every transfer at once. Read the route as a sequence and look for the move that makes the player unique.',
      tips: [
        'Start with the academy or first senior club. A distinctive starting point can remove most of the options immediately.',
        'Notice league changes and return spells. A move abroad or a second spell at the same club is often the strongest clue.',
        'Separate permanent transfers from loans. Short stops can make two similar-looking careers very different.',
        'Use the final club as a check, not your first guess. Work through the whole route before committing.',
      ],
      practiceSlug: 'guess-the-player',
      practiceLabel: 'Practise with the Guess the Player quiz',
    },
    es: {
      eyebrow: 'Consejos para el quiz de trayectorias',
      heading: 'Cómo adivinar un futbolista por su trayectoria',
      introduction:
        'No intentes recordar todos los fichajes a la vez. Lee la ruta como una secuencia y busca el cambio que hace única la carrera del jugador.',
      tips: [
        'Empieza por la cantera o el primer club profesional. Un inicio poco habitual puede descartar casi todas las opciones.',
        'Fíjate en los cambios de liga y en las segundas etapas. Jugar en otro país o volver a un club suele ser la pista clave.',
        'Distingue los traspasos de las cesiones. Una etapa corta puede separar dos trayectorias muy parecidas.',
        'Usa el último club para confirmar, no para adivinar de inmediato. Recorre toda la trayectoria antes de responder.',
      ],
      practiceSlug: 'guess-the-player',
      practiceLabel: 'Practica con el quiz Adivina el futbolista',
    },
    ka: {
      eyebrow: 'კარიერის გზის ქვიზის რჩევები',
      heading: 'როგორ ამოიცნო ფეხბურთელი მისი კარიერის გზით',
      introduction:
        'ერთბაშად ყველა ტრანსფერის გახსენებას ნუ ეცდები. კარიერის გზა თანმიმდევრობად აღიქვი და მოძებნე ის გადასვლა, რომელიც ამ ფეხბურთელს გამორჩეულს ხდის.',
      tips: [
        'აკადემიით ან პირველი პროფესიული კლუბით დაიწყე. გამორჩეულმა საწყისმა ეტაპმა შეიძლება ვარიანტების უმეტესობა მაშინვე გამოგარიცხინოს.',
        'ლიგის შეცვლასა და კლუბში დაბრუნებას დააკვირდი. საზღვარგარეთ გადასვლა ან იმავე კლუბში მეორედ თამაში ხშირად ყველაზე ძლიერი მინიშნებაა.',
        'მუდმივი ტრანსფერები იჯარისგან განასხვავე. ხანმოკლე გაჩერებებმა შეიძლება ორი ერთი შეხედვით მსგავსი კარიერის გზა ერთმანეთისგან მკვეთრად განასხვაოს.',
        'ბოლო კლუბი პასუხის შესამოწმებლად გამოიყენე და არა პირველი ვარაუდისთვის. პასუხის დაფიქსირებამდე კარიერის მთელ გზას მიჰყევი.',
      ],
      practiceSlug: 'guess-the-player',
      practiceLabel: 'ივარჯიშე ქვიზში „გამოიცანი ფეხბურთელი“',
    },
    tr: {
      eyebrow: 'Kariyerden futbolcu tahmin etme ipuçları',
      heading: 'Kariyerden futbolcu tahmin etme',
      introduction:
        'Her transferi bir kerede hatırlamaya çalışma. Kariyer yolunu sırayla incele ve futbolcuyu diğerlerinden ayıran transferi bul.',
      tips: [
        'Altyapı takımından veya ilk profesyonel kulübünden başla. Ayırt edici bir başlangıç noktası, seçeneklerin çoğunu hemen elemeni sağlayabilir.',
        'Lig değişikliklerine ve geri dönüşlere dikkat et. Yurt dışına transfer veya aynı kulüpte ikinci dönem, çoğu zaman en güçlü ipucudur.',
        'Kalıcı transferleri kiralık dönemlerden ayır. Kısa süreli takımlar, birbirine benzeyen iki kariyeri tamamen farklı kılabilir.',
        'Son kulübü ilk tahminin olarak değil, kontrol etmek için kullan. Cevabı seçmeden önce tüm kariyer yolunu incele.',
      ],
      practiceSlug: 'guess-the-player',
      practiceLabel: 'Futbolcu Bilmece ile pratik yap',
    },
    id: {
      eyebrow: "Tips kuis Jejak Karier",
      heading: "Cara mengenali pemain dari perjalanan kariernya",
      introduction:
        "Jangan mencoba mengingat semua transfer sekaligus. Baca urutan klubnya dan cari perpindahan yang membuat pemain itu unik.",
      tips: [
        "Mulai dari akademi atau klub senior pertamanya. Awal karier yang khas bisa langsung menyingkirkan sebagian besar pilihan.",
        "Perhatikan perpindahan liga dan kembalinya pemain ke klub lama. Pindah ke luar negeri atau menjalani periode kedua di klub yang sama sering jadi petunjuk terkuat.",
        "Bedakan transfer permanen dengan peminjaman. Singgah sebentar di sebuah klub bisa membuat dua perjalanan karier yang tampak mirip menjadi sangat berbeda.",
        "Gunakan klub terakhir untuk mengecek jawaban, bukan sebagai tebakan pertamamu. Telusuri seluruh perjalanan kariernya sebelum menentukan pilihan.",
      ],
      practiceSlug: "guess-the-player",
      practiceLabel: "Berlatih dengan kuis Tebak Pemain",
    },
    ar: {
      eyebrow: "نصائح لاختبار مسيرة اللاعب",
      heading: "كيف تتعرف على اللاعب من مسيرته الكروية",
      introduction:
        "لا تحاول تذكر كل انتقال دفعة واحدة. اقرأ المسار كسلسلة وابحث عن الانتقال الذي يميز اللاعب.",
      tips: [
        "ابدأ بأكاديمية اللاعب أو أول نادٍ له مع الفريق الأول. فقد تستبعد نقطة بداية مميزة معظم الخيارات فورًا.",
        "انتبه إلى تغيّر الدوريات والعودة إلى نادٍ سابق. غالبًا ما يكون الانتقال إلى الخارج أو العودة إلى النادي نفسه أقوى تلميح.",
        "ميّز بين الانتقالات الدائمة والإعارات. فالإقامات القصيرة قد تجعل مسيرتين متشابهتين مختلفتين جدًا.",
        "استخدم النادي الأخير للتحقق، لا لتخمين إجابتك الأولى. تتبّع المسار كاملًا قبل أن تحسم إجابتك.",
      ],
      practiceSlug: "guess-the-player",
      practiceLabel: "تدرّب على اختبار خمن اللاعب",
    },
    it: {
      eyebrow: "Consigli per il quiz sul percorso di carriera",
      heading: "Come identificare un calciatore dal suo percorso di carriera",
      introduction:
        "Non cercare di ricordare tutti i trasferimenti insieme. Segui il percorso in ordine e cerca il passaggio che rende unico il calciatore.",
      tips: [
        "Parti dal settore giovanile o dal primo club da professionista. Un punto di partenza particolare può eliminare subito la maggior parte delle opzioni.",
        "Nota i cambi di campionato e i ritorni. Un trasferimento all’estero o una seconda esperienza nello stesso club spesso è l’indizio più forte.",
        "Distingui i trasferimenti definitivi dai prestiti. Le brevi parentesi possono rendere molto diverse due carriere che sembrano simili.",
        "Usa l’ultimo club per verificare la risposta, non per indovinarla subito. Segui tutto il percorso prima di decidere.",
      ],
      practiceSlug: "guess-the-player",
      practiceLabel: "Allenati con il quiz Indovina il calciatore",
    },
    fr: {
      eyebrow: 'Conseils pour Parcours du joueur',
      heading: 'Comment reconnaître un joueur grâce à son parcours',
      introduction:
        'N’essaie pas de te rappeler tous les transferts d’un coup. Lis le parcours dans l’ordre et cherche le transfert qui rend ce joueur unique.',
      tips: [
        'Commence par le centre de formation ou le premier club pro. Un point de départ singulier peut écarter tout de suite la plupart des choix.',
        'Repère les changements de championnat et les retours. Un départ à l’étranger ou un deuxième passage au même club est souvent le meilleur indice.',
        'Distingue les transferts définitifs des prêts. Un court passage peut rendre très différentes deux carrières qui se ressemblent.',
        'Garde le dernier club comme vérification, pas comme première idée. Parcours toute la carrière avant de te décider.',
      ],
      practiceSlug: 'guess-the-player',
      practiceLabel: 'Entraîne-toi avec le quiz Devine le joueur',
    },
  },
  'club-badges': {
    en: {
      eyebrow: 'Football badge quiz tips',
      heading: 'How to recognise a football club badge',
      introduction:
        'A crest is easier to remember when you connect its details to a place or story instead of memorising the whole image.',
      tips: [
        'Look for a city symbol first: ships, towers, birds and local landmarks often point directly to the club’s home.',
        'Treat colours as supporting evidence. Several clubs share the same palette, so combine it with the central symbol.',
        'Check letters, dates and mottos around the edge. Small details can separate badges with similar shapes.',
        'Allow for redesigns. Modern crests may simplify an older badge while keeping one recognisable symbol.',
      ],
      practiceSlug: 'premier-league',
      practiceLabel: 'Practise with the Premier League quiz',
    },
    es: {
      eyebrow: 'Consejos para el quiz de escudos',
      heading: 'Cómo reconocer el escudo de un club de fútbol',
      introduction:
        'Es más fácil recordar un escudo si relacionas sus detalles con una ciudad o una historia, en lugar de memorizar toda la imagen.',
      tips: [
        'Busca primero un símbolo de la ciudad: barcos, torres, aves y monumentos suelen señalar el lugar de origen del club.',
        'Usa los colores como pista secundaria. Muchos clubes comparten paleta, así que combínala con el símbolo central.',
        'Revisa letras, fechas y lemas en el borde. Los detalles pequeños distinguen escudos con formas parecidas.',
        'Ten en cuenta los rediseños. Un escudo moderno puede simplificar el antiguo y conservar solo su símbolo principal.',
      ],
      practiceSlug: 'premier-league',
      practiceLabel: 'Practica con el quiz de la Premier League',
    },
    ka: {
      eyebrow: 'ფეხბურთის ემბლემების ქვიზის რჩევები',
      heading: 'როგორ ამოიცნო საფეხბურთო კლუბის ემბლემა',
      introduction:
        'ემბლემის დამახსოვრება გაგიადვილდება, თუ მის დეტალებს კონკრეტულ ადგილს ან ამბავს დაუკავშირებ და მთლიანი გამოსახულების დაზეპირებას არ ეცდები.',
      tips: [
        'ჯერ ქალაქის სიმბოლო მოძებნე: გემი, კოშკი, ფრინველი ან ადგილობრივი ღირსშესანიშნაობა ხშირად პირდაპირ მიგანიშნებს, სად არის კლუბი.',
        'ფერები დამატებით მინიშნებად გამოიყენე. რამდენიმე კლუბს ერთი და იგივე ფერები აქვს, ამიტომ ისინი ცენტრალურ სიმბოლოს შეუხამე.',
        'ემბლემის კიდეებზე წარწერებს, თარიღებსა და დევიზს დააკვირდი. პატარა დეტალები მსგავსი ფორმის ემბლემების გარჩევაში დაგეხმარება.',
        'გაითვალისწინე, რომ ემბლემები შეიძლება შეიცვალოს. თანამედროვე ვერსიაში ძველი ემბლემა შეიძლება გამარტივებული იყოს, თუმცა ერთი ცნობადი სიმბოლო შენარჩუნებული დარჩეს.',
      ],
      practiceSlug: 'premier-league',
      practiceLabel: 'ივარჯიშე ქვიზში „პრემიერ ლიგის ქვიზი“',
    },
    tr: {
      eyebrow: 'Logodan takım bilme ipuçları',
      heading: 'Logodan takım bilme: Bir futbol kulübünün arması nasıl tanınır?',
      introduction:
        'Bir armanın ayrıntılarını tek tek ezberlemek yerine onları bir yer veya hikâyeyle ilişkilendirmek, akılda tutmayı kolaylaştırır.',
      tips: [
        'Önce şehir simgesine bak: gemiler, kuleler, kuşlar ve yerel yapılar çoğu zaman kulübün bulunduğu yeri doğrudan gösterir.',
        'Renkleri yardımcı ipucu olarak değerlendir. Birçok kulüp aynı renkleri kullanır; bu yüzden renkleri merkezdeki simgeyle birlikte düşün.',
        'Kenarlardaki harfleri, tarihleri ve sloganları kontrol et. Küçük ayrıntılar, şekli birbirine benzeyen armaları ayırt etmene yardımcı olabilir.',
        'Logo değişikliklerini hesaba kat. Güncel armalar eski tasarımları sadeleştirmiş olabilir, ancak genellikle tanınabilir bir simgeyi korur.',
      ],
      practiceSlug: 'premier-league',
      practiceLabel: 'Premier Lig Quiz ile pratik yap',
    },
    id: {
      eyebrow: "Tips kuis lambang klub sepak bola",
      heading: "Cara mengenali lambang klub sepak bola",
      introduction:
        "Lambang klub lebih mudah diingat jika kamu mengaitkan detailnya dengan suatu tempat atau cerita, bukan menghafal seluruh gambarnya.",
      tips: [
        "Cari simbol kota terlebih dahulu: kapal, menara, burung, dan bangunan terkenal setempat sering kali langsung menunjukkan klub asalnya.",
        "Jadikan warna sebagai petunjuk pendukung. Beberapa klub memakai palet yang sama, jadi cocokkan juga dengan simbol utama.",
        "Periksa huruf, tanggal, dan moto di sekeliling lambang. Detail kecil bisa membedakan lambang yang bentuknya mirip.",
        "Perhitungkan desain ulang. Lambang modern mungkin menyederhanakan lambang lama sambil mempertahankan satu simbol yang mudah dikenali.",
      ],
      practiceSlug: "premier-league",
      practiceLabel: "Berlatih dengan kuis Liga Inggris",
    },
    ar: {
      eyebrow: "نصائح لاختبار شعارات أندية كرة القدم",
      heading: "كيف تتعرف على شعار نادٍ لكرة القدم",
      introduction:
        "يسهل تذكر الشعار عندما تربط تفاصيله بمكان أو قصة بدلًا من حفظ الصورة كاملة.",
      tips: [
        "ابحث أولًا عن رمز للمدينة: فالسفن والأبراج والطيور والمعالم المحلية غالبًا ما تشير مباشرة إلى المدينة التي ينتمي إليها النادي.",
        "اعتبر الألوان دليلًا مساعدًا. تتشارك أندية عدة لوحة الألوان نفسها، لذا اربطها بالرمز المركزي.",
        "تحقق من الحروف والتواريخ والعبارات المكتوبة على الحواف. قد تميز التفاصيل الصغيرة بين شعارات متشابهة الشكل.",
        "ضع إعادة التصميم في الحسبان. قد تبسّط الشعارات الحديثة شعارًا أقدم مع الاحتفاظ برمز يسهل التعرف عليه.",
      ],
      practiceSlug: "premier-league",
      practiceLabel: "تدرّب على اختبار الدوري الإنجليزي الممتاز",
    },
    it: {
      eyebrow: "Consigli per il quiz sugli stemmi di calcio",
      heading: "Come riconoscere lo stemma di una squadra di calcio",
      introduction:
        "È più facile ricordare uno stemma se colleghi i suoi dettagli a un luogo o a una storia, invece di imparare a memoria l’immagine intera.",
      tips: [
        "Cerca prima un simbolo della città: navi, torri, uccelli e luoghi caratteristici spesso indicano subito la città della squadra.",
        "Considera i colori come indizi aggiuntivi. Diverse squadre hanno gli stessi colori, quindi abbinali al simbolo centrale.",
        "Controlla lettere, date e motti lungo il bordo. I piccoli dettagli possono distinguere stemmi con forme simili.",
        "Tieni conto dei restyling. Gli stemmi moderni possono semplificare quelli più datati mantenendo un simbolo riconoscibile.",
      ],
      practiceSlug: "premier-league",
      practiceLabel: "Allenati con il quiz sulla Premier League",
    },
    fr: {
      eyebrow: 'Conseils pour le quiz logo foot',
      heading: 'Comment reconnaître le logo d’un club de foot',
      introduction:
        'Un logo se retient plus facilement quand tu relies ses détails à un lieu ou à une histoire, au lieu de mémoriser toute l’image.',
      tips: [
        'Cherche d’abord un symbole de la ville : bateaux, tours, oiseaux et monuments locaux mènent souvent directement au club.',
        'Vois les couleurs comme un indice d’appoint. Plusieurs clubs ont les mêmes, alors associe-les au symbole central.',
        'Regarde les lettres, les dates et les devises sur le pourtour. Un petit détail peut séparer deux logos de forme proche.',
        'Pense aux changements de logo. Une version moderne simplifie parfois un ancien logo, tout en gardant un symbole reconnaissable.',
      ],
      practiceSlug: 'premier-league',
      practiceLabel: 'Entraîne-toi avec le quiz Premier League',
    },
  },
};

export function getCampaignQuizGuide(
  slug: string,
  locale: CampaignQuizLocale,
): CampaignQuizGuide | undefined {
  return GUIDES[slug]?.[locale as GuideLocale];
}
