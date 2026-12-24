import type { Locale } from "./locale";

export interface AboutCopy {
  metaTitle: string;
  metaDescription: string;
  title: string;
  subtitle: string;
  paragraphs: string[];
}

export interface LegalSection {
  title: string;
  body: string;
  bullets?: string[];
}

export interface LegalCopy {
  metaTitle: string;
  metaDescription: string;
  title: string;
  updated: string;
  sections: LegalSection[];
}

export interface LandingCopy {
  metaTitle: string;
  metaDescription: string;
  languageSwitch: string;
  aboutLink: string;
  termsLink: string;
  privacyLink: string;
}

export interface LocaleCopy {
  about: AboutCopy;
  terms: LegalCopy;
  privacy: LegalCopy;
  landing: LandingCopy;
}

// English source of truth. Georgian translation produced by
// `tmp/translate-marketing.mjs` (Gemini via OpenRouter). Reviewed for legal
// terminology and idiomatic phrasing before commit.
const en: LocaleCopy = {
  about: {
    metaTitle: "About QuizBall – Multiplayer Football Trivia Game",
    metaDescription:
      "Learn about QuizBall, a multiplayer football trivia game where fans answer questions, control possession, score goals, and compete with friends.",
    title: "About QuizBall",
    subtitle: "Multiplayer football trivia — closer to a match than a quiz",
    paragraphs: [
      "QuizBall is a multiplayer football trivia game where correct answers win possession, create chances and score goals. Play live 1v1 matches, challenge friends, return for daily formats and climb the leaderboard.",
    ],
  },
  terms: {
    metaTitle: "Terms of Service – QuizBall",
    metaDescription:
      "Read the QuizBall Terms of Service — the rules for playing our football trivia game and using the platform.",
    title: "Terms of Service",
    updated: "Last updated: January 30, 2026",
    sections: [
      {
        title: "1. Acceptance of Terms",
        body: 'By accessing or using QuizBall ("the Service"), you agree to be bound by these Terms of Service. If you disagree with any part of the terms, you may not access the Service.',
      },
      {
        title: "2. Description of Service",
        body: "QuizBall is a real-time multiplayer football trivia game. We provide a platform for users to compete in quiz matches, earn ratings, and track their progress. We reserve the right to modify or discontinue the Service at any time without notice.",
      },
      {
        title: "3. User Accounts",
        body: "You are responsible for maintaining the confidentiality of your account credentials. You agree to accept responsibility for all activities that occur under your account. We reserve the right to terminate accounts that violate our community guidelines or cheat in competitive play.",
      },
      {
        title: "4. Virtual Currency and Items",
        body: 'The Service may include virtual currency ("Coins") or items. These items have no real-world value and cannot be exchanged for cash. We do not guarantee, and are not responsible for, the persistence of user data or virtual items.',
      },
      {
        title: "5. Prohibited Conduct",
        body: "You agree not to use the Service for any unlawful purpose or to:",
        bullets: [
          "Harass, abuse, or harm another person.",
          "Use bots, cheats, or automation software.",
          "Interfere with the proper operation of the Service.",
        ],
      },
      {
        title: "6. Limitation of Liability",
        body: "In no event shall QuizBall, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses.",
      },
      {
        title: "7. Changes to Terms",
        body: "We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material we will try to provide at least 30 days notice prior to any new terms taking effect.",
      },
      {
        title: "8. Contact Us",
        body: "If you have any questions about these Terms, please contact us at nika@quizball.io.",
      },
    ],
  },
  privacy: {
    metaTitle: "Privacy Policy – QuizBall",
    metaDescription:
      "Read the QuizBall Privacy Policy — how we collect, use, and protect data when you play our football trivia game.",
    title: "Privacy Policy",
    updated: "Last updated: December 24, 2026",
    sections: [
      {
        title: "1. Introduction",
        body: 'QuizBall ("us", "we", or "our") operates the quizball.io website and mobile application (the "Service"). This page informs you of our policies regarding the collection, use, and disclosure of personal data when you use our Service and the choices you have associated with that data.',
      },
      {
        title: "2. Information Collection and Use",
        body: "We collect several different types of information for various purposes to provide and improve our Service to you:",
        bullets: [
          "Personal Data: While using our Service, we may ask you to provide certain personally identifiable information (e.g., email address, nickname).",
          "Usage Data: We may also collect information on how the Service is accessed and used (e.g., gameplay statistics, device information).",
          "App data: In our mobile app we also collect the screens you open, the buttons you tap, crash reports, and your phone's model and performance. We use this to fix problems and improve the app.",
        ],
      },
      {
        title: "3. Use of Data",
        body: "QuizBall uses the collected data for various purposes:",
        bullets: [
          "To provide and maintain the Service",
          "To notify you about changes to our Service",
          "To allow you to participate in interactive features",
          "To provide customer care and support",
          "To monitor the usage of the Service",
        ],
      },
      {
        title: "4. Data Security",
        body: "The security of your data is important to us, but remember that no method of transmission over the Internet, or method of electronic storage is 100% secure. While we strive to use commercially acceptable means to protect your Personal Data, we cannot guarantee its absolute security.",
      },
      {
        title: "5. Third-Party Services",
        body: 'We may employ third party companies and individuals to facilitate our Service ("Service Providers"), to provide the Service on our behalf, or to assist us in analyzing how our Service is used. These third parties have access to your Personal Data only to perform these tasks on our behalf and are obligated not to disclose or use it for any other purpose.',
      },
      {
        title: "6. Data Retention and Deletion",
        body: "You can request deletion of your QuizBall account and associated personal data by signing in, opening Settings, going to Account & Safety, and selecting Delete Account. Your account is disabled immediately and scheduled for deletion. You may also contact us at nika@quizball.io for help with deletion requests.",
      },
    ],
  },
  landing: {
    metaTitle: "QuizBall – Multiplayer Football Trivia Game",
    metaDescription:
      "Play live football trivia battles with friends. Answer questions, control possession, score goals, and climb the leaderboard.",
    languageSwitch: "ქართული",
    aboutLink: "About Us",
    termsLink: "Terms",
    privacyLink: "Privacy",
  },
};

const ka: LocaleCopy = {
  about: {
    metaTitle: "QuizBall-ის შესახებ – მრავალმოთამაშიანი საფეხბურთო ქვიზი",
    metaDescription:
      "გაიგეთ მეტი QuizBall-ის შესახებ. ეს არის მრავალმოთამაშიანი საფეხბურთო ქვიზი, სადაც გულშემატკივრები პასუხობენ კითხვებს, აკონტროლებენ ბურთს, გააქვთ გოლები და ეჯიბრებიან მეგობრებს.",
    title: "QuizBall-ის შესახებ",
    subtitle:
      "მრავალმოთამაშიანი საფეხბურთო ქვიზი — უფრო მეტი, ვიდრე უბრალოდ კითხვები",
    paragraphs: [
      "QuizBall არის მრავალმოთამაშიანი საფეხბურთო ქვიზი, სადაც სწორი პასუხები გაძლევს ბურთის ფლობას, ქმნის საგოლე შანსებს და გატანინებს გოლებს. ითამაშე ცოცხალი 1v1 მატჩები, გამოიწვიე მეგობრები, დაბრუნდი ყოველდღიური ფორმატებისთვის და დაწინაურდი ლიდერბორდზე.",
    ],
  },
  terms: {
    metaTitle: "მომსახურების პირობები – QuizBall",
    metaDescription:
      "წაიკითხეთ QuizBall-ის მომსახურების პირობები — ჩვენი საფეხბურთო ქვიზ-თამაშის წესები და პლატფორმით სარგებლობის ინსტრუქციები.",
    title: "მომსახურების პირობები",
    updated: "ბოლო განახლება: 30 იანვარი, 2026",
    sections: [
      {
        title: "1. პირობებზე დათანხმება",
        body: "QuizBall-ზე („მომსახურება“) წვდომით ან მისი გამოყენებით, თქვენ ეთანხმებით წინამდებარე მომსახურების პირობებს. თუ თქვენ არ ეთანხმებით პირობების რომელიმე ნაწილს, თქვენ არ გაქვთ მომსახურებაზე წვდომის უფლება.",
      },
      {
        title: "2. მომსახურების აღწერა",
        body: "QuizBall არის რეალურ დროში მრავალმოთამაშიანი საფეხბურთო ქვიზ-თამაში. ჩვენ მომხმარებლებს ვთავაზობთ პლატფორმას ქვიზ-მატჩებში ასასპარეზებლად, რეიტინგების მოსაპოვებლად და პროგრესის სათვალთვალოდ. ჩვენ ვიტოვებთ უფლებას, ნებისმიერ დროს, წინასწარი შეტყობინების გარეშე შევცვალოთ ან შევწყვიტოთ მომსახურების მიწოდება.",
      },
      {
        title: "3. მომხმარებლის ანგარიშები",
        body: "თქვენ ხართ პასუხისმგებელი თქვენი ანგარიშის მონაცემების კონფიდენციალურობის დაცვაზე. თქვენ თანხმდებით პასუხისმგებლობის აღებაზე ყველა იმ ქმედებაზე, რომელიც განხორციელდება თქვენი ანგარიშის მეშვეობით. ჩვენ ვიტოვებთ უფლებას, გავაუქმოთ ის ანგარიშები, რომლებიც არღვევენ ჩვენი საზოგადოების წესებს ან იყენებენ თაღლითურ მეთოდებს შეჯიბრებით თამაშებში.",
      },
      {
        title: "4. ვირტუალური ვალუტა და ნივთები",
        body: "მომსახურება შეიძლება მოიცავდეს ვირტუალურ ვალუტას („მონეტები“) ან ნივთებს. ამ ნივთებს არ გააჩნიათ რეალური ღირებულება და მათი გადაცვლა ნაღდ ფულზე შეუძლებელია. ჩვენ არ ვიძლევით გარანტიას და არ ვართ პასუხისმგებელნი მომხმარებლის მონაცემების ან ვირტუალური ნივთების შენარჩუნებაზე.",
      },
      {
        title: "5. აკრძალული ქმედებები",
        body: "თქვენ თანხმდებით, რომ არ გამოიყენებთ მომსახურებას რაიმე უკანონო მიზნით ან შემდეგი ქმედებებისთვის:",
        bullets: [
          "სხვა პირის შევიწროება, შეურაცხყოფა ან ზიანის მიყენება.",
          "ბოტების, თაღლითური პროგრამების (cheats) ან ავტომატიზაციის პროგრამული უზრუნველყოფის გამოყენება.",
          "მომსახურების გამართულ ფუნქციონირებაში ჩარევა.",
        ],
      },
      {
        title: "6. პასუხისმგებლობის შეზღუდვა",
        body: "არავითარ შემთხვევაში QuizBall, მისი დირექტორები, თანამშრომლები, პარტნიორები, აგენტები, მომწოდებლები ან შვილობილი კომპანიები არ არიან პასუხისმგებელნი რაიმე არაპირდაპირ, შემთხვევით, სპეციალურ, შედეგობრივ ან საჯარიმო ზიანზე, მათ შორის, შეზღუდვის გარეშე, მოგების, მონაცემების, სარგებლობის, რეპუტაციის დაკარგვაზე ან სხვა არამატერიალურ ზარალზე.",
      },
      {
        title: "7. ცვლილებები პირობებში",
        body: "ჩვენ ვიტოვებთ უფლებას, ჩვენი შეხედულებისამებრ, ნებისმიერ დროს შევცვალოთ ან ჩავანაცვლოთ წინამდებარე პირობები. თუ ცვლილება არსებითია, ჩვენ შევეცდებით მოგაწოდოთ შეტყობინება ახალი პირობების ძალაში შესვლამდე მინიმუმ 30 დღით ადრე.",
      },
      {
        title: "8. კონტაქტი",
        body: "თუ გაქვთ რაიმე შეკითხვა ამ პირობებთან დაკავშირებით, გთხოვთ, დაგვიკავშირდეთ მისამართზე: nika@quizball.io.",
      },
    ],
  },
  privacy: {
    metaTitle: "კონფიდენციალურობის პოლიტიკა – QuizBall",
    metaDescription:
      "წაიკითხეთ QuizBall-ის კონფიდენციალურობის პოლიტიკა — როგორ ვაგროვებთ, ვიყენებთ და ვიცავთ მონაცემებს, როდესაც თამაშობთ ჩვენს საფეხბურთო ქვიზს.",
    title: "კონფიდენციალურობის პოლიტიკა",
    updated: "ბოლო განახლება: 24 დეკემბერი, 2026",
    sections: [
      {
        title: "1. შესავალი",
        body: "QuizBall („ჩვენ“, „ჩვენი“ ან „ჩვენს“) მართავს quizball.io ვებსაიტს და მობილურ აპლიკაციას („მომსახურება“). ეს გვერდი გაწვდით ინფორმაციას ჩვენი პოლიტიკის შესახებ, რომელიც ეხება პერსონალური მონაცემების შეგროვებას, გამოყენებასა და გამჟღავნებას ჩვენი მომსახურებით სარგებლობისას, ასევე იმ არჩევანის შესახებ, რომელიც თქვენ გაქვთ ამ მონაცემებთან დაკავშირებით.",
      },
      {
        title: "2. ინფორმაციის შეგროვება და გამოყენება",
        body: "ჩვენ ვაგროვებთ რამდენიმე სხვადასხვა ტიპის ინფორმაციას სხვადასხვა მიზნით, რათა მოგაწოდოთ და გავაუმჯობესოთ ჩვენი მომსახურება:",
        bullets: [
          "პერსონალური მონაცემები: ჩვენი მომსახურებით სარგებლობისას, შესაძლოა გთხოვოთ მოგვაწოდოთ გარკვეული პერსონალური იდენტიფიცირებადი ინფორმაცია (მაგ. ელფოსტის მისამართი, მეტსახელი).",
          "გამოყენების მონაცემები: ჩვენ ასევე შეგვიძლია შევაგროვოთ ინფორმაცია იმის შესახებ, თუ როგორ ხდება მომსახურებაზე წვდომა და მისი გამოყენება (მაგ. თამაშის სტატისტიკა, მოწყობილობის ინფორმაცია).",
          "აპლიკაციის მონაცემები: ჩვენს მობილურ აპლიკაციაში ასევე ვაგროვებთ ინფორმაციას იმის შესახებ, რომელ ეკრანებს ხსნით და რომელ ღილაკებს აჭერთ, ხარვეზების შეტყობინებებს, თქვენი ტელეფონის მოდელსა და მისი მუშაობის მონაცემებს. ამას ვიყენებთ პრობლემების გამოსასწორებლად და აპლიკაციის გასაუმჯობესებლად.",
        ],
      },
      {
        title: "3. მონაცემთა გამოყენება",
        body: "QuizBall შეგროვებულ მონაცემებს იყენებს სხვადასხვა მიზნით:",
        bullets: [
          "მომსახურების უზრუნველსაყოფად და შესანარჩუნებლად",
          "ჩვენს მომსახურებაში განხორციელებული ცვლილებების შესახებ თქვენს ინფორმირებისთვის",
          "ინტერაქტიულ ფუნქციებში თქვენი მონაწილეობის შესაძლებლობისთვის",
          "მომხმარებელთა მხარდაჭერისა და დახმარების უზრუნველსაყოფად",
          "მომსახურების გამოყენების მონიტორინგისთვის",
        ],
      },
      {
        title: "4. მონაცემთა უსაფრთხოება",
        body: "თქვენი მონაცემების უსაფრთხოება ჩვენთვის მნიშვნელოვანია, თუმცა გახსოვდეთ, რომ ინტერნეტით მონაცემთა გადაცემის ან ელექტრონული შენახვის არცერთი მეთოდი არ არის 100%-ით უსაფრთხო. მიუხედავად იმისა, რომ ჩვენ ვცდილობთ გამოვიყენოთ კომერციულად მისაღები საშუალებები თქვენი პერსონალური მონაცემების დასაცავად, ჩვენ ვერ ვიძლევით მისი აბსოლუტური უსაფრთხოების გარანტიას.",
      },
      {
        title: "5. მესამე მხარის მომსახურებები",
        body: "ჩვენ შეიძლება დავიქირაოთ მესამე მხარის კომპანიები და ფიზიკური პირები ჩვენი მომსახურების ხელშეწყობისთვის („მომსახურების მომწოდებლები“), ჩვენი სახელით მომსახურების გასაწევად ან ჩვენი მომსახურების გამოყენების ანალიზში დასახმარებლად. ამ მესამე მხარეებს აქვთ წვდომა თქვენს პერსონალურ მონაცემებზე მხოლოდ ამ დავალებების ჩვენი სახელით შესასრულებლად და ვალდებულნი არიან არ გაამჟღავნონ ან გამოიყენონ ისინი სხვა მიზნით.",
      },
      {
        title: "6. მონაცემთა შენახვა და წაშლა",
        body: "თქვენ შეგიძლიათ მოითხოვოთ თქვენი QuizBall ანგარიშისა და მასთან დაკავშირებული პერსონალური მონაცემების წაშლა: შედით ანგარიშში, გახსენით Settings, გადადით Account & Safety განყოფილებაში და აირჩიეთ Delete Account. თქვენი ანგარიში დაუყოვნებლივ გაითიშება და დაიგეგმება წაშლისთვის. წაშლის მოთხოვნებთან დაკავშირებით დახმარებისთვის ასევე შეგიძლიათ დაგვიკავშირდეთ მისამართზე nika@quizball.io.",
      },
    ],
  },
  landing: {
    metaTitle: "QuizBall – მრავალმოთამაშიანი საფეხბურთო ქვიზ-თამაში",
    metaDescription:
      "ითამაშეთ საფეხბურთო ქვიზ-ბრძოლები მეგობრებთან ერთად რეალურ დროში. უპასუხეთ კითხვებს, აკონტროლეთ ბურთი, გაიტანეთ გოლები და დაიკავეთ ადგილი ლიდერბორდში.",
    languageSwitch: "English",
    aboutLink: "ჩვენს შესახებ",
    termsLink: "წესები",
    privacyLink: "კონფიდენციალურობა",
  },
};

