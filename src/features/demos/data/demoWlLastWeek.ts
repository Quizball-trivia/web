// GENERATED: game 1 of last week's REAL Weekend League qualifier
// (prod tournament week 2026-08-08), one question per round type, with Italian translations.
// Payload/evaluation retain the original wl_questions structure — the same wire shapes
// the live socket dispatches, so the sim renders them exactly like the event.
import type { SimQuestion } from "@/features/weekend-league/live/useWlSimulated";

export const WL_LAST_WEEK_QUESTIONS: SimQuestion[] = [
  {
    "kind": "true_false",
    "question": {
      "prompt": {
        "en": "Germany and Brazil have played against each other in two Men's FIFA World Cup Finals.",
        "ka": "გერმანიასა და ბრაზილიას ერთმანეთის წინააღმდეგ მამაკაცთა ფიფას მსოფლიო ჩემპიონატის ორ ფინალში აქვთ ნათამაშები.",
        "it": "Germania e Brasile si sono affrontate in due finali dei Mondiali maschili FIFA.",
        "id": "Jerman dan Brasil pernah bertemu di final Piala Dunia FIFA putra sebanyak dua kali.",
        "ar": "واجهت ألمانيا والبرازيل بعضهما في نهائيين من نهائيات كأس العالم FIFA للرجال."
      }
    },
    "evaluation": {
      "correct_id": "false"
    },
    "points": 100
  },
  {
    "kind": "put_in_order",
    "question": {
      "items": [
        {
          "id": "03161d91-adba-454e-816a-f98414ee798b",
          "emoji": null,
          "label": {
            "en": "Netherlands",
            "ka": "ნიდერლანდები",
            "it": "Paesi Bassi",
            "id": "Belanda",
            "ar": "هولندا"
          }
        },
        {
          "id": "47264eb4-ae83-415d-ad9f-5511e5ec352e",
          "emoji": null,
          "label": {
            "en": "Zaire",
            "ka": "ზაირი",
            "it": "Zaire",
            "id": "Zaire",
            "ar": "زائير"
          }
        },
        {
          "id": "6c537e35-86ab-4d13-9b7a-5b208619c4fb",
          "emoji": null,
          "label": {
            "en": "Italy",
            "ka": "იტალია",
            "it": "Italia",
            "id": "Italia",
            "ar": "إيطاليا"
          }
        },
        {
          "id": "a04a39da-cfb6-4233-a282-061847ae4d67",
          "emoji": null,
          "label": {
            "en": "Yugoslavia",
            "ka": "იუგოსლავია",
            "it": "Jugoslavia",
            "id": "Yugoslavia",
            "ar": "يوغوسلافيا"
          }
        }
      ],
      "prompt": {
        "en": "Order these teams by Total Goals Scored in the World Cup 1974 (High to Low)",
        "ka": "დაალაგეთ ეს გუნდები 1974 წლის მსოფლიო ჩემპიონატზე გატანილი გოლების საერთო რაოდენობის მიხედვით (მაღლიდან დაბლისკენ)",
        "it": "Ordina le nazionali per gol segnati ai Mondiali del 1974, da quella che ne ha segnati di più a quella che ne ha segnati di meno.",
        "id": "Urutkan tim-tim ini berdasarkan jumlah gol yang dicetak di Piala Dunia 1974 (Terbanyak ke Tersedikit)",
        "ar": "رتب هذه المنتخبات حسب إجمالي الأهداف المسجلة في كأس العالم 1974 (من الأعلى إلى الأقل)"
      },
      "direction": "desc",
      "instruction": null
    },
    "evaluation": {
      "order": [
        "47264eb4-ae83-415d-ad9f-5511e5ec352e",
        "6c537e35-86ab-4d13-9b7a-5b208619c4fb",
        "a04a39da-cfb6-4233-a282-061847ae4d67",
        "03161d91-adba-454e-816a-f98414ee798b"
      ]
    },
    "points": 100
  },
  {
    "kind": "mcq",
    "question": {
      "image": {
        "url": "https://lfbwhxvwubzeqkztghok.supabase.co/storage/v1/object/public/imgs/wl-photo-quiz/q21.webp",
        "width": 1094,
        "height": 547,
        "provider": "wl-editor-photo",
        "storage_status": "stored"
      },
      "prompt": {
        "en": "Who was the Liverpool goalkeeper beaten by this strike in the 2018 Champions League final?",
        "ka": "ვინ იყო ლივერპულის მეკარე, რომელიც 2018 წლის ჩემპიონთა ლიგის ფინალში ამ დარტყმამ დაამარცხა?",
        "it": "Quale portiere del Liverpool fu battuto da questo tiro nella finale di Champions League del 2018?",
        "id": "Siapa penjaga gawang Liverpool yang kebobolan gol lewat tendangan ini di final Liga Champions 2018?",
        "ar": "من كان حارس مرمى ليفربول الذي تلقت شباكه هذه التسديدة في نهائي دوري أبطال أوروبا 2018؟"
      },
      "options": [
        {
          "id": "fa0b5793-323a-478e-8ee1-379918e97ddf",
          "text": {
            "en": "Simon Mignolet",
            "ka": "სიმონ მინიოლე",
            "it": "Simon Mignolet",
            "id": "Simon Mignolet",
            "ar": "سيمون مينيوليه"
          }
        },
        {
          "id": "29ebe259-07cc-42e7-ad9d-b6c5767cb590",
          "text": {
            "en": "Alisson Becker",
            "ka": "ალისონ ბეკერი",
            "it": "Alisson Becker",
            "id": "Alisson Becker",
            "ar": "أليسون بيكر"
          }
        },
        {
          "id": "7dc08c0c-058a-4b0a-a7de-7e36de4bd33d",
          "text": {
            "en": "Loris Karius",
            "ka": "ლორის კარიუსი",
            "it": "Loris Karius",
            "id": "Loris Karius",
            "ar": "لوريس كاريوس"
          }
        },
        {
          "id": "44d1adcb-b2f0-46d2-a556-45c933b84551",
          "text": {
            "en": "Pepe Reina",
            "ka": "პეპე რეინა",
            "it": "Pepe Reina",
            "id": "Pepe Reina",
            "ar": "بيبي رينا"
          }
        }
      ]
    },
    "evaluation": {
      "correct_id": "7dc08c0c-058a-4b0a-a7de-7e36de4bd33d"
    },
    "points": 100
  },
  {
    "kind": "career_path",
    "question": {
      "clubs": [
        {
          "en": "Metz",
          "ka": "მეცი",
          "it": "Metz",
          "id": "Metz",
          "ar": "ميتز"
        },
        {
          "en": "Red Bull Salzburg",
          "ka": "რედ ბულ ზალცბურგი",
          "it": "Red Bull Salzburg",
          "id": "Red Bull Salzburg",
          "ar": "ريد بول سالزبورغ"
        },
        {
          "en": "Southampton",
          "ka": "საუთჰემპტონი",
          "it": "Southampton",
          "id": "Southampton",
          "ar": "ساوثهامبتون"
        },
        {
          "en": "Liverpool",
          "ka": "ლივერპული",
          "it": "Liverpool",
          "id": "Liverpool",
          "ar": "ليفربول"
        },
        {
          "en": "Bayern Munich",
          "ka": "მიუნხენის ბაიერნი",
          "it": "Bayern Monaco",
          "id": "Bayern Munich",
          "ar": "بايرن ميونخ"
        },
        {
          "en": "Al Nassr",
          "ka": "ალ ნასრი",
          "it": "Al Nassr",
          "id": "Al Nassr",
          "ar": "النصر"
        }
      ]
    },
    "evaluation": {
      "display_answer": {
        "en": "Sadio Mané",
        "ka": "სადიო მანე",
        "it": "Sadio Mané",
        "id": "Sadio Mané",
        "ar": "ساديو ماني"
      },
      "accepted_answers": [
        "Sadio Mané",
        "Mane",
        "სადიო მანე",
        "Sadio",
        "მანე",
        "სადიო"
      ]
    },
    "points": 100
  },
  {
    "kind": "who_am_i",
    "question": {
      "clues": [
        {
          "type": "text",
          "content": {
            "en": "I started my career at Racing Club in Argentina before moving to Italian side Genoa in Serie B in 2004.",
            "ka": "კარიერა არგენტინულ „რასინგ კლუბში“ დავიწყე, სანამ 2004 წელს იტალიურ „ჯენოაში“, სერია B-ში გადავიდოდი.",
            "it": "Ho iniziato la mia carriera al Racing Club in Argentina, prima di passare al Genoa in Serie B nel 2004.",
            "id": "Saya memulai karier di Racing Club, Argentina, sebelum pindah ke klub Italia Genoa di Serie B pada 2004.",
            "ar": "بدأت مسيرتي في راسينغ كلوب بالأرجنتين، ثم انتقلت إلى جنوى الإيطالي في دوري الدرجة الثانية عام 2004."
          }
        },
        {
          "type": "text",
          "content": {
            "en": "I scored 24 La Liga goals for Real Zaragoza in the 2006-07 season, outscoring both Ronaldinho and Ruud van Nistelrooy in open play.",
            "ka": "2006-07 წლების სეზონში „რეალ სარაგოსას“ შემადგენლობაში ლა ლიგაში 24 გოლი გავიტანე და თამაშიდან გატანილი გოლებით რონალდინიოსაც და რუდ ვან ნისტელროისაც ვაჯობე.",
            "it": "Ho segnato 24 gol nella Liga con il Real Zaragoza nella stagione 2006-07, più di Ronaldinho e Ruud van Nistelrooy su azione.",
            "id": "Saya mencetak 24 gol La Liga untuk Real Zaragoza pada musim 2006-07, lebih banyak daripada Ronaldinho dan Ruud van Nistelrooy dalam permainan terbuka.",
            "ar": "سجلت 24 هدفًا في الدوري الإسباني لريال سرقسطة خلال موسم 2006-07، متفوقًا في اللعب المفتوح على كل من رونالدينيو ورود فان نيستلروي."
          }
        },
        {
          "type": "text",
          "content": {
            "en": "I am the older brother of a former FC Barcelona center-back.",
            "ka": "მე „ბარსელონას“ ყოფილი ცენტრალური მცველის უფროსი ძმა ვარ.",
            "it": "Sono il fratello maggiore di un ex difensore centrale del Barcellona.",
            "id": "Saya adalah kakak laki-laki mantan bek tengah FC Barcelona.",
            "ar": "أنا الشقيق الأكبر لمدافع سابق لعب في قلب دفاع برشلونة."
          }
        },
        {
          "type": "text",
          "content": {
            "en": "I scored both goals in the 2010 UEFA Champions League Final against Bayern Munich to secure Inter Milan's treble.",
            "ka": "2010 წლის უეფას ჩემპიონთა ლიგის ფინალში მიუნხენის „ბაიერნის“ წინააღმდეგ ორივე გოლი გავიტანე და „ინტერს“ ტრებლი მოვაპოვებინე.",
            "it": "Ho segnato entrambi i gol nella finale di Champions League del 2010 contro il Bayern Monaco, regalando all’Inter il triplete.",
            "id": "Saya mencetak kedua gol di final Liga Champions UEFA 2010 melawan Bayern Munich untuk memastikan Inter Milan meraih treble.",
            "ar": "سجلت هدفي المباراة في نهائي دوري أبطال أوروبا 2010 أمام بايرن ميونخ، لأضمن الثلاثية لإنتر ميلان."
          }
        },
        {
          "type": "text",
          "content": {
            "en": "I am an Argentine striker nicknamed \"El Príncipe\" (The Prince) due to my physical resemblance to Enzo Francescoli.",
            "ka": "მე არგენტინელი თავდამსხმელი ვარ, მეტსახელად „El Príncipe“ (პრინცი), რადგან გარეგნულად ენცო ფრანჩესკოლის ვგავარ.",
            "it": "Sono un attaccante argentino soprannominato «El Príncipe» (Il Principe) per la mia somiglianza fisica con Enzo Francescoli.",
            "id": "Saya penyerang Argentina berjuluk \"El Príncipe\" (Sang Pangeran) karena kemiripan fisik saya dengan Enzo Francescoli.",
            "ar": "أنا مهاجم أرجنتيني لُقبت بـ\"الأمير\" بسبب شبهي الجسدي بإنزو فرانشيسكولي."
          }
        }
      ]
    },
    "evaluation": {
      "display_answer": {
        "en": "Diego Milito",
        "ka": "დიეგო მილიტო",
        "it": "Diego Milito",
        "id": "Diego Milito",
        "ar": "دييغو ميليتو"
      },
      "accepted_answers": [
        "Diego Milito",
        "დიეგო მილიტო",
        "Milito",
        "Diego",
        "მილიტო",
        "დიეგო"
      ]
    },
    "points": 100
  }
];