const es: LocaleCopy = {
  about: {
    metaTitle: "Acerca de QuizBall – Juego de Trivia de Fútbol Multijugador",
    metaDescription:
      "Aprende sobre QuizBall, un juego multijugador de trivia de fútbol donde los aficionados responden preguntas, controlan la posesión, marcan goles y compiten con amigos.",
    title: "Acerca de QuizBall",
    subtitle: "Trivia de fútbol multijugador — más parecida a un partido que a un concurso",
    paragraphs: [
      "QuizBall es un juego multijugador de trivia de fútbol donde las respuestas correctas ganan la posesión, crean ocasiones y marcan goles. Juega partidos 1 contra 1, desafía a tus amigos, vuelve para nuevos formatos diarios y sube en la clasificación.",
    ],
  },
  terms: {
    metaTitle: "Términos de Servicio – QuizBall",
    metaDescription:
      "Lee los Términos de Servicio de QuizBall — las reglas para jugar nuestro juego de trivia de fútbol y usar la plataforma.",
    title: "Términos de Servicio",
    updated: "Última actualización: 30 de enero de 2026",
    sections: [
      {
        title: "1. Aceptación de los Términos",
        body: 'Al acceder o utilizar QuizBall ("el Servicio"), aceptas regirte por estos Términos de Servicio. Si no estás de acuerdo con alguna parte de los términos, no podrás acceder al Servicio.',
      },
      {
        title: "2. Descripción del Servicio",
        body: "QuizBall es un juego de trivia de fútbol multijugador en tiempo real. Proporcionamos una plataforma para que los usuarios compitan en partidos de trivia, ganen clasificaciones y sigan su progreso. Nos reservamos el derecho de modificar o descontinuar el Servicio en cualquier momento sin previo aviso.",
      },
      {
        title: "3. Cuentas de Usuario",
        body: "Eres responsable de mantener la confidencialidad de las credenciales de tu cuenta. Aceptas asumir la responsabilidad de todas las actividades que ocurran bajo tu cuenta. Nos reservamos el derecho de cerrar cuentas que violen nuestras directrices comunitarias o hagan trampa en competiciones.",
      },
      {
        title: "4. Moneda Virtual y Objetos",
        body: 'El Servicio puede incluir moneda virtual ("Monedas") u objetos. Estos objetos no tienen valor en el mundo real y no pueden canjearse por dinero en efectivo. No garantizamos ni somos responsables de la persistencia de los datos del usuario o los objetos virtuales.',
      },
      {
        title: "5. Conducta Prohibida",
        body: "Aceptas no utilizar el Servicio para ningún propósito ilegal ni para:",
        bullets: [
          "Acosar, abusar o dañar a otra persona.",
          "Usar bots, trampas o software de automatización.",
          "Interferir con el correcto funcionamiento del Servicio.",
        ],
      },
      {
        title: "6. Limitación de Responsabilidad",
        body: "En ningún caso QuizBall, ni sus directores, empleados, socios, agentes, proveedores o afiliados, serán responsables de ningún daño indirecto, incidental, especial, consecuente o punitivo, incluyendo, entre otros, la pérdida de beneficios, datos, uso, buena voluntad u otras pérdidas intangibles.",
      },
      {
        title: "7. Cambios en los Términos",
        body: "Nos reservamos el derecho, a nuestra única discreción, de modificar o reemplazar estos Términos en cualquier momento. Si una revisión es material, intentaremos proporcionar un aviso de al menos 30 días antes de que cualquier término nuevo entre en vigor.",
      },
      {
        title: "8. Contacto",
        body: "Si tienes alguna pregunta sobre estos Términos, contáctanos en nika@quizball.io.",
      },
    ],
  },
  privacy: {
    metaTitle: "Política de privacidad – QuizBall",
    metaDescription:
      "Lee la Política de Privacidad de QuizBall: cómo recopilamos, usamos y protegemos los datos cuando juegas a nuestro juego de trivia de fútbol.",
    title: "Política de privacidad",
    updated: "Última actualización: 24 de diciembre de 2026",
    sections: [
      {
        title: "1. Introducción",
        body: 'QuizBall ("nosotros", "nuestro" o "nuestra") opera el sitio web quizball.io y la aplicación móvil (el "Servicio"). Esta página te informa sobre nuestras políticas relativas a la recopilación, uso y divulgación de datos personales cuando utilizas nuestro Servicio y las opciones que tienes asociadas a esos datos.',
      },
      {
        title: "2. Recopilación y uso de información",
        body: "Recopilamos varios tipos de información para diversos fines, con el objetivo de proporcionarte y mejorar nuestro Servicio:",
        bullets: [
          "Datos personales: Al utilizar nuestro Servicio, podemos solicitarte cierta información de identificación personal (por ejemplo, dirección de correo electrónico o apodo).",
          "Datos de uso: También podemos recopilar información sobre cómo se accede y se utiliza el Servicio (por ejemplo, estadísticas de juego e información del dispositivo).",
          "Datos de la aplicación: En nuestra aplicación móvil también recopilamos las pantallas que abres, los botones que pulsas, los informes de fallos y el modelo y el rendimiento de tu teléfono. Los usamos para solucionar problemas y mejorar la aplicación.",
        ],
      },
      {
        title: "3. Uso de Datos",
        body: "QuizBall utiliza los datos recopilados para diversos fines:",
        bullets: [
          "Proporcionar y mantener el Servicio",
          "Notificarte sobre cambios en nuestro Servicio",
          "Permitirte participar en funciones interactivas",
          "Proporcionar atención y soporte al cliente",
          "Supervisar el uso del Servicio",
        ],
      },
      {
        title: "4. Seguridad de Datos",
        body: "La seguridad de tus datos es importante para nosotros, pero recuerda que ningún método de transmisión por Internet ni de almacenamiento electrónico es 100 % seguro. Aunque nos esforzamos por utilizar medios comercialmente aceptables para proteger tus Datos Personales, no podemos garantizar su seguridad absoluta.",
      },
      {
        title: "5. Servicios de terceros",
        body: 'Podemos emplear a empresas y personas externas para facilitar nuestro Servicio ("Proveedores de Servicios"), proporcionarlo en nuestro nombre o ayudarnos a analizar cómo se utiliza. Estos terceros tienen acceso a tus Datos Personales solo para realizar estas tareas en nuestro nombre y están obligados a no divulgarlos ni utilizarlos para ningún otro propósito.',
      },
      {
        title: "6. Retención y eliminación de datos",
        body: "Puedes solicitar la eliminación de tu cuenta de QuizBall y los datos personales asociados iniciando sesión, abriendo Configuración, entrando en Cuenta y seguridad y seleccionando Eliminar cuenta. Tu cuenta se deshabilita inmediatamente y se programa para su eliminación. También puedes contactarnos en nika@quizball.io para obtener ayuda.",
      },
    ],
  },
  landing: {
    metaTitle: "QuizBall – Juego Multijugador de Trivia de Fútbol",
    metaDescription:
      "Juega batallas de trivia de fútbol en vivo con amigos. Responde preguntas, controla la posesión, marca goles y sube en la clasificación.",
    languageSwitch: "English",
    aboutLink: "Sobre nosotros",
    termsLink: "Términos",
    privacyLink: "Privacidad",
  },
};

const tr: LocaleCopy = {
  about: {
    metaTitle: "QuizBall Hakkında – Çok Oyunculu Futbol Bilgi Yarışması",
    metaDescription:
      "Taraftarların soruları yanıtladığı, topa sahip olduğu, gol attığı ve arkadaşlarıyla yarıştığı çok oyunculu futbol bilgi yarışması QuizBall'u tanı.",
    title: "QuizBall Hakkında",
    subtitle: "Çok oyunculu futbol bilgi yarışması — bir quizden çok bir maça yakın",
    paragraphs: [
      "QuizBall, doğru cevapların topu kazandırdığı, pozisyon yarattığı ve gol attırdığı çok oyunculu bir futbol bilgi yarışmasıdır. Canlı 1v1 maçlar oyna, arkadaşlarına meydan oku, günlük formatlar için geri dön ve sıralamada yüksel.",
    ],
  },
  terms: {
    metaTitle: "Hizmet Şartları – QuizBall",
    metaDescription:
      "QuizBall Hizmet Şartları'nı oku — futbol bilgi yarışmamızı oynamanın ve platformu kullanmanın kuralları.",
    title: "Hizmet Şartları",
    updated: "Son güncelleme: 30 Ocak 2026",
    sections: [
      {
        title: "1. Şartların Kabulü",
        body: 'QuizBall\'a ("Hizmet") erişerek veya onu kullanarak bu Hizmet Şartları\'na bağlı kalmayı kabul etmiş olursun. Şartların herhangi bir bölümünü kabul etmiyorsan Hizmet\'e erişemezsin.',
      },
      {
        title: "2. Hizmetin Tanımı",
        body: "QuizBall, gerçek zamanlı çok oyunculu bir futbol bilgi yarışmasıdır. Kullanıcıların quiz maçlarında yarışabileceği, puan kazanabileceği ve ilerlemesini takip edebileceği bir platform sunuyoruz. Hizmet'i herhangi bir zamanda önceden bildirmeksizin değiştirme veya sonlandırma hakkımız saklıdır.",
      },
      {
        title: "3. Kullanıcı Hesapları",
        body: "Hesap bilgilerinin gizliliğini korumaktan sen sorumlusun. Hesabın altında gerçekleşen tüm etkinliklerin sorumluluğunu kabul etmiş olursun. Topluluk kurallarımızı ihlal eden veya rekabetçi oyunda hile yapan hesapları kapatma hakkımız saklıdır.",
      },
      {
        title: "4. Sanal Para Birimi ve Eşyalar",
        body: 'Hizmet, sanal para birimi ("Jeton") veya eşyalar içerebilir. Bu eşyaların gerçek dünyada bir değeri yoktur ve nakde çevrilemez. Kullanıcı verilerinin veya sanal eşyaların kalıcılığını garanti etmiyoruz ve bundan sorumlu değiliz.',
      },
      {
        title: "5. Yasaklanan Davranışlar",
        body: "Hizmet'i yasa dışı hiçbir amaçla kullanmamayı ve aşağıdakileri yapmamayı kabul edersin:",
        bullets: [
          "Başka bir kişiyi taciz etmek, kötüye kullanmak veya ona zarar vermek.",
          "Bot, hile veya otomasyon yazılımı kullanmak.",
          "Hizmet'in düzgün çalışmasına müdahale etmek.",
        ],
      },
      {
        title: "6. Sorumluluğun Sınırlandırılması",
        body: "QuizBall ve yöneticileri, çalışanları, ortakları, temsilcileri, tedarikçileri veya iştirakleri hiçbir durumda kâr, veri, kullanım, itibar veya diğer maddi olmayan kayıplar dahil ancak bunlarla sınırlı olmamak üzere dolaylı, arızi, özel, sonuç olarak ortaya çıkan veya cezai zararlardan sorumlu tutulamaz.",
      },
      {
        title: "7. Şartlardaki Değişiklikler",
        body: "Bu Şartlar'ı herhangi bir zamanda kendi takdirimize bağlı olarak değiştirme veya yenileme hakkımız saklıdır. Değişiklik önemliyse yeni şartlar yürürlüğe girmeden en az 30 gün önce bildirimde bulunmaya çalışacağız.",
      },
      {
        title: "8. Bize Ulaş",
        body: "Bu Şartlar hakkında soruların varsa nika@quizball.io adresinden bize ulaşabilirsin.",
      },
    ],
  },
  privacy: {
    metaTitle: "Gizlilik Politikası – QuizBall",
    metaDescription:
      "QuizBall Gizlilik Politikası'nı oku — futbol bilgi yarışmamızı oynarken verileri nasıl topladığımız, kullandığımız ve koruduğumuz.",
    title: "Gizlilik Politikası",
    updated: "Son güncelleme: 24 Aralık 2026",
    sections: [
      {
        title: "1. Giriş",
        body: 'QuizBall ("biz" veya "bizim"), quizball.io web sitesini ve mobil uygulamasını ("Hizmet") işletir. Bu sayfa, Hizmet\'i kullandığında kişisel verilerin toplanması, kullanılması ve paylaşılmasına ilişkin politikalarımız ve bu verilerle ilgili seçeneklerin hakkında seni bilgilendirir.',
      },
      {
        title: "2. Bilgi Toplama ve Kullanma",
        body: "Hizmet'i sana sunmak ve geliştirmek için çeşitli amaçlarla farklı türde bilgiler topluyoruz:",
        bullets: [
          "Kişisel Veriler: Hizmet'i kullanırken senden belirli kişisel tanımlayıcı bilgiler (ör. e-posta adresi, takma ad) vermeni isteyebiliriz.",
          "Kullanım Verileri: Hizmet'e nasıl erişildiği ve nasıl kullanıldığı hakkında da bilgi toplayabiliriz (ör. oyun istatistikleri, cihaz bilgileri).",
          "Uygulama Verileri: Mobil uygulamamızda ayrıca açtığın ekranları, dokunduğun düğmeleri, çökme raporlarını ve telefonunun modeliyle performansını topluyoruz. Bunları sorunları gidermek ve uygulamayı geliştirmek için kullanıyoruz.",
        ],
      },
      {
        title: "3. Verilerin Kullanımı",
        body: "QuizBall toplanan verileri çeşitli amaçlarla kullanır:",
        bullets: [
          "Hizmet'i sunmak ve sürdürmek",
          "Hizmet'teki değişiklikler hakkında seni bilgilendirmek",
          "Etkileşimli özelliklere katılmanı sağlamak",
          "Müşteri hizmeti ve destek sağlamak",
          "Hizmet'in kullanımını izlemek",
        ],
      },
      {
        title: "4. Veri Güvenliği",
        body: "Verilerinin güvenliği bizim için önemlidir; ancak internet üzerinden hiçbir aktarım yönteminin veya elektronik depolama yönteminin %100 güvenli olmadığını unutma. Kişisel Verilerini korumak için ticari açıdan kabul edilebilir yöntemler kullanmaya çalışsak da mutlak güvenliğini garanti edemeyiz.",
      },
      {
        title: "5. Üçüncü Taraf Hizmetleri",
        body: 'Hizmet\'i kolaylaştırmak, bizim adımıza sunmak veya nasıl kullanıldığını analiz etmemize yardımcı olmak için üçüncü taraf şirketler ve kişilerle ("Hizmet Sağlayıcılar") çalışabiliriz. Bu üçüncü taraflar Kişisel Verilerine yalnızca bu görevleri bizim adımıza yerine getirmek için erişir ve bu verileri başka bir amaçla ifşa etmemek veya kullanmamakla yükümlüdür.',
      },
      {
        title: "6. Verilerin Saklanması ve Silinmesi",
        body: "QuizBall hesabının ve ilişkili kişisel verilerinin silinmesini, giriş yapıp Ayarlar'ı açarak, Hesap ve Güvenlik bölümüne gidip Hesabı Sil'i seçerek talep edebilirsin. Hesabın hemen devre dışı bırakılır ve silinmek üzere planlanır. Silme talepleriyle ilgili yardım için nika@quizball.io adresinden de bize ulaşabilirsin.",
      },
    ],
  },
  landing: {
    metaTitle: "QuizBall – Çok Oyunculu Futbol Bilgi Yarışması",
    metaDescription:
      "Arkadaşlarınla canlı futbol bilgi yarışması maçları oyna. Soruları yanıtla, topu kontrol et, gol at ve sıralamada yüksel.",
    languageSwitch: "English",
    aboutLink: "Hakkımızda",
    termsLink: "Şartlar",
    privacyLink: "Gizlilik",
  },
};

const ru: LocaleCopy = {
  about: {
    metaTitle: "О QuizBall – футбольная викторина для игры с друзьями",
    metaDescription:
      "Узнай о QuizBall — футбольной викторине для игры с друзьями, где фанаты отвечают на вопросы, завладевают мячом, забивают голы и соревнуются друг с другом.",
    title: "О QuizBall",
    subtitle: "Футбольная викторина для игры с друзьями — больше похожа на матч, чем на квиз",
    paragraphs: [
      "QuizBall — футбольная викторина для игры с друзьями: правильные ответы помогают завладеть мячом, создать момент и забить гол. Играй в матчи 1 на 1 в реальном времени, вызывай друзей на матч, возвращайся за ежедневными режимами и поднимайся в рейтинге.",
    ],
  },
  terms: {
    metaTitle: "Условия использования – QuizBall",
    metaDescription:
      "Прочитай условия использования QuizBall — правила игры в нашу футбольную викторину и использования платформы.",
    title: "Условия использования",
    updated: "Последнее обновление: 30 января 2026 года",
    sections: [
      {
        title: "1. Принятие условий",
        body: 'Получая доступ к QuizBall («Сервис») или используя его, ты соглашаешься соблюдать эти условия использования. Если ты не согласен с какой-либо частью условий, пользоваться Сервисом нельзя.',
      },
      {
        title: "2. Описание сервиса",
        body: "QuizBall — футбольная викторина для игры с друзьями в реальном времени. Мы предоставляем платформу, где пользователи могут соревноваться в матчах-викторинах, зарабатывать рейтинговые очки и следить за своим прогрессом. Мы вправе в любое время изменить или прекратить работу Сервиса без предварительного уведомления.",
      },
      {
        title: "3. Учётные записи",
        body: "Ты отвечаешь за сохранность данных для входа в свою учётную запись. Ты также отвечаешь за все действия, совершённые с её помощью. Мы вправе закрыть учётные записи, нарушающие правила сообщества или использующие нечестные приёмы в соревновательной игре.",
      },
      {
        title: "4. Виртуальная валюта и предметы",
        body: 'В Сервисе могут быть виртуальная валюта («монеты») и предметы. Они не имеют реальной стоимости и не обмениваются на деньги. Мы не гарантируем сохранность пользовательских данных и виртуальных предметов и не отвечаем за неё.',
      },
      {
        title: "5. Запрещённое поведение",
        body: "Ты соглашаешься не использовать Сервис в незаконных целях и не совершать следующих действий:",
        bullets: [
          "Преследовать, оскорблять или причинять вред другим людям.",
          "Использовать ботов, читы или программы для автоматизации.",
          "Мешать нормальной работе Сервиса.",
        ],
      },
      {
        title: "6. Ограничение ответственности",
        body: "QuizBall, его руководители, сотрудники, партнёры, представители, поставщики и аффилированные лица ни при каких обстоятельствах не несут ответственности за косвенный, случайный, особый, последующий или штрафной ущерб, включая, помимо прочего, потерю прибыли, данных, возможности использования, деловой репутации и другие нематериальные потери.",
      },
      {
        title: "7. Изменение условий",
        body: "Мы вправе по своему усмотрению в любое время изменить эти условия или заменить их новыми. Если изменение будет существенным, мы постараемся предупредить тебя как минимум за 30 дней до вступления новых условий в силу.",
      },
      {
        title: "8. Свяжись с нами",
        body: "Если у тебя есть вопросы об этих условиях, напиши нам на nika@quizball.io.",
      },
    ],
  },
  privacy: {
    metaTitle: "Политика конфиденциальности – QuizBall",
    metaDescription:
      "Прочитай политику конфиденциальности QuizBall: как мы собираем, используем и защищаем данные во время игры в нашу футбольную викторину.",
    title: "Политика конфиденциальности",
    updated: "Последнее обновление: 24 декабря 2026 года",
    sections: [
      {
        title: "1. Введение",
        body: 'QuizBall («мы», «нас» или «наш») управляет сайтом quizball.io и мобильным приложением (далее — «Сервис»). На этой странице мы рассказываем, как собираем, используем и раскрываем персональные данные при использовании Сервиса, а также какие у тебя есть возможности распоряжаться этими данными.',
      },
      {
        title: "2. Сбор и использование информации",
        body: "Мы собираем разные типы информации для работы и улучшения Сервиса:",
        bullets: [
          "Персональные данные: пользуясь Сервисом, ты можешь предоставить нам определённые данные, по которым тебя можно узнать (например, адрес электронной почты или никнейм).",
          "Данные об использовании: мы также можем собирать информацию о том, как ты пользуешься Сервисом (например, игровую статистику и сведения об устройстве).",
          "Данные приложения: в мобильном приложении мы также собираем информацию о том, какие экраны ты открываешь и какие кнопки нажимаешь, отчёты о сбоях, модель твоего телефона и данные о его производительности. Это помогает нам исправлять ошибки и улучшать приложение.",
        ],
      },
      {
        title: "3. Использование данных",
        body: "QuizBall использует собранные данные для разных целей:",
        bullets: [
          "Предоставлять Сервис и поддерживать его работу",
          "Сообщать тебе об изменениях в Сервисе",
          "Давать тебе возможность пользоваться интерактивными функциями",
          "Помогать тебе и отвечать на вопросы",
          "Следить за использованием Сервиса",
        ],
      },
      {
        title: "4. Защита данных",
        body: "Безопасность твоих данных важна для нас, но помни: ни один способ передачи данных через интернет или электронного хранения не гарантирует стопроцентную защиту. Мы стараемся использовать общепринятые средства защиты персональных данных, но не можем гарантировать их абсолютную безопасность.",
      },
      {
        title: "5. Сторонние сервисы",
        body: 'Мы можем привлекать сторонние компании и специалистов («Поставщики услуг»), чтобы обеспечивать работу Сервиса, предоставлять его от нашего имени или помогать нам анализировать его использование. Эти третьи лица получают доступ к твоим персональным данным только для выполнения порученных задач и обязаны не раскрывать и не использовать их в других целях.',
      },
      {
        title: "6. Хранение и удаление данных",
        body: "Ты можешь запросить удаление учётной записи QuizBall и связанных с ней персональных данных: войди в аккаунт, открой настройки, перейди в раздел «Учётная запись и безопасность» и выбери «Удалить аккаунт». Учётная запись будет сразу отключена и поставлена в очередь на удаление. Если нужна помощь с удалением, напиши нам на nika@quizball.io.",
      },
    ],
  },
  landing: {
    metaTitle: "QuizBall – футбольная викторина для игры с друзьями",
    metaDescription:
      "Играй с друзьями в футбольную викторину в реальном времени. Отвечай на вопросы, завладевай мячом, забивай голы и поднимайся в рейтинге.",
    languageSwitch: "ქართული",
    aboutLink: "О нас",
    termsLink: "Условия",
    privacyLink: "Конфиденциальность",
  },
};

const pt: LocaleCopy = {
  about: {
    metaTitle: "Sobre o QuizBall – Quiz de Futebol Multijogador",
    metaDescription:
      "Conheça o QuizBall, um jogo multijogador de perguntas e respostas sobre futebol em que os fãs respondem a perguntas, controlam a posse de bola, marcam gols e competem com amigos.",
    title: "Sobre o QuizBall",
    subtitle: "Quiz de futebol multijogador — mais parecido com uma partida do que com um quiz",
    paragraphs: [
      "QuizBall é um jogo multijogador de quiz de futebol em que as respostas corretas garantem a posse de bola, criam chances e marcam gols. Jogue partidas 1 contra 1 ao vivo, desafie amigos, volte para novos formatos diários e suba no ranking.",
    ],
  },
  terms: {
    metaTitle: "Termos de Serviço – QuizBall",
    metaDescription:
      "Leia os Termos de Serviço do QuizBall — as regras para jogar nosso quiz de futebol e usar a plataforma.",
    title: "Termos de Serviço",
    updated: "Última atualização: 30 de janeiro de 2026",
    sections: [
      {
        title: "1. Aceitação dos Termos",
        body: 'Ao acessar ou usar o QuizBall (o "Serviço"), você concorda em cumprir estes Termos de Serviço. Se não concordar com qualquer parte dos termos, você não poderá acessar o Serviço.',
      },
      {
        title: "2. Descrição do Serviço",
        body: "QuizBall é um jogo multijogador de perguntas e respostas sobre futebol em tempo real. Oferecemos uma plataforma para os usuários competirem em partidas de quiz, ganharem classificações e acompanharem seu progresso. Reservamo-nos o direito de modificar ou descontinuar o Serviço a qualquer momento, sem aviso prévio.",
      },
      {
        title: "3. Contas de Usuário",
        body: "Você é responsável por manter a confidencialidade das credenciais da sua conta. Você concorda em assumir a responsabilidade por todas as atividades realizadas na sua conta. Reservamo-nos o direito de encerrar contas que violem nossas diretrizes da comunidade ou trapaceiem em partidas competitivas.",
      },
      {
        title: "4. Moeda Virtual e Itens",
        body: 'O Serviço pode incluir moeda virtual ("Moedas") ou itens. Esses itens não têm valor no mundo real e não podem ser trocados por dinheiro. Não garantimos nem nos responsabilizamos pela manutenção dos dados do usuário ou dos itens virtuais.',
      },
      {
        title: "5. Condutas Proibidas",
        body: "Você concorda em não usar o Serviço para fins ilícitos nem para:",
        bullets: [
          "Assediar, abusar ou prejudicar outra pessoa.",
          "Usar bots, trapaças ou softwares de automação.",
          "Interferir no funcionamento adequado do Serviço.",
        ],
      },
      {
        title: "6. Limitação de Responsabilidade",
        body: "Em nenhuma hipótese o QuizBall, seus diretores, funcionários, parceiros, agentes, fornecedores ou afiliados serão responsáveis por danos indiretos, incidentais, especiais, consequenciais ou punitivos, incluindo, entre outros, perda de lucros, dados, uso, reputação ou outras perdas intangíveis.",
      },
      {
        title: "7. Alterações nos Termos",
        body: "Reservamo-nos o direito, a nosso exclusivo critério, de modificar ou substituir estes Termos a qualquer momento. Se uma alteração for significativa, tentaremos avisar com pelo menos 30 dias de antecedência antes que os novos termos entrem em vigor.",
      },
      {
        title: "8. Fale Conosco",
        body: "Se você tiver dúvidas sobre estes Termos, entre em contato pelo e-mail nika@quizball.io.",
      },
    ],
  },
  privacy: {
    metaTitle: "Política de Privacidade – QuizBall",
    metaDescription:
      "Leia a Política de Privacidade do QuizBall — como coletamos, usamos e protegemos dados quando você joga nosso quiz de futebol.",
    title: "Política de Privacidade",
    updated: "Última atualização: 24 de dezembro de 2026",
    sections: [
      {
        title: "1. Introdução",
        body: 'O QuizBall ("nós", "nosso" ou "nossa") opera o site quizball.io e o aplicativo móvel (o "Serviço"). Esta página informa sobre nossas políticas relativas à coleta, ao uso e à divulgação de dados pessoais quando você usa nosso Serviço, bem como sobre as opções disponíveis para você relacionadas a esses dados.',
      },
      {
        title: "2. Coleta e Uso de Informações",
        body: "Coletamos vários tipos de informações para diferentes finalidades, a fim de fornecer e melhorar nosso Serviço para você:",
        bullets: [
          "Dados pessoais: Ao usar nosso Serviço, podemos solicitar que você forneça algumas informações de identificação pessoal (por exemplo, endereço de e-mail, apelido).",
          "Dados de uso: Também podemos coletar informações sobre como o Serviço é acessado e usado (por exemplo, estatísticas de jogo, informações do dispositivo).",
          "Dados do aplicativo: No nosso aplicativo móvel, também coletamos as telas que você abre, os botões em que toca, os relatórios de falhas e o modelo e o desempenho do seu celular. Usamos isso para corrigir problemas e melhorar o aplicativo.",
        ],
      },
      {
        title: "3. Uso dos Dados",
        body: "O QuizBall usa os dados coletados para diversas finalidades:",
        bullets: [
          "Fornecer e manter o Serviço",
          "Notificar você sobre alterações no nosso Serviço",
          "Permitir que você participe de recursos interativos",
          "Oferecer atendimento e suporte ao cliente",
          "Monitorar o uso do Serviço",
        ],
      },
      {
        title: "4. Segurança dos Dados",
        body: "A segurança dos seus dados é importante para nós, mas lembre-se de que nenhum método de transmissão pela Internet ou de armazenamento eletrônico é 100% seguro. Embora nos esforcemos para usar meios comercialmente aceitáveis para proteger seus Dados Pessoais, não podemos garantir sua segurança absoluta.",
      },
      {
        title: "5. Serviços de Terceiros",
        body: 'Podemos contratar empresas e pessoas terceirizadas para facilitar nosso Serviço ("Prestadores de Serviços"), fornecê-lo em nosso nome ou nos ajudar a analisar como ele é usado. Esses terceiros têm acesso aos seus Dados Pessoais apenas para realizar essas tarefas em nosso nome e são obrigados a não divulgá-los nem usá-los para qualquer outra finalidade.',
      },
      {
        title: "6. Retenção e Exclusão de Dados",
        body: "Você pode solicitar a exclusão da sua conta do QuizBall e dos dados pessoais associados fazendo login, abrindo Configurações, acessando Conta e Segurança e selecionando Excluir Conta. Sua conta será desativada imediatamente e programada para exclusão. Você também pode entrar em contato pelo e-mail nika@quizball.io para obter ajuda com solicitações de exclusão.",
      },
    ],
  },
  landing: {
    metaTitle: "QuizBall – Quiz de Futebol Multijogador",
    metaDescription:
      "Jogue partidas ao vivo de quiz de futebol com amigos. Responda a perguntas, controle a posse de bola, marque gols e suba no ranking.",
    languageSwitch: "English",
    aboutLink: "Sobre nós",
    termsLink: "Termos",
    privacyLink: "Privacidade",
  },
};

const de: LocaleCopy = {
  about: {
    metaTitle: "Über QuizBall – Multiplayer-Fußballquiz",
    metaDescription:
      "Erfahre mehr über QuizBall, ein Multiplayer-Fußballquiz, bei dem Fans Fragen beantworten, den Ballbesitz kontrollieren, Tore erzielen und mit Freunden antreten.",
    title: "Über QuizBall",
    subtitle: "Multiplayer-Fußballquiz – mehr Spiel als Quiz",
    paragraphs: [
      "QuizBall ist ein Multiplayer-Fußballquiz, bei dem richtige Antworten den Ballbesitz sichern, Torchancen schaffen und Tore erzielen. Spiele live 1-gegen-1-Matches, fordere Freunde heraus, komm für tägliche Formate zurück und klettere in der Rangliste nach oben.",
    ],
  },
  terms: {
    metaTitle: "Nutzungsbedingungen – QuizBall",
    metaDescription:
      "Lies die QuizBall-Nutzungsbedingungen – die Regeln für unser Fußballquiz und die Nutzung der Plattform.",
    title: "Nutzungsbedingungen",
    updated: "Zuletzt aktualisiert: 30. Januar 2026",
    sections: [
      {
        title: "1. Zustimmung zu den Bedingungen",
        body: 'Wenn du auf QuizBall („der Dienst“) zugreifst oder ihn nutzt, erklärst du dich mit diesen Nutzungsbedingungen einverstanden. Wenn du einem Teil der Bedingungen nicht zustimmst, darfst du den Dienst nicht nutzen.',
      },
      {
        title: "2. Beschreibung des Dienstes",
        body: "QuizBall ist ein Multiplayer-Fußballquiz in Echtzeit. Wir bieten eine Plattform, auf der Nutzer in Quiz-Matches gegeneinander antreten, Wertungen erzielen und ihren Fortschritt verfolgen können. Wir behalten uns das Recht vor, den Dienst jederzeit ohne Vorankündigung zu ändern oder einzustellen.",
      },
      {
        title: "3. Benutzerkonten",
        body: "Du bist dafür verantwortlich, deine Zugangsdaten vertraulich zu behandeln. Du übernimmst die Verantwortung für alle Aktivitäten, die über dein Konto stattfinden. Wir behalten uns das Recht vor, Konten zu schließen, die gegen unsere Community-Richtlinien verstoßen oder bei Wettkämpfen betrügen.",
      },
      {
        title: "4. Virtuelle Währung und Gegenstände",
        body: 'Der Dienst kann virtuelle Währung („Münzen“) oder Gegenstände enthalten. Diese haben keinen realen Geldwert und können nicht gegen Bargeld eingetauscht werden. Wir garantieren nicht, dass Nutzerdaten oder virtuelle Gegenstände erhalten bleiben, und übernehmen dafür keine Verantwortung.',
      },
      {
        title: "5. Verbotenes Verhalten",
        body: "Du stimmst zu, den Dienst weder für rechtswidrige Zwecke noch für Folgendes zu nutzen:",
        bullets: [
          "Andere Personen belästigen, missbrauchen oder ihnen Schaden zufügen.",
          "Bots, Cheats oder Automatisierungssoftware verwenden.",
          "Den ordnungsgemäßen Betrieb des Dienstes beeinträchtigen.",
        ],
      },
      {
        title: "6. Haftungsbeschränkung",
        body: "QuizBall sowie seine Geschäftsführer, Mitarbeiter, Partner, Vertreter, Lieferanten und verbundenen Unternehmen haften unter keinen Umständen für indirekte, beiläufige, besondere, Folge- oder Strafschäden, einschließlich, aber nicht beschränkt auf entgangene Gewinne, Datenverluste, Nutzungsausfälle, Reputationsschäden oder sonstige immaterielle Verluste.",
      },
      {
        title: "7. Änderungen der Bedingungen",
        body: "Wir behalten uns das Recht vor, diese Bedingungen nach eigenem Ermessen jederzeit zu ändern oder zu ersetzen. Bei wesentlichen Änderungen bemühen wir uns, dich mindestens 30 Tage vor Inkrafttreten der neuen Bedingungen zu informieren.",
      },
      {
        title: "8. Kontakt",
        body: "Wenn du Fragen zu diesen Bedingungen hast, schreib uns bitte an nika@quizball.io.",
      },
    ],
  },
  privacy: {
    metaTitle: "Datenschutzerklärung – QuizBall",
    metaDescription:
      "Lies die Datenschutzerklärung von QuizBall – wie wir Daten erfassen, verwenden und schützen, wenn du unser Fußballquiz spielst.",
    title: "Datenschutzerklärung",
    updated: "Zuletzt aktualisiert: 24. Dezember 2026",
    sections: [
      {
        title: "1. Einleitung",
        body: 'QuizBall („wir“, „uns“ oder „unser“) betreibt die Website quizball.io und die mobile App („der Dienst“). Auf dieser Seite informieren wir dich über unsere Richtlinien zur Erfassung, Verwendung und Offenlegung personenbezogener Daten, wenn du unseren Dienst nutzt, sowie über deine Wahlmöglichkeiten in Bezug auf diese Daten.',
      },
      {
        title: "2. Erfassung und Verwendung von Informationen",
        body: "Wir erfassen verschiedene Arten von Informationen zu unterschiedlichen Zwecken, um unseren Dienst bereitzustellen und zu verbessern:",
        bullets: [
          "Personenbezogene Daten: Während du unseren Dienst nutzt, bitten wir dich möglicherweise um bestimmte personenbezogene Angaben (z. B. E-Mail-Adresse, Spitzname).",
          "Nutzungsdaten: Wir können auch Informationen darüber erfassen, wie auf den Dienst zugegriffen wird und wie er genutzt wird (z. B. Spielstatistiken, Geräteinformationen).",
          "App-Daten: In unserer mobilen App erfassen wir außerdem, welche Bildschirme du öffnest und welche Schaltflächen du antippst, sowie Absturzberichte und das Modell und die Leistung deines Handys. Damit beheben wir Probleme und verbessern die App.",
        ],
      },
      {
        title: "3. Verwendung der Daten",
        body: "QuizBall verwendet die erfassten Daten für verschiedene Zwecke:",
        bullets: [
          "Um den Dienst bereitzustellen und zu warten",
          "Um dich über Änderungen an unserem Dienst zu informieren",
          "Um dir die Teilnahme an interaktiven Funktionen zu ermöglichen",
          "Um Kundenservice und Support anzubieten",
          "Um die Nutzung des Dienstes zu überwachen",
        ],
      },
      {
        title: "4. Datensicherheit",
        body: "Die Sicherheit deiner Daten ist uns wichtig. Bitte beachte jedoch, dass keine Übertragung über das Internet und keine elektronische Speicherung zu 100 % sicher ist. Wir bemühen uns, deine personenbezogenen Daten mit wirtschaftlich vertretbaren Mitteln zu schützen, können ihre absolute Sicherheit aber nicht garantieren.",
      },
      {
        title: "5. Dienste von Drittanbietern",
        body: 'Wir können Drittunternehmen und Einzelpersonen beauftragen, die unseren Dienst ermöglichen („Dienstleister“), ihn in unserem Auftrag bereitstellen oder uns dabei helfen, seine Nutzung zu analysieren. Diese Dritten haben nur Zugriff auf deine personenbezogenen Daten, um diese Aufgaben in unserem Auftrag auszuführen. Sie sind verpflichtet, die Daten nicht offenzulegen und nicht für andere Zwecke zu verwenden.',
      },
      {
        title: "6. Speicherung und Löschung von Daten",
        body: "Du kannst die Löschung deines QuizBall-Kontos und der zugehörigen personenbezogenen Daten beantragen, indem du dich anmeldest, die Einstellungen öffnest, zu „Konto & Sicherheit“ gehst und „Konto löschen“ auswählst. Dein Konto wird sofort deaktiviert und zur Löschung vorgemerkt. Hilfe bei Löschanfragen erhältst du auch unter nika@quizball.io.",
      },
    ],
  },
  landing: {
    metaTitle: "QuizBall – Multiplayer-Fußballquiz",
    metaDescription:
      "Spiele live Fußballquiz-Matches mit Freunden. Beantworte Fragen, kontrolliere den Ballbesitz, schieße Tore und klettere in der Rangliste nach oben.",
    languageSwitch: "English",
    aboutLink: "Über uns",
    termsLink: "Nutzungsbedingungen",
    privacyLink: "Datenschutz",
  },
};

const id: LocaleCopy = {
  about: {
    metaTitle: "Tentang QuizBall – Game Kuis Sepak Bola Multipemain",
    metaDescription:
      "Kenali QuizBall, game kuis sepak bola multipemain tempat para penggemar menjawab pertanyaan, menguasai bola, mencetak gol, dan berkompetisi bersama teman.",
    title: "Tentang QuizBall",
    subtitle: "Kuis sepak bola multipemain yang serasa pertandingan",
    paragraphs: [
      "QuizBall adalah game kuis sepak bola multiplayer. Jawaban benar membuatmu menguasai bola, menciptakan peluang, dan mencetak gol. Mainkan pertandingan 1v1 secara langsung, tantang teman, coba berbagai mode harian, dan naikkan peringkatmu.",
    ],
  },
  terms: {
    metaTitle: "Ketentuan Layanan – QuizBall",
    metaDescription:
      "Baca Ketentuan Layanan QuizBall — aturan untuk memainkan game kuis sepak bola dan menggunakan platform kami.",
    title: "Ketentuan Layanan",
    updated: "Terakhir diperbarui: 30 Januari 2026",
    sections: [
      {
        title: "1. Persetujuan Ketentuan",
        body: "Dengan mengakses atau menggunakan QuizBall (\"Layanan\"), kamu setuju untuk terikat oleh Ketentuan Layanan ini. Jika kamu tidak setuju dengan bagian mana pun dari ketentuan ini, kamu tidak boleh mengakses Layanan.",
      },
      {
        title: "2. Deskripsi Layanan",
        body: "QuizBall adalah game kuis sepak bola multipemain real-time. Kami menyediakan platform bagi pengguna untuk bertanding dalam kuis, mendapatkan rating, dan melacak progres mereka. Kami berhak mengubah atau menghentikan Layanan kapan saja tanpa pemberitahuan.",
      },
      {
        title: "3. Akun Pengguna",
        body: "Kamu bertanggung jawab menjaga kerahasiaan kredensial akunmu. Kamu setuju bertanggung jawab atas semua aktivitas yang terjadi melalui akunmu. Kami berhak menutup akun yang melanggar pedoman komunitas atau berbuat curang dalam permainan kompetitif.",
      },
      {
        title: "4. Mata Uang dan Item Virtual",
        body: "Layanan dapat menyediakan mata uang virtual (\"Koin\") atau item. Item ini tidak memiliki nilai di dunia nyata dan tidak dapat ditukar dengan uang tunai. Kami tidak menjamin bahwa data pengguna atau item virtual akan tetap tersedia dan tidak bertanggung jawab atas keberlangsungannya.",
      },
      {
        title: "5. Perilaku yang Dilarang",
        body: "Kamu setuju untuk tidak menggunakan Layanan untuk tujuan yang melanggar hukum atau untuk:",
        bullets: [
          "Melecehkan, menyalahgunakan, atau menyakiti orang lain.",
          "Menggunakan bot, cheat, atau perangkat lunak otomatis.",
          "Mengganggu pengoperasian Layanan sebagaimana mestinya.",
        ],
      },
      {
        title: "6. Batasan Tanggung Jawab",
        body: "QuizBall maupun direktur, karyawan, mitra, agen, pemasok, atau afiliasinya tidak bertanggung jawab dalam keadaan apa pun atas kerugian tidak langsung, insidental, khusus, konsekuensial, atau punitif, termasuk, tetapi tidak terbatas pada, kehilangan keuntungan, data, penggunaan, reputasi baik, atau kerugian tak berwujud lainnya.",
      },
      {
        title: "7. Perubahan Ketentuan",
        body: "Kami berhak, atas kebijakan kami sendiri, mengubah atau mengganti Ketentuan ini kapan saja. Jika perubahan bersifat material, kami akan berupaya memberi pemberitahuan setidaknya 30 hari sebelum ketentuan baru berlaku.",
      },
      {
        title: "8. Hubungi Kami",
        body: "Jika kamu memiliki pertanyaan tentang Ketentuan ini, silakan hubungi kami di nika@quizball.io.",
      },
    ],
  },
  privacy: {
    metaTitle: "Kebijakan Privasi – QuizBall",
    metaDescription:
      "Baca Kebijakan Privasi QuizBall untuk mengetahui cara kami mengumpulkan, menggunakan, dan melindungi data saat kamu bermain kuis sepak bola kami.",
    title: "Kebijakan Privasi",
    updated: "Terakhir diperbarui: 24 Desember 2026",
    sections: [
      {
        title: "1. Pendahuluan",
        body: "QuizBall (\"kami\") mengelola situs quizball.io dan aplikasi seluler (\"Layanan\"). Halaman ini menjelaskan kebijakan kami mengenai pengumpulan, penggunaan, dan pengungkapan data pribadi saat kamu menggunakan Layanan, serta pilihan yang tersedia terkait data tersebut.",
      },
      {
        title: "2. Pengumpulan dan Penggunaan Informasi",
        body: "Kami mengumpulkan beberapa jenis informasi untuk berbagai keperluan, demi menyediakan dan meningkatkan Layanan bagi kamu:",
        bullets: [
          "Data Pribadi: Saat menggunakan Layanan, kami mungkin meminta informasi yang dapat mengidentifikasi dirimu, seperti alamat email atau nama panggilan.",
          "Data Penggunaan: Kami juga dapat mengumpulkan informasi tentang cara Layanan diakses dan digunakan, seperti statistik permainan dan informasi perangkat.",
          "Data Aplikasi: Di aplikasi seluler kami, kami juga mengumpulkan data tentang layar yang kamu buka, tombol yang kamu ketuk, laporan crash, serta model dan performa ponselmu. Data ini kami gunakan untuk memperbaiki masalah dan meningkatkan aplikasi.",
        ],
      },
      {
        title: "3. Penggunaan Data",
        body: "QuizBall menggunakan data yang dikumpulkan untuk berbagai keperluan:",
        bullets: [
          "Menyediakan dan memelihara Layanan",
          "Memberi tahu kamu tentang perubahan pada Layanan kami",
          "Memungkinkan kamu berpartisipasi dalam fitur interaktif",
          "Memberikan layanan dan dukungan pelanggan",
          "Memantau penggunaan Layanan",
        ],
      },
      {
        title: "4. Keamanan Data",
        body: "Keamanan datamu penting bagi kami, tetapi perlu diingat bahwa tidak ada metode transmisi melalui Internet atau penyimpanan elektronik yang 100% aman. Kami berupaya melindungi Data Pribadimu dengan cara yang wajar menurut standar komersial, tetapi tidak dapat menjamin keamanannya secara mutlak.",
      },
      {
        title: "5. Layanan Pihak Ketiga",
        body: "Kami dapat menggunakan perusahaan dan individu pihak ketiga untuk mendukung Layanan (\"Penyedia Layanan\"), menyediakan Layanan atas nama kami, atau membantu menganalisis cara Layanan kami digunakan. Pihak ketiga ini hanya dapat mengakses Data Pribadimu untuk menjalankan tugas tersebut atas nama kami dan wajib untuk tidak mengungkapkan atau menggunakannya untuk tujuan lain.",
      },
      {
        title: "6. Penyimpanan dan Penghapusan Data",
        body: "Kamu dapat meminta penghapusan akun QuizBall dan data pribadi terkait dengan masuk ke akun, membuka Pengaturan, memilih Akun & Keamanan, lalu memilih Hapus Akun. Akunmu akan segera dinonaktifkan dan dijadwalkan untuk dihapus. Kamu juga dapat menghubungi kami di nika@quizball.io untuk meminta bantuan menghapus akun.",
      },
    ],
  },
  landing: {
    metaTitle: "QuizBall – Game Kuis Sepak Bola Multipemain",
    metaDescription:
      "Mainkan duel kuis sepak bola langsung bersama teman. Jawab pertanyaan, kuasai bola, cetak gol, dan naikkan peringkatmu.",
    languageSwitch: "ქართული",
    aboutLink: "Tentang Kami",
    termsLink: "Ketentuan",
    privacyLink: "Privasi",
  },
};

const ar: LocaleCopy = {
  about: {
    metaTitle: "عن QuizBall – لعبة أسئلة وأجوبة عن كرة القدم متعددة اللاعبين",
    metaDescription:
      "تعرّف على QuizBall، لعبة أسئلة وأجوبة عن كرة القدم متعددة اللاعبين، حيث يجيب المشجعون عن الأسئلة، ويستحوذون على الكرة، ويسجلون الأهداف، ويتنافسون مع أصدقائهم.",
    title: "عن QuizBall",
    subtitle: "أسئلة وأجوبة عن كرة القدم متعددة اللاعبين — تجربة أقرب إلى المباراة منها إلى الاختبار",
    paragraphs: [
      "QuizBall لعبة أسئلة وأجوبة عن كرة القدم متعددة اللاعبين، تمنحك فيها الإجابات الصحيحة الاستحواذ على الكرة، وتتيح لك صناعة الفرص وتسجيل الأهداف. العب مباريات مباشرة 1v1، وتحدَّ أصدقاءك، وشارك في أنماط اللعب اليومية، وارتقِ في لوحة الصدارة.",
    ],
  },
  terms: {
    metaTitle: "شروط الخدمة – QuizBall",
    metaDescription:
      "اقرأ شروط خدمة QuizBall، وهي القواعد المنظمة للعب لعبة أسئلة وأجوبة عن كرة القدم واستخدام المنصة.",
    title: "شروط الخدمة",
    updated: "آخر تحديث: 30 يناير 2026",
    sections: [
      {
        title: "1. الموافقة على الشروط",
        body: "بدخولك إلى QuizBall (\"الخدمة\") أو استخدامها، فإنك توافق على الالتزام بشروط الخدمة هذه. إذا كنت لا توافق على أي جزء من الشروط، فلا يجوز لك الوصول إلى الخدمة.",
      },
      {
        title: "2. وصف الخدمة",
        body: "QuizBall لعبة أسئلة وأجوبة عن كرة القدم متعددة اللاعبين في الوقت الفعلي. نوفر منصة للمستخدمين للتنافس في مباريات الأسئلة، وكسب التقييمات، ومتابعة تقدمهم. ونحتفظ بحق تعديل الخدمة أو إيقافها في أي وقت دون إشعار.",
      },
      {
        title: "3. حسابات المستخدمين",
        body: "أنت مسؤول عن الحفاظ على سرية بيانات اعتماد حسابك. وتوافق على تحمل مسؤولية جميع الأنشطة التي تتم من خلال حسابك. نحتفظ بحق إغلاق الحسابات التي تنتهك إرشادات المجتمع أو تغش في المنافسات.",
      },
      {
        title: "4. العملات والعناصر الافتراضية",
        body: "قد تتضمن الخدمة عملة افتراضية (\"Coins\") أو عناصر. ليس لهذه العناصر قيمة حقيقية ولا يمكن استبدالها بالنقود. ولا نضمن بقاء بيانات المستخدم أو العناصر الافتراضية، ولا نتحمل مسؤولية ذلك.",
      },
      {
        title: "5. السلوك المحظور",
        body: "توافق على عدم استخدام الخدمة لأي غرض غير قانوني، أو القيام بما يلي:",
        bullets: [
          "مضايقة شخص آخر أو الإساءة إليه أو إيذاؤه.",
          "استخدام برامج الروبوت أو الغش أو برامج الأتمتة.",
          "التدخل في التشغيل السليم للخدمة.",
        ],
      },
      {
        title: "6. تحديد المسؤولية",
        body: "لا تتحمل QuizBall ولا مديروها أو موظفوها أو شركاؤها أو وكلاؤها أو موردوها أو الشركات التابعة لها، تحت أي ظرف، المسؤولية عن أي أضرار غير مباشرة أو عرضية أو خاصة أو تبعية أو عقابية، بما في ذلك، على سبيل المثال لا الحصر، خسارة الأرباح أو البيانات أو الاستخدام أو السمعة التجارية أو غير ذلك من الخسائر غير الملموسة.",
      },
      {
        title: "7. التغييرات على الشروط",
        body: "نحتفظ بحق تعديل هذه الشروط أو استبدالها في أي وقت وفق تقديرنا وحدنا. وإذا كان التعديل جوهريًا، فسنحاول تقديم إشعار قبل 30 يومًا على الأقل من سريان أي شروط جديدة.",
      },
      {
        title: "8. تواصل معنا",
        body: "إذا كانت لديك أي أسئلة حول هذه الشروط، يُرجى التواصل معنا عبر nika@quizball.io.",
      },
    ],
  },
  privacy: {
    metaTitle: "سياسة الخصوصية – QuizBall",
    metaDescription:
      "اقرأ سياسة خصوصية QuizBall لمعرفة كيفية جمع البيانات واستخدامها وحمايتها عند لعبك لعبة أسئلة وأجوبة عن كرة القدم.",
    title: "سياسة الخصوصية",
    updated: "آخر تحديث: 24 ديسمبر 2026",
    sections: [
      {
        title: "1. المقدمة",
        body: "تدير QuizBall (ويُشار إليها بـ\"نحن\" أو \"لنا\") موقع quizball.io وتطبيق الهاتف المحمول (\"الخدمة\"). توضح هذه الصفحة سياساتنا المتعلقة بجمع البيانات الشخصية واستخدامها والإفصاح عنها عند استخدامك لخدمتنا، والخيارات المتاحة لك بشأن تلك البيانات.",
      },
      {
        title: "2. جمع المعلومات واستخدامها",
        body: "نجمع أنواعًا مختلفة من المعلومات لأغراض متعددة لتقديم خدمتنا لك وتحسينها:",
        bullets: [
          "البيانات الشخصية: أثناء استخدامك لخدمتنا، قد نطلب منك تقديم بعض المعلومات التي تحدد هويتك الشخصية (مثل عنوان البريد الإلكتروني والاسم المستعار).",
          "بيانات الاستخدام: قد نجمع أيضًا معلومات حول كيفية الوصول إلى الخدمة واستخدامها (مثل إحصاءات اللعب ومعلومات الجهاز).",
          "بيانات التطبيق: في تطبيقنا للهاتف نجمع أيضًا الشاشات التي تفتحها والأزرار التي تضغط عليها وتقارير الأعطال وطراز هاتفك وأداءه. نستخدم ذلك لإصلاح المشكلات وتحسين التطبيق.",
        ],
      },
      {
        title: "3. استخدام البيانات",
        body: "تستخدم QuizBall البيانات التي جُمعت لأغراض متعددة:",
        bullets: [
          "تقديم الخدمة وصيانتها",
          "إخطارك بالتغييرات التي تطرأ على خدمتنا",
          "تمكينك من المشاركة في الميزات التفاعلية",
          "تقديم خدمة العملاء والدعم",
          "مراقبة استخدام الخدمة",
        ],
      },
      {
        title: "4. أمن البيانات",
        body: "أمن بياناتك مهم لنا، لكن تذكّر أنه لا توجد وسيلة نقل عبر الإنترنت أو طريقة تخزين إلكتروني آمنة بنسبة 100%. ورغم سعينا لاستخدام وسائل مقبولة تجاريًا لحماية بياناتك الشخصية، لا يمكننا ضمان أمنها المطلق.",
      },
      {
        title: "5. خدمات الجهات الخارجية",
        body: "قد نستعين بشركات وأفراد من جهات خارجية لتسهيل تقديم خدمتنا (\"مقدمو الخدمة\")، أو لتقديم الخدمة نيابةً عنا، أو لمساعدتنا في تحليل كيفية استخدامها. ولا يمكن لهذه الجهات الخارجية الوصول إلى بياناتك الشخصية إلا لأداء هذه المهام نيابةً عنا، وهي ملزمة بعدم الإفصاح عنها أو استخدامها لأي غرض آخر.",
      },
      {
        title: "6. الاحتفاظ بالبيانات وحذفها",
        body: "يمكنك طلب حذف حساب QuizBall والبيانات الشخصية المرتبطة به عبر تسجيل الدخول، وفتح الإعدادات، والانتقال إلى الحساب والأمان، ثم اختيار حذف الحساب. سيُعطّل حسابك فورًا ويُجدول حذفه. ويمكنك أيضًا التواصل معنا عبر nika@quizball.io للمساعدة في طلبات الحذف.",
      },
    ],
  },
  landing: {
    metaTitle: "QuizBall – لعبة أسئلة وأجوبة عن كرة القدم متعددة اللاعبين",
    metaDescription:
      "خض مواجهات مباشرة في أسئلة كرة القدم مع أصدقائك. أجب عن الأسئلة، واستحوذ على الكرة، وسجّل الأهداف، وارتقِ في لوحة الصدارة.",
    languageSwitch: "ქართული",
    aboutLink: "من نحن",
    termsLink: "الشروط",
    privacyLink: "الخصوصية",
  },
};

const it: LocaleCopy = {
  about: {
    metaTitle: "Quizball: gioco multiplayer di quiz sul calcio",
    metaDescription:
      "Scopri Quizball, il gioco multiplayer di quiz sul calcio in cui i tifosi rispondono alle domande, conquistano il possesso, segnano gol e sfidano gli amici.",
    title: "Cos’è Quizball",
    subtitle: "Quiz multiplayer sul calcio: più simile a una partita che a un quiz",
    paragraphs: [
      "Quizball è un gioco multiplayer di quiz sul calcio in cui le risposte corrette ti fanno conquistare il possesso, creare occasioni e segnare gol. Gioca partite in diretta 1 contro 1, sfida gli amici, torna per le modalità giornaliere e scala la classifica.",
    ],
  },
  terms: {
    metaTitle: "Termini di servizio – Quizball",
    metaDescription:
      "Leggi i Termini di servizio di Quizball: le regole per giocare al nostro quiz sul calcio e usare la piattaforma.",
    title: "Termini di servizio",
    updated: "Ultimo aggiornamento: 30 gennaio 2026",
    sections: [
      {
        title: "1. Accettazione dei termini",
        body: "Accedendo o usando Quizball (il «Servizio»), accetti di rispettare questi Termini di servizio. Se non sei d’accordo con una qualsiasi parte dei termini, non puoi accedere al Servizio.",
      },
      {
        title: "2. Descrizione del servizio",
        body: "Quizball è un gioco multiplayer di quiz sul calcio in tempo reale. Offriamo una piattaforma in cui gli utenti possono sfidarsi in partite a quiz, ottenere valutazioni e tenere traccia dei propri progressi. Ci riserviamo il diritto di modificare o interrompere il Servizio in qualsiasi momento e senza preavviso.",
      },
      {
        title: "3. Account utente",
        body: "Sei responsabile della riservatezza delle credenziali del tuo account. Accetti di assumerti la responsabilità di tutte le attività svolte tramite il tuo account. Ci riserviamo il diritto di chiudere gli account che violano le nostre linee guida della community o barano nelle sfide competitive.",
      },
      {
        title: "4. Valuta virtuale e oggetti",
        body: "Il Servizio può includere valuta virtuale («Monete») o oggetti. Questi elementi non hanno valore nel mondo reale e non possono essere convertiti in denaro. Non garantiamo la conservazione dei dati degli utenti o degli oggetti virtuali e non ne siamo responsabili.",
      },
      {
        title: "5. Condotte vietate",
        body: "Accetti di non usare il Servizio per scopi illeciti e di non:",
        bullets: [
          "Molestare, insultare o danneggiare altre persone.",
          "Usare bot, trucchi o software di automazione.",
          "Interferire con il corretto funzionamento del Servizio.",
        ],
      },
      {
        title: "6. Limitazione di responsabilità",
        body: "In nessun caso Quizball, i suoi dirigenti, dipendenti, partner, agenti, fornitori o società affiliate saranno responsabili di danni indiretti, accidentali, speciali, consequenziali o punitivi, inclusi, a titolo esemplificativo, la perdita di profitti, dati, uso, avviamento o altri beni immateriali.",
      },
      {
        title: "7. Modifiche ai termini",
        body: "Ci riserviamo il diritto, a nostra esclusiva discrezione, di modificare o sostituire questi Termini in qualsiasi momento. In caso di modifiche sostanziali, cercheremo di avvisarti almeno 30 giorni prima della loro entrata in vigore.",
      },
      {
        title: "8. Contattaci",
        body: "Per qualsiasi domanda su questi Termini, contattaci all’indirizzo nika@quizball.io.",
      },
    ],
  },
  privacy: {
    metaTitle: "Informativa sulla privacy – Quizball",
    metaDescription:
      "Leggi l’Informativa sulla privacy di Quizball: come raccogliamo, usiamo e proteggiamo i dati quando giochi al nostro quiz sul calcio.",
    title: "Informativa sulla privacy",
    updated: "Ultimo aggiornamento: 24 dicembre 2026",
    sections: [
      {
        title: "1. Introduzione",
        body: "Quizball («noi», «ci» o «nostro») gestisce il sito web quizball.io e l’applicazione mobile (il «Servizio»). Questa pagina ti informa sulle nostre politiche relative alla raccolta, all’uso e alla divulgazione dei dati personali quando usi il Servizio, nonché sulle opzioni a tua disposizione in relazione a tali dati.",
      },
      {
        title: "2. Raccolta e uso delle informazioni",
        body: "Raccogliamo diversi tipi di informazioni per vari scopi, così da fornirti e migliorare il Servizio:",
        bullets: [
          "Dati personali: durante l’utilizzo del Servizio, potremmo chiederti di fornire alcune informazioni che ti identificano (ad esempio, indirizzo email e nickname).",
          "Dati di utilizzo: potremmo inoltre raccogliere informazioni su come accedi al Servizio e lo utilizzi (ad esempio, statistiche di gioco e informazioni sul dispositivo).",
          "Dati dell'app: Nella nostra app mobile raccogliamo anche le schermate che apri, i pulsanti che tocchi, i rapporti sugli arresti anomali e il modello e le prestazioni del tuo telefono. Li usiamo per risolvere i problemi e migliorare l'app.",
        ],
      },
      {
        title: "3. Utilizzo dei dati",
        body: "Quizball utilizza i dati raccolti per diversi scopi:",
        bullets: [
          "Per fornire e mantenere il Servizio",
          "Per informarti sulle modifiche al Servizio",
          "Per consentirti di partecipare alle funzionalità interattive",
          "Per offrirti assistenza e supporto",
          "Per monitorare l’utilizzo del Servizio",
        ],
      },
      {
        title: "4. Sicurezza dei dati",
        body: "La sicurezza dei tuoi dati è importante per noi, ma ricorda che nessun metodo di trasmissione su Internet o di archiviazione elettronica è sicuro al 100%. Ci impegniamo a proteggere i tuoi dati personali con mezzi commercialmente adeguati, ma non possiamo garantirne la sicurezza assoluta.",
      },
      {
        title: "5. Servizi di terze parti",
        body: "Potremmo avvalerci di aziende e persone di terze parti per agevolare il Servizio («Fornitori di servizi»), fornirlo per nostro conto o aiutarci ad analizzarne l’utilizzo. Queste terze parti possono accedere ai tuoi dati personali solo per svolgere tali attività per nostro conto e sono tenute a non divulgarli né utilizzarli per altri scopi.",
      },
      {
        title: "6. Conservazione ed eliminazione dei dati",
        body: "Puoi chiedere l’eliminazione del tuo account Quizball e dei relativi dati personali accedendo al tuo account, aprendo Impostazioni, andando su Account e sicurezza e selezionando Elimina account. L’account viene disattivato subito e ne viene programmata l’eliminazione. Per ricevere assistenza con la richiesta, puoi anche contattarci all’indirizzo nika@quizball.io.",
      },
    ],
  },
  landing: {
    metaTitle: "Quizball – Quiz di calcio multigiocatore",
    metaDescription:
      "Gioca sfide di quiz di calcio in diretta con i tuoi amici. Rispondi alle domande, conquista il possesso, segna gol e scala la classifica.",
    languageSwitch: "ქართული",
    aboutLink: "Chi siamo",
    termsLink: "Termini",
    privacyLink: "Privacy",
  },
};

const fr: LocaleCopy = {
  about: {
    metaTitle: "À propos de QuizBall – Quiz de football multijoueur",
    metaDescription:
      "Découvre QuizBall, un quiz de football multijoueur où les supporters répondent à des questions, prennent le contrôle du ballon, marquent des buts et affrontent leurs amis.",
    title: "À propos de QuizBall",
    subtitle: "Quiz de football multijoueur — plus proche d’un match que d’un quiz",
    paragraphs: [
      "QuizBall est un quiz de football multijoueur où les bonnes réponses te font gagner la possession, créent des occasions et te font marquer des buts. Joue des matchs en direct en 1 contre 1, défie tes amis, reviens pour découvrir les formats du jour et grimpe au classement.",
    ],
  },
  terms: {
    metaTitle: "Conditions d’utilisation – QuizBall",
    metaDescription:
      "Lis les conditions d’utilisation de QuizBall – les règles pour jouer à notre quiz de football et utiliser la plateforme.",
    title: "Conditions d’utilisation",
    updated: "Dernière mise à jour : 30 janvier 2026",
    sections: [
      {
        title: "1. Acceptation des conditions",
        body: 'En accédant à QuizBall ou en l’utilisant (« le Service »), tu acceptes les présentes conditions d’utilisation. Si tu n’acceptes pas une partie de ces conditions, tu ne peux pas accéder au Service.',
      },
      {
        title: "2. Description du Service",
        body: "QuizBall est un quiz de football multijoueur en temps réel. Nous proposons une plateforme où les utilisateurs peuvent s’affronter dans des manches de quiz, améliorer leur classement et suivre leur progression. Nous nous réservons le droit de modifier ou d’interrompre le Service à tout moment, sans préavis.",
      },
      {
        title: "3. Comptes utilisateur",
        body: "Tu es responsable de la confidentialité des identifiants de ton compte. Tu acceptes d’assumer la responsabilité de toutes les activités effectuées depuis ton compte. Nous nous réservons le droit de fermer les comptes qui enfreignent nos règles de communauté ou trichent en compétition.",
      },
      {
        title: "4. Monnaie et objets virtuels",
        body: 'Le Service peut inclure des pièces ou des objets virtuels. Ces éléments n’ont aucune valeur réelle et ne peuvent pas être échangés contre des espèces. Nous ne garantissons pas la conservation des données des utilisateurs ou des objets virtuels et n’en sommes pas responsables.',
      },
      {
        title: "5. Comportements interdits",
        body: "Tu acceptes de ne pas utiliser le Service à des fins illégales ni pour :",
        bullets: [
          "Harceler, maltraiter ou blesser une autre personne.",
          "Utiliser des bots, des triches ou un logiciel d’automatisation.",
          "Perturber le bon fonctionnement du Service.",
        ],
      },
      {
        title: "6. Limitation de responsabilité",
        body: "QuizBall, ses dirigeants, employés, partenaires, agents, fournisseurs ou sociétés affiliées ne pourront en aucun cas être tenus responsables de dommages indirects, accidentels, spéciaux, consécutifs ou punitifs, notamment la perte de bénéfices, de données, d’usage, de réputation ou d’autres pertes immatérielles.",
      },
      {
        title: "7. Modifications des conditions",
        body: "Nous nous réservons le droit, à notre seule discrétion, de modifier ou de remplacer les présentes conditions à tout moment. En cas de modification importante, nous essaierons de te prévenir au moins 30 jours avant l’entrée en vigueur des nouvelles conditions.",
      },
      {
        title: "8. Contact",
        body: "Si tu as des questions sur ces conditions, écris-nous à nika@quizball.io.",
      },
    ],
  },
  privacy: {
    metaTitle: "Politique de confidentialité – QuizBall",
    metaDescription:
      "Lis la politique de confidentialité de QuizBall – comment nous recueillons, utilisons et protégeons les données lorsque tu joues à notre quiz de football.",
    title: "Politique de confidentialité",
    updated: "Dernière mise à jour : 24 décembre 2026",
    sections: [
      {
        title: "1. Introduction",
        body: 'QuizBall (« nous », « notre » ou « nos ») exploite le site quizball.io et l’application mobile (« le Service »). Cette page t’informe de nos règles concernant la collecte, l’utilisation et la divulgation de données personnelles lorsque tu utilises notre Service, ainsi que des choix qui s’offrent à toi concernant ces données.',
      },
      {
        title: "2. Collecte et utilisation des informations",
        body: "Nous recueillons différents types d’informations à diverses fins, afin de fournir et d’améliorer notre Service :",
        bullets: [
          "Données personnelles : Lorsque tu utilises notre Service, nous pouvons te demander certaines informations permettant de t’identifier (par exemple, ton adresse e-mail ou ton pseudonyme).",
          "Données d’utilisation : Nous pouvons aussi recueillir des informations sur la façon dont le Service est consulté et utilisé (par exemple, les statistiques de jeu et les informations sur l’appareil).",
          "Données de l’application : dans notre application mobile, nous collectons aussi les écrans que tu ouvres, les boutons sur lesquels tu appuies, les rapports de plantage, ainsi que le modèle et les performances de ton téléphone. Nous nous en servons pour corriger les problèmes et améliorer l’application.",
        ],
      },
      {
        title: "3. Utilisation des données",
        body: "QuizBall utilise les données recueillies à diverses fins :",
        bullets: [
          "Fournir et maintenir le Service",
          "T’informer des changements apportés à notre Service",
          "Te permettre de participer aux fonctionnalités interactives",
          "Assurer le service client et l’assistance",
          "Surveiller l’utilisation du Service",
        ],
      },
      {
        title: "4. Sécurité des données",
        body: "La sécurité de tes données est importante pour nous, mais rappelle-toi qu’aucun moyen de transmission sur Internet ni de stockage électronique n’est sûr à 100 %. Bien que nous nous efforcions de protéger tes données personnelles par des moyens commercialement acceptables, nous ne pouvons pas garantir leur sécurité absolue.",
      },
      {
        title: "5. Services tiers",
        body: 'Nous pouvons faire appel à des entreprises et à des personnes tierces pour faciliter notre Service (« prestataires de services »), le fournir en notre nom ou nous aider à analyser son utilisation. Ces tiers n’accèdent à tes données personnelles que pour effectuer ces tâches en notre nom et s’engagent à ne pas les divulguer ni les utiliser à d’autres fins.',
      },
      {
        title: "6. Conservation et suppression des données",
        body: "Tu peux demander la suppression de ton compte QuizBall et des données personnelles associées en te connectant, en ouvrant les paramètres, en allant dans Compte et sécurité et en sélectionnant Supprimer le compte. Ton compte est désactivé immédiatement et sa suppression est programmée. Tu peux aussi écrire à nika@quizball.io pour obtenir de l’aide concernant les demandes de suppression.",
      },
    ],
  },
  landing: {
    metaTitle: "QuizBall – Quiz de football multijoueur",
    metaDescription:
      "Affronte tes amis en direct dans des quiz de football. Réponds aux questions, prends le contrôle du ballon, marque des buts et grimpe au classement.",
    languageSwitch: "Géorgien",
    aboutLink: "À propos",
    termsLink: "Conditions",
    privacyLink: "Confidentialité",
  },
};

const el: LocaleCopy = {
  about: {
    metaTitle: "Σχετικά με το QuizBall – Παιχνίδι ποδοσφαιρικών γνώσεων για πολλούς παίκτες",
    metaDescription:
      "Μάθε για το QuizBall, ένα παιχνίδι ποδοσφαιρικών γνώσεων για πολλούς παίκτες, όπου οι φίλαθλοι απαντούν σε ερωτήσεις, ελέγχουν την κατοχή της μπάλας, πετυχαίνουν γκολ και παίζουν με φίλους.",
    title: "Σχετικά με το QuizBall",
    subtitle: "Ποδοσφαιρικό κουίζ για πολλούς παίκτες — πιο κοντά σε αγώνα παρά σε κουίζ",
    paragraphs: [
      "Το QuizBall είναι ένα παιχνίδι ποδοσφαιρικών γνώσεων για πολλούς παίκτες, όπου οι σωστές απαντήσεις εξασφαλίζουν την κατοχή της μπάλας, δημιουργούν ευκαιρίες και οδηγούν σε γκολ. Παίξε ζωντανούς αγώνες 1v1, προκάλεσε φίλους, επέστρεψε για καθημερινά παιχνίδια και ανέβα στην κατάταξη.",
    ],
  },
  terms: {
    metaTitle: "Όροι χρήσης – QuizBall",
    metaDescription:
      "Διάβασε τους όρους χρήσης του QuizBall — τους κανόνες για το ποδοσφαιρικό παιχνίδι γνώσεων και τη χρήση της πλατφόρμας.",
    title: "Όροι χρήσης",
    updated: "Τελευταία ενημέρωση: 30 Ιανουαρίου 2026",
    sections: [
      {
        title: "1. Αποδοχή των όρων",
        body: 'Με την πρόσβαση στο QuizBall ή τη χρήση του («η Υπηρεσία»), συμφωνείς να δεσμεύεσαι από αυτούς τους όρους χρήσης. Αν διαφωνείς με οποιοδήποτε μέρος των όρων, δεν μπορείς να έχεις πρόσβαση στην Υπηρεσία.',
      },
      {
        title: "2. Περιγραφή της Υπηρεσίας",
        body: "Το QuizBall είναι ένα παιχνίδι ποδοσφαιρικών γνώσεων για πολλούς παίκτες σε πραγματικό χρόνο. Παρέχουμε μια πλατφόρμα όπου οι χρήστες μπορούν να διαγωνίζονται σε αγώνες κουίζ, να κερδίζουν βαθμολογία και να παρακολουθούν την πρόοδό τους. Διατηρούμε το δικαίωμα να τροποποιήσουμε ή να διακόψουμε την Υπηρεσία οποιαδήποτε στιγμή χωρίς προειδοποίηση.",
      },
      {
        title: "3. Λογαριασμοί χρηστών",
        body: "Είσαι υπεύθυνος να διατηρείς τα στοιχεία σύνδεσης του λογαριασμού σου εμπιστευτικά. Συμφωνείς να αναλάβεις την ευθύνη για όλες τις δραστηριότητες που πραγματοποιούνται μέσω του λογαριασμού σου. Διατηρούμε το δικαίωμα να τερματίσουμε λογαριασμούς που παραβιάζουν τις οδηγίες της κοινότητάς μας ή χρησιμοποιούν αθέμιτα μέσα σε ανταγωνιστικά παιχνίδια.",
      },
      {
        title: "4. Εικονικά νομίσματα και αντικείμενα",
        body: 'Η Υπηρεσία μπορεί να περιλαμβάνει εικονικά νομίσματα («νομίσματα») ή αντικείμενα. Αυτά τα αντικείμενα δεν έχουν πραγματική αξία και δεν μπορούν να ανταλλαχθούν με μετρητά. Δεν εγγυόμαστε τη διατήρηση των δεδομένων χρηστών ή των εικονικών αντικειμένων και δεν φέρουμε ευθύνη γι’ αυτήν.',
      },
      {
        title: "5. Απαγορευμένη συμπεριφορά",
        body: "Συμφωνείς να μη χρησιμοποιείς την Υπηρεσία για παράνομους σκοπούς ή για να:",
        bullets: [
          "Παρενοχλήσεις, κακομεταχειριστείς ή βλάψεις κάποιο άλλο άτομο.",
          "Χρησιμοποιείς bot, cheat ή λογισμικό αυτοματοποίησης.",
          "Παρεμβαίνεις στην ορθή λειτουργία της Υπηρεσίας.",
        ],
      },
      {
        title: "6. Περιορισμός ευθύνης",
        body: "Σε καμία περίπτωση το QuizBall, τα διοικητικά στελέχη, οι εργαζόμενοι, οι συνεργάτες, οι εκπρόσωποι, οι προμηθευτές ή οι συνδεδεμένες εταιρείες του δεν ευθύνονται για έμμεσες, παρεπόμενες, ειδικές, επακόλουθες ή τιμωρητικές ζημίες, όπως ενδεικτικά απώλεια κερδών, δεδομένων, χρήσης, υπεραξίας ή άλλες άυλες απώλειες.",
      },
      {
        title: "7. Αλλαγές στους όρους",
        body: "Διατηρούμε το δικαίωμα, κατά την αποκλειστική κρίση μας, να τροποποιούμε ή να αντικαθιστούμε αυτούς τους όρους οποιαδήποτε στιγμή. Αν μια αλλαγή είναι ουσιώδης, θα προσπαθήσουμε να σε ενημερώσουμε τουλάχιστον 30 ημέρες πριν τεθούν σε ισχύ οι νέοι όροι.",
      },
      {
        title: "8. Επικοινωνία",
        body: "Αν έχεις ερωτήσεις σχετικά με αυτούς τους όρους, επικοινώνησε μαζί μας στο nika@quizball.io.",
      },
    ],
  },
  privacy: {
    metaTitle: "Πολιτική απορρήτου – QuizBall",
    metaDescription:
      "Διάβασε την πολιτική απορρήτου του QuizBall — πώς συλλέγουμε, χρησιμοποιούμε και προστατεύουμε δεδομένα όταν παίζεις το ποδοσφαιρικό παιχνίδι γνώσεων.",
    title: "Πολιτική απορρήτου",
    updated: "Τελευταία ενημέρωση: 24 Δεκεμβρίου 2026",
    sections: [
      {
        title: "1. Εισαγωγή",
        body: 'Το QuizBall («εμείς» ή «μας») διαχειρίζεται τον ιστότοπο quizball.io και την εφαρμογή για κινητά («η Υπηρεσία»). Αυτή η σελίδα σε ενημερώνει για τις πολιτικές μας σχετικά με τη συλλογή, τη χρήση και την κοινοποίηση προσωπικών δεδομένων όταν χρησιμοποιείς την Υπηρεσία μας, καθώς και για τις επιλογές που έχεις σχετικά με αυτά τα δεδομένα.',
      },
      {
        title: "2. Συλλογή και χρήση πληροφοριών",
        body: "Συλλέγουμε διάφορους τύπους πληροφοριών για διαφορετικούς σκοπούς, ώστε να παρέχουμε και να βελτιώνουμε την Υπηρεσία μας για εσένα:",
        bullets: [
          "Προσωπικά δεδομένα: Κατά τη χρήση της Υπηρεσίας μας, μπορεί να σου ζητήσουμε ορισμένα στοιχεία που μπορούν να σε ταυτοποιήσουν (π.χ. διεύθυνση email, ψευδώνυμο).",
          "Δεδομένα χρήσης: Μπορεί επίσης να συλλέγουμε πληροφορίες για τον τρόπο πρόσβασης και χρήσης της Υπηρεσίας (π.χ. στατιστικά παιχνιδιού, πληροφορίες συσκευής).",
          "Δεδομένα εφαρμογής: Στην εφαρμογή μας για κινητά συλλέγουμε επίσης τις οθόνες που ανοίγεις, τα κουμπιά που πατάς, αναφορές σφαλμάτων, καθώς και το μοντέλο και την απόδοση του κινητού σου. Τα χρησιμοποιούμε για να διορθώνουμε προβλήματα και να βελτιώνουμε την εφαρμογή.",
        ],
      },
      {
        title: "3. Χρήση δεδομένων",
        body: "Το QuizBall χρησιμοποιεί τα δεδομένα που συλλέγονται για διάφορους σκοπούς:",
        bullets: [
          "Για την παροχή και τη συντήρηση της Υπηρεσίας",
          "Για να σε ενημερώνει για αλλαγές στην Υπηρεσία μας",
          "Για να σου επιτρέπει να συμμετέχεις σε διαδραστικές λειτουργίες",
          "Για την παροχή εξυπηρέτησης και υποστήριξης πελατών",
          "Για την παρακολούθηση της χρήσης της Υπηρεσίας",
        ],
      },
      {
        title: "4. Ασφάλεια δεδομένων",
        body: "Η ασφάλεια των δεδομένων σου είναι σημαντική για εμάς, αλλά να θυμάσαι ότι καμία μέθοδος μετάδοσης μέσω του Διαδικτύου ή ηλεκτρονικής αποθήκευσης δεν είναι 100% ασφαλής. Παρότι προσπαθούμε να προστατεύουμε τα προσωπικά δεδομένα σου με εμπορικά αποδεκτά μέσα, δεν μπορούμε να εγγυηθούμε την απόλυτη ασφάλειά τους.",
      },
      {
        title: "5. Υπηρεσίες τρίτων",
        body: 'Μπορεί να συνεργαζόμαστε με εταιρείες και άτομα («Πάροχοι Υπηρεσιών») για τη διευκόλυνση της Υπηρεσίας μας, την παροχή της εκ μέρους μας ή την ανάλυση του τρόπου χρήσης της. Αυτοί οι τρίτοι έχουν πρόσβαση στα προσωπικά δεδομένα σου μόνο για να εκτελούν αυτές τις εργασίες εκ μέρους μας και υποχρεούνται να μην τα κοινοποιούν ή να τα χρησιμοποιούν για άλλον σκοπό.',
      },
      {
        title: "6. Διατήρηση και διαγραφή δεδομένων",
        body: "Μπορείς να ζητήσεις τη διαγραφή του λογαριασμού σου στο QuizBall και των σχετικών προσωπικών δεδομένων συνδέοντας τον λογαριασμό σου, ανοίγοντας τις Ρυθμίσεις, μεταβαίνοντας στην ενότητα Λογαριασμός και ασφάλεια και επιλέγοντας Διαγραφή λογαριασμού. Ο λογαριασμός σου απενεργοποιείται αμέσως και προγραμματίζεται για διαγραφή. Μπορείς επίσης να επικοινωνήσεις μαζί μας στο nika@quizball.io για βοήθεια με αιτήματα διαγραφής.",
      },
    ],
  },
  landing: {
    metaTitle: "QuizBall – Παιχνίδι ποδοσφαιρικών γνώσεων για πολλούς παίκτες",
    metaDescription:
      "Παίξε ζωντανούς αγώνες ποδοσφαιρικών γνώσεων με φίλους. Απάντησε σε ερωτήσεις, έλεγξε την κατοχή της μπάλας, πέτυχε γκολ και ανέβα στην κατάταξη.",
    languageSwitch: "Ελληνικά",
    aboutLink: "Σχετικά με εμάς",
    termsLink: "Όροι χρήσης",
    privacyLink: "Απόρρητο",
  },
};

const copy: Record<Locale, LocaleCopy> = { en, ka, es, tr, ru, pt, de, id, ar, it, fr, el };

export function getCopy(locale: Locale): LocaleCopy {
  return copy[locale];
}
