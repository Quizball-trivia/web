// GENERATED from the published question pool (staging export) — real questions
// of each native type, pre-resolved per locale (en/ka by the original export,
// es/tr by scripts/gen-demo-pool-locales.py matching the same questions on
// staging). Italian mirrors the same English fixtures, retaining answer IDs and aliases.
import type {
  CareerPathSession,
  CluesSession,
  CountdownSession,
  HighLowSession,
  ImposterSession,
  PutInOrderSession,
  TrueFalseSession,
} from "@/lib/domain/dailyChallenge";
import type { Locale } from "@/lib/i18n/messages";

const SESSIONS = {
  "en": {
    "trueFalse": {
      "challengeType": "trueFalse",
      "title": "True or False",
      "description": "Call each football statement true or false",
      "questionCount": 10,
      "secondsPerQuestion": 15,
      "questions": [
        {
          "id": "pool-tf-1",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "The Italy men's national team did not qualify for the 2022 FIFA World Cup in Qatar.",
          "trueLabel": "True",
          "falseLabel": "False",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-2",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "Gareth Bale scored a bicycle kick in the 2018 UEFA Champions League Final against Liverpool.",
          "trueLabel": "True",
          "falseLabel": "False",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-3",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "The first ever Men's FIFA World Cup in 1930 featured exactly 32 participating teams.",
          "trueLabel": "True",
          "falseLabel": "False",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-4",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "Portugal won the UEFA Euro 2016 Final despite Cristiano Ronaldo being substituted off injured in the first half.",
          "trueLabel": "True",
          "falseLabel": "False",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-5",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "Brazil is the only country to have participated in every single Men's FIFA World Cup tournament.",
          "trueLabel": "True",
          "falseLabel": "False",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-6",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "Zlatan Ibrahimović won the UEFA Champions League title during his time playing for FC Barcelona.",
          "trueLabel": "True",
          "falseLabel": "False",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-7",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "Pep Guardiola won the European Cup / UEFA Champions League as both a player and a manager with FC Barcelona.",
          "trueLabel": "True",
          "falseLabel": "False",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-8",
          "category": "World Cup",
          "difficulty": "hard",
          "prompt": "The Uruguay national team has won the Copa América more times than the Brazil national team.",
          "trueLabel": "True",
          "falseLabel": "False",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-9",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "Manchester City won the English Premier League with exactly 100 points during the 2017-2018 season.",
          "trueLabel": "True",
          "falseLabel": "False",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-10",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "Brazilian legend Pelé never played professional club football for a European team.",
          "trueLabel": "True",
          "falseLabel": "False",
          "correctAnswer": true
        }
      ]
    },
    "clues": {
      "challengeType": "clues",
      "title": "Who Am I?",
      "description": "Guess the player from the clues — fewer clues, more points",
      "questionCount": 5,
      "secondsPerClueStep": 12,
      "questions": [
        {
          "id": "pool-cl-1",
          "category": "World Cup",
          "difficulty": "medium",
          "displayAnswer": "Kaka",
          "acceptedAnswers": [
            "Kaka",
            "Ricardo Izecson dos Santos Leite",
            "კაკა",
            "რიკარდო იზეკსონ დოს სანტოს ლეიტე"
          ],
          "clues": [
            {
              "type": "text",
              "content": "I began my career at São Paulo before moving to Europe in 2003."
            },
            {
              "type": "text",
              "content": "I provided the breathtaking long-range assist to Hernán Crespo in the 2005 Champions League final in Istanbul."
            },
            {
              "type": "text",
              "content": "I was awarded the FIFA World Player of the Year and Ballon d'Or in 2007, the last player to win it before the Messi-Ronaldo era."
            },
            {
              "type": "text",
              "content": "I won the 2007 Champions League with AC Milan and later transferred to Real Madrid in 2009."
            },
            {
              "type": "text",
              "content": "I am a Brazilian playmaker who wore shirt number 22 at Milan and shirt number 8 at Real Madrid, famous for my graceful dribbling."
            }
          ]
        },
        {
          "id": "pool-cl-2",
          "category": "World Cup",
          "difficulty": "medium",
          "displayAnswer": "Xavi",
          "acceptedAnswers": [
            "Xavi",
            "Xavi Hernández",
            "Xavi Hernandez",
            "ჩავი",
            "ჩავი ერნანდესი"
          ],
          "clues": [
            {
              "type": "text",
              "content": "I made my senior debut for FC Barcelona under Louis van Gaal in 1998."
            },
            {
              "type": "text",
              "content": "I recorded 20 assists in a single La Liga season in 2008-09 and was named Euro 2008 Player of the Tournament."
            },
            {
              "type": "text",
              "content": "I was the master metronome of the \"tiki-taka\" style for both FC Barcelona and Spain."
            },
            {
              "type": "text",
              "content": "I won the World Cup in 2010 and back-to-back European Championships in 2008 and 2012."
            },
            {
              "type": "text",
              "content": "I am a legendary Spanish midfielder who wore shirt number 6 at Barcelona and later returned to manage the club."
            }
          ]
        },
        {
          "id": "pool-cl-3",
          "category": "World Cup",
          "difficulty": "medium",
          "displayAnswer": "Samuel Eto'o",
          "acceptedAnswers": [
            "Samuel Eto'o",
            "სამუელ ეტო'ო",
            "Eto'o",
            "Samuel",
            "ეტო'ო",
            "სამუელ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "I was signed by Real Madrid as a youth player but spent most of my time on loan before thriving at Mallorca."
            },
            {
              "type": "text",
              "content": "I am the only player in history to win back-to-back European Trebles with two different clubs (Barcelona in 2009 and Inter Milan in 2010)."
            },
            {
              "type": "text",
              "content": "I scored in two separate UEFA Champions League finals (2006 and 2009) for FC Barcelona."
            },
            {
              "type": "text",
              "content": "I won four African Player of the Year awards and the 2000 Olympic Gold Medal."
            },
            {
              "type": "text",
              "content": "I am a legendary Cameroonian striker who led the attack for Barcelona, Inter Milan, and Chelsea."
            }
          ]
        },
        {
          "id": "pool-cl-4",
          "category": "World Cup",
          "difficulty": "medium",
          "displayAnswer": "Franck Ribery",
          "acceptedAnswers": [
            "Franck Ribery",
            "ფრანკ რიბერი",
            "Ribery",
            "Franck",
            "რიბერი",
            "ფრანკ",
            "ფრანკ რიბერ",
            "რიბერ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "I played for Boulogne, Alès, Brest, Metz, and Galatasaray before signing for Marseille in 2005."
            },
            {
              "type": "text",
              "content": "I was named French Player of the Year three times and finished 3rd in the 2013 Ballon d'Or voting."
            },
            {
              "type": "text",
              "content": "I spent 12 seasons at Bayern Munich, winning 9 Bundesliga titles and the 2013 Champions League."
            },
            {
              "type": "text",
              "content": "I formed the legendary \"Robbery\" wing partnership with Arjen Robben."
            },
            {
              "type": "text",
              "content": "I am a French winger known for my facial scar, explosive speed, and wearing number 7 for Bayern Munich."
            }
          ]
        },
        {
          "id": "pool-cl-5",
          "category": "World Cup",
          "difficulty": "medium",
          "displayAnswer": "David Villa",
          "acceptedAnswers": [
            "David Villa",
            "დავიდ ვილია",
            "Villa",
            "David",
            "ვილია",
            "დავიდ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "I began my career at Sporting Gijón and Real Zaragoza before starring for Valencia from 2005 to 2010."
            },
            {
              "type": "text",
              "content": "I won the Golden Boot at Euro 2008 with 4 goals as Spain won the tournament."
            },
            {
              "type": "text",
              "content": "I scored 5 goals at the 2010 FIFA World Cup, playing a crucial role in Spain's victory."
            },
            {
              "type": "text",
              "content": "I transferred to Barcelona in 2010 and scored a curling goal in the 2011 Champions League Final against Manchester United."
            },
            {
              "type": "text",
              "content": "I am Spain's all-time record goalscorer with 59 goals, nicknamed \"El Guaje\" (The Kid)."
            }
          ]
        }
      ]
    },
    "countdown": {
      "challengeType": "countdown",
      "title": "Countdown",
      "description": "Name as many correct answers as you can before time runs out",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-cd-1",
          "category": "World Cup",
          "prompt": "All captains to lift the FIFA World Cup trophy",
          "answerGroups": [
            {
              "id": "641e6dd4-60f6-4a3c-9ba1-702591b9333c",
              "display": "Jose Nasazzi",
              "acceptedAnswers": [
                "Jose Nasazzi",
                "Nasazzi",
                "ხოსე ნასასი"
              ]
            },
            {
              "id": "787f3eb3-8e18-4b6f-8c37-00bab6dc2632",
              "display": "Gianpiero Combi",
              "acceptedAnswers": [
                "Gianpiero Combi",
                "Combi",
                "ჯანპიერო კომბი"
              ]
            },
            {
              "id": "97a8b60c-f2f9-43bc-97b0-565cf7a23296",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            },
            {
              "id": "0f48bae0-e9af-4a52-a577-f29df25ac5db",
              "display": "Obdulio Varela",
              "acceptedAnswers": [
                "Obdulio Varela",
                "Varela",
                "ობდულიო ვარელა"
              ]
            },
            {
              "id": "4390dd50-8720-4453-a757-09937d27a500",
              "display": "Fritz Walter",
              "acceptedAnswers": [
                "Fritz Walter",
                "Walter",
                "ფრიც ვალტერი"
              ]
            },
            {
              "id": "82294a5a-7626-4e60-9922-cb5ebce3a868",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "0ec7e730-261a-4156-bae5-92b24c2405f9",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "69809a40-8648-4d54-bacd-81ea14be10bf",
              "display": "Bobby Moore",
              "acceptedAnswers": [
                "Bobby Moore",
                "Moore",
                "ბობი მური"
              ]
            },
            {
              "id": "4bf64e04-982d-4203-af3e-df1541fd6ec4",
              "display": "Carlos Alberto",
              "acceptedAnswers": [
                "Carlos Alberto",
                "Carlos Alberto Torres",
                "კარლოს ალბერტო"
              ]
            },
            {
              "id": "0b236c65-6209-4976-b315-e2173d40be8a",
              "display": "Franz Beckenbauer",
              "acceptedAnswers": [
                "Franz Beckenbauer",
                "Beckenbauer",
                "Der Kaiser",
                "ფრანც ბეკენბაუერი"
              ]
            },
            {
              "id": "7d445ceb-4765-4ada-9cea-efb2b40b10b3",
              "display": "Daniel Passarella",
              "acceptedAnswers": [
                "Daniel Passarella",
                "Passarella",
                "დანიელ პასარელა"
              ]
            },
            {
              "id": "0328c7b6-ad3e-4a91-ac20-68f5a039b49f",
              "display": "Dino Zoff",
              "acceptedAnswers": [
                "Dino Zoff",
                "Zoff",
                "დინო ძოფი"
              ]
            },
            {
              "id": "d65a8d36-6dfd-4302-bd72-820689cb07e8",
              "display": "Diego Maradona",
              "acceptedAnswers": [
                "Diego Maradona",
                "Maradona",
                "El Diego",
                "დიეგო მარადონა"
              ]
            },
            {
              "id": "30dbdf79-f4f7-4b39-a1c5-5822497cd20b",
              "display": "Lothar Matthaus",
              "acceptedAnswers": [
                "Lothar Matthaus",
                "Matthaus",
                "ლოთარ მათეუსი"
              ]
            },
            {
              "id": "c2fe8b02-5551-4ef1-8b09-802f4d2bdc9b",
              "display": "Dunga",
              "acceptedAnswers": [
                "Dunga",
                "Carlos Caetano Bledorn Verri",
                "დუნგა"
              ]
            },
            {
              "id": "ccc447c4-a8b5-47f3-8dc3-a5ff70dd31dc",
              "display": "Didier Deschamps",
              "acceptedAnswers": [
                "Didier Deschamps",
                "Deschamps",
                "დიდიე დეშამი"
              ]
            },
            {
              "id": "2d4d3be7-cea9-481b-8a58-5296192ed5ce",
              "display": "Cafu",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "40a23e8e-b060-4d17-ad8b-1157c3699b9e",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-2",
          "category": "World Cup",
          "prompt": "All players to win the FIFA World Cup 2 or more times",
          "answerGroups": [
            {
              "id": "a6802d9d-b9af-42c6-aaa1-3e4f369c4dc8",
              "display": "Pele",
              "acceptedAnswers": [
                "Pele",
                "Edson Arantes do Nascimento",
                "პელე"
              ]
            },
            {
              "id": "8d65c7ca-8974-4379-bdf4-05345d9a2aa4",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "9a792ec4-4c8c-4220-99e2-420de24711a7",
              "display": "Cafu",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "c9666d25-5400-4364-baf8-a83c093590dc",
              "display": "Castilho",
              "acceptedAnswers": [
                "Castilho",
                "Carlos Jose Castilho",
                "კასტილიო"
              ]
            },
            {
              "id": "2b86138e-3128-4b09-b4a3-bb7a83ca608a",
              "display": "Didi",
              "acceptedAnswers": [
                "Didi",
                "Waldyr Pereira",
                "დიდი"
              ]
            },
            {
              "id": "c0e147e7-ed58-45ed-8489-acb3e1123320",
              "display": "Djalma Santos",
              "acceptedAnswers": [
                "Djalma Santos",
                "Santos",
                "ჯალმა სანტოსი"
              ]
            },
            {
              "id": "b6cf6fc4-39ac-46ab-a0be-5dc76b798f9d",
              "display": "Garrincha",
              "acceptedAnswers": [
                "Garrincha",
                "Manuel Francisco dos Santos",
                "გარინჩა"
              ]
            },
            {
              "id": "fd09e5c4-ff77-4d3e-ad27-621de3e336d9",
              "display": "Gilmar",
              "acceptedAnswers": [
                "Gilmar",
                "Gylmar dos Santos Neves",
                "ჟილმარი"
              ]
            },
            {
              "id": "eb674d1a-116a-4783-85b4-70b49b562c64",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "95e22f8d-49f7-4ca1-94c0-c8b389eff7e5",
              "display": "Nilton Santos",
              "acceptedAnswers": [
                "Nilton Santos",
                "Santos",
                "ნილტონ სანტოსი"
              ]
            },
            {
              "id": "f4250d72-0ff3-44c3-9c4e-54eada796605",
              "display": "Pepe",
              "acceptedAnswers": [
                "Pepe",
                "Jose Macia",
                "პეპე"
              ]
            },
            {
              "id": "ce92005b-b05e-4b0b-9c22-d517693e8d6d",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "bfa20c3b-49be-4232-9bea-92e532908593",
              "display": "Vava",
              "acceptedAnswers": [
                "Vava",
                "Edvaldo Izidio Neto",
                "ვავა"
              ]
            },
            {
              "id": "492209b5-ae77-4a9c-ab31-3f81454a5a63",
              "display": "Zagallo",
              "acceptedAnswers": [
                "Zagallo",
                "Mario Zagallo",
                "ზაგალო"
              ]
            },
            {
              "id": "e6891cd2-29d1-474f-88e6-082dd27aacbe",
              "display": "Zito",
              "acceptedAnswers": [
                "Zito",
                "Jose Ely de Miranda",
                "ზიტო"
              ]
            },
            {
              "id": "033eaaa9-cc2e-4209-9623-11564432b647",
              "display": "Giovanni Ferrari",
              "acceptedAnswers": [
                "Giovanni Ferrari",
                "Ferrari",
                "ჯოვანი ფერარი"
              ]
            },
            {
              "id": "66e2eddc-3a38-4db7-9667-7ca6eeb92b55",
              "display": "Guido Masetti",
              "acceptedAnswers": [
                "Guido Masetti",
                "Masetti",
                "გუიდო მასეტი"
              ]
            },
            {
              "id": "5ba9e187-1664-4637-8ed0-8a9712718342",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-3",
          "category": "World Cup",
          "prompt": "All nations to reach the Semi-Finals of the FIFA World Cup since 2002",
          "answerGroups": [
            {
              "id": "03e9926b-1b45-4de5-a506-728ed530cdbe",
              "display": "Brazil",
              "acceptedAnswers": [
                "Brazil",
                "ბრაზილია"
              ]
            },
            {
              "id": "a025db72-e262-4ff0-adf9-412001d97e72",
              "display": "Germany",
              "acceptedAnswers": [
                "Germany",
                "გერმანია"
              ]
            },
            {
              "id": "9bd41960-66bc-4d88-8e4c-9bbb67e57cc1",
              "display": "Turkey",
              "acceptedAnswers": [
                "Turkey",
                "თურქეთი"
              ]
            },
            {
              "id": "5168d3d6-042e-491d-94ed-cb955ea17ad6",
              "display": "South Korea",
              "acceptedAnswers": [
                "South Korea",
                "Korea Republic",
                "სამხრეთ კორეა"
              ]
            },
            {
              "id": "a6bdbdaf-a2b1-41ea-8ac4-b5a1734407f5",
              "display": "Italy",
              "acceptedAnswers": [
                "Italy",
                "იტალია"
              ]
            },
            {
              "id": "d31e6eed-ec51-4b72-9566-e16a5bb6ca39",
              "display": "France",
              "acceptedAnswers": [
                "France",
                "საფრანგეთი"
              ]
            },
            {
              "id": "f0856e5a-317a-4e23-84be-7cb31a3cafe4",
              "display": "Portugal",
              "acceptedAnswers": [
                "Portugal",
                "პორტუგალია"
              ]
            },
            {
              "id": "e9f42a16-feec-47e5-833e-e981d50c1d7d",
              "display": "Spain",
              "acceptedAnswers": [
                "Spain",
                "ესპანეთი"
              ]
            },
            {
              "id": "3c1a2990-1847-459c-a4f6-52b082ebc6b9",
              "display": "Netherlands",
              "acceptedAnswers": [
                "Netherlands",
                "ნიდერლანდები"
              ]
            },
            {
              "id": "371c42c6-18cc-4c3c-b730-401152f4b022",
              "display": "Uruguay",
              "acceptedAnswers": [
                "Uruguay",
                "ურუგვაი"
              ]
            },
            {
              "id": "70619804-d46a-4120-acab-00e97b8095d1",
              "display": "Argentina",
              "acceptedAnswers": [
                "Argentina",
                "არგენტინა"
              ]
            },
            {
              "id": "e437d383-6847-4b69-bd7a-36d8303731b5",
              "display": "Croatia",
              "acceptedAnswers": [
                "Croatia",
                "ხორვატია"
              ]
            },
            {
              "id": "04d95f17-ea43-4c74-b5cf-68c58e3cb7bb",
              "display": "Belgium",
              "acceptedAnswers": [
                "Belgium",
                "ბელგია"
              ]
            },
            {
              "id": "a11d2b5b-4e85-4db4-bea9-e83be19d2df9",
              "display": "England",
              "acceptedAnswers": [
                "England",
                "ინგლისი"
              ]
            },
            {
              "id": "02af830a-473d-4021-bd28-4a937a00ff50",
              "display": "Morocco",
              "acceptedAnswers": [
                "Morocco",
                "მაროკო"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-4",
          "category": "World Cup",
          "prompt": "All players to score 3 or more goals in a single FIFA World Cup match since 1990",
          "answerGroups": [
            {
              "id": "71cd73b1-bd60-4f7a-a210-c97ad53bbc17",
              "display": "Michel",
              "acceptedAnswers": [
                "Michel",
                "Jose Miguel Gonzalez Martin del Campo",
                "მიჩელი"
              ]
            },
            {
              "id": "f3a874ed-d2db-444a-8633-748a82dd2d3a",
              "display": "Tomas Skuhravy",
              "acceptedAnswers": [
                "Tomas Skuhravy",
                "Skuhravy",
                "ტომაშ სკუჰრავი"
              ]
            },
            {
              "id": "1c04b4e7-c43a-4685-a976-2c383c7d587e",
              "display": "Oleg Salenko",
              "acceptedAnswers": [
                "Oleg Salenko",
                "Salenko",
                "ოლეგ სალენკო"
              ]
            },
            {
              "id": "28769775-2ad7-4330-ae7e-d667718f8b28",
              "display": "Gabriel Batistuta",
              "acceptedAnswers": [
                "Gabriel Batistuta",
                "Batistuta",
                "Batigol",
                "გაბრიელ ბატისტუტა"
              ]
            },
            {
              "id": "fc76787c-f37a-4508-b640-0dbb29fb5237",
              "display": "Pauleta",
              "acceptedAnswers": [
                "Pauleta",
                "Pedro Pauleta",
                "პაულეტა"
              ]
            },
            {
              "id": "9146a037-4053-460d-9db3-b8b2c5d08823",
              "display": "Miroslav Klose",
              "acceptedAnswers": [
                "Miroslav Klose",
                "Klose",
                "მიროსლავ კლოზე"
              ]
            },
            {
              "id": "771ab91c-1ee7-4069-8933-eac7fce62d5c",
              "display": "Gonzalo Higuain",
              "acceptedAnswers": [
                "Gonzalo Higuain",
                "Higuain",
                "Pipita",
                "გონსალო იგუაინი"
              ]
            },
            {
              "id": "cd719e68-aa1c-4c21-901b-33cc41b4d734",
              "display": "Thomas Muller",
              "acceptedAnswers": [
                "Thomas Muller",
                "Muller",
                "თომას მიულერი"
              ]
            },
            {
              "id": "65891bc2-2c6f-4841-a2f1-5a3c36da0d4f",
              "display": "Xherdan Shaqiri",
              "acceptedAnswers": [
                "Xherdan Shaqiri",
                "Shaqiri",
                "ჯერდან შაქირი"
              ]
            },
            {
              "id": "db19fae4-8921-4825-9ee0-c877a6d0cba6",
              "display": "Cristiano Ronaldo",
              "acceptedAnswers": [
                "Cristiano Ronaldo",
                "Ronaldo",
                "CR7",
                "კრიშტიანუ რონალდუ"
              ]
            },
            {
              "id": "f30c1d95-1516-4c0a-87d9-345d8bc85d8c",
              "display": "Harry Kane",
              "acceptedAnswers": [
                "Harry Kane",
                "Kane",
                "ჰარი კეინი"
              ]
            },
            {
              "id": "ec58c3bf-e780-4865-be09-c48e4a2cf2a0",
              "display": "Kylian Mbappe",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "1c34274d-8cb1-4738-8db2-ba581bb4d22b",
              "display": "Goncalo Ramos",
              "acceptedAnswers": [
                "Goncalo Ramos",
                "Ramos",
                "გონსალუ რამოსი"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-5",
          "category": "World Cup",
          "prompt": "All players to score in a FIFA World Cup Final since 1998",
          "answerGroups": [
            {
              "id": "4a90e271-6272-4452-8643-5599833a0540",
              "display": "Zinedine Zidane",
              "acceptedAnswers": [
                "Zinedine Zidane",
                "Zidane",
                "Zizou",
                "ზინედინ ზიდანი"
              ]
            },
            {
              "id": "1fd7a05a-9f15-4c1d-8428-a7b41c8e0403",
              "display": "Emmanuel Petit",
              "acceptedAnswers": [
                "Emmanuel Petit",
                "Petit",
                "ემანუელ პეტი"
              ]
            },
            {
              "id": "101b0e9e-1fc7-4d74-9b85-e9a6b1242a3b",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "a9dea5f5-eb89-467b-b795-7cd63bec623a",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "fbcafd6c-5d83-42c7-9b5c-3600ecaa0d2a",
              "display": "Andres Iniesta",
              "acceptedAnswers": [
                "Andres Iniesta",
                "Iniesta",
                "ანდრეს ინიესტა"
              ]
            },
            {
              "id": "05889171-f733-488d-a682-5b2dc882bb58",
              "display": "Mario Gotze",
              "acceptedAnswers": [
                "Mario Gotze",
                "Gotze",
                "მარიო გიოტცე"
              ]
            },
            {
              "id": "cf222d7a-b66b-4573-a3ca-97001d8151c6",
              "display": "Mario Mandzukic",
              "acceptedAnswers": [
                "Mario Mandzukic",
                "Mandzukic",
                "მარიო მანჯუკიჩი"
              ]
            },
            {
              "id": "fab16a9e-bbe4-4036-b1a1-9fba802eaf66",
              "display": "Ivan Perisic",
              "acceptedAnswers": [
                "Ivan Perisic",
                "Perisic",
                "ივან პერიშიჩი"
              ]
            },
            {
              "id": "907a34c0-9175-42c9-a5b7-7295a06dc23a",
              "display": "Antoine Griezmann",
              "acceptedAnswers": [
                "Antoine Griezmann",
                "Griezmann",
                "ანტუან გრიზმანი"
              ]
            },
            {
              "id": "5030357d-e1d9-45d1-a8f5-30290874fc2a",
              "display": "Paul Pogba",
              "acceptedAnswers": [
                "Paul Pogba",
                "Pogba",
                "პოლ პოგბა"
              ]
            },
            {
              "id": "34d9a023-1d08-4228-a511-27779f045fba",
              "display": "Kylian Mbappe",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "90b4aaa7-b31b-4015-88e7-61c0da99f1a6",
              "display": "Lionel Messi",
              "acceptedAnswers": [
                "Lionel Messi",
                "Messi",
                "Leo Messi",
                "ლიონელ მესი"
              ]
            },
            {
              "id": "444c701e-244e-4cdf-8de6-87c919d76cc4",
              "display": "Angel Di Maria",
              "acceptedAnswers": [
                "Angel Di Maria",
                "Di Maria",
                "ანხელ დი მარია"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-6",
          "category": "World Cup",
          "prompt": "All players who played in the 2006 FIFA World Cup Final",
          "answerGroups": [
            {
              "id": "761f7add-4219-4682-b99a-3570d8fb51c6",
              "display": "Gianluigi Buffon",
              "acceptedAnswers": [
                "Gianluigi Buffon",
                "Buffon",
                "Gigi Buffon",
                "ჯანლუიჯი ბუფონი"
              ]
            },
            {
              "id": "aa05d9e9-abb4-4e90-a310-298f297ec57c",
              "display": "Gianluca Zambrotta",
              "acceptedAnswers": [
                "Gianluca Zambrotta",
                "Zambrotta",
                "ჯანლუკა ძამბროტა"
              ]
            },
            {
              "id": "04f12dd5-c4bc-4a83-b5e8-aa675a666545",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            },
            {
              "id": "4223940f-ca69-419e-bff4-8488f509b03e",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "63269df2-6d7e-4e67-8ee7-fed83fc1153d",
              "display": "Fabio Grosso",
              "acceptedAnswers": [
                "Fabio Grosso",
                "Grosso",
                "ფაბიო გროსო"
              ]
            },
            {
              "id": "0e785189-efec-44ed-b9fc-a5e5cf18f725",
              "display": "Mauro Camoranesi",
              "acceptedAnswers": [
                "Mauro Camoranesi",
                "Camoranesi",
                "მაურო კამორანეზი"
              ]
            },
            {
              "id": "88c61f53-3f51-406d-8a00-1d9197022777",
              "display": "Gennaro Gattuso",
              "acceptedAnswers": [
                "Gennaro Gattuso",
                "Gattuso",
                "Rino Gattuso",
                "ჯენარო გატუზო"
              ]
            },
            {
              "id": "f868f04f-e985-4f22-8a54-ac3d345ed2e8",
              "display": "Andrea Pirlo",
              "acceptedAnswers": [
                "Andrea Pirlo",
                "Pirlo",
                "ანდრეა პირლო"
              ]
            },
            {
              "id": "a2ec8927-287d-4a97-80bd-e7a7e8f8c6f9",
              "display": "Simone Perrotta",
              "acceptedAnswers": [
                "Simone Perrotta",
                "Perrotta",
                "სიმონე პეროტა"
              ]
            },
            {
              "id": "d6218bca-f2a6-4999-a38c-ae1f060248d1",
              "display": "Francesco Totti",
              "acceptedAnswers": [
                "Francesco Totti",
                "Totti",
                "ფრანჩესკო ტოტი"
              ]
            },
            {
              "id": "8f80ea91-79d6-4278-be46-3c8e9b475419",
              "display": "Luca Toni",
              "acceptedAnswers": [
                "Luca Toni",
                "Toni",
                "ლუკა ტონი"
              ]
            },
            {
              "id": "84f67da4-aacc-497e-aff2-1be764a3e97b",
              "display": "Daniele De Rossi",
              "acceptedAnswers": [
                "Daniele De Rossi",
                "De Rossi",
                "დანიელე დე როსი"
              ]
            },
            {
              "id": "8a9e86f1-3914-4de2-a27a-c73465fc28ba",
              "display": "Vincenzo Iaquinta",
              "acceptedAnswers": [
                "Vincenzo Iaquinta",
                "Iaquinta",
                "ვინჩენცო იაკვინტა"
              ]
            },
            {
              "id": "7934f4d9-1578-4d85-aa61-0f17611038c2",
              "display": "Alessandro Del Piero",
              "acceptedAnswers": [
                "Alessandro Del Piero",
                "Del Piero",
                "ალესანდრო დელ პიერო"
              ]
            },
            {
              "id": "fc938b4d-eb41-446e-82fc-032efa8f707f",
              "display": "Fabien Barthez",
              "acceptedAnswers": [
                "Fabien Barthez",
                "Barthez",
                "ფაბიენ ბარტეზი"
              ]
            },
            {
              "id": "0fa2d341-21cd-4fea-95f7-50d3742bdb0e",
              "display": "Willy Sagnol",
              "acceptedAnswers": [
                "Willy Sagnol",
                "Sagnol",
                "ვილი სანიოლი"
              ]
            },
            {
              "id": "b52d06b4-269e-4a1b-8ef8-f699d7bcaa55",
              "display": "Lilian Thuram",
              "acceptedAnswers": [
                "Lilian Thuram",
                "Thuram",
                "ლილიან ტიურამი"
              ]
            },
            {
              "id": "daabef11-4158-404a-919c-1e26e7c841d3",
              "display": "William Gallas",
              "acceptedAnswers": [
                "William Gallas",
                "Gallas",
                "უილიამ გალასი"
              ]
            }
          ]
        }
      ]
    },
    "imposter": {
      "challengeType": "imposter",
      "title": "Imposter",
      "description": "Select every correct answer — avoid the imposters",
      "questionCount": 10,
      "secondsPerQuestion": 30,
      "questions": [
        {
          "id": "pool-im-1",
          "category": "Imposter",
          "difficulty": "hard",
          "prompt": "Which of these players have officially broken the world record for the highest football transfer fee during their career?",
          "options": [
            {
              "id": "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
              "text": "Neymar"
            },
            {
              "id": "8345d674-8713-4e71-9e71-33ad6fc41ca7",
              "text": "Paul Pogba"
            },
            {
              "id": "2082e185-aab4-4331-a5d4-07d00b36971d",
              "text": "Gareth Bale"
            },
            {
              "id": "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "8ef2ce16-488b-4ca1-ba94-db25b816de94",
              "text": "Zinedine Zidane"
            },
            {
              "id": "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0",
              "text": "Luis Figo"
            },
            {
              "id": "855e1a76-3e79-4234-bffb-0ea77304e4b4",
              "text": "Kylian Mbappe"
            },
            {
              "id": "0ff5663a-f4c1-419c-b122-e1f89c0a1d41",
              "text": "Lionel Messi"
            },
            {
              "id": "8c7b9499-8d9f-483a-9d7a-6d2927abddcd",
              "text": "Erling Haaland"
            },
            {
              "id": "f601f5af-ad31-4b7e-8a5f-a1cfaa647920",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
            "8345d674-8713-4e71-9e71-33ad6fc41ca7",
            "2082e185-aab4-4331-a5d4-07d00b36971d",
            "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
            "8ef2ce16-488b-4ca1-ba94-db25b816de94",
            "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0"
          ]
        },
        {
          "id": "pool-im-2",
          "category": "Imposter",
          "difficulty": "hard",
          "prompt": "Which of these players have won the FIFA Puskas Award for the most aesthetically significant goal of the year?",
          "options": [
            {
              "id": "1e941467-d22d-4788-883b-9005a09b9a31",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
              "text": "Neymar"
            },
            {
              "id": "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
              "text": "Zlatan Ibrahimovic"
            },
            {
              "id": "9231e525-b0ee-410d-88f1-ac4b589b85b3",
              "text": "James Rodriguez"
            },
            {
              "id": "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
              "text": "Olivier Giroud"
            },
            {
              "id": "8b5e358c-ad2e-47c8-9b3e-dc79d2268330",
              "text": "Mohamed Salah"
            },
            {
              "id": "971c0f5d-f7ef-47c9-b49e-fdf3e216ff0a",
              "text": "Lionel Messi"
            },
            {
              "id": "209cc029-54cf-42b0-a3c7-5b97ac0f2a76",
              "text": "Wayne Rooney"
            },
            {
              "id": "c256f0bd-d46e-466e-acb9-82aee2b4f932",
              "text": "Gareth Bale"
            },
            {
              "id": "f9192ce0-99cb-48d9-95de-9c5c8abaefdc",
              "text": "Luis Suarez"
            }
          ],
          "correctOptionIds": [
            "1e941467-d22d-4788-883b-9005a09b9a31",
            "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
            "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
            "9231e525-b0ee-410d-88f1-ac4b589b85b3",
            "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
            "8b5e358c-ad2e-47c8-9b3e-dc79d2268330"
          ]
        },
        {
          "id": "pool-im-3",
          "category": "Imposter",
          "difficulty": "medium",
          "prompt": "Which of these players have made competitive senior appearances for both Chelsea and Arsenal?",
          "options": [
            {
              "id": "6b08478e-c982-43b6-8376-c7c221b97bdc",
              "text": "Ashley Cole"
            },
            {
              "id": "6f109426-07e3-48c9-99af-b5d14695e83a",
              "text": "Petr Cech"
            },
            {
              "id": "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
              "text": "Olivier Giroud"
            },
            {
              "id": "221f11ba-53da-4bc3-9417-79b799351963",
              "text": "Cesc Fabregas"
            },
            {
              "id": "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
              "text": "Pierre-Emerick Aubameyang"
            },
            {
              "id": "4bca8460-be51-4e6b-92c8-5d33cffcee0d",
              "text": "Kai Havertz"
            },
            {
              "id": "5460a318-e4b8-4491-914d-9e504b4f18eb",
              "text": "Eden Hazard"
            },
            {
              "id": "dc055843-a012-4f1a-9464-5c83da11c5b2",
              "text": "Frank Lampard"
            },
            {
              "id": "22998b99-33b7-405e-911b-b68eee1ac8c0",
              "text": "Mesut Ozil"
            },
            {
              "id": "30b280ed-1957-4d4d-a4f5-38fea489a124",
              "text": "Alexis Sanchez"
            }
          ],
          "correctOptionIds": [
            "6b08478e-c982-43b6-8376-c7c221b97bdc",
            "6f109426-07e3-48c9-99af-b5d14695e83a",
            "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
            "221f11ba-53da-4bc3-9417-79b799351963",
            "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
            "4bca8460-be51-4e6b-92c8-5d33cffcee0d"
          ]
        },
        {
          "id": "pool-im-4",
          "category": "Imposter",
          "difficulty": "medium",
          "prompt": "Which of these players have scored 50 or more official goals for their senior national team?",
          "options": [
            {
              "id": "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
              "text": "Lionel Messi"
            },
            {
              "id": "ce07e566-501e-49e9-a084-6bca158b0ccd",
              "text": "Robert Lewandowski"
            },
            {
              "id": "f3062504-1861-4a55-9e62-07cfdd1d2db3",
              "text": "Romelu Lukaku"
            },
            {
              "id": "88222b36-997c-4665-8aa1-2cfd4b7969ff",
              "text": "Harry Kane"
            },
            {
              "id": "202215ba-d933-41db-8f1d-9f3b8646bcc6",
              "text": "Neymar"
            },
            {
              "id": "5b65f1c5-a06a-40bf-a903-e017e4476f33",
              "text": "Karim Benzema"
            },
            {
              "id": "23efa1b9-3f20-4b54-8e4a-222ae6d6f90f",
              "text": "Sergio Aguero"
            },
            {
              "id": "0b25bd03-0772-4bff-bffe-27e2e4918b30",
              "text": "Eden Hazard"
            },
            {
              "id": "bb5a3905-c255-4b67-ba47-6da2454fc87c",
              "text": "Diego Maradona"
            }
          ],
          "correctOptionIds": [
            "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
            "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
            "ce07e566-501e-49e9-a084-6bca158b0ccd",
            "f3062504-1861-4a55-9e62-07cfdd1d2db3",
            "88222b36-997c-4665-8aa1-2cfd4b7969ff",
            "202215ba-d933-41db-8f1d-9f3b8646bcc6"
          ]
        },
        {
          "id": "pool-im-5",
          "category": "Imposter",
          "difficulty": "hard",
          "prompt": "Which of these players have won the Ballon d'Or while actively playing for Real Madrid?",
          "options": [
            {
              "id": "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
              "text": "Luka Modric"
            },
            {
              "id": "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
              "text": "Karim Benzema"
            },
            {
              "id": "3373a54d-5c3b-43e3-a198-d231f6f5103a",
              "text": "Luis Figo"
            },
            {
              "id": "ba6c9db0-b437-45e5-9d7b-e49062124e06",
              "text": "Ronaldo Nazario"
            },
            {
              "id": "80d51981-d426-4ccf-904e-e6c6a0cff56a",
              "text": "Fabio Cannavaro"
            },
            {
              "id": "7c35cd7c-3794-420a-b138-d5960509f0b0",
              "text": "Zinedine Zidane"
            },
            {
              "id": "36a0e56d-44c7-491c-9487-eb67d28a9b26",
              "text": "Kaka"
            },
            {
              "id": "81b9afd7-8b48-4585-a04a-66ab87ec1540",
              "text": "Raul"
            },
            {
              "id": "f3b6e339-ad21-40ec-aad9-c14f21f97ce8",
              "text": "Gareth Bale"
            }
          ],
          "correctOptionIds": [
            "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
            "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
            "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
            "3373a54d-5c3b-43e3-a198-d231f6f5103a",
            "ba6c9db0-b437-45e5-9d7b-e49062124e06",
            "80d51981-d426-4ccf-904e-e6c6a0cff56a"
          ]
        },
        {
          "id": "pool-im-6",
          "category": "Imposter",
          "difficulty": "hard",
          "prompt": "Which of these players have scored a goal for Liverpool in a UEFA Champions League Final?",
          "options": [
            {
              "id": "86e4998d-4799-4cf1-a04d-0c124335b490",
              "text": "Steven Gerrard"
            },
            {
              "id": "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
              "text": "Xabi Alonso"
            },
            {
              "id": "fc83e7da-54d8-42e4-93bc-5dcf78870902",
              "text": "Vladimir Smicer"
            },
            {
              "id": "23776345-2186-469a-bdd0-f12af53ca238",
              "text": "Mohamed Salah"
            },
            {
              "id": "65f09cd2-5a27-49fc-b32a-b44e96126236",
              "text": "Divock Origi"
            },
            {
              "id": "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47",
              "text": "Sadio Mane"
            },
            {
              "id": "c569d08d-5fb2-478d-b6d1-4b8d48b78a17",
              "text": "Roberto Firmino"
            },
            {
              "id": "5879509b-72ac-42b8-bb12-6832d49d0ec3",
              "text": "Fernando Torres"
            },
            {
              "id": "1b42316a-9565-4ac4-a9e0-e66ee915715a",
              "text": "Luis Suarez"
            },
            {
              "id": "e11e081e-4cbf-41a3-8ed6-782653ffc317",
              "text": "Michael Owen"
            }
          ],
          "correctOptionIds": [
            "86e4998d-4799-4cf1-a04d-0c124335b490",
            "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
            "fc83e7da-54d8-42e4-93bc-5dcf78870902",
            "23776345-2186-469a-bdd0-f12af53ca238",
            "65f09cd2-5a27-49fc-b32a-b44e96126236",
            "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47"
          ]
        },
        {
          "id": "pool-im-7",
          "category": "Imposter",
          "difficulty": "medium",
          "prompt": "Which of these clubs have won the English Premier League (since its rebranding in 1992/93)?",
          "options": [
            {
              "id": "db293312-8add-438e-94d4-79052af8761f",
              "text": "Blackburn Rovers"
            },
            {
              "id": "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
              "text": "Leicester City"
            },
            {
              "id": "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
              "text": "Chelsea"
            },
            {
              "id": "11e8c495-80b3-4319-be48-ce20ab4b80d6",
              "text": "Manchester City"
            },
            {
              "id": "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
              "text": "Arsenal"
            },
            {
              "id": "89310ddd-157b-4d0d-8a1b-ff892c086273",
              "text": "Liverpool"
            },
            {
              "id": "893d9e78-6ea4-49a2-b453-6214fa5cd9ed",
              "text": "Newcastle United"
            },
            {
              "id": "875f7e24-76e7-43a9-a417-8a6e93b2ed7b",
              "text": "Tottenham Hotspur"
            },
            {
              "id": "17d3f902-c6c8-4a12-a2ce-beb729941ac0",
              "text": "Aston Villa"
            },
            {
              "id": "b79019a1-6b6a-47c5-b681-f511d530153f",
              "text": "Everton"
            }
          ],
          "correctOptionIds": [
            "db293312-8add-438e-94d4-79052af8761f",
            "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
            "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
            "11e8c495-80b3-4319-be48-ce20ab4b80d6",
            "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
            "89310ddd-157b-4d0d-8a1b-ff892c086273"
          ]
        },
        {
          "id": "pool-im-8",
          "category": "Imposter",
          "difficulty": "hard",
          "prompt": "Which of these players have won the European Golden Boy award?",
          "options": [
            {
              "id": "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
              "text": "Wayne Rooney"
            },
            {
              "id": "d5065fb1-e01e-4fb7-a303-05081ecc936d",
              "text": "Lionel Messi"
            },
            {
              "id": "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
              "text": "Kylian Mbappe"
            },
            {
              "id": "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
              "text": "Erling Haaland"
            },
            {
              "id": "71e512eb-dcb6-41f9-8a99-e781a0864271",
              "text": "Pedri"
            },
            {
              "id": "3b2ca30a-c068-4fca-8811-423f7a7d0c63",
              "text": "Jude Bellingham"
            },
            {
              "id": "df25562a-cfad-496d-9513-743d0437a904",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "973489f8-7600-4ce8-b689-fe8733c29840",
              "text": "Neymar"
            },
            {
              "id": "ebb960ef-f3da-456a-96cc-f3f03c1e85f2",
              "text": "Harry Kane"
            },
            {
              "id": "577bdb16-e146-43b8-8838-87e3ad803754",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
            "d5065fb1-e01e-4fb7-a303-05081ecc936d",
            "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
            "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
            "71e512eb-dcb6-41f9-8a99-e781a0864271",
            "3b2ca30a-c068-4fca-8811-423f7a7d0c63"
          ]
        },
        {
          "id": "pool-im-9",
          "category": "Imposter",
          "difficulty": "easy",
          "prompt": "Which of these players have officially made a competitive appearance for Arsenal FC?",
          "options": [
            {
              "id": "159c9f94-2e3b-42fb-b1c2-1c159896842d",
              "text": "Cesc Fabregas"
            },
            {
              "id": "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
              "text": "Robin van Persie"
            },
            {
              "id": "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
              "text": "Ashley Cole"
            },
            {
              "id": "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
              "text": "Samir Nasri"
            },
            {
              "id": "d204d645-b169-45b6-b923-188033a60b07",
              "text": "Olivier Giroud"
            },
            {
              "id": "6793ba14-c1ef-4432-a891-cecf3d210832",
              "text": "Alexis Sanchez"
            },
            {
              "id": "e0b71616-2ff1-4cc3-af4a-20256fd12a11",
              "text": "Gareth Bale"
            },
            {
              "id": "a1ff7a09-866f-4c04-b7ee-454ef1c38c07",
              "text": "Luka Modric"
            },
            {
              "id": "cca56fc4-9811-43b4-bfdd-a264323f38b6",
              "text": "Eden Hazard"
            },
            {
              "id": "f3075652-7e6c-48a2-b909-603c9f2bc905",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "159c9f94-2e3b-42fb-b1c2-1c159896842d",
            "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
            "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
            "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
            "d204d645-b169-45b6-b923-188033a60b07",
            "6793ba14-c1ef-4432-a891-cecf3d210832"
          ]
        },
        {
          "id": "pool-im-10",
          "category": "Imposter",
          "difficulty": "medium",
          "prompt": "Which of these national teams have won the UEFA European Championship (Euros)?",
          "options": [
            {
              "id": "dd7649d9-19c7-4209-b043-1fca69c5c604",
              "text": "Italy"
            },
            {
              "id": "0a7860ce-6642-49e8-9e32-7d8784beae52",
              "text": "Portugal"
            },
            {
              "id": "023626b1-d025-421d-871d-e1af8387bc79",
              "text": "Netherlands"
            },
            {
              "id": "c81935a6-26fd-4175-84ee-a6271dd8063f",
              "text": "Greece"
            },
            {
              "id": "087b074e-ec0d-4140-9cb3-f67ef72fe091",
              "text": "Denmark"
            },
            {
              "id": "85249799-7726-4e18-9754-052dec852365",
              "text": "Spain"
            },
            {
              "id": "74c71a4d-3b05-4690-93a3-a61ecc9ae098",
              "text": "England"
            },
            {
              "id": "bee6aa86-fa7d-4e22-beae-4bde2962a19a",
              "text": "Belgium"
            },
            {
              "id": "2d36cf35-d987-42aa-a672-4e7a99f8fce5",
              "text": "Croatia"
            },
            {
              "id": "2225dfa8-2a85-4cd7-b249-0d9a923804db",
              "text": "Sweden"
            }
          ],
          "correctOptionIds": [
            "dd7649d9-19c7-4209-b043-1fca69c5c604",
            "0a7860ce-6642-49e8-9e32-7d8784beae52",
            "023626b1-d025-421d-871d-e1af8387bc79",
            "c81935a6-26fd-4175-84ee-a6271dd8063f",
            "087b074e-ec0d-4140-9cb3-f67ef72fe091",
            "85249799-7726-4e18-9754-052dec852365"
          ]
        }
      ]
    },
    "careerPath": {
      "challengeType": "careerPath",
      "title": "Career Path",
      "description": "Name the player from their transfer history",
      "questionCount": 10,
      "secondsPerQuestion": 25,
      "questions": [
        {
          "id": "pool-cp-1",
          "category": "World Cup",
          "difficulty": "easy",
          "prompt": "Whose career path is this?",
          "clubs": [
            "Southampton",
            "Tottenham Hotspur",
            "Real Madrid",
            "Los Angeles FC"
          ],
          "displayAnswer": "Gareth Bale",
          "acceptedAnswers": [
            "Gareth Bale",
            "Bale",
            "გარეთ ბეილი",
            "Gareth",
            "ბეილი",
            "გარეთ",
            "გარეთ ბეილ",
            "ბეილ"
          ]
        },
        {
          "id": "pool-cp-2",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "Whose career path is this?",
          "clubs": [
            "Schalke 04",
            "Werder Bremen",
            "Real Madrid",
            "Arsenal",
            "Fenerbahçe",
            "Başakşehir"
          ],
          "displayAnswer": "Mesut Özil",
          "acceptedAnswers": [
            "Mesut Özil",
            "Ozil",
            "Oezil",
            "მესუთ ოზილი",
            "Mesut",
            "ოზილი",
            "მესუთ",
            "მესუთ ოზილ",
            "ოზილ",
            "Mesut Oezil"
          ]
        },
        {
          "id": "pool-cp-3",
          "category": "World Cup",
          "difficulty": "easy",
          "prompt": "Whose career path is this?",
          "clubs": [
            "Znicz Pruszków",
            "Lech Poznań",
            "Borussia Dortmund",
            "Bayern Munich",
            "Barcelona"
          ],
          "displayAnswer": "Robert Lewandowski",
          "acceptedAnswers": [
            "Robert Lewandowski",
            "Lewandowski",
            "Lewy",
            "რობერტ ლევანდოვსკი",
            "Robert",
            "ლევანდოვსკი",
            "რობერტ",
            "რობერტ ლევანდოვსკ",
            "ლევანდოვსკ"
          ]
        },
        {
          "id": "pool-cp-4",
          "category": "World Cup",
          "difficulty": "easy",
          "prompt": "Whose career path is this?",
          "clubs": [
            "Barcelona",
            "Paris Saint-Germain",
            "Inter Miami"
          ],
          "displayAnswer": "Lionel Messi",
          "acceptedAnswers": [
            "Lionel Messi",
            "Messi",
            "LM10",
            "ლიონელ მესი",
            "Lionel",
            "მესი",
            "ლიონელ",
            "ლიონელ მეს",
            "მეს"
          ]
        },
        {
          "id": "pool-cp-5",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "Whose career path is this?",
          "clubs": [
            "Genk",
            "Chelsea",
            "Werder Bremen",
            "VfL Wolfsburg",
            "Manchester City",
            "Napoli"
          ],
          "displayAnswer": "Kevin De Bruyne",
          "acceptedAnswers": [
            "Kevin De Bruyne",
            "De Bruyne",
            "KDB",
            "კევინ დე ბრუინი",
            "Bruyne",
            "Kevin",
            "დე ბრუინი",
            "ბრუინი",
            "კევინ",
            "კევინ დე ბრუინ",
            "დე ბრუინ",
            "ბრუინ"
          ]
        },
        {
          "id": "pool-cp-6",
          "category": "World Cup",
          "difficulty": "easy",
          "prompt": "Whose career path is this?",
          "clubs": [
            "Birmingham City",
            "Borussia Dortmund",
            "Real Madrid"
          ],
          "displayAnswer": "Jude Bellingham",
          "acceptedAnswers": [
            "Jude Bellingham",
            "Bellingham",
            "ჯუდ ბელინგემი",
            "Jude",
            "ბელინგემი",
            "ჯუდ",
            "ჯუდ ბელინგემ",
            "ბელინგემ"
          ]
        },
        {
          "id": "pool-cp-7",
          "category": "World Cup",
          "difficulty": "easy",
          "prompt": "Whose career path is this?",
          "clubs": [
            "Bryne",
            "Molde",
            "Red Bull Salzburg",
            "Borussia Dortmund",
            "Manchester City"
          ],
          "displayAnswer": "Erling Haaland",
          "acceptedAnswers": [
            "Erling Haaland",
            "Haaland",
            "ერლინგ ჰოლანდი",
            "Erling",
            "ჰოლანდი",
            "ერლინგ",
            "ერლინგ ჰოლანდ",
            "ჰოლანდ"
          ]
        },
        {
          "id": "pool-cp-8",
          "category": "World Cup",
          "difficulty": "easy",
          "prompt": "Whose career path is this?",
          "clubs": [
            "Tottenham Hotspur",
            "Leyton Orient",
            "Millwall",
            "Leicester City",
            "Norwich City",
            "Bayern Munich"
          ],
          "displayAnswer": "Harry Kane",
          "acceptedAnswers": [
            "Harry Kane",
            "Kane",
            "ჰარი კეინი",
            "Harry",
            "კეინი",
            "ჰარი",
            "ჰარი კეინ",
            "კეინ",
            "ჰარ"
          ]
        },
        {
          "id": "pool-cp-9",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "Whose career path is this?",
          "clubs": [
            "Bayern Munich",
            "Bayer Leverkusen",
            "Real Madrid"
          ],
          "displayAnswer": "Toni Kroos",
          "acceptedAnswers": [
            "Toni Kroos",
            "Kroos",
            "ტონი კროოსი",
            "Toni",
            "კროოსი",
            "ტონი",
            "ტონი კროოს",
            "კროოს",
            "ტონ"
          ]
        },
        {
          "id": "pool-cp-10",
          "category": "World Cup",
          "difficulty": "easy",
          "prompt": "Whose career path is this?",
          "clubs": [
            "Dinamo Zagreb",
            "Zrinjski Mostar",
            "Inter Zaprešić",
            "Tottenham Hotspur",
            "Real Madrid"
          ],
          "displayAnswer": "Luka Modrić",
          "acceptedAnswers": [
            "Luka Modrić",
            "Modric",
            "ლუკა მოდრიჩი",
            "Luka",
            "მოდრიჩი",
            "ლუკა",
            "ლუკა მოდრიჩ",
            "მოდრიჩ"
          ]
        }
      ]
    },
    "highLow": {
      "challengeType": "highLow",
      "title": "Higher or Lower",
      "description": "Pick the higher value to keep your chain alive",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-hl-1",
          "category": "World Cup",
          "difficulty": "medium",
          "prompt": "Who has scored more all-time Premier League goals? (Winner stays on)",
          "statLabel": "All-time Premier League goals",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Robin van Persie",
              "rightValue": 144
            },
            {
              "id": "m1",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m2",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m3",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            },
            {
              "id": "m4",
              "leftName": "Andrew Cole",
              "leftValue": 187,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            }
          ]
        },
        {
          "id": "pool-hl-2",
          "category": "World Cup",
          "difficulty": "easy",
          "prompt": "Who has scored more all-time UEFA Champions League goals? (Winner stays on)",
          "statLabel": "All-time UEFA Champions League goals",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Ruud van Nistelrooy",
              "leftValue": 56,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m1",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m2",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m3",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m4",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Cristiano Ronaldo",
              "rightValue": 140
            }
          ]
        }
      ]
    },
    "putInOrder": {
      "challengeType": "putInOrder",
      "title": "Put In Order",
      "description": "Drag the items into the right order",
      "roundCount": 2,
      "itemsPerRound": 4,
      "rounds": [
        {
          "id": "pool-po-1",
          "category": "Seria A",
          "prompt": "Order these players by the number of Serie A appearances they made in their career, fewest first.",
          "direction": "asc",
          "items": [
            {
              "id": "d8a6a6b5-d699-4e52-86f7-e6a21ca07709",
              "label": "Gabriel Batistuta",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "9453f3c4-4681-48db-8b7d-aa133b0e0091",
              "label": "Alessandro Del Piero",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "3b147471-63f4-45a2-8071-418cbb618954",
              "label": "Francesco Totti",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "822ce937-06f4-442a-812c-52614b737f5b",
              "label": "Paolo Maldini",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-2",
          "category": "World Cup South Africa 2010",
          "prompt": "Order these World Cup 2010 stadiums by their official capacity (Largest to Smallest)",
          "direction": "desc",
          "items": [
            {
              "id": "015a242f-13db-4971-8327-c534aa3fc65f",
              "label": "Loftus Versfeld Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "e694e42b-f8ad-45d7-9382-50e4fd5b6233",
              "label": "Cape Town Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "6f926788-ec90-4fb0-8f37-efb61322da4d",
              "label": "Royal Bafokeng Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 4
            },
            {
              "id": "078741dd-d88d-4163-bdbd-c1195a76b4a1",
              "label": "Soccer City",
              "details": null,
              "emoji": null,
              "sortValue": 1
            }
          ]
        },
        {
          "id": "pool-po-3",
          "category": "Ballon D'or",
          "prompt": "Order these players by LAST Ballon d'Or win (Newest to Oldest)",
          "direction": "desc",
          "items": [
            {
              "id": "d25f1f8c-373a-409c-89d5-230872bbf90e",
              "label": "Lionel Messi",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "2a3e26db-ccad-4710-8a5d-27dee1864d7c",
              "label": "Luka Modric",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "cc3e7b9a-b219-4b31-bc98-624dc18b78c7",
              "label": "Kaka",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "467b7bbb-2037-4953-8861-612ce03fb345",
              "label": "George Weah",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-4",
          "category": "The 2010s Era",
          "prompt": "Order these players by their total transfer fee during the 2010s decade (High to Low)",
          "direction": "desc",
          "items": [
            {
              "id": "5aa5f0bc-1369-4822-ab92-109b63916d93",
              "label": "Neymar (to PSG)",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "0691cb88-2082-42f6-9e88-f0ec21ad382b",
              "label": "Kylian Mbappe (to PSG)",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "dde07dcb-64e9-4296-b3ea-996b4180fa62",
              "label": "Paul Pogba (to Man Utd)",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "b0d919d8-19bf-48c3-a875-bb817a202598",
              "label": "Alisson Becker (to Liverpool)",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        }
      ]
    }
  },
  "ka": {
    "trueFalse": {
      "challengeType": "trueFalse",
      "title": "მართალია თუ ტყუილი",
      "description": "შეაფასე თითოეული მტკიცება — მართალია თუ ტყუილი",
      "questionCount": 10,
      "secondsPerQuestion": 15,
      "questions": [
        {
          "id": "pool-tf-1",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "იტალიის მამაკაცთა ეროვნულმა ნაკრებმა ვერ გაიარა კვალიფიკაცია 2022 წლის ფიფას მსოფლიო ჩემპიონატზე კატარში.",
          "trueLabel": "მართალია",
          "falseLabel": "ტყუილია",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-2",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "გარეთ ბეილმა 2018 წლის უეფას ჩემპიონთა ლიგის ფინალში ლივერპულის წინააღმდეგ მაკრატელა დარტყმით გაიტანა გოლი.",
          "trueLabel": "მართალია",
          "falseLabel": "ტყუილია",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-3",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "1930 წლის მამაკაცთა ფიფას პირველ მსოფლიო ჩემპიონატზე ზუსტად 32 გუნდი მონაწილეობდა.",
          "trueLabel": "მართალია",
          "falseLabel": "ტყუილია",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-4",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "პორტუგალიამ უეფას ევრო 2016-ის ფინალი მოიგო, მიუხედავად იმისა, რომ კრიშტიანუ რონალდუ პირველ ტაიმში ტრავმის გამო შეცვალეს.",
          "trueLabel": "მართალია",
          "falseLabel": "ტყუილია",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-5",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "ბრაზილია ერთადერთი ქვეყანაა, რომელსაც მონაწილეობა აქვს მიღებული მამაკაცთა ფიფას მსოფლიო ჩემპიონატის ყველა ტურნირში.",
          "trueLabel": "მართალია",
          "falseLabel": "ტყუილია",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-6",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "ზლატან იბრაჰიმოვიჩმა უეფას ჩემპიონთა ლიგის ტიტული ბარსელონაში თამაშის დროს მოიგო.",
          "trueLabel": "მართალია",
          "falseLabel": "ტყუილია",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-7",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "პეპ გვარდიოლამ ევროპის თასი / უეფას ჩემპიონთა ლიგა მოიგო როგორც მოთამაშის, ისე მწვრთნელის სტატუსით საფეხბურთო კლუბ ბარსელონასთან ერთად.",
          "trueLabel": "მართალია",
          "falseLabel": "ტყუილია",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-8",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "hard",
          "prompt": "ურუგვაის ეროვნულ ნაკრებს კოპა ამერიკა უფრო მეტჯერ აქვს მოგებული, ვიდრე ბრაზილიის ეროვნულ ნაკრებს.",
          "trueLabel": "მართალია",
          "falseLabel": "ტყუილია",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-9",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "მანჩესტერ სიტიმ ინგლისის პრემიერ ლიგა ზუსტად 100 ქულით მოიგო 2017-2018 წლების სეზონში.",
          "trueLabel": "მართალია",
          "falseLabel": "ტყუილია",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-10",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "ბრაზილიელ ლეგენდას, პელეს, არასდროს უთამაშია პროფესიონალური საკლუბო ფეხბურთი ევროპულ გუნდში.",
          "trueLabel": "მართალია",
          "falseLabel": "ტყუილია",
          "correctAnswer": true
        }
      ]
    },
    "clues": {
      "challengeType": "clues",
      "title": "ვინ ვარ მე?",
      "description": "გამოიცანი ფეხბურთელი მინიშნებებით — ნაკლები მინიშნება, მეტი ქულა",
      "questionCount": 5,
      "secondsPerClueStep": 12,
      "questions": [
        {
          "id": "pool-cl-1",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "displayAnswer": "კაკა",
          "acceptedAnswers": [
            "Kaka",
            "Ricardo Izecson dos Santos Leite",
            "კაკა",
            "რიკარდო იზეკსონ დოს სანტოს ლეიტე"
          ],
          "clues": [
            {
              "type": "text",
              "content": "კარიერა „სან-პაულუში“ დავიწყე, სანამ 2003 წელს ევროპაში გადავიდოდი."
            },
            {
              "type": "text",
              "content": "2005 წლის ჩემპიონთა ლიგის სტამბოლის ფინალში ერნან კრესპოს საოცარი შორეული გადაცემით საგოლე პასი მივეცი."
            },
            {
              "type": "text",
              "content": "2007 წელს გავხდი ფიფას წლის საუკეთესო ფეხბურთელი და „ოქროს ბურთის“ მფლობელი; მე ვიყავი ბოლო მოთამაშე, ვინც ეს ჯილდო მესი-რონალდუს ეპოქამდე მოიგო."
            },
            {
              "type": "text",
              "content": "2007 წელს „მილანთან“ ერთად ჩემპიონთა ლიგა მოვიგე, მოგვიანებით კი, 2009 წელს, მადრიდის „რეალში“ გადავედი."
            },
            {
              "type": "text",
              "content": "მე ვარ ბრაზილიელი გამთამაშებელი, რომელიც „მილანში“ 22-ნომრიან, ხოლო „რეალში“ 8-ნომრიან მაისურს ატარებდა; ცნობილი ვარ ჩემი ელეგანტური დრიბლინგით."
            }
          ]
        },
        {
          "id": "pool-cl-2",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "displayAnswer": "ჩავი",
          "acceptedAnswers": [
            "Xavi",
            "Xavi Hernández",
            "Xavi Hernandez",
            "ჩავი",
            "ჩავი ერნანდესი"
          ],
          "clues": [
            {
              "type": "text",
              "content": "„ბარსელონას“ ძირითად გუნდში ჩემი დებიუტი 1998 წელს, ლუი ვან გაალის დროს შედგა."
            },
            {
              "type": "text",
              "content": "ლა ლიგის ერთ სეზონში (2008-09) 20 საგოლე გადაცემა მივითვალე და ევრო 2008-ის საუკეთესო მოთამაშედ დავსახელდი."
            },
            {
              "type": "text",
              "content": "მე ვიყავი „ტიკი-ტაკას“ სტილის მთავარი მეტრონომი როგორც „ბარსელონაში“, ისე ესპანეთის ნაკრებში."
            },
            {
              "type": "text",
              "content": "მოვიგე 2010 წლის მსოფლიო ჩემპიონატი და ზედიზედ ორჯერ ევროპის ჩემპიონატი 2008 და 2012 წლებში."
            },
            {
              "type": "text",
              "content": "მე ვარ ლეგენდარული ესპანელი ნახევარმცველი, რომელიც „ბარსელონაში“ 6-ნომრიან მაისურს ვატარებდი, მოგვიანებით კი კლუბში მწვრთნელის რანგში დავბრუნდი."
            }
          ]
        },
        {
          "id": "pool-cl-3",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "displayAnswer": "სამუელ ეტო'ო",
          "acceptedAnswers": [
            "Samuel Eto'o",
            "სამუელ ეტო'ო",
            "Eto'o",
            "Samuel",
            "ეტო'ო",
            "სამუელ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "„რეალ მადრიდმა“ ახალგაზრდულ ასაკში გამაფორმა, თუმცა დროის უმეტესი ნაწილი იჯარით გავატარე, სანამ „მალიორკაში“ გავიბრწყინებდი."
            },
            {
              "type": "text",
              "content": "მე ვარ ერთადერთი მოთამაშე ისტორიაში, ვინც ზედიზედ ორჯერ მოიგო ევროპული „ტრებლი“ ორ სხვადასხვა კლუბთან ერთად („ბარსელონა“ 2009 წელს და მილანის „ინტერი“ 2010 წელს)."
            },
            {
              "type": "text",
              "content": "გოლი გავიტანე უეფას ჩემპიონთა ლიგის ორ სხვადასხვა ფინალში (2006 და 2009 წლებში) „ბარსელონას“ შემადგენლობაში."
            },
            {
              "type": "text",
              "content": "ოთხჯერ მოვიგე აფრიკის წლის საუკეთესო ფეხბურთელის ჯილდო და 2000 წლის ოლიმპიური ოქროს მედალი."
            },
            {
              "type": "text",
              "content": "მე ვარ ლეგენდარული კამერუნელი თავდამსხმელი, რომელიც „ბარსელონას“, მილანის „ინტერისა“ და „ჩელსის“ შეტევებს ვლიდერობდი."
            }
          ]
        },
        {
          "id": "pool-cl-4",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "displayAnswer": "ფრანკ რიბერი",
          "acceptedAnswers": [
            "Franck Ribery",
            "ფრანკ რიბერი",
            "Ribery",
            "Franck",
            "რიბერი",
            "ფრანკ",
            "ფრანკ რიბერ",
            "რიბერ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "ვითამაშე ბულონში, ალესში, ბრესტში, მეცსა და გალათასარაიში, სანამ 2005 წელს მარსელში გადავიდოდი."
            },
            {
              "type": "text",
              "content": "სამჯერ დამასახელეს საფრანგეთის წლის საუკეთესო ფეხბურთელად, ხოლო 2013 წლის ოქროს ბურთის ნომინაციაში მესამე ადგილი დავიკავე."
            },
            {
              "type": "text",
              "content": "ბაიერნში 12 სეზონი გავატარე, სადაც 9-ჯერ მოვიგე ბუნდესლიგა და 2013 წელს ჩემპიონთა ლიგის გამარჯვებული გავხდი."
            },
            {
              "type": "text",
              "content": "არიენ რობენთან ერთად ჩამოვაყალიბე ლეგენდარული ფლანგური დუეტი - „რობერი“."
            },
            {
              "type": "text",
              "content": "მე ვარ ფრანგი გარემარბი, რომელიც ცნობილია სახეზე არსებული ნაწიბურით, ფეთქებადი სისწრაფით და ბაიერნში მე-7 ნომრიანი მაისურით."
            }
          ]
        },
        {
          "id": "pool-cl-5",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "displayAnswer": "დავიდ ვილია",
          "acceptedAnswers": [
            "David Villa",
            "დავიდ ვილია",
            "Villa",
            "David",
            "ვილია",
            "დავიდ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "კარიერა ხიხონის სპორტინგსა და სარაგოსაში დავიწყე, რის შემდეგაც 2005-დან 2010 წლამდე ვალენსიაში ვბრწყინავდი."
            },
            {
              "type": "text",
              "content": "ევრო 2008-ზე 4 გოლი გავიტანე და ოქროს ბუცი მოვიგე, ჩემი ნაკრები კი ტურნირის გამარჯვებული გახდა."
            },
            {
              "type": "text",
              "content": "2010 წლის მსოფლიო ჩემპიონატზე 5 გოლი გავიტანე და ესპანეთის ტრიუმფში გადამწყვეტი როლი ვითამაშე."
            },
            {
              "type": "text",
              "content": "2010 წელს ბარსელონაში გადავედი და 2011 წლის ჩემპიონთა ლიგის ფინალში მანჩესტერ იუნაიტედს ეფექტური გოლი გავუტანე."
            },
            {
              "type": "text",
              "content": "59 გოლით ესპანეთის ნაკრების ყველა დროის საუკეთესო ბომბარდირი ვარ, ჩემი მეტსახელია „El Guaje“ (ბავშვი)."
            }
          ]
        }
      ]
    },
    "countdown": {
      "challengeType": "countdown",
      "title": "უკუთვლა",
      "description": "დაასახელე რაც შეიძლება მეტი სწორი პასუხი, სანამ დრო ამოიწურება",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-cd-1",
          "category": "მსოფლიო ჩემპიონატი",
          "prompt": "ყველა კაპიტანი, რომელმაც ფიფას მსოფლიო ჩემპიონატის თასი აღმართა",
          "answerGroups": [
            {
              "id": "641e6dd4-60f6-4a3c-9ba1-702591b9333c",
              "display": "ხოსე ნასასი",
              "acceptedAnswers": [
                "Jose Nasazzi",
                "Nasazzi",
                "ხოსე ნასასი"
              ]
            },
            {
              "id": "787f3eb3-8e18-4b6f-8c37-00bab6dc2632",
              "display": "ჯანპიერო კომბი",
              "acceptedAnswers": [
                "Gianpiero Combi",
                "Combi",
                "ჯანპიერო კომბი"
              ]
            },
            {
              "id": "97a8b60c-f2f9-43bc-97b0-565cf7a23296",
              "display": "ჯუზეპე მეაცა",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            },
            {
              "id": "0f48bae0-e9af-4a52-a577-f29df25ac5db",
              "display": "ობდულიო ვარელა",
              "acceptedAnswers": [
                "Obdulio Varela",
                "Varela",
                "ობდულიო ვარელა"
              ]
            },
            {
              "id": "4390dd50-8720-4453-a757-09937d27a500",
              "display": "ფრიც ვალტერი",
              "acceptedAnswers": [
                "Fritz Walter",
                "Walter",
                "ფრიც ვალტერი"
              ]
            },
            {
              "id": "82294a5a-7626-4e60-9922-cb5ebce3a868",
              "display": "ბელინი",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "0ec7e730-261a-4156-bae5-92b24c2405f9",
              "display": "მაურო",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "69809a40-8648-4d54-bacd-81ea14be10bf",
              "display": "ბობი მური",
              "acceptedAnswers": [
                "Bobby Moore",
                "Moore",
                "ბობი მური"
              ]
            },
            {
              "id": "4bf64e04-982d-4203-af3e-df1541fd6ec4",
              "display": "კარლოს ალბერტო",
              "acceptedAnswers": [
                "Carlos Alberto",
                "Carlos Alberto Torres",
                "კარლოს ალბერტო"
              ]
            },
            {
              "id": "0b236c65-6209-4976-b315-e2173d40be8a",
              "display": "ფრანც ბეკენბაუერი",
              "acceptedAnswers": [
                "Franz Beckenbauer",
                "Beckenbauer",
                "Der Kaiser",
                "ფრანც ბეკენბაუერი"
              ]
            },
            {
              "id": "7d445ceb-4765-4ada-9cea-efb2b40b10b3",
              "display": "დანიელ პასარელა",
              "acceptedAnswers": [
                "Daniel Passarella",
                "Passarella",
                "დანიელ პასარელა"
              ]
            },
            {
              "id": "0328c7b6-ad3e-4a91-ac20-68f5a039b49f",
              "display": "დინო ძოფი",
              "acceptedAnswers": [
                "Dino Zoff",
                "Zoff",
                "დინო ძოფი"
              ]
            },
            {
              "id": "d65a8d36-6dfd-4302-bd72-820689cb07e8",
              "display": "დიეგო მარადონა",
              "acceptedAnswers": [
                "Diego Maradona",
                "Maradona",
                "El Diego",
                "დიეგო მარადონა"
              ]
            },
            {
              "id": "30dbdf79-f4f7-4b39-a1c5-5822497cd20b",
              "display": "ლოთარ მათეუსი",
              "acceptedAnswers": [
                "Lothar Matthaus",
                "Matthaus",
                "ლოთარ მათეუსი"
              ]
            },
            {
              "id": "c2fe8b02-5551-4ef1-8b09-802f4d2bdc9b",
              "display": "დუნგა",
              "acceptedAnswers": [
                "Dunga",
                "Carlos Caetano Bledorn Verri",
                "დუნგა"
              ]
            },
            {
              "id": "ccc447c4-a8b5-47f3-8dc3-a5ff70dd31dc",
              "display": "დიდიე დეშამი",
              "acceptedAnswers": [
                "Didier Deschamps",
                "Deschamps",
                "დიდიე დეშამი"
              ]
            },
            {
              "id": "2d4d3be7-cea9-481b-8a58-5296192ed5ce",
              "display": "კაფუ",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "40a23e8e-b060-4d17-ad8b-1157c3699b9e",
              "display": "ფაბიო კანავარო",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-2",
          "category": "მსოფლიო ჩემპიონატი",
          "prompt": "ყველა მოთამაშე, რომელმაც ფიფას მსოფლიო ჩემპიონატი 2-ჯერ ან მეტჯერ მოიგო",
          "answerGroups": [
            {
              "id": "a6802d9d-b9af-42c6-aaa1-3e4f369c4dc8",
              "display": "პელე",
              "acceptedAnswers": [
                "Pele",
                "Edson Arantes do Nascimento",
                "პელე"
              ]
            },
            {
              "id": "8d65c7ca-8974-4379-bdf4-05345d9a2aa4",
              "display": "ბელინი",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "9a792ec4-4c8c-4220-99e2-420de24711a7",
              "display": "კაფუ",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "c9666d25-5400-4364-baf8-a83c093590dc",
              "display": "კასტილიო",
              "acceptedAnswers": [
                "Castilho",
                "Carlos Jose Castilho",
                "კასტილიო"
              ]
            },
            {
              "id": "2b86138e-3128-4b09-b4a3-bb7a83ca608a",
              "display": "დიდი",
              "acceptedAnswers": [
                "Didi",
                "Waldyr Pereira",
                "დიდი"
              ]
            },
            {
              "id": "c0e147e7-ed58-45ed-8489-acb3e1123320",
              "display": "ჯალმა სანტოსი",
              "acceptedAnswers": [
                "Djalma Santos",
                "Santos",
                "ჯალმა სანტოსი"
              ]
            },
            {
              "id": "b6cf6fc4-39ac-46ab-a0be-5dc76b798f9d",
              "display": "გარინჩა",
              "acceptedAnswers": [
                "Garrincha",
                "Manuel Francisco dos Santos",
                "გარინჩა"
              ]
            },
            {
              "id": "fd09e5c4-ff77-4d3e-ad27-621de3e336d9",
              "display": "ჟილმარი",
              "acceptedAnswers": [
                "Gilmar",
                "Gylmar dos Santos Neves",
                "ჟილმარი"
              ]
            },
            {
              "id": "eb674d1a-116a-4783-85b4-70b49b562c64",
              "display": "მაურო",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "95e22f8d-49f7-4ca1-94c0-c8b389eff7e5",
              "display": "ნილტონ სანტოსი",
              "acceptedAnswers": [
                "Nilton Santos",
                "Santos",
                "ნილტონ სანტოსი"
              ]
            },
            {
              "id": "f4250d72-0ff3-44c3-9c4e-54eada796605",
              "display": "პეპე",
              "acceptedAnswers": [
                "Pepe",
                "Jose Macia",
                "პეპე"
              ]
            },
            {
              "id": "ce92005b-b05e-4b0b-9c22-d517693e8d6d",
              "display": "რონალდო",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "bfa20c3b-49be-4232-9bea-92e532908593",
              "display": "ვავა",
              "acceptedAnswers": [
                "Vava",
                "Edvaldo Izidio Neto",
                "ვავა"
              ]
            },
            {
              "id": "492209b5-ae77-4a9c-ab31-3f81454a5a63",
              "display": "ზაგალო",
              "acceptedAnswers": [
                "Zagallo",
                "Mario Zagallo",
                "ზაგალო"
              ]
            },
            {
              "id": "e6891cd2-29d1-474f-88e6-082dd27aacbe",
              "display": "ზიტო",
              "acceptedAnswers": [
                "Zito",
                "Jose Ely de Miranda",
                "ზიტო"
              ]
            },
            {
              "id": "033eaaa9-cc2e-4209-9623-11564432b647",
              "display": "ჯოვანი ფერარი",
              "acceptedAnswers": [
                "Giovanni Ferrari",
                "Ferrari",
                "ჯოვანი ფერარი"
              ]
            },
            {
              "id": "66e2eddc-3a38-4db7-9667-7ca6eeb92b55",
              "display": "გუიდო მასეტი",
              "acceptedAnswers": [
                "Guido Masetti",
                "Masetti",
                "გუიდო მასეტი"
              ]
            },
            {
              "id": "5ba9e187-1664-4637-8ed0-8a9712718342",
              "display": "ჯუზეპე მეაცა",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-3",
          "category": "მსოფლიო ჩემპიონატი",
          "prompt": "ყველა ქვეყანა, რომელმაც 2002 წლიდან ფიფას მსოფლიო ჩემპიონატის ნახევარფინალს მიაღწია",
          "answerGroups": [
            {
              "id": "03e9926b-1b45-4de5-a506-728ed530cdbe",
              "display": "ბრაზილია",
              "acceptedAnswers": [
                "Brazil",
                "ბრაზილია"
              ]
            },
            {
              "id": "a025db72-e262-4ff0-adf9-412001d97e72",
              "display": "გერმანია",
              "acceptedAnswers": [
                "Germany",
                "გერმანია"
              ]
            },
            {
              "id": "9bd41960-66bc-4d88-8e4c-9bbb67e57cc1",
              "display": "თურქეთი",
              "acceptedAnswers": [
                "Turkey",
                "თურქეთი"
              ]
            },
            {
              "id": "5168d3d6-042e-491d-94ed-cb955ea17ad6",
              "display": "სამხრეთ კორეა",
              "acceptedAnswers": [
                "South Korea",
                "Korea Republic",
                "სამხრეთ კორეა"
              ]
            },
            {
              "id": "a6bdbdaf-a2b1-41ea-8ac4-b5a1734407f5",
              "display": "იტალია",
              "acceptedAnswers": [
                "Italy",
                "იტალია"
              ]
            },
            {
              "id": "d31e6eed-ec51-4b72-9566-e16a5bb6ca39",
              "display": "საფრანგეთი",
              "acceptedAnswers": [
                "France",
                "საფრანგეთი"
              ]
            },
            {
              "id": "f0856e5a-317a-4e23-84be-7cb31a3cafe4",
              "display": "პორტუგალია",
              "acceptedAnswers": [
                "Portugal",
                "პორტუგალია"
              ]
            },
            {
              "id": "e9f42a16-feec-47e5-833e-e981d50c1d7d",
              "display": "ესპანეთი",
              "acceptedAnswers": [
                "Spain",
                "ესპანეთი"
              ]
            },
            {
              "id": "3c1a2990-1847-459c-a4f6-52b082ebc6b9",
              "display": "ნიდერლანდები",
              "acceptedAnswers": [
                "Netherlands",
                "ნიდერლანდები"
              ]
            },
            {
              "id": "371c42c6-18cc-4c3c-b730-401152f4b022",
              "display": "ურუგვაი",
              "acceptedAnswers": [
                "Uruguay",
                "ურუგვაი"
              ]
            },
            {
              "id": "70619804-d46a-4120-acab-00e97b8095d1",
              "display": "არგენტინა",
              "acceptedAnswers": [
                "Argentina",
                "არგენტინა"
              ]
            },
            {
              "id": "e437d383-6847-4b69-bd7a-36d8303731b5",
              "display": "ხორვატია",
              "acceptedAnswers": [
                "Croatia",
                "ხორვატია"
              ]
            },
            {
              "id": "04d95f17-ea43-4c74-b5cf-68c58e3cb7bb",
              "display": "ბელგია",
              "acceptedAnswers": [
                "Belgium",
                "ბელგია"
              ]
            },
            {
              "id": "a11d2b5b-4e85-4db4-bea9-e83be19d2df9",
              "display": "ინგლისი",
              "acceptedAnswers": [
                "England",
                "ინგლისი"
              ]
            },
            {
              "id": "02af830a-473d-4021-bd28-4a937a00ff50",
              "display": "მაროკო",
              "acceptedAnswers": [
                "Morocco",
                "მაროკო"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-4",
          "category": "მსოფლიო ჩემპიონატი",
          "prompt": "ყველა მოთამაშე, რომელმაც 1990 წლიდან ფიფას მსოფლიო ჩემპიონატის ერთ მატჩში 3 ან მეტი გოლი გაიტანა",
          "answerGroups": [
            {
              "id": "71cd73b1-bd60-4f7a-a210-c97ad53bbc17",
              "display": "მიჩელი",
              "acceptedAnswers": [
                "Michel",
                "Jose Miguel Gonzalez Martin del Campo",
                "მიჩელი"
              ]
            },
            {
              "id": "f3a874ed-d2db-444a-8633-748a82dd2d3a",
              "display": "ტომაშ სკუჰრავი",
              "acceptedAnswers": [
                "Tomas Skuhravy",
                "Skuhravy",
                "ტომაშ სკუჰრავი"
              ]
            },
            {
              "id": "1c04b4e7-c43a-4685-a976-2c383c7d587e",
              "display": "ოლეგ სალენკო",
              "acceptedAnswers": [
                "Oleg Salenko",
                "Salenko",
                "ოლეგ სალენკო"
              ]
            },
            {
              "id": "28769775-2ad7-4330-ae7e-d667718f8b28",
              "display": "გაბრიელ ბატისტუტა",
              "acceptedAnswers": [
                "Gabriel Batistuta",
                "Batistuta",
                "Batigol",
                "გაბრიელ ბატისტუტა"
              ]
            },
            {
              "id": "fc76787c-f37a-4508-b640-0dbb29fb5237",
              "display": "პაულეტა",
              "acceptedAnswers": [
                "Pauleta",
                "Pedro Pauleta",
                "პაულეტა"
              ]
            },
            {
              "id": "9146a037-4053-460d-9db3-b8b2c5d08823",
              "display": "მიროსლავ კლოზე",
              "acceptedAnswers": [
                "Miroslav Klose",
                "Klose",
                "მიროსლავ კლოზე"
              ]
            },
            {
              "id": "771ab91c-1ee7-4069-8933-eac7fce62d5c",
              "display": "გონსალო იგუაინი",
              "acceptedAnswers": [
                "Gonzalo Higuain",
                "Higuain",
                "Pipita",
                "გონსალო იგუაინი"
              ]
            },
            {
              "id": "cd719e68-aa1c-4c21-901b-33cc41b4d734",
              "display": "თომას მიულერი",
              "acceptedAnswers": [
                "Thomas Muller",
                "Muller",
                "თომას მიულერი"
              ]
            },
            {
              "id": "65891bc2-2c6f-4841-a2f1-5a3c36da0d4f",
              "display": "ჯერდან შაქირი",
              "acceptedAnswers": [
                "Xherdan Shaqiri",
                "Shaqiri",
                "ჯერდან შაქირი"
              ]
            },
            {
              "id": "db19fae4-8921-4825-9ee0-c877a6d0cba6",
              "display": "კრიშტიანუ რონალდუ",
              "acceptedAnswers": [
                "Cristiano Ronaldo",
                "Ronaldo",
                "CR7",
                "კრიშტიანუ რონალდუ"
              ]
            },
            {
              "id": "f30c1d95-1516-4c0a-87d9-345d8bc85d8c",
              "display": "ჰარი კეინი",
              "acceptedAnswers": [
                "Harry Kane",
                "Kane",
                "ჰარი კეინი"
              ]
            },
            {
              "id": "ec58c3bf-e780-4865-be09-c48e4a2cf2a0",
              "display": "კილიან მბაპე",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "1c34274d-8cb1-4738-8db2-ba581bb4d22b",
              "display": "გონსალუ რამოსი",
              "acceptedAnswers": [
                "Goncalo Ramos",
                "Ramos",
                "გონსალუ რამოსი"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-5",
          "category": "მსოფლიო ჩემპიონატი",
          "prompt": "ყველა მოთამაშე, რომელმაც 1998 წლიდან ფიფას მსოფლიო ჩემპიონატის ფინალში გოლი გაიტანა",
          "answerGroups": [
            {
              "id": "4a90e271-6272-4452-8643-5599833a0540",
              "display": "ზინედინ ზიდანი",
              "acceptedAnswers": [
                "Zinedine Zidane",
                "Zidane",
                "Zizou",
                "ზინედინ ზიდანი"
              ]
            },
            {
              "id": "1fd7a05a-9f15-4c1d-8428-a7b41c8e0403",
              "display": "ემანუელ პეტი",
              "acceptedAnswers": [
                "Emmanuel Petit",
                "Petit",
                "ემანუელ პეტი"
              ]
            },
            {
              "id": "101b0e9e-1fc7-4d74-9b85-e9a6b1242a3b",
              "display": "რონალდო",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "a9dea5f5-eb89-467b-b795-7cd63bec623a",
              "display": "მარკო მატერაცი",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "fbcafd6c-5d83-42c7-9b5c-3600ecaa0d2a",
              "display": "ანდრეს ინიესტა",
              "acceptedAnswers": [
                "Andres Iniesta",
                "Iniesta",
                "ანდრეს ინიესტა"
              ]
            },
            {
              "id": "05889171-f733-488d-a682-5b2dc882bb58",
              "display": "მარიო გიოტცე",
              "acceptedAnswers": [
                "Mario Gotze",
                "Gotze",
                "მარიო გიოტცე"
              ]
            },
            {
              "id": "cf222d7a-b66b-4573-a3ca-97001d8151c6",
              "display": "მარიო მანჯუკიჩი",
              "acceptedAnswers": [
                "Mario Mandzukic",
                "Mandzukic",
                "მარიო მანჯუკიჩი"
              ]
            },
            {
              "id": "fab16a9e-bbe4-4036-b1a1-9fba802eaf66",
              "display": "ივან პერიშიჩი",
              "acceptedAnswers": [
                "Ivan Perisic",
                "Perisic",
                "ივან პერიშიჩი"
              ]
            },
            {
              "id": "907a34c0-9175-42c9-a5b7-7295a06dc23a",
              "display": "ანტუან გრიზმანი",
              "acceptedAnswers": [
                "Antoine Griezmann",
                "Griezmann",
                "ანტუან გრიზმანი"
              ]
            },
            {
              "id": "5030357d-e1d9-45d1-a8f5-30290874fc2a",
              "display": "პოლ პოგბა",
              "acceptedAnswers": [
                "Paul Pogba",
                "Pogba",
                "პოლ პოგბა"
              ]
            },
            {
              "id": "34d9a023-1d08-4228-a511-27779f045fba",
              "display": "კილიან მბაპე",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "90b4aaa7-b31b-4015-88e7-61c0da99f1a6",
              "display": "ლიონელ მესი",
              "acceptedAnswers": [
                "Lionel Messi",
                "Messi",
                "Leo Messi",
                "ლიონელ მესი"
              ]
            },
            {
              "id": "444c701e-244e-4cdf-8de6-87c919d76cc4",
              "display": "ანხელ დი მარია",
              "acceptedAnswers": [
                "Angel Di Maria",
                "Di Maria",
                "ანხელ დი მარია"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-6",
          "category": "მსოფლიო ჩემპიონატი",
          "prompt": "ყველა მოთამაშე, რომელმაც 2006 წლის ფიფას მსოფლიო ჩემპიონატის ფინალში ითამაშა",
          "answerGroups": [
            {
              "id": "761f7add-4219-4682-b99a-3570d8fb51c6",
              "display": "ჯანლუიჯი ბუფონი",
              "acceptedAnswers": [
                "Gianluigi Buffon",
                "Buffon",
                "Gigi Buffon",
                "ჯანლუიჯი ბუფონი"
              ]
            },
            {
              "id": "aa05d9e9-abb4-4e90-a310-298f297ec57c",
              "display": "ჯანლუკა ძამბროტა",
              "acceptedAnswers": [
                "Gianluca Zambrotta",
                "Zambrotta",
                "ჯანლუკა ძამბროტა"
              ]
            },
            {
              "id": "04f12dd5-c4bc-4a83-b5e8-aa675a666545",
              "display": "ფაბიო კანავარო",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            },
            {
              "id": "4223940f-ca69-419e-bff4-8488f509b03e",
              "display": "მარკო მატერაცი",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "63269df2-6d7e-4e67-8ee7-fed83fc1153d",
              "display": "ფაბიო გროსო",
              "acceptedAnswers": [
                "Fabio Grosso",
                "Grosso",
                "ფაბიო გროსო"
              ]
            },
            {
              "id": "0e785189-efec-44ed-b9fc-a5e5cf18f725",
              "display": "მაურო კამორანეზი",
              "acceptedAnswers": [
                "Mauro Camoranesi",
                "Camoranesi",
                "მაურო კამორანეზი"
              ]
            },
            {
              "id": "88c61f53-3f51-406d-8a00-1d9197022777",
              "display": "ჯენარო გატუზო",
              "acceptedAnswers": [
                "Gennaro Gattuso",
                "Gattuso",
                "Rino Gattuso",
                "ჯენარო გატუზო"
              ]
            },
            {
              "id": "f868f04f-e985-4f22-8a54-ac3d345ed2e8",
              "display": "ანდრეა პირლო",
              "acceptedAnswers": [
                "Andrea Pirlo",
                "Pirlo",
                "ანდრეა პირლო"
              ]
            },
            {
              "id": "a2ec8927-287d-4a97-80bd-e7a7e8f8c6f9",
              "display": "სიმონე პეროტა",
              "acceptedAnswers": [
                "Simone Perrotta",
                "Perrotta",
                "სიმონე პეროტა"
              ]
            },
            {
              "id": "d6218bca-f2a6-4999-a38c-ae1f060248d1",
              "display": "ფრანჩესკო ტოტი",
              "acceptedAnswers": [
                "Francesco Totti",
                "Totti",
                "ფრანჩესკო ტოტი"
              ]
            },
            {
              "id": "8f80ea91-79d6-4278-be46-3c8e9b475419",
              "display": "ლუკა ტონი",
              "acceptedAnswers": [
                "Luca Toni",
                "Toni",
                "ლუკა ტონი"
              ]
            },
            {
              "id": "84f67da4-aacc-497e-aff2-1be764a3e97b",
              "display": "დანიელე დე როსი",
              "acceptedAnswers": [
                "Daniele De Rossi",
                "De Rossi",
                "დანიელე დე როსი"
              ]
            },
            {
              "id": "8a9e86f1-3914-4de2-a27a-c73465fc28ba",
              "display": "ვინჩენცო იაკვინტა",
              "acceptedAnswers": [
                "Vincenzo Iaquinta",
                "Iaquinta",
                "ვინჩენცო იაკვინტა"
              ]
            },
            {
              "id": "7934f4d9-1578-4d85-aa61-0f17611038c2",
              "display": "ალესანდრო დელ პიერო",
              "acceptedAnswers": [
                "Alessandro Del Piero",
                "Del Piero",
                "ალესანდრო დელ პიერო"
              ]
            },
            {
              "id": "fc938b4d-eb41-446e-82fc-032efa8f707f",
              "display": "ფაბიენ ბარტეზი",
              "acceptedAnswers": [
                "Fabien Barthez",
                "Barthez",
                "ფაბიენ ბარტეზი"
              ]
            },
            {
              "id": "0fa2d341-21cd-4fea-95f7-50d3742bdb0e",
              "display": "ვილი სანიოლი",
              "acceptedAnswers": [
                "Willy Sagnol",
                "Sagnol",
                "ვილი სანიოლი"
              ]
            },
            {
              "id": "b52d06b4-269e-4a1b-8ef8-f699d7bcaa55",
              "display": "ლილიან ტიურამი",
              "acceptedAnswers": [
                "Lilian Thuram",
                "Thuram",
                "ლილიან ტიურამი"
              ]
            },
            {
              "id": "daabef11-4158-404a-919c-1e26e7c841d3",
              "display": "უილიამ გალასი",
              "acceptedAnswers": [
                "William Gallas",
                "Gallas",
                "უილიამ გალასი"
              ]
            }
          ]
        }
      ]
    },
    "imposter": {
      "challengeType": "imposter",
      "title": "იმპოსტერი",
      "description": "მონიშნე ყველა სწორი პასუხი — მოერიდე იმპოსტერებს",
      "questionCount": 10,
      "secondsPerQuestion": 30,
      "questions": [
        {
          "id": "pool-im-1",
          "category": "იმპოსტერი",
          "difficulty": "hard",
          "prompt": "ამ მოთამაშეებიდან რომელმა მოხსნა ოფიციალურად მსოფლიო რეკორდი ყველაზე ძვირადღირებულ სატრანსფერო საფასურში თავისი კარიერის განმავლობაში?",
          "options": [
            {
              "id": "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
              "text": "ნეიმარი"
            },
            {
              "id": "8345d674-8713-4e71-9e71-33ad6fc41ca7",
              "text": "პოლ პოგბა"
            },
            {
              "id": "2082e185-aab4-4331-a5d4-07d00b36971d",
              "text": "გარეთ ბეილი"
            },
            {
              "id": "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
              "text": "კრიშტიანუ რონალდუ"
            },
            {
              "id": "8ef2ce16-488b-4ca1-ba94-db25b816de94",
              "text": "ზინედინ ზიდანი"
            },
            {
              "id": "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0",
              "text": "ლუიშ ფიგუ"
            },
            {
              "id": "855e1a76-3e79-4234-bffb-0ea77304e4b4",
              "text": "კილიან მბაპე"
            },
            {
              "id": "0ff5663a-f4c1-419c-b122-e1f89c0a1d41",
              "text": "ლიონელ მესი"
            },
            {
              "id": "8c7b9499-8d9f-483a-9d7a-6d2927abddcd",
              "text": "ერლინგ ჰოლანდი"
            },
            {
              "id": "f601f5af-ad31-4b7e-8a5f-a1cfaa647920",
              "text": "კევინ დე ბრუინი"
            }
          ],
          "correctOptionIds": [
            "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
            "8345d674-8713-4e71-9e71-33ad6fc41ca7",
            "2082e185-aab4-4331-a5d4-07d00b36971d",
            "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
            "8ef2ce16-488b-4ca1-ba94-db25b816de94",
            "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0"
          ]
        },
        {
          "id": "pool-im-2",
          "category": "იმპოსტერი",
          "difficulty": "hard",
          "prompt": "ამ მოთამაშეებიდან რომელმა მოიგო ფიფას პუშკაშის ჯილდო წლის ყველაზე ლამაზი გოლისთვის?",
          "options": [
            {
              "id": "1e941467-d22d-4788-883b-9005a09b9a31",
              "text": "კრიშტიანუ რონალდუ"
            },
            {
              "id": "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
              "text": "ნეიმარი"
            },
            {
              "id": "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
              "text": "ზლატან იბრაჰიმოვიჩი"
            },
            {
              "id": "9231e525-b0ee-410d-88f1-ac4b589b85b3",
              "text": "ხამეს როდრიგესი"
            },
            {
              "id": "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
              "text": "ოლივიე ჟირუ"
            },
            {
              "id": "8b5e358c-ad2e-47c8-9b3e-dc79d2268330",
              "text": "მოჰამედ სალაჰი"
            },
            {
              "id": "971c0f5d-f7ef-47c9-b49e-fdf3e216ff0a",
              "text": "ლიონელ მესი"
            },
            {
              "id": "209cc029-54cf-42b0-a3c7-5b97ac0f2a76",
              "text": "უეინ რუნი"
            },
            {
              "id": "c256f0bd-d46e-466e-acb9-82aee2b4f932",
              "text": "გარეთ ბეილი"
            },
            {
              "id": "f9192ce0-99cb-48d9-95de-9c5c8abaefdc",
              "text": "ლუის სუარესი"
            }
          ],
          "correctOptionIds": [
            "1e941467-d22d-4788-883b-9005a09b9a31",
            "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
            "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
            "9231e525-b0ee-410d-88f1-ac4b589b85b3",
            "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
            "8b5e358c-ad2e-47c8-9b3e-dc79d2268330"
          ]
        },
        {
          "id": "pool-im-3",
          "category": "იმპოსტერი",
          "difficulty": "medium",
          "prompt": "ამ მოთამაშეებიდან რომელს აქვს ჩატარებული ოფიციალური მატჩები როგორც ჩელსის, ისე არსენალის შემადგენლობაში?",
          "options": [
            {
              "id": "6b08478e-c982-43b6-8376-c7c221b97bdc",
              "text": "ეშლი კოული"
            },
            {
              "id": "6f109426-07e3-48c9-99af-b5d14695e83a",
              "text": "პეტრ ჩეხი"
            },
            {
              "id": "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
              "text": "ოლივიე ჟირუ"
            },
            {
              "id": "221f11ba-53da-4bc3-9417-79b799351963",
              "text": "სესკ ფაბრეგასი"
            },
            {
              "id": "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
              "text": "პიერ-ემერიკ ობამეიანგი"
            },
            {
              "id": "4bca8460-be51-4e6b-92c8-5d33cffcee0d",
              "text": "კაი ჰავერცი"
            },
            {
              "id": "5460a318-e4b8-4491-914d-9e504b4f18eb",
              "text": "ედენ აზარი"
            },
            {
              "id": "dc055843-a012-4f1a-9464-5c83da11c5b2",
              "text": "ფრენკ ლამპარდი"
            },
            {
              "id": "22998b99-33b7-405e-911b-b68eee1ac8c0",
              "text": "მესუთ ოზილი"
            },
            {
              "id": "30b280ed-1957-4d4d-a4f5-38fea489a124",
              "text": "ალექსის სანჩესი"
            }
          ],
          "correctOptionIds": [
            "6b08478e-c982-43b6-8376-c7c221b97bdc",
            "6f109426-07e3-48c9-99af-b5d14695e83a",
            "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
            "221f11ba-53da-4bc3-9417-79b799351963",
            "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
            "4bca8460-be51-4e6b-92c8-5d33cffcee0d"
          ]
        },
        {
          "id": "pool-im-4",
          "category": "იმპოსტერი",
          "difficulty": "medium",
          "prompt": "ამ მოთამაშეებიდან რომელმა გაიტანა 50 ან მეტი ოფიციალური გოლი თავისი ქვეყნის ეროვნულ ნაკრებში?",
          "options": [
            {
              "id": "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
              "text": "კრიშტიანუ რონალდუ"
            },
            {
              "id": "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
              "text": "ლიონელ მესი"
            },
            {
              "id": "ce07e566-501e-49e9-a084-6bca158b0ccd",
              "text": "რობერტ ლევანდოვსკი"
            },
            {
              "id": "f3062504-1861-4a55-9e62-07cfdd1d2db3",
              "text": "რომელუ ლუკაკუ"
            },
            {
              "id": "88222b36-997c-4665-8aa1-2cfd4b7969ff",
              "text": "ჰარი კეინი"
            },
            {
              "id": "202215ba-d933-41db-8f1d-9f3b8646bcc6",
              "text": "ნეიმარი"
            },
            {
              "id": "5b65f1c5-a06a-40bf-a903-e017e4476f33",
              "text": "კარიმ ბენზემა"
            },
            {
              "id": "23efa1b9-3f20-4b54-8e4a-222ae6d6f90f",
              "text": "სერხიო აგუერო"
            },
            {
              "id": "0b25bd03-0772-4bff-bffe-27e2e4918b30",
              "text": "ედენ აზარი"
            },
            {
              "id": "bb5a3905-c255-4b67-ba47-6da2454fc87c",
              "text": "დიეგო მარადონა"
            }
          ],
          "correctOptionIds": [
            "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
            "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
            "ce07e566-501e-49e9-a084-6bca158b0ccd",
            "f3062504-1861-4a55-9e62-07cfdd1d2db3",
            "88222b36-997c-4665-8aa1-2cfd4b7969ff",
            "202215ba-d933-41db-8f1d-9f3b8646bcc6"
          ]
        },
        {
          "id": "pool-im-5",
          "category": "იმპოსტერი",
          "difficulty": "hard",
          "prompt": "ამ მოთამაშეებიდან რომელმა მოიგო ოქროს ბურთი რეალ მადრიდში თამაშის დროს?",
          "options": [
            {
              "id": "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
              "text": "კრიშტიანუ რონალდუ"
            },
            {
              "id": "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
              "text": "ლუკა მოდრიჩი"
            },
            {
              "id": "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
              "text": "კარიმ ბენზემა"
            },
            {
              "id": "3373a54d-5c3b-43e3-a198-d231f6f5103a",
              "text": "ლუიშ ფიგუ"
            },
            {
              "id": "ba6c9db0-b437-45e5-9d7b-e49062124e06",
              "text": "რონალდო ნაზარიო"
            },
            {
              "id": "80d51981-d426-4ccf-904e-e6c6a0cff56a",
              "text": "ფაბიო კანავარო"
            },
            {
              "id": "7c35cd7c-3794-420a-b138-d5960509f0b0",
              "text": "ზინედინ ზიდანი"
            },
            {
              "id": "36a0e56d-44c7-491c-9487-eb67d28a9b26",
              "text": "კაკა"
            },
            {
              "id": "81b9afd7-8b48-4585-a04a-66ab87ec1540",
              "text": "რაული"
            },
            {
              "id": "f3b6e339-ad21-40ec-aad9-c14f21f97ce8",
              "text": "გარეთ ბეილი"
            }
          ],
          "correctOptionIds": [
            "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
            "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
            "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
            "3373a54d-5c3b-43e3-a198-d231f6f5103a",
            "ba6c9db0-b437-45e5-9d7b-e49062124e06",
            "80d51981-d426-4ccf-904e-e6c6a0cff56a"
          ]
        },
        {
          "id": "pool-im-6",
          "category": "იმპოსტერი",
          "difficulty": "hard",
          "prompt": "ამ მოთამაშეებიდან რომელმა გაიტანა გოლი ლივერპულისთვის უეფას ჩემპიონთა ლიგის ფინალში?",
          "options": [
            {
              "id": "86e4998d-4799-4cf1-a04d-0c124335b490",
              "text": "სტივენ ჯერარდი"
            },
            {
              "id": "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
              "text": "ჩაბი ალონსო"
            },
            {
              "id": "fc83e7da-54d8-42e4-93bc-5dcf78870902",
              "text": "ვლადიმირ შმიცერი"
            },
            {
              "id": "23776345-2186-469a-bdd0-f12af53ca238",
              "text": "მოჰამედ სალაჰი"
            },
            {
              "id": "65f09cd2-5a27-49fc-b32a-b44e96126236",
              "text": "დივოკ ორიგი"
            },
            {
              "id": "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47",
              "text": "სადიო მანე"
            },
            {
              "id": "c569d08d-5fb2-478d-b6d1-4b8d48b78a17",
              "text": "რობერტო ფირმინო"
            },
            {
              "id": "5879509b-72ac-42b8-bb12-6832d49d0ec3",
              "text": "ფერნანდო ტორესი"
            },
            {
              "id": "1b42316a-9565-4ac4-a9e0-e66ee915715a",
              "text": "ლუის სუარესი"
            },
            {
              "id": "e11e081e-4cbf-41a3-8ed6-782653ffc317",
              "text": "მაიკლ ოუენი"
            }
          ],
          "correctOptionIds": [
            "86e4998d-4799-4cf1-a04d-0c124335b490",
            "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
            "fc83e7da-54d8-42e4-93bc-5dcf78870902",
            "23776345-2186-469a-bdd0-f12af53ca238",
            "65f09cd2-5a27-49fc-b32a-b44e96126236",
            "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47"
          ]
        },
        {
          "id": "pool-im-7",
          "category": "იმპოსტერი",
          "difficulty": "medium",
          "prompt": "ამ კლუბებიდან რომელმა მოიგო ინგლისის პრემიერ ლიგა (1992/93 წლების რებრენდინგის შემდეგ)?",
          "options": [
            {
              "id": "db293312-8add-438e-94d4-79052af8761f",
              "text": "ბლექბერნ როვერსი"
            },
            {
              "id": "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
              "text": "ლესტერ სიტი"
            },
            {
              "id": "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
              "text": "ჩელსი"
            },
            {
              "id": "11e8c495-80b3-4319-be48-ce20ab4b80d6",
              "text": "მანჩესტერ სიტი"
            },
            {
              "id": "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
              "text": "არსენალი"
            },
            {
              "id": "89310ddd-157b-4d0d-8a1b-ff892c086273",
              "text": "ლივერპული"
            },
            {
              "id": "893d9e78-6ea4-49a2-b453-6214fa5cd9ed",
              "text": "ნიუკასლ იუნაიტედი"
            },
            {
              "id": "875f7e24-76e7-43a9-a417-8a6e93b2ed7b",
              "text": "ტოტენჰემ ჰოტსპური"
            },
            {
              "id": "17d3f902-c6c8-4a12-a2ce-beb729941ac0",
              "text": "ასტონ ვილა"
            },
            {
              "id": "b79019a1-6b6a-47c5-b681-f511d530153f",
              "text": "ევერტონი"
            }
          ],
          "correctOptionIds": [
            "db293312-8add-438e-94d4-79052af8761f",
            "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
            "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
            "11e8c495-80b3-4319-be48-ce20ab4b80d6",
            "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
            "89310ddd-157b-4d0d-8a1b-ff892c086273"
          ]
        },
        {
          "id": "pool-im-8",
          "category": "იმპოსტერი",
          "difficulty": "hard",
          "prompt": "ამ მოთამაშეებიდან რომელმა მოიგო ევროპის ოქროს ბიჭის (Golden Boy) ჯილდო?",
          "options": [
            {
              "id": "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
              "text": "უეინ რუნი"
            },
            {
              "id": "d5065fb1-e01e-4fb7-a303-05081ecc936d",
              "text": "ლიონელ მესი"
            },
            {
              "id": "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
              "text": "კილიან მბაპე"
            },
            {
              "id": "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
              "text": "ერლინგ ჰოლანდი"
            },
            {
              "id": "71e512eb-dcb6-41f9-8a99-e781a0864271",
              "text": "პედრი"
            },
            {
              "id": "3b2ca30a-c068-4fca-8811-423f7a7d0c63",
              "text": "ჯუდ ბელინგემი"
            },
            {
              "id": "df25562a-cfad-496d-9513-743d0437a904",
              "text": "კრიშტიანუ რონალდუ"
            },
            {
              "id": "973489f8-7600-4ce8-b689-fe8733c29840",
              "text": "ნეიმარი"
            },
            {
              "id": "ebb960ef-f3da-456a-96cc-f3f03c1e85f2",
              "text": "ჰარი კეინი"
            },
            {
              "id": "577bdb16-e146-43b8-8838-87e3ad803754",
              "text": "კევინ დე ბრუინი"
            }
          ],
          "correctOptionIds": [
            "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
            "d5065fb1-e01e-4fb7-a303-05081ecc936d",
            "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
            "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
            "71e512eb-dcb6-41f9-8a99-e781a0864271",
            "3b2ca30a-c068-4fca-8811-423f7a7d0c63"
          ]
        },
        {
          "id": "pool-im-9",
          "category": "იმპოსტერი",
          "difficulty": "easy",
          "prompt": "ამ მოთამაშეებიდან რომელს აქვს ჩატარებული ოფიციალური მატჩი არსენალის შემადგენლობაში?",
          "options": [
            {
              "id": "159c9f94-2e3b-42fb-b1c2-1c159896842d",
              "text": "სესკ ფაბრეგასი"
            },
            {
              "id": "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
              "text": "რობინ ვან პერსი"
            },
            {
              "id": "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
              "text": "ეშლი კოული"
            },
            {
              "id": "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
              "text": "სამირ ნასრი"
            },
            {
              "id": "d204d645-b169-45b6-b923-188033a60b07",
              "text": "ოლივიე ჟირუ"
            },
            {
              "id": "6793ba14-c1ef-4432-a891-cecf3d210832",
              "text": "ალექსის სანჩესი"
            },
            {
              "id": "e0b71616-2ff1-4cc3-af4a-20256fd12a11",
              "text": "გარეთ ბეილი"
            },
            {
              "id": "a1ff7a09-866f-4c04-b7ee-454ef1c38c07",
              "text": "ლუკა მოდრიჩი"
            },
            {
              "id": "cca56fc4-9811-43b4-bfdd-a264323f38b6",
              "text": "ედენ აზარი"
            },
            {
              "id": "f3075652-7e6c-48a2-b909-603c9f2bc905",
              "text": "კევინ დე ბრუინი"
            }
          ],
          "correctOptionIds": [
            "159c9f94-2e3b-42fb-b1c2-1c159896842d",
            "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
            "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
            "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
            "d204d645-b169-45b6-b923-188033a60b07",
            "6793ba14-c1ef-4432-a891-cecf3d210832"
          ]
        },
        {
          "id": "pool-im-10",
          "category": "იმპოსტერი",
          "difficulty": "medium",
          "prompt": "ამ ეროვნული ნაკრებებიდან რომელმა მოიგო უეფას ევროპის ჩემპიონატი (ევრო)?",
          "options": [
            {
              "id": "dd7649d9-19c7-4209-b043-1fca69c5c604",
              "text": "იტალია"
            },
            {
              "id": "0a7860ce-6642-49e8-9e32-7d8784beae52",
              "text": "პორტუგალია"
            },
            {
              "id": "023626b1-d025-421d-871d-e1af8387bc79",
              "text": "ნიდერლანდები"
            },
            {
              "id": "c81935a6-26fd-4175-84ee-a6271dd8063f",
              "text": "საბერძნეთი"
            },
            {
              "id": "087b074e-ec0d-4140-9cb3-f67ef72fe091",
              "text": "დანია"
            },
            {
              "id": "85249799-7726-4e18-9754-052dec852365",
              "text": "ესპანეთი"
            },
            {
              "id": "74c71a4d-3b05-4690-93a3-a61ecc9ae098",
              "text": "ინგლისი"
            },
            {
              "id": "bee6aa86-fa7d-4e22-beae-4bde2962a19a",
              "text": "ბელგია"
            },
            {
              "id": "2d36cf35-d987-42aa-a672-4e7a99f8fce5",
              "text": "ხორვატია"
            },
            {
              "id": "2225dfa8-2a85-4cd7-b249-0d9a923804db",
              "text": "შვედეთი"
            }
          ],
          "correctOptionIds": [
            "dd7649d9-19c7-4209-b043-1fca69c5c604",
            "0a7860ce-6642-49e8-9e32-7d8784beae52",
            "023626b1-d025-421d-871d-e1af8387bc79",
            "c81935a6-26fd-4175-84ee-a6271dd8063f",
            "087b074e-ec0d-4140-9cb3-f67ef72fe091",
            "85249799-7726-4e18-9754-052dec852365"
          ]
        }
      ]
    },
    "careerPath": {
      "challengeType": "careerPath",
      "title": "კარიერის გზა",
      "description": "გამოიცანი ფეხბურთელი მისი ტრანსფერების ისტორიით",
      "questionCount": 10,
      "secondsPerQuestion": 25,
      "questions": [
        {
          "id": "pool-cp-1",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "easy",
          "prompt": "ვისი კარიერული გზაა ეს?",
          "clubs": [
            "საუთჰემპტონი",
            "ტოტენჰემ ჰოტსპური",
            "რეალ მადრიდი",
            "ლოს-ანჯელესი"
          ],
          "displayAnswer": "გარეთ ბეილი",
          "acceptedAnswers": [
            "Gareth Bale",
            "Bale",
            "გარეთ ბეილი",
            "Gareth",
            "ბეილი",
            "გარეთ",
            "გარეთ ბეილ",
            "ბეილ"
          ]
        },
        {
          "id": "pool-cp-2",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "ვისი კარიერული გზაა ეს?",
          "clubs": [
            "შალკე 04",
            "ვერდერი",
            "რეალ მადრიდი",
            "არსენალი",
            "ფენერბაჰჩე",
            "ბაშაქშეჰირი"
          ],
          "displayAnswer": "მესუთ ოზილი",
          "acceptedAnswers": [
            "Mesut Özil",
            "Ozil",
            "Oezil",
            "მესუთ ოზილი",
            "Mesut",
            "ოზილი",
            "მესუთ",
            "მესუთ ოზილ",
            "ოზილ",
            "Mesut Oezil"
          ]
        },
        {
          "id": "pool-cp-3",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "easy",
          "prompt": "ვისი კარიერული გზაა ეს?",
          "clubs": [
            "ზნიჩ პრუშკოვი",
            "ლეხ პოზნანი",
            "დორტმუნდის ბორუსია",
            "მიუნხენის ბაიერნი",
            "ბარსელონა"
          ],
          "displayAnswer": "რობერტ ლევანდოვსკი",
          "acceptedAnswers": [
            "Robert Lewandowski",
            "Lewandowski",
            "Lewy",
            "რობერტ ლევანდოვსკი",
            "Robert",
            "ლევანდოვსკი",
            "რობერტ",
            "რობერტ ლევანდოვსკ",
            "ლევანდოვსკ"
          ]
        },
        {
          "id": "pool-cp-4",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "easy",
          "prompt": "ვისი კარიერული გზაა ეს?",
          "clubs": [
            "ბარსელონა",
            "პარი სენ-ჟერმენი",
            "ინტერ მაიამი"
          ],
          "displayAnswer": "ლიონელ მესი",
          "acceptedAnswers": [
            "Lionel Messi",
            "Messi",
            "LM10",
            "ლიონელ მესი",
            "Lionel",
            "მესი",
            "ლიონელ",
            "ლიონელ მეს",
            "მეს"
          ]
        },
        {
          "id": "pool-cp-5",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "ვისი კარიერული გზაა ეს?",
          "clubs": [
            "გენკი",
            "ჩელსი",
            "ვერდერი",
            "ვოლფსბურგი",
            "მანჩესტერ სიტი",
            "ნაპოლი"
          ],
          "displayAnswer": "კევინ დე ბრუინი",
          "acceptedAnswers": [
            "Kevin De Bruyne",
            "De Bruyne",
            "KDB",
            "კევინ დე ბრუინი",
            "Bruyne",
            "Kevin",
            "დე ბრუინი",
            "ბრუინი",
            "კევინ",
            "კევინ დე ბრუინ",
            "დე ბრუინ",
            "ბრუინ"
          ]
        },
        {
          "id": "pool-cp-6",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "easy",
          "prompt": "ვისი კარიერული გზაა ეს?",
          "clubs": [
            "ბირმინგემ სიტი",
            "დორტმუნდის ბორუსია",
            "რეალ მადრიდი"
          ],
          "displayAnswer": "ჯუდ ბელინგემი",
          "acceptedAnswers": [
            "Jude Bellingham",
            "Bellingham",
            "ჯუდ ბელინგემი",
            "Jude",
            "ბელინგემი",
            "ჯუდ",
            "ჯუდ ბელინგემ",
            "ბელინგემ"
          ]
        },
        {
          "id": "pool-cp-7",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "easy",
          "prompt": "ვისი კარიერული გზაა ეს?",
          "clubs": [
            "ბრიუნე",
            "მოლდე",
            "რედ ბულ ზალცბურგი",
            "დორტმუნდის ბორუსია",
            "მანჩესტერ სიტი"
          ],
          "displayAnswer": "ერლინგ ჰოლანდი",
          "acceptedAnswers": [
            "Erling Haaland",
            "Haaland",
            "ერლინგ ჰოლანდი",
            "Erling",
            "ჰოლანდი",
            "ერლინგ",
            "ერლინგ ჰოლანდ",
            "ჰოლანდ"
          ]
        },
        {
          "id": "pool-cp-8",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "easy",
          "prompt": "ვისი კარიერული გზაა ეს?",
          "clubs": [
            "ტოტენჰემ ჰოტსპური",
            "ლეიტონ ორიენტი",
            "მილუოლი",
            "ლესტერ სიტი",
            "ნორვიჩ სიტი",
            "მიუნხენის ბაიერნი"
          ],
          "displayAnswer": "ჰარი კეინი",
          "acceptedAnswers": [
            "Harry Kane",
            "Kane",
            "ჰარი კეინი",
            "Harry",
            "კეინი",
            "ჰარი",
            "ჰარი კეინ",
            "კეინ",
            "ჰარ"
          ]
        },
        {
          "id": "pool-cp-9",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "ვისი კარიერული გზაა ეს?",
          "clubs": [
            "მიუნხენის ბაიერნი",
            "ბაიერ ლევერკუზენი",
            "რეალ მადრიდი"
          ],
          "displayAnswer": "ტონი კროოსი",
          "acceptedAnswers": [
            "Toni Kroos",
            "Kroos",
            "ტონი კროოსი",
            "Toni",
            "კროოსი",
            "ტონი",
            "ტონი კროოს",
            "კროოს",
            "ტონ"
          ]
        },
        {
          "id": "pool-cp-10",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "easy",
          "prompt": "ვისი კარიერული გზაა ეს?",
          "clubs": [
            "დინამო ზაგრები",
            "ზრინსკი მოსტარი",
            "ინტერ ზაპრეშიჩი",
            "ტოტენჰემ ჰოტსპური",
            "რეალ მადრიდი"
          ],
          "displayAnswer": "ლუკა მოდრიჩი",
          "acceptedAnswers": [
            "Luka Modrić",
            "Modric",
            "ლუკა მოდრიჩი",
            "Luka",
            "მოდრიჩი",
            "ლუკა",
            "ლუკა მოდრიჩ",
            "მოდრიჩ"
          ]
        }
      ]
    },
    "highLow": {
      "challengeType": "highLow",
      "title": "მეტი თუ ნაკლები",
      "description": "აირჩიე მეტი მნიშვნელობა და შეინარჩუნე ჯაჭვი",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-hl-1",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "medium",
          "prompt": "პრემიერ ლიგის ყველა დროის გოლები",
          "statLabel": "პრემიერ ლიგის ყველა დროის გოლები",
          "matchups": [
            {
              "id": "m0",
              "leftName": "მაიკლ ოუენი",
              "leftValue": 150,
              "rightName": "რობინ ვან პერსი",
              "rightValue": 144
            },
            {
              "id": "m1",
              "leftName": "მაიკლ ოუენი",
              "leftValue": 150,
              "rightName": "ჯერმეინ დეფო",
              "rightValue": 162
            },
            {
              "id": "m2",
              "leftName": "ტიერი ანრი",
              "leftValue": 175,
              "rightName": "ჯერმეინ დეფო",
              "rightValue": 162
            },
            {
              "id": "m3",
              "leftName": "ტიერი ანრი",
              "leftValue": 175,
              "rightName": "სერხიო აგუერო",
              "rightValue": 184
            },
            {
              "id": "m4",
              "leftName": "ენდრიუ კოული",
              "leftValue": 187,
              "rightName": "სერხიო აგუერო",
              "rightValue": 184
            }
          ]
        },
        {
          "id": "pool-hl-2",
          "category": "მსოფლიო ჩემპიონატი",
          "difficulty": "easy",
          "prompt": "უეფას ჩემპიონთა ლიგის ყველა დროის გოლები",
          "statLabel": "უეფას ჩემპიონთა ლიგის ყველა დროის გოლები",
          "matchups": [
            {
              "id": "m0",
              "leftName": "რუდ ვან ნისტელროი",
              "leftValue": 56,
              "rightName": "რაული",
              "rightValue": 71
            },
            {
              "id": "m1",
              "leftName": "კარიმ ბენზემა",
              "leftValue": 90,
              "rightName": "რაული",
              "rightValue": 71
            },
            {
              "id": "m2",
              "leftName": "კარიმ ბენზემა",
              "leftValue": 90,
              "rightName": "რობერტ ლევანდოვსკი",
              "rightValue": 94
            },
            {
              "id": "m3",
              "leftName": "ლიონელ მესი",
              "leftValue": 129,
              "rightName": "რობერტ ლევანდოვსკი",
              "rightValue": 94
            },
            {
              "id": "m4",
              "leftName": "ლიონელ მესი",
              "leftValue": 129,
              "rightName": "კრიშტიანუ რონალდუ",
              "rightValue": 140
            }
          ]
        }
      ]
    },
    "putInOrder": {
      "challengeType": "putInOrder",
      "title": "დაალაგე რიგზე",
      "description": "გადაათრიე და დაალაგე სწორი თანმიმდევრობით",
      "roundCount": 2,
      "itemsPerRound": 4,
      "rounds": [
        {
          "id": "pool-po-1",
          "category": "სერია A",
          "prompt": "დაალაგეთ ეს მოთამაშეები სერია A-ში ჩატარებული მატჩების რაოდენობის მიხედვით, უმცირესიდან.",
          "direction": "asc",
          "items": [
            {
              "id": "d8a6a6b5-d699-4e52-86f7-e6a21ca07709",
              "label": "გაბრიელ ბატისტუტა",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "9453f3c4-4681-48db-8b7d-aa133b0e0091",
              "label": "ალესანდრო დელ პიერო",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "3b147471-63f4-45a2-8071-418cbb618954",
              "label": "ფრანჩესკო ტოტი",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "822ce937-06f4-442a-812c-52614b737f5b",
              "label": "პაოლო მალდინი",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-2",
          "category": "მსოფლიო ჩემპიონატი სამხრეთ აფრიკა 2010",
          "prompt": "დაალაგეთ 2010 წლის მსოფლიო ჩემპიონატის სტადიონები მათი ოფიციალური ტევადობის მიხედვით (უდიდესიდან უმცირესამდე)",
          "direction": "desc",
          "items": [
            {
              "id": "015a242f-13db-4971-8327-c534aa3fc65f",
              "label": "ლოფტუს ვერსფელდის სტადიონი",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "e694e42b-f8ad-45d7-9382-50e4fd5b6233",
              "label": "კეიპტაუნის სტადიონი",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "6f926788-ec90-4fb0-8f37-efb61322da4d",
              "label": "როიალ ბაფოკენგის სტადიონი",
              "details": null,
              "emoji": null,
              "sortValue": 4
            },
            {
              "id": "078741dd-d88d-4163-bdbd-c1195a76b4a1",
              "label": "სოკერ სიტი",
              "details": null,
              "emoji": null,
              "sortValue": 1
            }
          ]
        },
        {
          "id": "pool-po-3",
          "category": "ოქროს ბურთი",
          "prompt": "დაალაგეთ ეს მოთამაშეები მათი ბოლო ოქროს ბურთის მოგების მიხედვით (უახლესიდან უძველესისკენ)",
          "direction": "desc",
          "items": [
            {
              "id": "d25f1f8c-373a-409c-89d5-230872bbf90e",
              "label": "ლიონელ მესი",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "2a3e26db-ccad-4710-8a5d-27dee1864d7c",
              "label": "ლუკა მოდრიჩი",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "cc3e7b9a-b219-4b31-bc98-624dc18b78c7",
              "label": "კაკა",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "467b7bbb-2037-4953-8861-612ce03fb345",
              "label": "ჯორჯ ვეა",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-4",
          "category": "10-იანი წლების ერა",
          "prompt": "დაალაგეთ ეს მოთამაშეები 2010-იანი წლების განმავლობაში მათი სატრანსფერო ღირებულების მიხედვით (მაღლიდან დაბლისკენ)",
          "direction": "desc",
          "items": [
            {
              "id": "5aa5f0bc-1369-4822-ab92-109b63916d93",
              "label": "ნეიმარი (პსჟ-ში)",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "0691cb88-2082-42f6-9e88-f0ec21ad382b",
              "label": "კილიან მბაპე (პსჟ-ში)",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "dde07dcb-64e9-4296-b3ea-996b4180fa62",
              "label": "პოლ პოგბა (მანჩესტერ იუნაიტედში)",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "b0d919d8-19bf-48c3-a875-bb817a202598",
              "label": "ალისონ ბეკერი (ლივერპულში)",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        }
      ]
    }
  },
  "es": {
    "trueFalse": {
      "challengeType": "trueFalse",
      "title": "Verdadero o falso futbolero",
      "description": "Di si cada afirmación de fútbol es verdadera o falsa",
      "questionCount": 10,
      "secondsPerQuestion": 15,
      "questions": [
        {
          "id": "pool-tf-1",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "La selección masculina de Italia no se clasificó para la Copa Mundial de la FIFA 2022 en Qatar.",
          "trueLabel": "Verdadero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-2",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "Gareth Bale marcó un gol de chilena en la final de la UEFA Champions League de 2018 contra el Liverpool.",
          "trueLabel": "Verdadero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-3",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "La primera Copa Mundial de la FIFA masculina en 1930 contó con exactamente 32 equipos participantes.",
          "trueLabel": "Verdadero",
          "falseLabel": "Falso",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-4",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "Portugal ganó la final de la Eurocopa 2016 a pesar de que Cristiano Ronaldo fue sustituido lesionado en la primera mitad.",
          "trueLabel": "Verdadero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-5",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "Brasil es el único país que ha participado en todos los torneos de la Copa Mundial de la FIFA masculina.",
          "trueLabel": "Verdadero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-6",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "Zlatan Ibrahimović ganó el título de la UEFA Champions League durante su etapa en el FC Barcelona.",
          "trueLabel": "Verdadero",
          "falseLabel": "Falso",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-7",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "Pep Guardiola ganó la Copa de Europa / UEFA Champions League como jugador y como entrenador con el FC Barcelona.",
          "trueLabel": "Verdadero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-8",
          "category": "Copa Mundial",
          "difficulty": "hard",
          "prompt": "La selección de Uruguay ha ganado la Copa América más veces que la selección de Brasil.",
          "trueLabel": "Verdadero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-9",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "El Manchester City ganó la Premier League inglesa con exactamente 100 puntos durante la temporada 2017-2018.",
          "trueLabel": "Verdadero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-10",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "La leyenda brasileña Pelé nunca jugó para un club europeo en su carrera profesional.",
          "trueLabel": "Verdadero",
          "falseLabel": "Falso",
          "correctAnswer": true
        }
      ]
    },
    "clues": {
      "challengeType": "clues",
      "title": "¿Quién soy?",
      "description": "Adivina al jugador por las pistas: menos pistas, más puntos",
      "questionCount": 5,
      "secondsPerClueStep": 12,
      "questions": [
        {
          "id": "pool-cl-1",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "displayAnswer": "Kaká",
          "acceptedAnswers": [
            "Kaka",
            "Ricardo Izecson dos Santos Leite",
            "კაკა",
            "რიკარდო იზეკსონ დოს სანტოს ლეიტე",
            "Kaká"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Comencé mi carrera en el São Paulo antes de mudarme a Europa en 2003."
            },
            {
              "type": "text",
              "content": "Proporcioné la impresionante asistencia de larga distancia a Hernán Crespo en la final de la Champions League de 2005 en Estambul."
            },
            {
              "type": "text",
              "content": "Fui galardonado con el Jugador Mundial de la FIFA y el Balón de Oro en 2007, el último jugador en ganarlo antes de la era Messi-Ronaldo."
            },
            {
              "type": "text",
              "content": "Gané la Champions League de 2007 con el AC Milan y más tarde me transferí al Real Madrid en 2009."
            },
            {
              "type": "text",
              "content": "Soy un mediapunta brasileño que usó la camiseta número 22 en el Milan y la número 8 en el Real Madrid, famoso por mi elegante regate."
            }
          ]
        },
        {
          "id": "pool-cl-2",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "displayAnswer": "Xavi",
          "acceptedAnswers": [
            "Xavi",
            "Xavi Hernández",
            "Xavi Hernandez",
            "ჩავი",
            "ჩავი ერნანდესი",
            "ხავი",
            "ხავი ერნანდესი"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Debuté con el primer equipo del FC Barcelona bajo las órdenes de Louis van Gaal en 1998."
            },
            {
              "type": "text",
              "content": "Registré 20 asistencias en una sola temporada de La Liga en 2008-09 y fui nombrado Jugador del Torneo de la Eurocopa 2008."
            },
            {
              "type": "text",
              "content": "Fui el metrónomo maestro del estilo \"tiki-taka\" tanto para el FC Barcelona como para España."
            },
            {
              "type": "text",
              "content": "Gané el Mundial en 2010 y dos Campeonatos de Europa consecutivos en 2008 y 2012."
            },
            {
              "type": "text",
              "content": "Soy un legendario centrocampista español que vistió el dorsal número 6 en el Barcelona y que más tarde regresó para dirigir al club."
            }
          ]
        },
        {
          "id": "pool-cl-3",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "displayAnswer": "Samuel Eto'o",
          "acceptedAnswers": [
            "Samuel Eto'o",
            "სამუელ ეტო'ო",
            "Eto'o",
            "Samuel",
            "ეტო'ო",
            "სამუელ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Fui fichado por el Real Madrid como jugador juvenil, pero pasé la mayor parte del tiempo cedido antes de prosperar en el Mallorca."
            },
            {
              "type": "text",
              "content": "Soy el único jugador en la historia en ganar dos tripletes europeos consecutivos con dos clubes diferentes (Barcelona en 2009 e Inter de Milán en 2010)."
            },
            {
              "type": "text",
              "content": "Marqué en dos finales distintas de la UEFA Champions League (2006 y 2009) para el FC Barcelona."
            },
            {
              "type": "text",
              "content": "Gané cuatro premios al Futbolista Africano del Año y la medalla de oro olímpica de 2000."
            },
            {
              "type": "text",
              "content": "Soy un legendario delantero camerunés que lideró el ataque del Barcelona, Inter de Milán y Chelsea."
            }
          ]
        },
        {
          "id": "pool-cl-4",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "displayAnswer": "Franck Ribery",
          "acceptedAnswers": [
            "Franck Ribery",
            "ფრანკ რიბერი",
            "Ribery",
            "Franck",
            "რიბერი",
            "ფრანკ",
            "ფრანკ რიბერ",
            "რიბერ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Jugué para el Boulogne, Alès, Brest, Metz y Galatasaray antes de fichar por el Marsella en 2005."
            },
            {
              "type": "text",
              "content": "Fui nombrado Jugador Francés del Año tres veces y terminé 3º en la votación del Balón de Oro de 2013."
            },
            {
              "type": "text",
              "content": "Pasé 12 temporadas en el Bayern de Múnich, ganando 9 títulos de Bundesliga y la Champions League de 2013."
            },
            {
              "type": "text",
              "content": "Formé la legendaria dupla de ataque \"Robbery\" con Arjen Robben."
            },
            {
              "type": "text",
              "content": "Soy un extremo francés conocido por mi cicatriz facial, mi velocidad explosiva y por llevar el número 7 en el Bayern de Múnich."
            }
          ]
        },
        {
          "id": "pool-cl-5",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "displayAnswer": "David Villa",
          "acceptedAnswers": [
            "David Villa",
            "დავიდ ვილია",
            "Villa",
            "David",
            "ვილია",
            "დავიდ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Comencé mi carrera en el Sporting Gijón y el Real Zaragoza antes de brillar en el Valencia de 2005 a 2010."
            },
            {
              "type": "text",
              "content": "Gané la Bota de Oro en la Eurocopa 2008 con 4 goles, mientras España ganaba el torneo."
            },
            {
              "type": "text",
              "content": "Marqué 5 goles en la Copa Mundial de la FIFA 2010, jugando un papel crucial en la victoria de España."
            },
            {
              "type": "text",
              "content": "Me transferí al Barcelona en 2010 y marqué un gol con efecto en la final de la Champions League de 2011 contra el Manchester United."
            },
            {
              "type": "text",
              "content": "Soy el máximo goleador histórico de España con 59 goles, apodado \"El Guaje\"."
            }
          ]
        }
      ]
    },
    "countdown": {
      "challengeType": "countdown",
      "title": "Contrarreloj futbolera",
      "description": "Nombra tantas respuestas correctas como puedas antes de que acabe el tiempo",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-cd-1",
          "category": "Copa Mundial",
          "prompt": "Todos los capitanes que levantaron el trofeo de la Copa Mundial de la FIFA",
          "answerGroups": [
            {
              "id": "641e6dd4-60f6-4a3c-9ba1-702591b9333c",
              "display": "Jose Nasazzi",
              "acceptedAnswers": [
                "Jose Nasazzi",
                "Nasazzi",
                "ხოსე ნასასი"
              ]
            },
            {
              "id": "787f3eb3-8e18-4b6f-8c37-00bab6dc2632",
              "display": "Gianpiero Combi",
              "acceptedAnswers": [
                "Gianpiero Combi",
                "Combi",
                "ჯანპიერო კომბი"
              ]
            },
            {
              "id": "97a8b60c-f2f9-43bc-97b0-565cf7a23296",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            },
            {
              "id": "0f48bae0-e9af-4a52-a577-f29df25ac5db",
              "display": "Obdulio Varela",
              "acceptedAnswers": [
                "Obdulio Varela",
                "Varela",
                "ობდულიო ვარელა"
              ]
            },
            {
              "id": "4390dd50-8720-4453-a757-09937d27a500",
              "display": "Fritz Walter",
              "acceptedAnswers": [
                "Fritz Walter",
                "Walter",
                "ფრიც ვალტერი"
              ]
            },
            {
              "id": "82294a5a-7626-4e60-9922-cb5ebce3a868",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "0ec7e730-261a-4156-bae5-92b24c2405f9",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "69809a40-8648-4d54-bacd-81ea14be10bf",
              "display": "Bobby Moore",
              "acceptedAnswers": [
                "Bobby Moore",
                "Moore",
                "ბობი მური"
              ]
            },
            {
              "id": "4bf64e04-982d-4203-af3e-df1541fd6ec4",
              "display": "Carlos Alberto",
              "acceptedAnswers": [
                "Carlos Alberto",
                "Carlos Alberto Torres",
                "კარლოს ალბერტო"
              ]
            },
            {
              "id": "0b236c65-6209-4976-b315-e2173d40be8a",
              "display": "Franz Beckenbauer",
              "acceptedAnswers": [
                "Franz Beckenbauer",
                "Beckenbauer",
                "Der Kaiser",
                "ფრანც ბეკენბაუერი"
              ]
            },
            {
              "id": "7d445ceb-4765-4ada-9cea-efb2b40b10b3",
              "display": "Daniel Passarella",
              "acceptedAnswers": [
                "Daniel Passarella",
                "Passarella",
                "დანიელ პასარელა"
              ]
            },
            {
              "id": "0328c7b6-ad3e-4a91-ac20-68f5a039b49f",
              "display": "Dino Zoff",
              "acceptedAnswers": [
                "Dino Zoff",
                "Zoff",
                "დინო ძოფი"
              ]
            },
            {
              "id": "d65a8d36-6dfd-4302-bd72-820689cb07e8",
              "display": "Diego Maradona",
              "acceptedAnswers": [
                "Diego Maradona",
                "Maradona",
                "El Diego",
                "დიეგო მარადონა"
              ]
            },
            {
              "id": "30dbdf79-f4f7-4b39-a1c5-5822497cd20b",
              "display": "Lothar Matthaus",
              "acceptedAnswers": [
                "Lothar Matthaus",
                "Matthaus",
                "ლოთარ მათეუსი"
              ]
            },
            {
              "id": "c2fe8b02-5551-4ef1-8b09-802f4d2bdc9b",
              "display": "Dunga",
              "acceptedAnswers": [
                "Dunga",
                "Carlos Caetano Bledorn Verri",
                "დუნგა"
              ]
            },
            {
              "id": "ccc447c4-a8b5-47f3-8dc3-a5ff70dd31dc",
              "display": "Didier Deschamps",
              "acceptedAnswers": [
                "Didier Deschamps",
                "Deschamps",
                "დიდიე დეშამი"
              ]
            },
            {
              "id": "2d4d3be7-cea9-481b-8a58-5296192ed5ce",
              "display": "Cafú",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ",
                "Cafú"
              ]
            },
            {
              "id": "40a23e8e-b060-4d17-ad8b-1157c3699b9e",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-2",
          "category": "Copa Mundial",
          "prompt": "Todos los jugadores que han ganado la Copa Mundial de la FIFA 2 o más veces",
          "answerGroups": [
            {
              "id": "a6802d9d-b9af-42c6-aaa1-3e4f369c4dc8",
              "display": "Pelé",
              "acceptedAnswers": [
                "Pele",
                "Edson Arantes do Nascimento",
                "პელე",
                "Pelé"
              ]
            },
            {
              "id": "8d65c7ca-8974-4379-bdf4-05345d9a2aa4",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "9a792ec4-4c8c-4220-99e2-420de24711a7",
              "display": "Cafú",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ",
                "Cafú"
              ]
            },
            {
              "id": "c9666d25-5400-4364-baf8-a83c093590dc",
              "display": "Castilho",
              "acceptedAnswers": [
                "Castilho",
                "Carlos Jose Castilho",
                "კასტილიო"
              ]
            },
            {
              "id": "2b86138e-3128-4b09-b4a3-bb7a83ca608a",
              "display": "Didi",
              "acceptedAnswers": [
                "Didi",
                "Waldyr Pereira",
                "დიდი"
              ]
            },
            {
              "id": "c0e147e7-ed58-45ed-8489-acb3e1123320",
              "display": "Djalma Santos",
              "acceptedAnswers": [
                "Djalma Santos",
                "Santos",
                "ჯალმა სანტოსი"
              ]
            },
            {
              "id": "b6cf6fc4-39ac-46ab-a0be-5dc76b798f9d",
              "display": "Garrincha",
              "acceptedAnswers": [
                "Garrincha",
                "Manuel Francisco dos Santos",
                "გარინჩა"
              ]
            },
            {
              "id": "fd09e5c4-ff77-4d3e-ad27-621de3e336d9",
              "display": "Gilmar",
              "acceptedAnswers": [
                "Gilmar",
                "Gylmar dos Santos Neves",
                "ჟილმარი"
              ]
            },
            {
              "id": "eb674d1a-116a-4783-85b4-70b49b562c64",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "95e22f8d-49f7-4ca1-94c0-c8b389eff7e5",
              "display": "Nilton Santos",
              "acceptedAnswers": [
                "Nilton Santos",
                "Santos",
                "ნილტონ სანტოსი"
              ]
            },
            {
              "id": "f4250d72-0ff3-44c3-9c4e-54eada796605",
              "display": "Pepe",
              "acceptedAnswers": [
                "Pepe",
                "Jose Macia",
                "პეპე"
              ]
            },
            {
              "id": "ce92005b-b05e-4b0b-9c22-d517693e8d6d",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "bfa20c3b-49be-4232-9bea-92e532908593",
              "display": "Vavá",
              "acceptedAnswers": [
                "Vava",
                "Edvaldo Izidio Neto",
                "ვავა",
                "Vavá"
              ]
            },
            {
              "id": "492209b5-ae77-4a9c-ab31-3f81454a5a63",
              "display": "Zagallo",
              "acceptedAnswers": [
                "Zagallo",
                "Mario Zagallo",
                "ზაგალო"
              ]
            },
            {
              "id": "e6891cd2-29d1-474f-88e6-082dd27aacbe",
              "display": "Zito",
              "acceptedAnswers": [
                "Zito",
                "Jose Ely de Miranda",
                "ზიტო"
              ]
            },
            {
              "id": "033eaaa9-cc2e-4209-9623-11564432b647",
              "display": "Giovanni Ferrari",
              "acceptedAnswers": [
                "Giovanni Ferrari",
                "Ferrari",
                "ჯოვანი ფერარი"
              ]
            },
            {
              "id": "66e2eddc-3a38-4db7-9667-7ca6eeb92b55",
              "display": "Guido Masetti",
              "acceptedAnswers": [
                "Guido Masetti",
                "Masetti",
                "გუიდო მასეტი"
              ]
            },
            {
              "id": "5ba9e187-1664-4637-8ed0-8a9712718342",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-3",
          "category": "Copa Mundial",
          "prompt": "Todas las naciones que alcanzaron las semifinales de la Copa Mundial de la FIFA desde 2002",
          "answerGroups": [
            {
              "id": "03e9926b-1b45-4de5-a506-728ed530cdbe",
              "display": "Brasil",
              "acceptedAnswers": [
                "Brazil",
                "ბრაზილია",
                "Brasil"
              ]
            },
            {
              "id": "a025db72-e262-4ff0-adf9-412001d97e72",
              "display": "Alemania",
              "acceptedAnswers": [
                "Germany",
                "გერმანია",
                "Alemania"
              ]
            },
            {
              "id": "9bd41960-66bc-4d88-8e4c-9bbb67e57cc1",
              "display": "Turquía",
              "acceptedAnswers": [
                "Turkey",
                "თურქეთი",
                "Turquía"
              ]
            },
            {
              "id": "5168d3d6-042e-491d-94ed-cb955ea17ad6",
              "display": "Corea del Sur",
              "acceptedAnswers": [
                "South Korea",
                "Korea Republic",
                "სამხრეთ კორეა",
                "Corea del Sur"
              ]
            },
            {
              "id": "a6bdbdaf-a2b1-41ea-8ac4-b5a1734407f5",
              "display": "Italia",
              "acceptedAnswers": [
                "Italy",
                "იტალია",
                "Italia"
              ]
            },
            {
              "id": "d31e6eed-ec51-4b72-9566-e16a5bb6ca39",
              "display": "Francia",
              "acceptedAnswers": [
                "France",
                "საფრანგეთი",
                "Francia"
              ]
            },
            {
              "id": "f0856e5a-317a-4e23-84be-7cb31a3cafe4",
              "display": "Portugal",
              "acceptedAnswers": [
                "Portugal",
                "პორტუგალია"
              ]
            },
            {
              "id": "e9f42a16-feec-47e5-833e-e981d50c1d7d",
              "display": "España",
              "acceptedAnswers": [
                "Spain",
                "ესპანეთი",
                "España"
              ]
            },
            {
              "id": "3c1a2990-1847-459c-a4f6-52b082ebc6b9",
              "display": "Países Bajos",
              "acceptedAnswers": [
                "Netherlands",
                "ნიდერლანდები",
                "Países Bajos"
              ]
            },
            {
              "id": "371c42c6-18cc-4c3c-b730-401152f4b022",
              "display": "Uruguay",
              "acceptedAnswers": [
                "Uruguay",
                "ურუგვაი"
              ]
            },
            {
              "id": "70619804-d46a-4120-acab-00e97b8095d1",
              "display": "Argentina",
              "acceptedAnswers": [
                "Argentina",
                "არგენტინა"
              ]
            },
            {
              "id": "e437d383-6847-4b69-bd7a-36d8303731b5",
              "display": "Croacia",
              "acceptedAnswers": [
                "Croatia",
                "ხორვატია",
                "Croacia"
              ]
            },
            {
              "id": "04d95f17-ea43-4c74-b5cf-68c58e3cb7bb",
              "display": "Bélgica",
              "acceptedAnswers": [
                "Belgium",
                "ბელგია",
                "Bélgica"
              ]
            },
            {
              "id": "a11d2b5b-4e85-4db4-bea9-e83be19d2df9",
              "display": "Inglaterra",
              "acceptedAnswers": [
                "England",
                "ინგლისი",
                "Inglaterra"
              ]
            },
            {
              "id": "02af830a-473d-4021-bd28-4a937a00ff50",
              "display": "Marruecos",
              "acceptedAnswers": [
                "Morocco",
                "მაროკო",
                "Marruecos"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-4",
          "category": "Copa Mundial",
          "prompt": "Todos los jugadores que marcaron 3 o más goles en un solo partido de la Copa Mundial de la FIFA desde 1990",
          "answerGroups": [
            {
              "id": "71cd73b1-bd60-4f7a-a210-c97ad53bbc17",
              "display": "Michel",
              "acceptedAnswers": [
                "Michel",
                "Jose Miguel Gonzalez Martin del Campo",
                "მიჩელი"
              ]
            },
            {
              "id": "f3a874ed-d2db-444a-8633-748a82dd2d3a",
              "display": "Tomáš Skuhravý",
              "acceptedAnswers": [
                "Tomas Skuhravy",
                "Skuhravy",
                "ტომაშ სკუჰრავი",
                "Tomáš Skuhravý"
              ]
            },
            {
              "id": "1c04b4e7-c43a-4685-a976-2c383c7d587e",
              "display": "Oleg Salenko",
              "acceptedAnswers": [
                "Oleg Salenko",
                "Salenko",
                "ოლეგ სალენკო"
              ]
            },
            {
              "id": "28769775-2ad7-4330-ae7e-d667718f8b28",
              "display": "Gabriel Batistuta",
              "acceptedAnswers": [
                "Gabriel Batistuta",
                "Batistuta",
                "Batigol",
                "გაბრიელ ბატისტუტა"
              ]
            },
            {
              "id": "fc76787c-f37a-4508-b640-0dbb29fb5237",
              "display": "Pauleta",
              "acceptedAnswers": [
                "Pauleta",
                "Pedro Pauleta",
                "პაულეტა"
              ]
            },
            {
              "id": "9146a037-4053-460d-9db3-b8b2c5d08823",
              "display": "Miroslav Klose",
              "acceptedAnswers": [
                "Miroslav Klose",
                "Klose",
                "მიროსლავ კლოზე"
              ]
            },
            {
              "id": "771ab91c-1ee7-4069-8933-eac7fce62d5c",
              "display": "Gonzalo Higuaín",
              "acceptedAnswers": [
                "Gonzalo Higuain",
                "Higuain",
                "Pipita",
                "გონსალო იგუაინი",
                "Gonzalo Higuaín"
              ]
            },
            {
              "id": "cd719e68-aa1c-4c21-901b-33cc41b4d734",
              "display": "Thomas Müller",
              "acceptedAnswers": [
                "Thomas Muller",
                "Muller",
                "თომას მიულერი",
                "Thomas Müller",
                "Thomas Mueller"
              ]
            },
            {
              "id": "65891bc2-2c6f-4841-a2f1-5a3c36da0d4f",
              "display": "Xherdan Shaqiri",
              "acceptedAnswers": [
                "Xherdan Shaqiri",
                "Shaqiri",
                "ჯერდან შაქირი"
              ]
            },
            {
              "id": "db19fae4-8921-4825-9ee0-c877a6d0cba6",
              "display": "Cristiano Ronaldo",
              "acceptedAnswers": [
                "Cristiano Ronaldo",
                "Ronaldo",
                "CR7",
                "კრიშტიანუ რონალდუ"
              ]
            },
            {
              "id": "f30c1d95-1516-4c0a-87d9-345d8bc85d8c",
              "display": "Harry Kane",
              "acceptedAnswers": [
                "Harry Kane",
                "Kane",
                "ჰარი კეინი"
              ]
            },
            {
              "id": "ec58c3bf-e780-4865-be09-c48e4a2cf2a0",
              "display": "Kylian Mbappé",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე",
                "Kylian Mbappé"
              ]
            },
            {
              "id": "1c34274d-8cb1-4738-8db2-ba581bb4d22b",
              "display": "Goncalo Ramos",
              "acceptedAnswers": [
                "Goncalo Ramos",
                "Ramos",
                "გონსალუ რამოსი"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-5",
          "category": "Copa Mundial",
          "prompt": "Todos los jugadores que marcaron en una final de la Copa Mundial de la FIFA desde 1998",
          "answerGroups": [
            {
              "id": "4a90e271-6272-4452-8643-5599833a0540",
              "display": "Zinedine Zidane",
              "acceptedAnswers": [
                "Zinedine Zidane",
                "Zidane",
                "Zizou",
                "ზინედინ ზიდანი"
              ]
            },
            {
              "id": "1fd7a05a-9f15-4c1d-8428-a7b41c8e0403",
              "display": "Emmanuel Petit",
              "acceptedAnswers": [
                "Emmanuel Petit",
                "Petit",
                "ემანუელ პეტი"
              ]
            },
            {
              "id": "101b0e9e-1fc7-4d74-9b85-e9a6b1242a3b",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "a9dea5f5-eb89-467b-b795-7cd63bec623a",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "fbcafd6c-5d83-42c7-9b5c-3600ecaa0d2a",
              "display": "Andrés Iniesta",
              "acceptedAnswers": [
                "Andres Iniesta",
                "Iniesta",
                "ანდრეს ინიესტა",
                "Andrés Iniesta"
              ]
            },
            {
              "id": "05889171-f733-488d-a682-5b2dc882bb58",
              "display": "Mario Götze",
              "acceptedAnswers": [
                "Mario Gotze",
                "Gotze",
                "მარიო გიოტცე",
                "Mario Götze",
                "Mario Goetze"
              ]
            },
            {
              "id": "cf222d7a-b66b-4573-a3ca-97001d8151c6",
              "display": "Mario Mandžukić",
              "acceptedAnswers": [
                "Mario Mandzukic",
                "Mandzukic",
                "მარიო მანჯუკიჩი",
                "Mario Mandžukić"
              ]
            },
            {
              "id": "fab16a9e-bbe4-4036-b1a1-9fba802eaf66",
              "display": "Ivan Perisic",
              "acceptedAnswers": [
                "Ivan Perisic",
                "Perisic",
                "ივან პერიშიჩი"
              ]
            },
            {
              "id": "907a34c0-9175-42c9-a5b7-7295a06dc23a",
              "display": "Antoine Griezmann",
              "acceptedAnswers": [
                "Antoine Griezmann",
                "Griezmann",
                "ანტუან გრიზმანი"
              ]
            },
            {
              "id": "5030357d-e1d9-45d1-a8f5-30290874fc2a",
              "display": "Paul Pogba",
              "acceptedAnswers": [
                "Paul Pogba",
                "Pogba",
                "პოლ პოგბა"
              ]
            },
            {
              "id": "34d9a023-1d08-4228-a511-27779f045fba",
              "display": "Kylian Mbappé",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე",
                "Kylian Mbappé"
              ]
            },
            {
              "id": "90b4aaa7-b31b-4015-88e7-61c0da99f1a6",
              "display": "Lionel Messi",
              "acceptedAnswers": [
                "Lionel Messi",
                "Messi",
                "Leo Messi",
                "ლიონელ მესი"
              ]
            },
            {
              "id": "444c701e-244e-4cdf-8de6-87c919d76cc4",
              "display": "Ángel Di María",
              "acceptedAnswers": [
                "Angel Di Maria",
                "Di Maria",
                "ანხელ დი მარია",
                "Ángel Di María"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-6",
          "category": "Copa Mundial",
          "prompt": "Todos los jugadores que participaron en la final de la Copa Mundial de la FIFA 2006",
          "answerGroups": [
            {
              "id": "761f7add-4219-4682-b99a-3570d8fb51c6",
              "display": "Gianluigi Buffon",
              "acceptedAnswers": [
                "Gianluigi Buffon",
                "Buffon",
                "Gigi Buffon",
                "ჯანლუიჯი ბუფონი"
              ]
            },
            {
              "id": "aa05d9e9-abb4-4e90-a310-298f297ec57c",
              "display": "Gianluca Zambrotta",
              "acceptedAnswers": [
                "Gianluca Zambrotta",
                "Zambrotta",
                "ჯანლუკა ძამბროტა"
              ]
            },
            {
              "id": "04f12dd5-c4bc-4a83-b5e8-aa675a666545",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            },
            {
              "id": "4223940f-ca69-419e-bff4-8488f509b03e",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "63269df2-6d7e-4e67-8ee7-fed83fc1153d",
              "display": "Fabio Grosso",
              "acceptedAnswers": [
                "Fabio Grosso",
                "Grosso",
                "ფაბიო გროსო"
              ]
            },
            {
              "id": "0e785189-efec-44ed-b9fc-a5e5cf18f725",
              "display": "Mauro Camoranesi",
              "acceptedAnswers": [
                "Mauro Camoranesi",
                "Camoranesi",
                "მაურო კამორანეზი"
              ]
            },
            {
              "id": "88c61f53-3f51-406d-8a00-1d9197022777",
              "display": "Gennaro Gattuso",
              "acceptedAnswers": [
                "Gennaro Gattuso",
                "Gattuso",
                "Rino Gattuso",
                "ჯენარო გატუზო"
              ]
            },
            {
              "id": "f868f04f-e985-4f22-8a54-ac3d345ed2e8",
              "display": "Andrea Pirlo",
              "acceptedAnswers": [
                "Andrea Pirlo",
                "Pirlo",
                "ანდრეა პირლო"
              ]
            },
            {
              "id": "a2ec8927-287d-4a97-80bd-e7a7e8f8c6f9",
              "display": "Simone Perrotta",
              "acceptedAnswers": [
                "Simone Perrotta",
                "Perrotta",
                "სიმონე პეროტა"
              ]
            },
            {
              "id": "d6218bca-f2a6-4999-a38c-ae1f060248d1",
              "display": "Francesco Totti",
              "acceptedAnswers": [
                "Francesco Totti",
                "Totti",
                "ფრანჩესკო ტოტი"
              ]
            },
            {
              "id": "8f80ea91-79d6-4278-be46-3c8e9b475419",
              "display": "Luca Toni",
              "acceptedAnswers": [
                "Luca Toni",
                "Toni",
                "ლუკა ტონი"
              ]
            },
            {
              "id": "84f67da4-aacc-497e-aff2-1be764a3e97b",
              "display": "Daniele De Rossi",
              "acceptedAnswers": [
                "Daniele De Rossi",
                "De Rossi",
                "დანიელე დე როსი"
              ]
            },
            {
              "id": "8a9e86f1-3914-4de2-a27a-c73465fc28ba",
              "display": "Vincenzo Iaquinta",
              "acceptedAnswers": [
                "Vincenzo Iaquinta",
                "Iaquinta",
                "ვინჩენცო იაკვინტა"
              ]
            },
            {
              "id": "7934f4d9-1578-4d85-aa61-0f17611038c2",
              "display": "Alessandro Del Piero",
              "acceptedAnswers": [
                "Alessandro Del Piero",
                "Del Piero",
                "ალესანდრო დელ პიერო"
              ]
            },
            {
              "id": "fc938b4d-eb41-446e-82fc-032efa8f707f",
              "display": "Fabien Barthez",
              "acceptedAnswers": [
                "Fabien Barthez",
                "Barthez",
                "ფაბიენ ბარტეზი"
              ]
            },
            {
              "id": "0fa2d341-21cd-4fea-95f7-50d3742bdb0e",
              "display": "Willy Sagnol",
              "acceptedAnswers": [
                "Willy Sagnol",
                "Sagnol",
                "ვილი სანიოლი"
              ]
            },
            {
              "id": "b52d06b4-269e-4a1b-8ef8-f699d7bcaa55",
              "display": "Lilian Thuram",
              "acceptedAnswers": [
                "Lilian Thuram",
                "Thuram",
                "ლილიან ტიურამი"
              ]
            },
            {
              "id": "daabef11-4158-404a-919c-1e26e7c841d3",
              "display": "William Gallas",
              "acceptedAnswers": [
                "William Gallas",
                "Gallas",
                "უილიამ გალასი"
              ]
            }
          ]
        }
      ]
    },
    "imposter": {
      "challengeType": "imposter",
      "title": "Impostor",
      "description": "Marca todas las respuestas correctas y evita a los impostores",
      "questionCount": 10,
      "secondsPerQuestion": 30,
      "questions": [
        {
          "id": "pool-im-1",
          "category": "Impostor",
          "difficulty": "hard",
          "prompt": "¿Qué jugador de esta lista ha roto oficialmente el récord mundial de la tarifa de transferencia de fútbol más alta durante su carrera?",
          "options": [
            {
              "id": "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
              "text": "Neymar"
            },
            {
              "id": "8345d674-8713-4e71-9e71-33ad6fc41ca7",
              "text": "Paul Pogba"
            },
            {
              "id": "2082e185-aab4-4331-a5d4-07d00b36971d",
              "text": "Gareth Bale"
            },
            {
              "id": "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "8ef2ce16-488b-4ca1-ba94-db25b816de94",
              "text": "Zinedine Zidane"
            },
            {
              "id": "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0",
              "text": "Luis Figo"
            },
            {
              "id": "855e1a76-3e79-4234-bffb-0ea77304e4b4",
              "text": "Kylian Mbappé"
            },
            {
              "id": "0ff5663a-f4c1-419c-b122-e1f89c0a1d41",
              "text": "Lionel Messi"
            },
            {
              "id": "8c7b9499-8d9f-483a-9d7a-6d2927abddcd",
              "text": "Erling Haaland"
            },
            {
              "id": "f601f5af-ad31-4b7e-8a5f-a1cfaa647920",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
            "8345d674-8713-4e71-9e71-33ad6fc41ca7",
            "2082e185-aab4-4331-a5d4-07d00b36971d",
            "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
            "8ef2ce16-488b-4ca1-ba94-db25b816de94",
            "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0"
          ]
        },
        {
          "id": "pool-im-2",
          "category": "Impostor",
          "difficulty": "hard",
          "prompt": "¿Cuál de estos jugadores ha ganado el Premio FIFA Puskás al gol más estéticamente significativo del año?",
          "options": [
            {
              "id": "1e941467-d22d-4788-883b-9005a09b9a31",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
              "text": "Neymar"
            },
            {
              "id": "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
              "text": "Zlatan Ibrahimović"
            },
            {
              "id": "9231e525-b0ee-410d-88f1-ac4b589b85b3",
              "text": "James Rodríguez"
            },
            {
              "id": "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
              "text": "Olivier Giroud"
            },
            {
              "id": "8b5e358c-ad2e-47c8-9b3e-dc79d2268330",
              "text": "Mohamed Salah"
            },
            {
              "id": "971c0f5d-f7ef-47c9-b49e-fdf3e216ff0a",
              "text": "Lionel Messi"
            },
            {
              "id": "209cc029-54cf-42b0-a3c7-5b97ac0f2a76",
              "text": "Wayne Rooney"
            },
            {
              "id": "c256f0bd-d46e-466e-acb9-82aee2b4f932",
              "text": "Gareth Bale"
            },
            {
              "id": "f9192ce0-99cb-48d9-95de-9c5c8abaefdc",
              "text": "Luis Suárez"
            }
          ],
          "correctOptionIds": [
            "1e941467-d22d-4788-883b-9005a09b9a31",
            "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
            "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
            "9231e525-b0ee-410d-88f1-ac4b589b85b3",
            "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
            "8b5e358c-ad2e-47c8-9b3e-dc79d2268330"
          ]
        },
        {
          "id": "pool-im-3",
          "category": "Impostor",
          "difficulty": "medium",
          "prompt": "¿Qué jugadores han disputado partidos oficiales con el primer equipo tanto del Chelsea como del Arsenal?",
          "options": [
            {
              "id": "6b08478e-c982-43b6-8376-c7c221b97bdc",
              "text": "Ashley Cole"
            },
            {
              "id": "6f109426-07e3-48c9-99af-b5d14695e83a",
              "text": "Petr Cech"
            },
            {
              "id": "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
              "text": "Olivier Giroud"
            },
            {
              "id": "221f11ba-53da-4bc3-9417-79b799351963",
              "text": "Cesc Fabregas"
            },
            {
              "id": "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
              "text": "Pierre-Emerick Aubameyang"
            },
            {
              "id": "4bca8460-be51-4e6b-92c8-5d33cffcee0d",
              "text": "Kai Havertz"
            },
            {
              "id": "5460a318-e4b8-4491-914d-9e504b4f18eb",
              "text": "Eden Hazard"
            },
            {
              "id": "dc055843-a012-4f1a-9464-5c83da11c5b2",
              "text": "Frank Lampard"
            },
            {
              "id": "22998b99-33b7-405e-911b-b68eee1ac8c0",
              "text": "Mesut Özil"
            },
            {
              "id": "30b280ed-1957-4d4d-a4f5-38fea489a124",
              "text": "Alexis Sánchez"
            }
          ],
          "correctOptionIds": [
            "6b08478e-c982-43b6-8376-c7c221b97bdc",
            "6f109426-07e3-48c9-99af-b5d14695e83a",
            "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
            "221f11ba-53da-4bc3-9417-79b799351963",
            "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
            "4bca8460-be51-4e6b-92c8-5d33cffcee0d"
          ]
        },
        {
          "id": "pool-im-4",
          "category": "Impostor",
          "difficulty": "medium",
          "prompt": "¿Qué jugadores de esta lista han marcado 50 o más goles oficiales para su selección absoluta?",
          "options": [
            {
              "id": "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
              "text": "Lionel Messi"
            },
            {
              "id": "ce07e566-501e-49e9-a084-6bca158b0ccd",
              "text": "Robert Lewandowski"
            },
            {
              "id": "f3062504-1861-4a55-9e62-07cfdd1d2db3",
              "text": "Romelu Lukaku"
            },
            {
              "id": "88222b36-997c-4665-8aa1-2cfd4b7969ff",
              "text": "Harry Kane"
            },
            {
              "id": "202215ba-d933-41db-8f1d-9f3b8646bcc6",
              "text": "Neymar"
            },
            {
              "id": "5b65f1c5-a06a-40bf-a903-e017e4476f33",
              "text": "Karim Benzema"
            },
            {
              "id": "23efa1b9-3f20-4b54-8e4a-222ae6d6f90f",
              "text": "Sergio Agüero"
            },
            {
              "id": "0b25bd03-0772-4bff-bffe-27e2e4918b30",
              "text": "Eden Hazard"
            },
            {
              "id": "bb5a3905-c255-4b67-ba47-6da2454fc87c",
              "text": "Diego Maradona"
            }
          ],
          "correctOptionIds": [
            "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
            "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
            "ce07e566-501e-49e9-a084-6bca158b0ccd",
            "f3062504-1861-4a55-9e62-07cfdd1d2db3",
            "88222b36-997c-4665-8aa1-2cfd4b7969ff",
            "202215ba-d933-41db-8f1d-9f3b8646bcc6"
          ]
        },
        {
          "id": "pool-im-5",
          "category": "Impostor",
          "difficulty": "hard",
          "prompt": "¿Qué jugadores han ganado el Balón de Oro jugando activamente para el Real Madrid?",
          "options": [
            {
              "id": "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
              "text": "Luka Modric"
            },
            {
              "id": "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
              "text": "Karim Benzema"
            },
            {
              "id": "3373a54d-5c3b-43e3-a198-d231f6f5103a",
              "text": "Luis Figo"
            },
            {
              "id": "ba6c9db0-b437-45e5-9d7b-e49062124e06",
              "text": "Ronaldo Nazario"
            },
            {
              "id": "80d51981-d426-4ccf-904e-e6c6a0cff56a",
              "text": "Fabio Cannavaro"
            },
            {
              "id": "7c35cd7c-3794-420a-b138-d5960509f0b0",
              "text": "Zinedine Zidane"
            },
            {
              "id": "36a0e56d-44c7-491c-9487-eb67d28a9b26",
              "text": "Kaká"
            },
            {
              "id": "81b9afd7-8b48-4585-a04a-66ab87ec1540",
              "text": "Raúl"
            },
            {
              "id": "f3b6e339-ad21-40ec-aad9-c14f21f97ce8",
              "text": "Gareth Bale"
            }
          ],
          "correctOptionIds": [
            "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
            "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
            "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
            "3373a54d-5c3b-43e3-a198-d231f6f5103a",
            "ba6c9db0-b437-45e5-9d7b-e49062124e06",
            "80d51981-d426-4ccf-904e-e6c6a0cff56a"
          ]
        },
        {
          "id": "pool-im-6",
          "category": "Impostor",
          "difficulty": "hard",
          "prompt": "¿Qué jugador de estos ha marcado un gol para el Liverpool en una final de la UEFA Champions League?",
          "options": [
            {
              "id": "86e4998d-4799-4cf1-a04d-0c124335b490",
              "text": "Steven Gerrard"
            },
            {
              "id": "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
              "text": "Xabi Alonso"
            },
            {
              "id": "fc83e7da-54d8-42e4-93bc-5dcf78870902",
              "text": "Vladimir Smicer"
            },
            {
              "id": "23776345-2186-469a-bdd0-f12af53ca238",
              "text": "Mohamed Salah"
            },
            {
              "id": "65f09cd2-5a27-49fc-b32a-b44e96126236",
              "text": "Divock Origi"
            },
            {
              "id": "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47",
              "text": "Sadio Mané"
            },
            {
              "id": "c569d08d-5fb2-478d-b6d1-4b8d48b78a17",
              "text": "Roberto Firmino"
            },
            {
              "id": "5879509b-72ac-42b8-bb12-6832d49d0ec3",
              "text": "Fernando Torres"
            },
            {
              "id": "1b42316a-9565-4ac4-a9e0-e66ee915715a",
              "text": "Luis Suárez"
            },
            {
              "id": "e11e081e-4cbf-41a3-8ed6-782653ffc317",
              "text": "Michael Owen"
            }
          ],
          "correctOptionIds": [
            "86e4998d-4799-4cf1-a04d-0c124335b490",
            "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
            "fc83e7da-54d8-42e4-93bc-5dcf78870902",
            "23776345-2186-469a-bdd0-f12af53ca238",
            "65f09cd2-5a27-49fc-b32a-b44e96126236",
            "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47"
          ]
        },
        {
          "id": "pool-im-7",
          "category": "Impostor",
          "difficulty": "medium",
          "prompt": "¿Cuál de estos clubes ha ganado la Premier League inglesa (desde su cambio de nombre en la temporada 1992/93)?",
          "options": [
            {
              "id": "db293312-8add-438e-94d4-79052af8761f",
              "text": "Blackburn Rovers"
            },
            {
              "id": "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
              "text": "Leicester City"
            },
            {
              "id": "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
              "text": "Chelsea"
            },
            {
              "id": "11e8c495-80b3-4319-be48-ce20ab4b80d6",
              "text": "Manchester City"
            },
            {
              "id": "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
              "text": "Arsenal"
            },
            {
              "id": "89310ddd-157b-4d0d-8a1b-ff892c086273",
              "text": "Liverpool"
            },
            {
              "id": "893d9e78-6ea4-49a2-b453-6214fa5cd9ed",
              "text": "Newcastle United"
            },
            {
              "id": "875f7e24-76e7-43a9-a417-8a6e93b2ed7b",
              "text": "Tottenham Hotspur"
            },
            {
              "id": "17d3f902-c6c8-4a12-a2ce-beb729941ac0",
              "text": "Aston Villa"
            },
            {
              "id": "b79019a1-6b6a-47c5-b681-f511d530153f",
              "text": "Everton"
            }
          ],
          "correctOptionIds": [
            "db293312-8add-438e-94d4-79052af8761f",
            "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
            "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
            "11e8c495-80b3-4319-be48-ce20ab4b80d6",
            "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
            "89310ddd-157b-4d0d-8a1b-ff892c086273"
          ]
        },
        {
          "id": "pool-im-8",
          "category": "Impostor",
          "difficulty": "hard",
          "prompt": "¿Cuál de estos jugadores ha ganado el premio European Golden Boy?",
          "options": [
            {
              "id": "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
              "text": "Wayne Rooney"
            },
            {
              "id": "d5065fb1-e01e-4fb7-a303-05081ecc936d",
              "text": "Lionel Messi"
            },
            {
              "id": "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
              "text": "Kylian Mbappé"
            },
            {
              "id": "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
              "text": "Erling Haaland"
            },
            {
              "id": "71e512eb-dcb6-41f9-8a99-e781a0864271",
              "text": "Pedri"
            },
            {
              "id": "3b2ca30a-c068-4fca-8811-423f7a7d0c63",
              "text": "Jude Bellingham"
            },
            {
              "id": "df25562a-cfad-496d-9513-743d0437a904",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "973489f8-7600-4ce8-b689-fe8733c29840",
              "text": "Neymar"
            },
            {
              "id": "ebb960ef-f3da-456a-96cc-f3f03c1e85f2",
              "text": "Harry Kane"
            },
            {
              "id": "577bdb16-e146-43b8-8838-87e3ad803754",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
            "d5065fb1-e01e-4fb7-a303-05081ecc936d",
            "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
            "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
            "71e512eb-dcb6-41f9-8a99-e781a0864271",
            "3b2ca30a-c068-4fca-8811-423f7a7d0c63"
          ]
        },
        {
          "id": "pool-im-9",
          "category": "Impostor",
          "difficulty": "easy",
          "prompt": "¿Cuál de estos jugadores ha disputado oficialmente un partido competitivo con el Arsenal FC?",
          "options": [
            {
              "id": "159c9f94-2e3b-42fb-b1c2-1c159896842d",
              "text": "Cesc Fabregas"
            },
            {
              "id": "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
              "text": "Robin van Persie"
            },
            {
              "id": "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
              "text": "Ashley Cole"
            },
            {
              "id": "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
              "text": "Samir Nasri"
            },
            {
              "id": "d204d645-b169-45b6-b923-188033a60b07",
              "text": "Olivier Giroud"
            },
            {
              "id": "6793ba14-c1ef-4432-a891-cecf3d210832",
              "text": "Alexis Sánchez"
            },
            {
              "id": "e0b71616-2ff1-4cc3-af4a-20256fd12a11",
              "text": "Gareth Bale"
            },
            {
              "id": "a1ff7a09-866f-4c04-b7ee-454ef1c38c07",
              "text": "Luka Modric"
            },
            {
              "id": "cca56fc4-9811-43b4-bfdd-a264323f38b6",
              "text": "Eden Hazard"
            },
            {
              "id": "f3075652-7e6c-48a2-b909-603c9f2bc905",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "159c9f94-2e3b-42fb-b1c2-1c159896842d",
            "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
            "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
            "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
            "d204d645-b169-45b6-b923-188033a60b07",
            "6793ba14-c1ef-4432-a891-cecf3d210832"
          ]
        },
        {
          "id": "pool-im-10",
          "category": "Impostor",
          "difficulty": "medium",
          "prompt": "¿Qué selecciones nacionales han ganado el Campeonato de Europa de la UEFA (Eurocopa)?",
          "options": [
            {
              "id": "dd7649d9-19c7-4209-b043-1fca69c5c604",
              "text": "Italia"
            },
            {
              "id": "0a7860ce-6642-49e8-9e32-7d8784beae52",
              "text": "Portugal"
            },
            {
              "id": "023626b1-d025-421d-871d-e1af8387bc79",
              "text": "Países Bajos"
            },
            {
              "id": "c81935a6-26fd-4175-84ee-a6271dd8063f",
              "text": "Grecia"
            },
            {
              "id": "087b074e-ec0d-4140-9cb3-f67ef72fe091",
              "text": "Dinamarca"
            },
            {
              "id": "85249799-7726-4e18-9754-052dec852365",
              "text": "España"
            },
            {
              "id": "74c71a4d-3b05-4690-93a3-a61ecc9ae098",
              "text": "Inglaterra"
            },
            {
              "id": "bee6aa86-fa7d-4e22-beae-4bde2962a19a",
              "text": "Bélgica"
            },
            {
              "id": "2d36cf35-d987-42aa-a672-4e7a99f8fce5",
              "text": "Croacia"
            },
            {
              "id": "2225dfa8-2a85-4cd7-b249-0d9a923804db",
              "text": "Suecia"
            }
          ],
          "correctOptionIds": [
            "dd7649d9-19c7-4209-b043-1fca69c5c604",
            "0a7860ce-6642-49e8-9e32-7d8784beae52",
            "023626b1-d025-421d-871d-e1af8387bc79",
            "c81935a6-26fd-4175-84ee-a6271dd8063f",
            "087b074e-ec0d-4140-9cb3-f67ef72fe091",
            "85249799-7726-4e18-9754-052dec852365"
          ]
        }
      ]
    },
    "careerPath": {
      "challengeType": "careerPath",
      "title": "Trayectoria",
      "description": "Adivina al jugador por su historial de traspasos",
      "questionCount": 10,
      "secondsPerQuestion": 25,
      "questions": [
        {
          "id": "pool-cp-1",
          "category": "Copa Mundial",
          "difficulty": "easy",
          "prompt": "¿La trayectoria de qué jugador es esta?",
          "clubs": [
            "Southampton",
            "Tottenham Hotspur",
            "Real Madrid",
            "Los Angeles FC"
          ],
          "displayAnswer": "Gareth Bale",
          "acceptedAnswers": [
            "Gareth Bale",
            "Bale",
            "გარეთ ბეილი",
            "Gareth",
            "ბეილი",
            "გარეთ",
            "გარეთ ბეილ",
            "ბეილ"
          ]
        },
        {
          "id": "pool-cp-2",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "¿La trayectoria de qué jugador es esta?",
          "clubs": [
            "Schalke 04",
            "Werder Bremen",
            "Real Madrid",
            "Arsenal",
            "Fenerbahçe",
            "Başakşehir"
          ],
          "displayAnswer": "Mesut Özil",
          "acceptedAnswers": [
            "Mesut Özil",
            "Ozil",
            "Oezil",
            "მესუთ ოზილი",
            "Mesut",
            "ოზილი",
            "მესუთ",
            "მესუთ ოზილ",
            "ოზილ",
            "Mesut Oezil"
          ]
        },
        {
          "id": "pool-cp-3",
          "category": "Copa Mundial",
          "difficulty": "easy",
          "prompt": "¿La trayectoria de qué jugador es esta?",
          "clubs": [
            "Znicz Pruszków",
            "Lech Poznań",
            "Borussia Dortmund",
            "Bayern Munich",
            "Barcelona"
          ],
          "displayAnswer": "Robert Lewandowski",
          "acceptedAnswers": [
            "Robert Lewandowski",
            "Lewandowski",
            "Lewy",
            "რობერტ ლევანდოვსკი",
            "Robert",
            "ლევანდოვსკი",
            "რობერტ",
            "რობერტ ლევანდოვსკ",
            "ლევანდოვსკ"
          ]
        },
        {
          "id": "pool-cp-4",
          "category": "Copa Mundial",
          "difficulty": "easy",
          "prompt": "¿La trayectoria de qué jugador es esta?",
          "clubs": [
            "Barcelona",
            "Paris Saint-Germain",
            "Inter Miami"
          ],
          "displayAnswer": "Lionel Messi",
          "acceptedAnswers": [
            "Lionel Messi",
            "Messi",
            "LM10",
            "ლიონელ მესი",
            "Lionel",
            "მესი",
            "ლიონელ",
            "ლიონელ მეს",
            "მეს"
          ]
        },
        {
          "id": "pool-cp-5",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "¿La trayectoria de qué jugador es esta?",
          "clubs": [
            "Genk",
            "Chelsea",
            "Werder Bremen",
            "VfL Wolfsburg",
            "Manchester City",
            "Napoli"
          ],
          "displayAnswer": "Kevin De Bruyne",
          "acceptedAnswers": [
            "Kevin De Bruyne",
            "De Bruyne",
            "KDB",
            "კევინ დე ბრუინი",
            "Bruyne",
            "Kevin",
            "დე ბრუინი",
            "ბრუინი",
            "კევინ",
            "კევინ დე ბრუინ",
            "დე ბრუინ",
            "ბრუინ"
          ]
        },
        {
          "id": "pool-cp-6",
          "category": "Copa Mundial",
          "difficulty": "easy",
          "prompt": "¿La trayectoria de qué jugador es esta?",
          "clubs": [
            "Birmingham City",
            "Borussia Dortmund",
            "Real Madrid"
          ],
          "displayAnswer": "Jude Bellingham",
          "acceptedAnswers": [
            "Jude Bellingham",
            "Bellingham",
            "ჯუდ ბელინგემი",
            "Jude",
            "ბელინგემი",
            "ჯუდ",
            "ჯუდ ბელინგემ",
            "ბელინგემ"
          ]
        },
        {
          "id": "pool-cp-7",
          "category": "Copa Mundial",
          "difficulty": "easy",
          "prompt": "¿La trayectoria de qué jugador es esta?",
          "clubs": [
            "Bryne",
            "Molde",
            "Red Bull Salzburg",
            "Borussia Dortmund",
            "Manchester City"
          ],
          "displayAnswer": "Erling Haaland",
          "acceptedAnswers": [
            "Erling Haaland",
            "Haaland",
            "ერლინგ ჰოლანდი",
            "Erling",
            "ჰოლანდი",
            "ერლინგ",
            "ერლინგ ჰოლანდ",
            "ჰოლანდ"
          ]
        },
        {
          "id": "pool-cp-8",
          "category": "Copa Mundial",
          "difficulty": "easy",
          "prompt": "¿La trayectoria de qué jugador es esta?",
          "clubs": [
            "Tottenham Hotspur",
            "Leyton Orient",
            "Millwall",
            "Leicester City",
            "Norwich City",
            "Bayern Munich"
          ],
          "displayAnswer": "Harry Kane",
          "acceptedAnswers": [
            "Harry Kane",
            "Kane",
            "ჰარი კეინი",
            "Harry",
            "კეინი",
            "ჰარი",
            "ჰარი კეინ",
            "კეინ",
            "ჰარ"
          ]
        },
        {
          "id": "pool-cp-9",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "¿La trayectoria de qué jugador es esta?",
          "clubs": [
            "Bayern Munich",
            "Bayer Leverkusen",
            "Real Madrid"
          ],
          "displayAnswer": "Toni Kroos",
          "acceptedAnswers": [
            "Toni Kroos",
            "Kroos",
            "ტონი კროოსი",
            "Toni",
            "კროოსი",
            "ტონი",
            "ტონი კროოს",
            "კროოს",
            "ტონ"
          ]
        },
        {
          "id": "pool-cp-10",
          "category": "Copa Mundial",
          "difficulty": "easy",
          "prompt": "¿La trayectoria de qué jugador es esta?",
          "clubs": [
            "Dinamo Zagreb",
            "Zrinjski Mostar",
            "Inter Zaprešić",
            "Tottenham Hotspur",
            "Real Madrid"
          ],
          "displayAnswer": "Luka Modrić",
          "acceptedAnswers": [
            "Luka Modrić",
            "Modric",
            "ლუკა მოდრიჩი",
            "Luka",
            "მოდრიჩი",
            "ლუკა",
            "ლუკა მოდრიჩ",
            "მოდრიჩ"
          ]
        }
      ]
    },
    "highLow": {
      "challengeType": "highLow",
      "title": "Higher or Lower futbolero",
      "description": "Elige el valor más alto para mantener tu racha",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-hl-1",
          "category": "Copa Mundial",
          "difficulty": "medium",
          "prompt": "¿Quién ha marcado más goles en la historia de la Premier League? (El ganador se mantiene)",
          "statLabel": "Goles históricos en la Premier League",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Robin van Persie",
              "rightValue": 144
            },
            {
              "id": "m1",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m2",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m3",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            },
            {
              "id": "m4",
              "leftName": "Andrew Cole",
              "leftValue": 187,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            }
          ]
        },
        {
          "id": "pool-hl-2",
          "category": "Copa Mundial",
          "difficulty": "easy",
          "prompt": "¿Quién ha marcado más goles en la historia de la UEFA Champions League? (El ganador se queda)",
          "statLabel": "Goles históricos en la UEFA Champions League",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Ruud van Nistelrooy",
              "leftValue": 56,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m1",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m2",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m3",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m4",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Cristiano Ronaldo",
              "rightValue": 140
            }
          ]
        }
      ]
    },
    "putInOrder": {
      "challengeType": "putInOrder",
      "title": "Ordénalos",
      "description": "Arrastra los elementos al orden correcto",
      "roundCount": 2,
      "itemsPerRound": 4,
      "rounds": [
        {
          "id": "pool-po-1",
          "category": "Serie A",
          "prompt": "Ordena a estos jugadores por el número de apariciones en la Serie A que hicieron en sus carreras, empezando por el menor.",
          "direction": "asc",
          "items": [
            {
              "id": "d8a6a6b5-d699-4e52-86f7-e6a21ca07709",
              "label": "Gabriel Batistuta",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "9453f3c4-4681-48db-8b7d-aa133b0e0091",
              "label": "Alessandro Del Piero",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "3b147471-63f4-45a2-8071-418cbb618954",
              "label": "Francesco Totti",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "822ce937-06f4-442a-812c-52614b737f5b",
              "label": "Paolo Maldini",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-2",
          "category": "Mundial Sudáfrica 2010",
          "prompt": "Ordena estos estadios de la Copa Mundial 2010 por su capacidad oficial (De mayor a menor)",
          "direction": "desc",
          "items": [
            {
              "id": "015a242f-13db-4971-8327-c534aa3fc65f",
              "label": "Estadio Loftus Versfeld",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "e694e42b-f8ad-45d7-9382-50e4fd5b6233",
              "label": "Estadio de Ciudad del Cabo",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "6f926788-ec90-4fb0-8f37-efb61322da4d",
              "label": "Royal Bafokeng Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 4
            },
            {
              "id": "078741dd-d88d-4163-bdbd-c1195a76b4a1",
              "label": "Soccer City",
              "details": null,
              "emoji": null,
              "sortValue": 1
            }
          ]
        },
        {
          "id": "pool-po-3",
          "category": "Balón de Oro",
          "prompt": "Ordena a estos jugadores por su ÚlTIMA victoria del Balón de Oro (de más reciente a más antiguo).",
          "direction": "desc",
          "items": [
            {
              "id": "d25f1f8c-373a-409c-89d5-230872bbf90e",
              "label": "Lionel Messi",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "2a3e26db-ccad-4710-8a5d-27dee1864d7c",
              "label": "Luka Modric",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "cc3e7b9a-b219-4b31-bc98-624dc18b78c7",
              "label": "Kaká",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "467b7bbb-2037-4953-8861-612ce03fb345",
              "label": "George Weah",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-4",
          "category": "La era de los 2010",
          "prompt": "Ordena a estos jugadores por su tarifa de transferencia total durante la década de 2010 (de mayor a menor)",
          "direction": "desc",
          "items": [
            {
              "id": "5aa5f0bc-1369-4822-ab92-109b63916d93",
              "label": "Neymar (al PSG)",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "0691cb88-2082-42f6-9e88-f0ec21ad382b",
              "label": "Kylian Mbappé (al PSG)",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "dde07dcb-64e9-4296-b3ea-996b4180fa62",
              "label": "Paul Pogba (al Man Utd)",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "b0d919d8-19bf-48c3-a875-bb817a202598",
              "label": "Alisson Becker (al Liverpool)",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        }
      ]
    }
  },
  "pt": {
    "trueFalse": {
      "challengeType": "trueFalse",
      "title": "Verdadeiro ou falso",
      "description": "Diga se cada afirmação sobre futebol é verdadeira ou falsa",
      "questionCount": 10,
      "secondsPerQuestion": 15,
      "questions": [
        {
          "id": "pool-tf-1",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "A seleção masculina da Itália não se classificou para a Copa do Mundo da FIFA de 2022, no Catar.",
          "trueLabel": "Verdadeiro",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-2",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "Gareth Bale marcou um gol de bicicleta na final da UEFA Champions League de 2018 contra o Liverpool.",
          "trueLabel": "Verdadeiro",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-3",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "A primeira Copa do Mundo masculina da FIFA, em 1930, contou com exatamente 32 seleções participantes.",
          "trueLabel": "Verdadeiro",
          "falseLabel": "Falso",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-4",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "Portugal venceu a final da Euro 2016 apesar de Cristiano Ronaldo ter sido substituído após se lesionar no primeiro tempo.",
          "trueLabel": "Verdadeiro",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-5",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "O Brasil é o único país que participou de todas as edições da Copa do Mundo masculina da FIFA.",
          "trueLabel": "Verdadeiro",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-6",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "Zlatan Ibrahimović conquistou a UEFA Champions League enquanto jogava pelo FC Barcelona.",
          "trueLabel": "Verdadeiro",
          "falseLabel": "Falso",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-7",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "Pep Guardiola venceu a Copa Europeia / UEFA Champions League pelo FC Barcelona como jogador e técnico.",
          "trueLabel": "Verdadeiro",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-8",
          "category": "Copa do Mundo",
          "difficulty": "hard",
          "prompt": "A seleção do Uruguai venceu a Copa América mais vezes que a seleção brasileira.",
          "trueLabel": "Verdadeiro",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-9",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "O Manchester City venceu a Premier League inglesa com exatamente 100 pontos na temporada 2017-2018.",
          "trueLabel": "Verdadeiro",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-10",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "A lenda brasileira Pelé nunca jogou futebol profissional por um time europeu.",
          "trueLabel": "Verdadeiro",
          "falseLabel": "Falso",
          "correctAnswer": true
        }
      ]
    },
    "clues": {
      "challengeType": "clues",
      "title": "Quem sou eu?",
      "description": "Adivinhe o jogador pelas dicas — menos dicas, mais pontos",
      "questionCount": 5,
      "secondsPerClueStep": 12,
      "questions": [
        {
          "id": "pool-cl-1",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "displayAnswer": "Kaka",
          "acceptedAnswers": [
            "Kaka",
            "Ricardo Izecson dos Santos Leite",
            "კაკა",
            "რიკარდო იზეკსონ დოს სანტოს ლეიტე"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Comecei minha carreira no São Paulo antes de me mudar para a Europa em 2003."
            },
            {
              "type": "text",
              "content": "Dei a espetacular assistência de longa distância para Hernán Crespo na final da Champions League de 2005, em Istambul."
            },
            {
              "type": "text",
              "content": "Recebi os prêmios de Melhor Jogador do Mundo da FIFA e Bola de Ouro em 2007, sendo o último jogador a vencê-los antes da era Messi-Ronaldo."
            },
            {
              "type": "text",
              "content": "Venci a Champions League de 2007 com o AC Milan e depois fui para o Real Madrid em 2009."
            },
            {
              "type": "text",
              "content": "Sou um meia armador brasileiro que usou a camisa 22 no Milan e a 8 no Real Madrid, famoso pelo drible elegante."
            }
          ]
        },
        {
          "id": "pool-cl-2",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "displayAnswer": "Xavi",
          "acceptedAnswers": [
            "Xavi",
            "Xavi Hernández",
            "Xavi Hernandez",
            "ჩავი",
            "ჩავი ერნანდესი"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Fiz minha estreia no time principal do FC Barcelona sob o comando de Louis van Gaal, em 1998."
            },
            {
              "type": "text",
              "content": "Dei 20 assistências em uma única temporada da La Liga em 2008-09 e fui eleito o melhor jogador da Euro 2008."
            },
            {
              "type": "text",
              "content": "Fui o maestro do estilo \"tiki-taka\" no FC Barcelona e na seleção espanhola."
            },
            {
              "type": "text",
              "content": "Venci a Copa do Mundo em 2010 e duas Eurocopas consecutivas, em 2008 e 2012."
            },
            {
              "type": "text",
              "content": "Sou um lendário meia espanhol que usou a camisa 6 no Barcelona e depois voltou para comandar o clube."
            }
          ]
        },
        {
          "id": "pool-cl-3",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "displayAnswer": "Samuel Eto'o",
          "acceptedAnswers": [
            "Samuel Eto'o",
            "სამუელ ეტო'ო",
            "Eto'o",
            "Samuel",
            "ეტო'ო",
            "სამუელ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Fui contratado pelo Real Madrid ainda jovem, mas passei a maior parte do tempo emprestado antes de brilhar no Mallorca."
            },
            {
              "type": "text",
              "content": "Sou o único jogador da história a conquistar Tríplices Coroas Europeias consecutivas por dois clubes diferentes (Barcelona em 2009 e Inter de Milão em 2010)."
            },
            {
              "type": "text",
              "content": "Marquei gols em duas finais da UEFA Champions League (2006 e 2009) pelo FC Barcelona."
            },
            {
              "type": "text",
              "content": "Venci quatro prêmios de Jogador Africano do Ano e a medalha de ouro olímpica em 2000."
            },
            {
              "type": "text",
              "content": "Sou um lendário atacante camaronês que comandou o ataque de Barcelona, Inter de Milão e Chelsea."
            }
          ]
        },
        {
          "id": "pool-cl-4",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "displayAnswer": "Franck Ribery",
          "acceptedAnswers": [
            "Franck Ribery",
            "ფრანკ რიბერი",
            "Ribery",
            "Franck",
            "რიბერი",
            "ფრანკ",
            "ფრანკ რიბერ",
            "რიბერ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Joguei por Boulogne, Alès, Brest, Metz e Galatasaray antes de assinar com o Marseille em 2005."
            },
            {
              "type": "text",
              "content": "Fui eleito Jogador Francês do Ano três vezes e terminei em terceiro na votação da Bola de Ouro de 2013."
            },
            {
              "type": "text",
              "content": "Passei 12 temporadas no Bayern de Munique, conquistei 9 títulos da Bundesliga e a Champions League de 2013."
            },
            {
              "type": "text",
              "content": "Formei a lendária dupla de pontas \"Robbery\" com Arjen Robben."
            },
            {
              "type": "text",
              "content": "Sou um ponta francês conhecido pela cicatriz no rosto, velocidade explosiva e camisa 7 do Bayern de Munique."
            }
          ]
        },
        {
          "id": "pool-cl-5",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "displayAnswer": "David Villa",
          "acceptedAnswers": [
            "David Villa",
            "დავიდ ვილია",
            "Villa",
            "David",
            "ვილია",
            "დავიდ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Comecei minha carreira no Sporting Gijón e no Real Zaragoza antes de brilhar pelo Valencia entre 2005 e 2010."
            },
            {
              "type": "text",
              "content": "Conquistei a Chuteira de Ouro da Euro 2008 com 4 gols, quando a Espanha venceu o torneio."
            },
            {
              "type": "text",
              "content": "Marquei 5 gols na Copa do Mundo da FIFA de 2010 e tive papel fundamental na vitória da Espanha."
            },
            {
              "type": "text",
              "content": "Fui para o Barcelona em 2010 e marquei um gol colocado na final da Champions League de 2011 contra o Manchester United."
            },
            {
              "type": "text",
              "content": "Sou o maior artilheiro da história da seleção espanhola, com 59 gols, e tenho o apelido de \"El Guaje\" (O Garoto)."
            }
          ]
        }
      ]
    },
    "countdown": {
      "challengeType": "countdown",
      "title": "Contagem regressiva",
      "description": "Acerte o máximo de respostas possível antes que o tempo acabe",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-cd-1",
          "category": "Copa do Mundo",
          "prompt": "Todos os capitães que levantaram a taça da Copa do Mundo da FIFA",
          "answerGroups": [
            {
              "id": "641e6dd4-60f6-4a3c-9ba1-702591b9333c",
              "display": "Jose Nasazzi",
              "acceptedAnswers": [
                "Jose Nasazzi",
                "Nasazzi",
                "ხოსე ნასასი"
              ]
            },
            {
              "id": "787f3eb3-8e18-4b6f-8c37-00bab6dc2632",
              "display": "Gianpiero Combi",
              "acceptedAnswers": [
                "Gianpiero Combi",
                "Combi",
                "ჯანპიერო კომბი"
              ]
            },
            {
              "id": "97a8b60c-f2f9-43bc-97b0-565cf7a23296",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            },
            {
              "id": "0f48bae0-e9af-4a52-a577-f29df25ac5db",
              "display": "Obdulio Varela",
              "acceptedAnswers": [
                "Obdulio Varela",
                "Varela",
                "ობდულიო ვარელა"
              ]
            },
            {
              "id": "4390dd50-8720-4453-a757-09937d27a500",
              "display": "Fritz Walter",
              "acceptedAnswers": [
                "Fritz Walter",
                "Walter",
                "ფრიც ვალტერი"
              ]
            },
            {
              "id": "82294a5a-7626-4e60-9922-cb5ebce3a868",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "0ec7e730-261a-4156-bae5-92b24c2405f9",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "69809a40-8648-4d54-bacd-81ea14be10bf",
              "display": "Bobby Moore",
              "acceptedAnswers": [
                "Bobby Moore",
                "Moore",
                "ბობი მური"
              ]
            },
            {
              "id": "4bf64e04-982d-4203-af3e-df1541fd6ec4",
              "display": "Carlos Alberto",
              "acceptedAnswers": [
                "Carlos Alberto",
                "Carlos Alberto Torres",
                "კარლოს ალბერტო"
              ]
            },
            {
              "id": "0b236c65-6209-4976-b315-e2173d40be8a",
              "display": "Franz Beckenbauer",
              "acceptedAnswers": [
                "Franz Beckenbauer",
                "Beckenbauer",
                "Der Kaiser",
                "ფრანც ბეკენბაუერი"
              ]
            },
            {
              "id": "7d445ceb-4765-4ada-9cea-efb2b40b10b3",
              "display": "Daniel Passarella",
              "acceptedAnswers": [
                "Daniel Passarella",
                "Passarella",
                "დანიელ პასარელა"
              ]
            },
            {
              "id": "0328c7b6-ad3e-4a91-ac20-68f5a039b49f",
              "display": "Dino Zoff",
              "acceptedAnswers": [
                "Dino Zoff",
                "Zoff",
                "დინო ძოფი"
              ]
            },
            {
              "id": "d65a8d36-6dfd-4302-bd72-820689cb07e8",
              "display": "Diego Maradona",
              "acceptedAnswers": [
                "Diego Maradona",
                "Maradona",
                "El Diego",
                "დიეგო მარადონა"
              ]
            },
            {
              "id": "30dbdf79-f4f7-4b39-a1c5-5822497cd20b",
              "display": "Lothar Matthaus",
              "acceptedAnswers": [
                "Lothar Matthaus",
                "Matthaus",
                "ლოთარ მათეუსი"
              ]
            },
            {
              "id": "c2fe8b02-5551-4ef1-8b09-802f4d2bdc9b",
              "display": "Dunga",
              "acceptedAnswers": [
                "Dunga",
                "Carlos Caetano Bledorn Verri",
                "დუნგა"
              ]
            },
            {
              "id": "ccc447c4-a8b5-47f3-8dc3-a5ff70dd31dc",
              "display": "Didier Deschamps",
              "acceptedAnswers": [
                "Didier Deschamps",
                "Deschamps",
                "დიდიე დეშამი"
              ]
            },
            {
              "id": "2d4d3be7-cea9-481b-8a58-5296192ed5ce",
              "display": "Cafu",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "40a23e8e-b060-4d17-ad8b-1157c3699b9e",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-2",
          "category": "Copa do Mundo",
          "prompt": "Todos os jogadores que venceram a Copa do Mundo da FIFA 2 vezes ou mais",
          "answerGroups": [
            {
              "id": "a6802d9d-b9af-42c6-aaa1-3e4f369c4dc8",
              "display": "Pele",
              "acceptedAnswers": [
                "Pele",
                "Edson Arantes do Nascimento",
                "პელე"
              ]
            },
            {
              "id": "8d65c7ca-8974-4379-bdf4-05345d9a2aa4",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "9a792ec4-4c8c-4220-99e2-420de24711a7",
              "display": "Cafu",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "c9666d25-5400-4364-baf8-a83c093590dc",
              "display": "Castilho",
              "acceptedAnswers": [
                "Castilho",
                "Carlos Jose Castilho",
                "კასტილიო"
              ]
            },
            {
              "id": "2b86138e-3128-4b09-b4a3-bb7a83ca608a",
              "display": "Didi",
              "acceptedAnswers": [
                "Didi",
                "Waldyr Pereira",
                "დიდი"
              ]
            },
            {
              "id": "c0e147e7-ed58-45ed-8489-acb3e1123320",
              "display": "Djalma Santos",
              "acceptedAnswers": [
                "Djalma Santos",
                "Santos",
                "ჯალმა სანტოსი"
              ]
            },
            {
              "id": "b6cf6fc4-39ac-46ab-a0be-5dc76b798f9d",
              "display": "Garrincha",
              "acceptedAnswers": [
                "Garrincha",
                "Manuel Francisco dos Santos",
                "გარინჩა"
              ]
            },
            {
              "id": "fd09e5c4-ff77-4d3e-ad27-621de3e336d9",
              "display": "Gilmar",
              "acceptedAnswers": [
                "Gilmar",
                "Gylmar dos Santos Neves",
                "ჟილმარი"
              ]
            },
            {
              "id": "eb674d1a-116a-4783-85b4-70b49b562c64",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "95e22f8d-49f7-4ca1-94c0-c8b389eff7e5",
              "display": "Nilton Santos",
              "acceptedAnswers": [
                "Nilton Santos",
                "Santos",
                "ნილტონ სანტოსი"
              ]
            },
            {
              "id": "f4250d72-0ff3-44c3-9c4e-54eada796605",
              "display": "Pepe",
              "acceptedAnswers": [
                "Pepe",
                "Jose Macia",
                "პეპე"
              ]
            },
            {
              "id": "ce92005b-b05e-4b0b-9c22-d517693e8d6d",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "bfa20c3b-49be-4232-9bea-92e532908593",
              "display": "Vava",
              "acceptedAnswers": [
                "Vava",
                "Edvaldo Izidio Neto",
                "ვავა"
              ]
            },
            {
              "id": "492209b5-ae77-4a9c-ab31-3f81454a5a63",
              "display": "Zagallo",
              "acceptedAnswers": [
                "Zagallo",
                "Mario Zagallo",
                "ზაგალო"
              ]
            },
            {
              "id": "e6891cd2-29d1-474f-88e6-082dd27aacbe",
              "display": "Zito",
              "acceptedAnswers": [
                "Zito",
                "Jose Ely de Miranda",
                "ზიტო"
              ]
            },
            {
              "id": "033eaaa9-cc2e-4209-9623-11564432b647",
              "display": "Giovanni Ferrari",
              "acceptedAnswers": [
                "Giovanni Ferrari",
                "Ferrari",
                "ჯოვანი ფერარი"
              ]
            },
            {
              "id": "66e2eddc-3a38-4db7-9667-7ca6eeb92b55",
              "display": "Guido Masetti",
              "acceptedAnswers": [
                "Guido Masetti",
                "Masetti",
                "გუიდო მასეტი"
              ]
            },
            {
              "id": "5ba9e187-1664-4637-8ed0-8a9712718342",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-3",
          "category": "Copa do Mundo",
          "prompt": "Todas as seleções que chegaram às semifinais da Copa do Mundo da FIFA desde 2002",
          "answerGroups": [
            {
              "id": "03e9926b-1b45-4de5-a506-728ed530cdbe",
              "display": "Brasil",
              "acceptedAnswers": [
                "Brazil",
                "ბრაზილია",
                "Brasil"
              ]
            },
            {
              "id": "a025db72-e262-4ff0-adf9-412001d97e72",
              "display": "Alemanha",
              "acceptedAnswers": [
                "Germany",
                "გერმანია",
                "Alemanha"
              ]
            },
            {
              "id": "9bd41960-66bc-4d88-8e4c-9bbb67e57cc1",
              "display": "Turquia",
              "acceptedAnswers": [
                "Turkey",
                "თურქეთი",
                "Turquia"
              ]
            },
            {
              "id": "5168d3d6-042e-491d-94ed-cb955ea17ad6",
              "display": "Coreia do Sul",
              "acceptedAnswers": [
                "South Korea",
                "Korea Republic",
                "სამხრეთ კორეა",
                "Coreia do Sul"
              ]
            },
            {
              "id": "a6bdbdaf-a2b1-41ea-8ac4-b5a1734407f5",
              "display": "Itália",
              "acceptedAnswers": [
                "Italy",
                "იტალია",
                "Itália"
              ]
            },
            {
              "id": "d31e6eed-ec51-4b72-9566-e16a5bb6ca39",
              "display": "França",
              "acceptedAnswers": [
                "France",
                "საფრანგეთი",
                "França"
              ]
            },
            {
              "id": "f0856e5a-317a-4e23-84be-7cb31a3cafe4",
              "display": "Portugal",
              "acceptedAnswers": [
                "Portugal",
                "პორტუგალია"
              ]
            },
            {
              "id": "e9f42a16-feec-47e5-833e-e981d50c1d7d",
              "display": "Espanha",
              "acceptedAnswers": [
                "Spain",
                "ესპანეთი",
                "Espanha"
              ]
            },
            {
              "id": "3c1a2990-1847-459c-a4f6-52b082ebc6b9",
              "display": "Holanda",
              "acceptedAnswers": [
                "Netherlands",
                "ნიდერლანდები",
                "Holanda"
              ]
            },
            {
              "id": "371c42c6-18cc-4c3c-b730-401152f4b022",
              "display": "Uruguai",
              "acceptedAnswers": [
                "Uruguay",
                "ურუგვაი",
                "Uruguai"
              ]
            },
            {
              "id": "70619804-d46a-4120-acab-00e97b8095d1",
              "display": "Argentina",
              "acceptedAnswers": [
                "Argentina",
                "არგენტინა"
              ]
            },
            {
              "id": "e437d383-6847-4b69-bd7a-36d8303731b5",
              "display": "Croácia",
              "acceptedAnswers": [
                "Croatia",
                "ხორვატია",
                "Croácia"
              ]
            },
            {
              "id": "04d95f17-ea43-4c74-b5cf-68c58e3cb7bb",
              "display": "Bélgica",
              "acceptedAnswers": [
                "Belgium",
                "ბელგია",
                "Bélgica"
              ]
            },
            {
              "id": "a11d2b5b-4e85-4db4-bea9-e83be19d2df9",
              "display": "Inglaterra",
              "acceptedAnswers": [
                "England",
                "ინგლისი",
                "Inglaterra"
              ]
            },
            {
              "id": "02af830a-473d-4021-bd28-4a937a00ff50",
              "display": "Marrocos",
              "acceptedAnswers": [
                "Morocco",
                "მაროკო",
                "Marrocos"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-4",
          "category": "Copa do Mundo",
          "prompt": "Todos os jogadores que marcaram 3 gols ou mais em uma mesma partida da Copa do Mundo da FIFA desde 1990",
          "answerGroups": [
            {
              "id": "71cd73b1-bd60-4f7a-a210-c97ad53bbc17",
              "display": "Michel",
              "acceptedAnswers": [
                "Michel",
                "Jose Miguel Gonzalez Martin del Campo",
                "მიჩელი"
              ]
            },
            {
              "id": "f3a874ed-d2db-444a-8633-748a82dd2d3a",
              "display": "Tomas Skuhravy",
              "acceptedAnswers": [
                "Tomas Skuhravy",
                "Skuhravy",
                "ტომაშ სკუჰრავი"
              ]
            },
            {
              "id": "1c04b4e7-c43a-4685-a976-2c383c7d587e",
              "display": "Oleg Salenko",
              "acceptedAnswers": [
                "Oleg Salenko",
                "Salenko",
                "ოლეგ სალენკო"
              ]
            },
            {
              "id": "28769775-2ad7-4330-ae7e-d667718f8b28",
              "display": "Gabriel Batistuta",
              "acceptedAnswers": [
                "Gabriel Batistuta",
                "Batistuta",
                "Batigol",
                "გაბრიელ ბატისტუტა"
              ]
            },
            {
              "id": "fc76787c-f37a-4508-b640-0dbb29fb5237",
              "display": "Pauleta",
              "acceptedAnswers": [
                "Pauleta",
                "Pedro Pauleta",
                "პაულეტა"
              ]
            },
            {
              "id": "9146a037-4053-460d-9db3-b8b2c5d08823",
              "display": "Miroslav Klose",
              "acceptedAnswers": [
                "Miroslav Klose",
                "Klose",
                "მიროსლავ კლოზე"
              ]
            },
            {
              "id": "771ab91c-1ee7-4069-8933-eac7fce62d5c",
              "display": "Gonzalo Higuain",
              "acceptedAnswers": [
                "Gonzalo Higuain",
                "Higuain",
                "Pipita",
                "გონსალო იგუაინი"
              ]
            },
            {
              "id": "cd719e68-aa1c-4c21-901b-33cc41b4d734",
              "display": "Thomas Muller",
              "acceptedAnswers": [
                "Thomas Muller",
                "Muller",
                "თომას მიულერი"
              ]
            },
            {
              "id": "65891bc2-2c6f-4841-a2f1-5a3c36da0d4f",
              "display": "Xherdan Shaqiri",
              "acceptedAnswers": [
                "Xherdan Shaqiri",
                "Shaqiri",
                "ჯერდან შაქირი"
              ]
            },
            {
              "id": "db19fae4-8921-4825-9ee0-c877a6d0cba6",
              "display": "Cristiano Ronaldo",
              "acceptedAnswers": [
                "Cristiano Ronaldo",
                "Ronaldo",
                "CR7",
                "კრიშტიანუ რონალდუ"
              ]
            },
            {
              "id": "f30c1d95-1516-4c0a-87d9-345d8bc85d8c",
              "display": "Harry Kane",
              "acceptedAnswers": [
                "Harry Kane",
                "Kane",
                "ჰარი კეინი"
              ]
            },
            {
              "id": "ec58c3bf-e780-4865-be09-c48e4a2cf2a0",
              "display": "Kylian Mbappe",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "1c34274d-8cb1-4738-8db2-ba581bb4d22b",
              "display": "Goncalo Ramos",
              "acceptedAnswers": [
                "Goncalo Ramos",
                "Ramos",
                "გონსალუ რამოსი"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-5",
          "category": "Copa do Mundo",
          "prompt": "Todos os jogadores que marcaram gols em finais da Copa do Mundo da FIFA desde 1998",
          "answerGroups": [
            {
              "id": "4a90e271-6272-4452-8643-5599833a0540",
              "display": "Zinedine Zidane",
              "acceptedAnswers": [
                "Zinedine Zidane",
                "Zidane",
                "Zizou",
                "ზინედინ ზიდანი"
              ]
            },
            {
              "id": "1fd7a05a-9f15-4c1d-8428-a7b41c8e0403",
              "display": "Emmanuel Petit",
              "acceptedAnswers": [
                "Emmanuel Petit",
                "Petit",
                "ემანუელ პეტი"
              ]
            },
            {
              "id": "101b0e9e-1fc7-4d74-9b85-e9a6b1242a3b",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "a9dea5f5-eb89-467b-b795-7cd63bec623a",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "fbcafd6c-5d83-42c7-9b5c-3600ecaa0d2a",
              "display": "Andres Iniesta",
              "acceptedAnswers": [
                "Andres Iniesta",
                "Iniesta",
                "ანდრეს ინიესტა"
              ]
            },
            {
              "id": "05889171-f733-488d-a682-5b2dc882bb58",
              "display": "Mario Gotze",
              "acceptedAnswers": [
                "Mario Gotze",
                "Gotze",
                "მარიო გიოტცე"
              ]
            },
            {
              "id": "cf222d7a-b66b-4573-a3ca-97001d8151c6",
              "display": "Mario Mandzukic",
              "acceptedAnswers": [
                "Mario Mandzukic",
                "Mandzukic",
                "მარიო მანჯუკიჩი"
              ]
            },
            {
              "id": "fab16a9e-bbe4-4036-b1a1-9fba802eaf66",
              "display": "Ivan Perisic",
              "acceptedAnswers": [
                "Ivan Perisic",
                "Perisic",
                "ივან პერიშიჩი"
              ]
            },
            {
              "id": "907a34c0-9175-42c9-a5b7-7295a06dc23a",
              "display": "Antoine Griezmann",
              "acceptedAnswers": [
                "Antoine Griezmann",
                "Griezmann",
                "ანტუან გრიზმანი"
              ]
            },
            {
              "id": "5030357d-e1d9-45d1-a8f5-30290874fc2a",
              "display": "Paul Pogba",
              "acceptedAnswers": [
                "Paul Pogba",
                "Pogba",
                "პოლ პოგბა"
              ]
            },
            {
              "id": "34d9a023-1d08-4228-a511-27779f045fba",
              "display": "Kylian Mbappe",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "90b4aaa7-b31b-4015-88e7-61c0da99f1a6",
              "display": "Lionel Messi",
              "acceptedAnswers": [
                "Lionel Messi",
                "Messi",
                "Leo Messi",
                "ლიონელ მესი"
              ]
            },
            {
              "id": "444c701e-244e-4cdf-8de6-87c919d76cc4",
              "display": "Angel Di Maria",
              "acceptedAnswers": [
                "Angel Di Maria",
                "Di Maria",
                "ანხელ დი მარია"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-6",
          "category": "Copa do Mundo",
          "prompt": "Todos os jogadores que atuaram na final da Copa do Mundo da FIFA de 2006",
          "answerGroups": [
            {
              "id": "761f7add-4219-4682-b99a-3570d8fb51c6",
              "display": "Gianluigi Buffon",
              "acceptedAnswers": [
                "Gianluigi Buffon",
                "Buffon",
                "Gigi Buffon",
                "ჯანლუიჯი ბუფონი"
              ]
            },
            {
              "id": "aa05d9e9-abb4-4e90-a310-298f297ec57c",
              "display": "Gianluca Zambrotta",
              "acceptedAnswers": [
                "Gianluca Zambrotta",
                "Zambrotta",
                "ჯანლუკა ძამბროტა"
              ]
            },
            {
              "id": "04f12dd5-c4bc-4a83-b5e8-aa675a666545",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            },
            {
              "id": "4223940f-ca69-419e-bff4-8488f509b03e",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "63269df2-6d7e-4e67-8ee7-fed83fc1153d",
              "display": "Fabio Grosso",
              "acceptedAnswers": [
                "Fabio Grosso",
                "Grosso",
                "ფაბიო გროსო"
              ]
            },
            {
              "id": "0e785189-efec-44ed-b9fc-a5e5cf18f725",
              "display": "Mauro Camoranesi",
              "acceptedAnswers": [
                "Mauro Camoranesi",
                "Camoranesi",
                "მაურო კამორანეზი"
              ]
            },
            {
              "id": "88c61f53-3f51-406d-8a00-1d9197022777",
              "display": "Gennaro Gattuso",
              "acceptedAnswers": [
                "Gennaro Gattuso",
                "Gattuso",
                "Rino Gattuso",
                "ჯენარო გატუზო"
              ]
            },
            {
              "id": "f868f04f-e985-4f22-8a54-ac3d345ed2e8",
              "display": "Andrea Pirlo",
              "acceptedAnswers": [
                "Andrea Pirlo",
                "Pirlo",
                "ანდრეა პირლო"
              ]
            },
            {
              "id": "a2ec8927-287d-4a97-80bd-e7a7e8f8c6f9",
              "display": "Simone Perrotta",
              "acceptedAnswers": [
                "Simone Perrotta",
                "Perrotta",
                "სიმონე პეროტა"
              ]
            },
            {
              "id": "d6218bca-f2a6-4999-a38c-ae1f060248d1",
              "display": "Francesco Totti",
              "acceptedAnswers": [
                "Francesco Totti",
                "Totti",
                "ფრანჩესკო ტოტი"
              ]
            },
            {
              "id": "8f80ea91-79d6-4278-be46-3c8e9b475419",
              "display": "Luca Toni",
              "acceptedAnswers": [
                "Luca Toni",
                "Toni",
                "ლუკა ტონი"
              ]
            },
            {
              "id": "84f67da4-aacc-497e-aff2-1be764a3e97b",
              "display": "Daniele De Rossi",
              "acceptedAnswers": [
                "Daniele De Rossi",
                "De Rossi",
                "დანიელე დე როსი"
              ]
            },
            {
              "id": "8a9e86f1-3914-4de2-a27a-c73465fc28ba",
              "display": "Vincenzo Iaquinta",
              "acceptedAnswers": [
                "Vincenzo Iaquinta",
                "Iaquinta",
                "ვინჩენცო იაკვინტა"
              ]
            },
            {
              "id": "7934f4d9-1578-4d85-aa61-0f17611038c2",
              "display": "Alessandro Del Piero",
              "acceptedAnswers": [
                "Alessandro Del Piero",
                "Del Piero",
                "ალესანდრო დელ პიერო"
              ]
            },
            {
              "id": "fc938b4d-eb41-446e-82fc-032efa8f707f",
              "display": "Fabien Barthez",
              "acceptedAnswers": [
                "Fabien Barthez",
                "Barthez",
                "ფაბიენ ბარტეზი"
              ]
            },
            {
              "id": "0fa2d341-21cd-4fea-95f7-50d3742bdb0e",
              "display": "Willy Sagnol",
              "acceptedAnswers": [
                "Willy Sagnol",
                "Sagnol",
                "ვილი სანიოლი"
              ]
            },
            {
              "id": "b52d06b4-269e-4a1b-8ef8-f699d7bcaa55",
              "display": "Lilian Thuram",
              "acceptedAnswers": [
                "Lilian Thuram",
                "Thuram",
                "ლილიან ტიურამი"
              ]
            },
            {
              "id": "daabef11-4158-404a-919c-1e26e7c841d3",
              "display": "William Gallas",
              "acceptedAnswers": [
                "William Gallas",
                "Gallas",
                "უილიამ გალასი"
              ]
            }
          ]
        }
      ]
    },
    "imposter": {
      "challengeType": "imposter",
      "title": "Impostor",
      "description": "Escolha todas as respostas certas — evite os impostores",
      "questionCount": 10,
      "secondsPerQuestion": 30,
      "questions": [
        {
          "id": "pool-im-1",
          "category": "Impostor",
          "difficulty": "hard",
          "prompt": "Quais desses jogadores já bateram oficialmente o recorde mundial de valor de transferência no futebol durante a carreira?",
          "options": [
            {
              "id": "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
              "text": "Neymar"
            },
            {
              "id": "8345d674-8713-4e71-9e71-33ad6fc41ca7",
              "text": "Paul Pogba"
            },
            {
              "id": "2082e185-aab4-4331-a5d4-07d00b36971d",
              "text": "Gareth Bale"
            },
            {
              "id": "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "8ef2ce16-488b-4ca1-ba94-db25b816de94",
              "text": "Zinedine Zidane"
            },
            {
              "id": "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0",
              "text": "Luis Figo"
            },
            {
              "id": "855e1a76-3e79-4234-bffb-0ea77304e4b4",
              "text": "Kylian Mbappe"
            },
            {
              "id": "0ff5663a-f4c1-419c-b122-e1f89c0a1d41",
              "text": "Lionel Messi"
            },
            {
              "id": "8c7b9499-8d9f-483a-9d7a-6d2927abddcd",
              "text": "Erling Haaland"
            },
            {
              "id": "f601f5af-ad31-4b7e-8a5f-a1cfaa647920",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
            "8345d674-8713-4e71-9e71-33ad6fc41ca7",
            "2082e185-aab4-4331-a5d4-07d00b36971d",
            "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
            "8ef2ce16-488b-4ca1-ba94-db25b816de94",
            "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0"
          ]
        },
        {
          "id": "pool-im-2",
          "category": "Impostor",
          "difficulty": "hard",
          "prompt": "Quais desses jogadores ganharam o Prêmio FIFA Puskás de gol mais bonito do ano?",
          "options": [
            {
              "id": "1e941467-d22d-4788-883b-9005a09b9a31",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
              "text": "Neymar"
            },
            {
              "id": "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
              "text": "Zlatan Ibrahimovic"
            },
            {
              "id": "9231e525-b0ee-410d-88f1-ac4b589b85b3",
              "text": "James Rodriguez"
            },
            {
              "id": "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
              "text": "Olivier Giroud"
            },
            {
              "id": "8b5e358c-ad2e-47c8-9b3e-dc79d2268330",
              "text": "Mohamed Salah"
            },
            {
              "id": "971c0f5d-f7ef-47c9-b49e-fdf3e216ff0a",
              "text": "Lionel Messi"
            },
            {
              "id": "209cc029-54cf-42b0-a3c7-5b97ac0f2a76",
              "text": "Wayne Rooney"
            },
            {
              "id": "c256f0bd-d46e-466e-acb9-82aee2b4f932",
              "text": "Gareth Bale"
            },
            {
              "id": "f9192ce0-99cb-48d9-95de-9c5c8abaefdc",
              "text": "Luis Suarez"
            }
          ],
          "correctOptionIds": [
            "1e941467-d22d-4788-883b-9005a09b9a31",
            "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
            "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
            "9231e525-b0ee-410d-88f1-ac4b589b85b3",
            "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
            "8b5e358c-ad2e-47c8-9b3e-dc79d2268330"
          ]
        },
        {
          "id": "pool-im-3",
          "category": "Impostor",
          "difficulty": "medium",
          "prompt": "Quais desses jogadores atuaram em partidas oficiais pelos times principais do Chelsea e do Arsenal?",
          "options": [
            {
              "id": "6b08478e-c982-43b6-8376-c7c221b97bdc",
              "text": "Ashley Cole"
            },
            {
              "id": "6f109426-07e3-48c9-99af-b5d14695e83a",
              "text": "Petr Cech"
            },
            {
              "id": "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
              "text": "Olivier Giroud"
            },
            {
              "id": "221f11ba-53da-4bc3-9417-79b799351963",
              "text": "Cesc Fabregas"
            },
            {
              "id": "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
              "text": "Pierre-Emerick Aubameyang"
            },
            {
              "id": "4bca8460-be51-4e6b-92c8-5d33cffcee0d",
              "text": "Kai Havertz"
            },
            {
              "id": "5460a318-e4b8-4491-914d-9e504b4f18eb",
              "text": "Eden Hazard"
            },
            {
              "id": "dc055843-a012-4f1a-9464-5c83da11c5b2",
              "text": "Frank Lampard"
            },
            {
              "id": "22998b99-33b7-405e-911b-b68eee1ac8c0",
              "text": "Mesut Ozil"
            },
            {
              "id": "30b280ed-1957-4d4d-a4f5-38fea489a124",
              "text": "Alexis Sanchez"
            }
          ],
          "correctOptionIds": [
            "6b08478e-c982-43b6-8376-c7c221b97bdc",
            "6f109426-07e3-48c9-99af-b5d14695e83a",
            "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
            "221f11ba-53da-4bc3-9417-79b799351963",
            "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
            "4bca8460-be51-4e6b-92c8-5d33cffcee0d"
          ]
        },
        {
          "id": "pool-im-4",
          "category": "Impostor",
          "difficulty": "medium",
          "prompt": "Quais desses jogadores marcaram 50 gols oficiais ou mais pela seleção principal?",
          "options": [
            {
              "id": "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
              "text": "Lionel Messi"
            },
            {
              "id": "ce07e566-501e-49e9-a084-6bca158b0ccd",
              "text": "Robert Lewandowski"
            },
            {
              "id": "f3062504-1861-4a55-9e62-07cfdd1d2db3",
              "text": "Romelu Lukaku"
            },
            {
              "id": "88222b36-997c-4665-8aa1-2cfd4b7969ff",
              "text": "Harry Kane"
            },
            {
              "id": "202215ba-d933-41db-8f1d-9f3b8646bcc6",
              "text": "Neymar"
            },
            {
              "id": "5b65f1c5-a06a-40bf-a903-e017e4476f33",
              "text": "Karim Benzema"
            },
            {
              "id": "23efa1b9-3f20-4b54-8e4a-222ae6d6f90f",
              "text": "Sergio Aguero"
            },
            {
              "id": "0b25bd03-0772-4bff-bffe-27e2e4918b30",
              "text": "Eden Hazard"
            },
            {
              "id": "bb5a3905-c255-4b67-ba47-6da2454fc87c",
              "text": "Diego Maradona"
            }
          ],
          "correctOptionIds": [
            "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
            "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
            "ce07e566-501e-49e9-a084-6bca158b0ccd",
            "f3062504-1861-4a55-9e62-07cfdd1d2db3",
            "88222b36-997c-4665-8aa1-2cfd4b7969ff",
            "202215ba-d933-41db-8f1d-9f3b8646bcc6"
          ]
        },
        {
          "id": "pool-im-5",
          "category": "Impostor",
          "difficulty": "hard",
          "prompt": "Quais desses jogadores ganharam a Bola de Ouro enquanto jogavam pelo Real Madrid?",
          "options": [
            {
              "id": "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
              "text": "Luka Modric"
            },
            {
              "id": "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
              "text": "Karim Benzema"
            },
            {
              "id": "3373a54d-5c3b-43e3-a198-d231f6f5103a",
              "text": "Luis Figo"
            },
            {
              "id": "ba6c9db0-b437-45e5-9d7b-e49062124e06",
              "text": "Ronaldo Nazario"
            },
            {
              "id": "80d51981-d426-4ccf-904e-e6c6a0cff56a",
              "text": "Fabio Cannavaro"
            },
            {
              "id": "7c35cd7c-3794-420a-b138-d5960509f0b0",
              "text": "Zinedine Zidane"
            },
            {
              "id": "36a0e56d-44c7-491c-9487-eb67d28a9b26",
              "text": "Kaka"
            },
            {
              "id": "81b9afd7-8b48-4585-a04a-66ab87ec1540",
              "text": "Raul"
            },
            {
              "id": "f3b6e339-ad21-40ec-aad9-c14f21f97ce8",
              "text": "Gareth Bale"
            }
          ],
          "correctOptionIds": [
            "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
            "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
            "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
            "3373a54d-5c3b-43e3-a198-d231f6f5103a",
            "ba6c9db0-b437-45e5-9d7b-e49062124e06",
            "80d51981-d426-4ccf-904e-e6c6a0cff56a"
          ]
        },
        {
          "id": "pool-im-6",
          "category": "Impostor",
          "difficulty": "hard",
          "prompt": "Quais desses jogadores marcaram um gol pelo Liverpool em uma final da UEFA Champions League?",
          "options": [
            {
              "id": "86e4998d-4799-4cf1-a04d-0c124335b490",
              "text": "Steven Gerrard"
            },
            {
              "id": "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
              "text": "Xabi Alonso"
            },
            {
              "id": "fc83e7da-54d8-42e4-93bc-5dcf78870902",
              "text": "Vladimir Smicer"
            },
            {
              "id": "23776345-2186-469a-bdd0-f12af53ca238",
              "text": "Mohamed Salah"
            },
            {
              "id": "65f09cd2-5a27-49fc-b32a-b44e96126236",
              "text": "Divock Origi"
            },
            {
              "id": "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47",
              "text": "Sadio Mane"
            },
            {
              "id": "c569d08d-5fb2-478d-b6d1-4b8d48b78a17",
              "text": "Roberto Firmino"
            },
            {
              "id": "5879509b-72ac-42b8-bb12-6832d49d0ec3",
              "text": "Fernando Torres"
            },
            {
              "id": "1b42316a-9565-4ac4-a9e0-e66ee915715a",
              "text": "Luis Suarez"
            },
            {
              "id": "e11e081e-4cbf-41a3-8ed6-782653ffc317",
              "text": "Michael Owen"
            }
          ],
          "correctOptionIds": [
            "86e4998d-4799-4cf1-a04d-0c124335b490",
            "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
            "fc83e7da-54d8-42e4-93bc-5dcf78870902",
            "23776345-2186-469a-bdd0-f12af53ca238",
            "65f09cd2-5a27-49fc-b32a-b44e96126236",
            "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47"
          ]
        },
        {
          "id": "pool-im-7",
          "category": "Impostor",
          "difficulty": "medium",
          "prompt": "Quais desses clubes venceram a Premier League inglesa desde a mudança de nome na temporada 1992/93?",
          "options": [
            {
              "id": "db293312-8add-438e-94d4-79052af8761f",
              "text": "Blackburn Rovers"
            },
            {
              "id": "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
              "text": "Leicester City"
            },
            {
              "id": "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
              "text": "Chelsea"
            },
            {
              "id": "11e8c495-80b3-4319-be48-ce20ab4b80d6",
              "text": "Manchester City"
            },
            {
              "id": "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
              "text": "Arsenal"
            },
            {
              "id": "89310ddd-157b-4d0d-8a1b-ff892c086273",
              "text": "Liverpool"
            },
            {
              "id": "893d9e78-6ea4-49a2-b453-6214fa5cd9ed",
              "text": "Newcastle United"
            },
            {
              "id": "875f7e24-76e7-43a9-a417-8a6e93b2ed7b",
              "text": "Tottenham Hotspur"
            },
            {
              "id": "17d3f902-c6c8-4a12-a2ce-beb729941ac0",
              "text": "Aston Villa"
            },
            {
              "id": "b79019a1-6b6a-47c5-b681-f511d530153f",
              "text": "Everton"
            }
          ],
          "correctOptionIds": [
            "db293312-8add-438e-94d4-79052af8761f",
            "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
            "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
            "11e8c495-80b3-4319-be48-ce20ab4b80d6",
            "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
            "89310ddd-157b-4d0d-8a1b-ff892c086273"
          ]
        },
        {
          "id": "pool-im-8",
          "category": "Impostor",
          "difficulty": "hard",
          "prompt": "Quais desses jogadores ganharam o prêmio Golden Boy?",
          "options": [
            {
              "id": "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
              "text": "Wayne Rooney"
            },
            {
              "id": "d5065fb1-e01e-4fb7-a303-05081ecc936d",
              "text": "Lionel Messi"
            },
            {
              "id": "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
              "text": "Kylian Mbappe"
            },
            {
              "id": "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
              "text": "Erling Haaland"
            },
            {
              "id": "71e512eb-dcb6-41f9-8a99-e781a0864271",
              "text": "Pedri"
            },
            {
              "id": "3b2ca30a-c068-4fca-8811-423f7a7d0c63",
              "text": "Jude Bellingham"
            },
            {
              "id": "df25562a-cfad-496d-9513-743d0437a904",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "973489f8-7600-4ce8-b689-fe8733c29840",
              "text": "Neymar"
            },
            {
              "id": "ebb960ef-f3da-456a-96cc-f3f03c1e85f2",
              "text": "Harry Kane"
            },
            {
              "id": "577bdb16-e146-43b8-8838-87e3ad803754",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
            "d5065fb1-e01e-4fb7-a303-05081ecc936d",
            "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
            "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
            "71e512eb-dcb6-41f9-8a99-e781a0864271",
            "3b2ca30a-c068-4fca-8811-423f7a7d0c63"
          ]
        },
        {
          "id": "pool-im-9",
          "category": "Impostor",
          "difficulty": "easy",
          "prompt": "Quais desses jogadores atuaram em uma partida oficial pelo Arsenal FC?",
          "options": [
            {
              "id": "159c9f94-2e3b-42fb-b1c2-1c159896842d",
              "text": "Cesc Fabregas"
            },
            {
              "id": "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
              "text": "Robin van Persie"
            },
            {
              "id": "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
              "text": "Ashley Cole"
            },
            {
              "id": "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
              "text": "Samir Nasri"
            },
            {
              "id": "d204d645-b169-45b6-b923-188033a60b07",
              "text": "Olivier Giroud"
            },
            {
              "id": "6793ba14-c1ef-4432-a891-cecf3d210832",
              "text": "Alexis Sanchez"
            },
            {
              "id": "e0b71616-2ff1-4cc3-af4a-20256fd12a11",
              "text": "Gareth Bale"
            },
            {
              "id": "a1ff7a09-866f-4c04-b7ee-454ef1c38c07",
              "text": "Luka Modric"
            },
            {
              "id": "cca56fc4-9811-43b4-bfdd-a264323f38b6",
              "text": "Eden Hazard"
            },
            {
              "id": "f3075652-7e6c-48a2-b909-603c9f2bc905",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "159c9f94-2e3b-42fb-b1c2-1c159896842d",
            "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
            "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
            "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
            "d204d645-b169-45b6-b923-188033a60b07",
            "6793ba14-c1ef-4432-a891-cecf3d210832"
          ]
        },
        {
          "id": "pool-im-10",
          "category": "Impostor",
          "difficulty": "medium",
          "prompt": "Quais dessas seleções venceram o Campeonato Europeu da UEFA (Euro)?",
          "options": [
            {
              "id": "dd7649d9-19c7-4209-b043-1fca69c5c604",
              "text": "Itália"
            },
            {
              "id": "0a7860ce-6642-49e8-9e32-7d8784beae52",
              "text": "Portugal"
            },
            {
              "id": "023626b1-d025-421d-871d-e1af8387bc79",
              "text": "Holanda"
            },
            {
              "id": "c81935a6-26fd-4175-84ee-a6271dd8063f",
              "text": "Grécia"
            },
            {
              "id": "087b074e-ec0d-4140-9cb3-f67ef72fe091",
              "text": "Dinamarca"
            },
            {
              "id": "85249799-7726-4e18-9754-052dec852365",
              "text": "Espanha"
            },
            {
              "id": "74c71a4d-3b05-4690-93a3-a61ecc9ae098",
              "text": "Inglaterra"
            },
            {
              "id": "bee6aa86-fa7d-4e22-beae-4bde2962a19a",
              "text": "Bélgica"
            },
            {
              "id": "2d36cf35-d987-42aa-a672-4e7a99f8fce5",
              "text": "Croácia"
            },
            {
              "id": "2225dfa8-2a85-4cd7-b249-0d9a923804db",
              "text": "Suécia"
            }
          ],
          "correctOptionIds": [
            "dd7649d9-19c7-4209-b043-1fca69c5c604",
            "0a7860ce-6642-49e8-9e32-7d8784beae52",
            "023626b1-d025-421d-871d-e1af8387bc79",
            "c81935a6-26fd-4175-84ee-a6271dd8063f",
            "087b074e-ec0d-4140-9cb3-f67ef72fe091",
            "85249799-7726-4e18-9754-052dec852365"
          ]
        }
      ]
    },
    "careerPath": {
      "challengeType": "careerPath",
      "title": "Trajetória da carreira",
      "description": "Adivinhe o jogador pelo histórico de transferências",
      "questionCount": 10,
      "secondsPerQuestion": 25,
      "questions": [
        {
          "id": "pool-cp-1",
          "category": "Copa do Mundo",
          "difficulty": "easy",
          "prompt": "De quem é esta trajetória?",
          "clubs": [
            "Southampton",
            "Tottenham Hotspur",
            "Real Madrid",
            "Los Angeles FC"
          ],
          "displayAnswer": "Gareth Bale",
          "acceptedAnswers": [
            "Gareth Bale",
            "Bale",
            "გარეთ ბეილი",
            "Gareth",
            "ბეილი",
            "გარეთ",
            "გარეთ ბეილ",
            "ბეილ"
          ]
        },
        {
          "id": "pool-cp-2",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "De quem é esta trajetória?",
          "clubs": [
            "Schalke 04",
            "Werder Bremen",
            "Real Madrid",
            "Arsenal",
            "Fenerbahçe",
            "Başakşehir"
          ],
          "displayAnswer": "Mesut Özil",
          "acceptedAnswers": [
            "Mesut Özil",
            "Ozil",
            "Oezil",
            "მესუთ ოზილი",
            "Mesut",
            "ოზილი",
            "მესუთ",
            "მესუთ ოზილ",
            "ოზილ",
            "Mesut Oezil"
          ]
        },
        {
          "id": "pool-cp-3",
          "category": "Copa do Mundo",
          "difficulty": "easy",
          "prompt": "De quem é esta trajetória?",
          "clubs": [
            "Znicz Pruszków",
            "Lech Poznań",
            "Borussia Dortmund",
            "Bayern de Munique",
            "Barcelona"
          ],
          "displayAnswer": "Robert Lewandowski",
          "acceptedAnswers": [
            "Robert Lewandowski",
            "Lewandowski",
            "Lewy",
            "რობერტ ლევანდოვსკი",
            "Robert",
            "ლევანდოვსკი",
            "რობერტ",
            "რობერტ ლევანდოვსკ",
            "ლევანდოვსკ"
          ]
        },
        {
          "id": "pool-cp-4",
          "category": "Copa do Mundo",
          "difficulty": "easy",
          "prompt": "De quem é esta trajetória?",
          "clubs": [
            "Barcelona",
            "Paris Saint-Germain",
            "Inter Miami"
          ],
          "displayAnswer": "Lionel Messi",
          "acceptedAnswers": [
            "Lionel Messi",
            "Messi",
            "LM10",
            "ლიონელ მესი",
            "Lionel",
            "მესი",
            "ლიონელ",
            "ლიონელ მეს",
            "მეს"
          ]
        },
        {
          "id": "pool-cp-5",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "De quem é esta trajetória?",
          "clubs": [
            "Genk",
            "Chelsea",
            "Werder Bremen",
            "VfL Wolfsburg",
            "Manchester City",
            "Napoli"
          ],
          "displayAnswer": "Kevin De Bruyne",
          "acceptedAnswers": [
            "Kevin De Bruyne",
            "De Bruyne",
            "KDB",
            "კევინ დე ბრუინი",
            "Bruyne",
            "Kevin",
            "დე ბრუინი",
            "ბრუინი",
            "კევინ",
            "კევინ დე ბრუინ",
            "დე ბრუინ",
            "ბრუინ"
          ]
        },
        {
          "id": "pool-cp-6",
          "category": "Copa do Mundo",
          "difficulty": "easy",
          "prompt": "De quem é esta trajetória?",
          "clubs": [
            "Birmingham City",
            "Borussia Dortmund",
            "Real Madrid"
          ],
          "displayAnswer": "Jude Bellingham",
          "acceptedAnswers": [
            "Jude Bellingham",
            "Bellingham",
            "ჯუდ ბელინგემი",
            "Jude",
            "ბელინგემი",
            "ჯუდ",
            "ჯუდ ბელინგემ",
            "ბელინგემ"
          ]
        },
        {
          "id": "pool-cp-7",
          "category": "Copa do Mundo",
          "difficulty": "easy",
          "prompt": "De quem é esta trajetória?",
          "clubs": [
            "Bryne",
            "Molde",
            "Red Bull Salzburg",
            "Borussia Dortmund",
            "Manchester City"
          ],
          "displayAnswer": "Erling Haaland",
          "acceptedAnswers": [
            "Erling Haaland",
            "Haaland",
            "ერლინგ ჰოლანდი",
            "Erling",
            "ჰოლანდი",
            "ერლინგ",
            "ერლინგ ჰოლანდ",
            "ჰოლანდ"
          ]
        },
        {
          "id": "pool-cp-8",
          "category": "Copa do Mundo",
          "difficulty": "easy",
          "prompt": "De quem é esta trajetória?",
          "clubs": [
            "Tottenham Hotspur",
            "Leyton Orient",
            "Millwall",
            "Leicester City",
            "Norwich City",
            "Bayern de Munique"
          ],
          "displayAnswer": "Harry Kane",
          "acceptedAnswers": [
            "Harry Kane",
            "Kane",
            "ჰარი კეინი",
            "Harry",
            "კეინი",
            "ჰარი",
            "ჰარი კეინ",
            "კეინ",
            "ჰარ"
          ]
        },
        {
          "id": "pool-cp-9",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "De quem é esta trajetória?",
          "clubs": [
            "Bayern de Munique",
            "Bayer Leverkusen",
            "Real Madrid"
          ],
          "displayAnswer": "Toni Kroos",
          "acceptedAnswers": [
            "Toni Kroos",
            "Kroos",
            "ტონი კროოსი",
            "Toni",
            "კროოსი",
            "ტონი",
            "ტონი კროოს",
            "კროოს",
            "ტონ"
          ]
        },
        {
          "id": "pool-cp-10",
          "category": "Copa do Mundo",
          "difficulty": "easy",
          "prompt": "De quem é esta trajetória?",
          "clubs": [
            "Dinamo Zagreb",
            "Zrinjski Mostar",
            "Inter Zaprešić",
            "Tottenham Hotspur",
            "Real Madrid"
          ],
          "displayAnswer": "Luka Modrić",
          "acceptedAnswers": [
            "Luka Modrić",
            "Modric",
            "ლუკა მოდრიჩი",
            "Luka",
            "მოდრიჩი",
            "ლუკა",
            "ლუკა მოდრიჩ",
            "მოდრიჩ"
          ]
        }
      ]
    },
    "highLow": {
      "challengeType": "highLow",
      "title": "Maior ou menor",
      "description": "Escolha o maior valor para manter sua sequência",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-hl-1",
          "category": "Copa do Mundo",
          "difficulty": "medium",
          "prompt": "Quem marcou mais gols na história da Premier League? (Quem vencer continua)",
          "statLabel": "Gols na história da Premier League",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Robin van Persie",
              "rightValue": 144
            },
            {
              "id": "m1",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m2",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m3",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            },
            {
              "id": "m4",
              "leftName": "Andrew Cole",
              "leftValue": 187,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            }
          ]
        },
        {
          "id": "pool-hl-2",
          "category": "Copa do Mundo",
          "difficulty": "easy",
          "prompt": "Quem marcou mais gols na história da UEFA Champions League? (Quem vencer continua)",
          "statLabel": "Gols na história da UEFA Champions League",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Ruud van Nistelrooy",
              "leftValue": 56,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m1",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m2",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m3",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m4",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Cristiano Ronaldo",
              "rightValue": 140
            }
          ]
        }
      ]
    },
    "putInOrder": {
      "challengeType": "putInOrder",
      "title": "Coloque em ordem",
      "description": "Arraste os itens para a ordem correta",
      "roundCount": 2,
      "itemsPerRound": 4,
      "rounds": [
        {
          "id": "pool-po-1",
          "category": "Serie A",
          "prompt": "Ordene estes jogadores pelo número de partidas que disputaram na Serie A, do menor para o maior.",
          "direction": "asc",
          "items": [
            {
              "id": "d8a6a6b5-d699-4e52-86f7-e6a21ca07709",
              "label": "Gabriel Batistuta",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "9453f3c4-4681-48db-8b7d-aa133b0e0091",
              "label": "Alessandro Del Piero",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "3b147471-63f4-45a2-8071-418cbb618954",
              "label": "Francesco Totti",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "822ce937-06f4-442a-812c-52614b737f5b",
              "label": "Paolo Maldini",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-2",
          "category": "Copa do Mundo de 2010 na África do Sul",
          "prompt": "Ordene estes estádios da Copa do Mundo de 2010 pela capacidade oficial (do maior para o menor)",
          "direction": "desc",
          "items": [
            {
              "id": "015a242f-13db-4971-8327-c534aa3fc65f",
              "label": "Loftus Versfeld Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "e694e42b-f8ad-45d7-9382-50e4fd5b6233",
              "label": "Cape Town Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "6f926788-ec90-4fb0-8f37-efb61322da4d",
              "label": "Royal Bafokeng Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 4
            },
            {
              "id": "078741dd-d88d-4163-bdbd-c1195a76b4a1",
              "label": "Soccer City",
              "details": null,
              "emoji": null,
              "sortValue": 1
            }
          ]
        },
        {
          "id": "pool-po-3",
          "category": "Bola de Ouro",
          "prompt": "Ordene estes jogadores pela conquista mais recente da Bola de Ouro (da mais recente para a mais antiga)",
          "direction": "desc",
          "items": [
            {
              "id": "d25f1f8c-373a-409c-89d5-230872bbf90e",
              "label": "Lionel Messi",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "2a3e26db-ccad-4710-8a5d-27dee1864d7c",
              "label": "Luka Modric",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "cc3e7b9a-b219-4b31-bc98-624dc18b78c7",
              "label": "Kaka",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "467b7bbb-2037-4953-8861-612ce03fb345",
              "label": "George Weah",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-4",
          "category": "Década de 2010",
          "prompt": "Ordene estes jogadores pelo valor total de transferências na década de 2010 (do maior para o menor)",
          "direction": "desc",
          "items": [
            {
              "id": "5aa5f0bc-1369-4822-ab92-109b63916d93",
              "label": "Neymar (para o PSG)",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "0691cb88-2082-42f6-9e88-f0ec21ad382b",
              "label": "Kylian Mbappe (para o PSG)",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "dde07dcb-64e9-4296-b3ea-996b4180fa62",
              "label": "Paul Pogba (para o Man Utd)",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "b0d919d8-19bf-48c3-a875-bb817a202598",
              "label": "Alisson Becker (para o Liverpool)",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        }
      ]
    }
  },
  "de": {
    "trueFalse": {
      "challengeType": "trueFalse",
      "title": "Wahr oder falsch",
      "description": "Entscheide, ob jede Fußballaussage wahr oder falsch ist.",
      "questionCount": 10,
      "secondsPerQuestion": 15,
      "questions": [
        {
          "id": "pool-tf-1",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Die italienische Männer-Nationalmannschaft qualifizierte sich nicht für die FIFA-Weltmeisterschaft 2022 in Katar.",
          "trueLabel": "Wahr",
          "falseLabel": "Falsch",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-2",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Gareth Bale erzielte 2018 im Finale der UEFA Champions League gegen Liverpool ein Tor per Fallrückzieher.",
          "trueLabel": "Wahr",
          "falseLabel": "Falsch",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-3",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Bei der ersten FIFA-Weltmeisterschaft der Männer 1930 nahmen genau 32 Mannschaften teil.",
          "trueLabel": "Wahr",
          "falseLabel": "Falsch",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-4",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Portugal gewann das Finale der UEFA Euro 2016, obwohl Cristiano Ronaldo in der ersten Halbzeit verletzungsbedingt ausgewechselt wurde.",
          "trueLabel": "Wahr",
          "falseLabel": "Falsch",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-5",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Brasilien ist das einzige Land, das an jeder FIFA-Weltmeisterschaft der Männer teilgenommen hat.",
          "trueLabel": "Wahr",
          "falseLabel": "Falsch",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-6",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Zlatan Ibrahimović gewann während seiner Zeit beim FC Barcelona die UEFA Champions League.",
          "trueLabel": "Wahr",
          "falseLabel": "Falsch",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-7",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Pep Guardiola gewann mit dem FC Barcelona als Spieler und Trainer den Europapokal der Landesmeister / die UEFA Champions League.",
          "trueLabel": "Wahr",
          "falseLabel": "Falsch",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-8",
          "category": "Weltmeisterschaft",
          "difficulty": "hard",
          "prompt": "Die uruguayische Nationalmannschaft hat die Copa América öfter gewonnen als die brasilianische.",
          "trueLabel": "Wahr",
          "falseLabel": "Falsch",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-9",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Manchester City gewann die englische Premier League in der Saison 2017/18 mit genau 100 Punkten.",
          "trueLabel": "Wahr",
          "falseLabel": "Falsch",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-10",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Die brasilianische Legende Pelé spielte nie als Profi für einen europäischen Verein.",
          "trueLabel": "Wahr",
          "falseLabel": "Falsch",
          "correctAnswer": true
        }
      ]
    },
    "clues": {
      "challengeType": "clues",
      "title": "Wer bin ich?",
      "description": "Errate den Spieler anhand der Hinweise – je weniger Hinweise, desto mehr Punkte.",
      "questionCount": 5,
      "secondsPerClueStep": 12,
      "questions": [
        {
          "id": "pool-cl-1",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "displayAnswer": "Kaka",
          "acceptedAnswers": [
            "Kaka",
            "Ricardo Izecson dos Santos Leite",
            "კაკა",
            "რიკარდო იზეკსონ დოს სანტოს ლეიტე"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Ich begann meine Karriere beim FC São Paulo, bevor ich 2003 nach Europa wechselte."
            },
            {
              "type": "text",
              "content": "Ich bereitete 2005 im Champions-League-Finale in Istanbul mit einem atemberaubenden Distanzpass Hernán Crespos Tor vor."
            },
            {
              "type": "text",
              "content": "2007 erhielt ich die Auszeichnungen FIFA-Weltfußballer des Jahres und Ballon d’Or – als letzter Spieler vor der Messi-Ronaldo-Ära."
            },
            {
              "type": "text",
              "content": "Ich gewann 2007 mit dem AC Mailand die Champions League und wechselte 2009 zu Real Madrid."
            },
            {
              "type": "text",
              "content": "Ich bin ein brasilianischer Spielmacher, trug beim AC Mailand die Rückennummer 22 und bei Real Madrid die 8 und bin für mein elegantes Dribbling bekannt."
            }
          ]
        },
        {
          "id": "pool-cl-2",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "displayAnswer": "Xavi",
          "acceptedAnswers": [
            "Xavi",
            "Xavi Hernández",
            "Xavi Hernandez",
            "ჩავი",
            "ჩავი ერნანდესი"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Ich gab 1998 unter Louis van Gaal mein Debüt in der ersten Mannschaft des FC Barcelona."
            },
            {
              "type": "text",
              "content": "In der La-Liga-Saison 2008/09 gab ich 20 Vorlagen und wurde zum Spieler des Turniers bei der EM 2008 gewählt."
            },
            {
              "type": "text",
              "content": "Ich war der Taktgeber des „Tiki-Taka“-Stils beim FC Barcelona und in der spanischen Nationalmannschaft."
            },
            {
              "type": "text",
              "content": "Ich gewann 2010 die Weltmeisterschaft und 2008 sowie 2012 zwei Europameisterschaften in Folge."
            },
            {
              "type": "text",
              "content": "Ich bin ein legendärer spanischer Mittelfeldspieler, trug beim FC Barcelona die Rückennummer 6 und kehrte später als Trainer zum Verein zurück."
            }
          ]
        },
        {
          "id": "pool-cl-3",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "displayAnswer": "Samuel Eto'o",
          "acceptedAnswers": [
            "Samuel Eto'o",
            "სამუელ ეტო'ო",
            "Eto'o",
            "Samuel",
            "ეტო'ო",
            "სამუელ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Real Madrid verpflichtete mich als Jugendspieler. Ich verbrachte jedoch die meiste Zeit als Leihspieler, bevor ich bei Mallorca durchstartete."
            },
            {
              "type": "text",
              "content": "Ich bin der einzige Spieler, der mit zwei verschiedenen Vereinen in Folge das europäische Triple gewann: 2009 mit Barcelona und 2010 mit Inter Mailand."
            },
            {
              "type": "text",
              "content": "Ich traf für den FC Barcelona in zwei UEFA-Champions-League-Finals (2006 und 2009)."
            },
            {
              "type": "text",
              "content": "Ich gewann viermal die Auszeichnung Afrikas Fußballer des Jahres und 2000 olympisches Gold."
            },
            {
              "type": "text",
              "content": "Ich bin ein legendärer kamerunischer Stürmer und spielte im Angriff für Barcelona, Inter Mailand und Chelsea."
            }
          ]
        },
        {
          "id": "pool-cl-4",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "displayAnswer": "Franck Ribery",
          "acceptedAnswers": [
            "Franck Ribery",
            "ფრანკ რიბერი",
            "Ribery",
            "Franck",
            "რიბერი",
            "ფრანკ",
            "ფრანკ რიბერ",
            "რიბერ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Bevor ich 2005 bei Marseille unterschrieb, spielte ich für Boulogne, Alès, Brest, Metz und Galatasaray."
            },
            {
              "type": "text",
              "content": "Ich wurde dreimal zu Frankreichs Fußballer des Jahres gewählt und belegte bei der Ballon-d’Or-Wahl 2013 den dritten Platz."
            },
            {
              "type": "text",
              "content": "Ich spielte zwölf Saisons beim FC Bayern München, gewann neun Bundesliga-Titel und 2013 die Champions League."
            },
            {
              "type": "text",
              "content": "Mit Arjen Robben bildete ich das legendäre Flügelduo „Robbery“."
            },
            {
              "type": "text",
              "content": "Ich bin ein französischer Flügelspieler, bekannt für meine Gesichtsnarbe, mein explosives Tempo und die Rückennummer 7 beim FC Bayern München."
            }
          ]
        },
        {
          "id": "pool-cl-5",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "displayAnswer": "David Villa",
          "acceptedAnswers": [
            "David Villa",
            "დავიდ ვილია",
            "Villa",
            "David",
            "ვილია",
            "დავიდ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Ich begann meine Karriere bei Sporting Gijón und Real Zaragoza, bevor ich von 2005 bis 2010 beim FC Valencia glänzte."
            },
            {
              "type": "text",
              "content": "Ich wurde mit vier Toren Torschützenkönig der EM 2008, bei der Spanien den Titel gewann."
            },
            {
              "type": "text",
              "content": "Bei der FIFA-Weltmeisterschaft 2010 erzielte ich fünf Tore und spielte eine wichtige Rolle für Spaniens Titelgewinn."
            },
            {
              "type": "text",
              "content": "2010 wechselte ich zum FC Barcelona und erzielte im Champions-League-Finale 2011 gegen Manchester United ein Schlenzertor."
            },
            {
              "type": "text",
              "content": "Ich bin Spaniens Rekordtorschütze mit 59 Toren und trage den Spitznamen „El Guaje“ („der Junge“)."
            }
          ]
        }
      ]
    },
    "countdown": {
      "challengeType": "countdown",
      "title": "Countdown",
      "description": "Nenne so viele richtige Antworten wie möglich, bevor die Zeit abläuft.",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-cd-1",
          "category": "Weltmeisterschaft",
          "prompt": "Alle Kapitäne, die den WM-Pokal in die Höhe gestemmt haben",
          "answerGroups": [
            {
              "id": "641e6dd4-60f6-4a3c-9ba1-702591b9333c",
              "display": "Jose Nasazzi",
              "acceptedAnswers": [
                "Jose Nasazzi",
                "Nasazzi",
                "ხოსე ნასასი"
              ]
            },
            {
              "id": "787f3eb3-8e18-4b6f-8c37-00bab6dc2632",
              "display": "Gianpiero Combi",
              "acceptedAnswers": [
                "Gianpiero Combi",
                "Combi",
                "ჯანპიერო კომბი"
              ]
            },
            {
              "id": "97a8b60c-f2f9-43bc-97b0-565cf7a23296",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            },
            {
              "id": "0f48bae0-e9af-4a52-a577-f29df25ac5db",
              "display": "Obdulio Varela",
              "acceptedAnswers": [
                "Obdulio Varela",
                "Varela",
                "ობდულიო ვარელა"
              ]
            },
            {
              "id": "4390dd50-8720-4453-a757-09937d27a500",
              "display": "Fritz Walter",
              "acceptedAnswers": [
                "Fritz Walter",
                "Walter",
                "ფრიც ვალტერი"
              ]
            },
            {
              "id": "82294a5a-7626-4e60-9922-cb5ebce3a868",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "0ec7e730-261a-4156-bae5-92b24c2405f9",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "69809a40-8648-4d54-bacd-81ea14be10bf",
              "display": "Bobby Moore",
              "acceptedAnswers": [
                "Bobby Moore",
                "Moore",
                "ბობი მური"
              ]
            },
            {
              "id": "4bf64e04-982d-4203-af3e-df1541fd6ec4",
              "display": "Carlos Alberto",
              "acceptedAnswers": [
                "Carlos Alberto",
                "Carlos Alberto Torres",
                "კარლოს ალბერტო"
              ]
            },
            {
              "id": "0b236c65-6209-4976-b315-e2173d40be8a",
              "display": "Franz Beckenbauer",
              "acceptedAnswers": [
                "Franz Beckenbauer",
                "Beckenbauer",
                "Der Kaiser",
                "ფრანც ბეკენბაუერი"
              ]
            },
            {
              "id": "7d445ceb-4765-4ada-9cea-efb2b40b10b3",
              "display": "Daniel Passarella",
              "acceptedAnswers": [
                "Daniel Passarella",
                "Passarella",
                "დანიელ პასარელა"
              ]
            },
            {
              "id": "0328c7b6-ad3e-4a91-ac20-68f5a039b49f",
              "display": "Dino Zoff",
              "acceptedAnswers": [
                "Dino Zoff",
                "Zoff",
                "დინო ძოფი"
              ]
            },
            {
              "id": "d65a8d36-6dfd-4302-bd72-820689cb07e8",
              "display": "Diego Maradona",
              "acceptedAnswers": [
                "Diego Maradona",
                "Maradona",
                "El Diego",
                "დიეგო მარადონა"
              ]
            },
            {
              "id": "30dbdf79-f4f7-4b39-a1c5-5822497cd20b",
              "display": "Lothar Matthaus",
              "acceptedAnswers": [
                "Lothar Matthaus",
                "Matthaus",
                "ლოთარ მათეუსი"
              ]
            },
            {
              "id": "c2fe8b02-5551-4ef1-8b09-802f4d2bdc9b",
              "display": "Dunga",
              "acceptedAnswers": [
                "Dunga",
                "Carlos Caetano Bledorn Verri",
                "დუნგა"
              ]
            },
            {
              "id": "ccc447c4-a8b5-47f3-8dc3-a5ff70dd31dc",
              "display": "Didier Deschamps",
              "acceptedAnswers": [
                "Didier Deschamps",
                "Deschamps",
                "დიდიე დეშამი"
              ]
            },
            {
              "id": "2d4d3be7-cea9-481b-8a58-5296192ed5ce",
              "display": "Cafu",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "40a23e8e-b060-4d17-ad8b-1157c3699b9e",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-2",
          "category": "Weltmeisterschaft",
          "prompt": "Alle Spieler, die die FIFA-Weltmeisterschaft mindestens zweimal gewonnen haben",
          "answerGroups": [
            {
              "id": "a6802d9d-b9af-42c6-aaa1-3e4f369c4dc8",
              "display": "Pele",
              "acceptedAnswers": [
                "Pele",
                "Edson Arantes do Nascimento",
                "პელე"
              ]
            },
            {
              "id": "8d65c7ca-8974-4379-bdf4-05345d9a2aa4",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "9a792ec4-4c8c-4220-99e2-420de24711a7",
              "display": "Cafu",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "c9666d25-5400-4364-baf8-a83c093590dc",
              "display": "Castilho",
              "acceptedAnswers": [
                "Castilho",
                "Carlos Jose Castilho",
                "კასტილიო"
              ]
            },
            {
              "id": "2b86138e-3128-4b09-b4a3-bb7a83ca608a",
              "display": "Didi",
              "acceptedAnswers": [
                "Didi",
                "Waldyr Pereira",
                "დიდი"
              ]
            },
            {
              "id": "c0e147e7-ed58-45ed-8489-acb3e1123320",
              "display": "Djalma Santos",
              "acceptedAnswers": [
                "Djalma Santos",
                "Santos",
                "ჯალმა სანტოსი"
              ]
            },
            {
              "id": "b6cf6fc4-39ac-46ab-a0be-5dc76b798f9d",
              "display": "Garrincha",
              "acceptedAnswers": [
                "Garrincha",
                "Manuel Francisco dos Santos",
                "გარინჩა"
              ]
            },
            {
              "id": "fd09e5c4-ff77-4d3e-ad27-621de3e336d9",
              "display": "Gilmar",
              "acceptedAnswers": [
                "Gilmar",
                "Gylmar dos Santos Neves",
                "ჟილმარი"
              ]
            },
            {
              "id": "eb674d1a-116a-4783-85b4-70b49b562c64",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "95e22f8d-49f7-4ca1-94c0-c8b389eff7e5",
              "display": "Nilton Santos",
              "acceptedAnswers": [
                "Nilton Santos",
                "Santos",
                "ნილტონ სანტოსი"
              ]
            },
            {
              "id": "f4250d72-0ff3-44c3-9c4e-54eada796605",
              "display": "Pepe",
              "acceptedAnswers": [
                "Pepe",
                "Jose Macia",
                "პეპე"
              ]
            },
            {
              "id": "ce92005b-b05e-4b0b-9c22-d517693e8d6d",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "bfa20c3b-49be-4232-9bea-92e532908593",
              "display": "Vava",
              "acceptedAnswers": [
                "Vava",
                "Edvaldo Izidio Neto",
                "ვავა"
              ]
            },
            {
              "id": "492209b5-ae77-4a9c-ab31-3f81454a5a63",
              "display": "Zagallo",
              "acceptedAnswers": [
                "Zagallo",
                "Mario Zagallo",
                "ზაგალო"
              ]
            },
            {
              "id": "e6891cd2-29d1-474f-88e6-082dd27aacbe",
              "display": "Zito",
              "acceptedAnswers": [
                "Zito",
                "Jose Ely de Miranda",
                "ზიტო"
              ]
            },
            {
              "id": "033eaaa9-cc2e-4209-9623-11564432b647",
              "display": "Giovanni Ferrari",
              "acceptedAnswers": [
                "Giovanni Ferrari",
                "Ferrari",
                "ჯოვანი ფერარი"
              ]
            },
            {
              "id": "66e2eddc-3a38-4db7-9667-7ca6eeb92b55",
              "display": "Guido Masetti",
              "acceptedAnswers": [
                "Guido Masetti",
                "Masetti",
                "გუიდო მასეტი"
              ]
            },
            {
              "id": "5ba9e187-1664-4637-8ed0-8a9712718342",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-3",
          "category": "Weltmeisterschaft",
          "prompt": "Alle Nationalmannschaften, die seit 2002 das WM-Halbfinale erreicht haben",
          "answerGroups": [
            {
              "id": "03e9926b-1b45-4de5-a506-728ed530cdbe",
              "display": "Brasilien",
              "acceptedAnswers": [
                "Brazil",
                "ბრაზილია",
                "Brasilien"
              ]
            },
            {
              "id": "a025db72-e262-4ff0-adf9-412001d97e72",
              "display": "Deutschland",
              "acceptedAnswers": [
                "Germany",
                "გერმანია",
                "Deutschland"
              ]
            },
            {
              "id": "9bd41960-66bc-4d88-8e4c-9bbb67e57cc1",
              "display": "Türkei",
              "acceptedAnswers": [
                "Turkey",
                "თურქეთი",
                "Türkei",
                "Tuerkei"
              ]
            },
            {
              "id": "5168d3d6-042e-491d-94ed-cb955ea17ad6",
              "display": "Südkorea",
              "acceptedAnswers": [
                "South Korea",
                "Korea Republic",
                "სამხრეთ კორეა",
                "Südkorea",
                "Suedkorea"
              ]
            },
            {
              "id": "a6bdbdaf-a2b1-41ea-8ac4-b5a1734407f5",
              "display": "Italien",
              "acceptedAnswers": [
                "Italy",
                "იტალია",
                "Italien"
              ]
            },
            {
              "id": "d31e6eed-ec51-4b72-9566-e16a5bb6ca39",
              "display": "Frankreich",
              "acceptedAnswers": [
                "France",
                "საფრანგეთი",
                "Frankreich"
              ]
            },
            {
              "id": "f0856e5a-317a-4e23-84be-7cb31a3cafe4",
              "display": "Portugal",
              "acceptedAnswers": [
                "Portugal",
                "პორტუგალია"
              ]
            },
            {
              "id": "e9f42a16-feec-47e5-833e-e981d50c1d7d",
              "display": "Spanien",
              "acceptedAnswers": [
                "Spain",
                "ესპანეთი",
                "Spanien"
              ]
            },
            {
              "id": "3c1a2990-1847-459c-a4f6-52b082ebc6b9",
              "display": "Niederlande",
              "acceptedAnswers": [
                "Netherlands",
                "ნიდერლანდები",
                "Niederlande"
              ]
            },
            {
              "id": "371c42c6-18cc-4c3c-b730-401152f4b022",
              "display": "Uruguay",
              "acceptedAnswers": [
                "Uruguay",
                "ურუგვაი"
              ]
            },
            {
              "id": "70619804-d46a-4120-acab-00e97b8095d1",
              "display": "Argentinien",
              "acceptedAnswers": [
                "Argentina",
                "არგენტინა",
                "Argentinien"
              ]
            },
            {
              "id": "e437d383-6847-4b69-bd7a-36d8303731b5",
              "display": "Kroatien",
              "acceptedAnswers": [
                "Croatia",
                "ხორვატია",
                "Kroatien"
              ]
            },
            {
              "id": "04d95f17-ea43-4c74-b5cf-68c58e3cb7bb",
              "display": "Belgien",
              "acceptedAnswers": [
                "Belgium",
                "ბელგია",
                "Belgien"
              ]
            },
            {
              "id": "a11d2b5b-4e85-4db4-bea9-e83be19d2df9",
              "display": "England",
              "acceptedAnswers": [
                "England",
                "ინგლისი"
              ]
            },
            {
              "id": "02af830a-473d-4021-bd28-4a937a00ff50",
              "display": "Marokko",
              "acceptedAnswers": [
                "Morocco",
                "მაროკო",
                "Marokko"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-4",
          "category": "Weltmeisterschaft",
          "prompt": "Alle Spieler, die seit 1990 in einem WM-Spiel mindestens drei Tore erzielt haben",
          "answerGroups": [
            {
              "id": "71cd73b1-bd60-4f7a-a210-c97ad53bbc17",
              "display": "Michel",
              "acceptedAnswers": [
                "Michel",
                "Jose Miguel Gonzalez Martin del Campo",
                "მიჩელი"
              ]
            },
            {
              "id": "f3a874ed-d2db-444a-8633-748a82dd2d3a",
              "display": "Tomáš Skuhravý",
              "acceptedAnswers": [
                "Tomas Skuhravy",
                "Skuhravy",
                "ტომაშ სკუჰრავი"
              ]
            },
            {
              "id": "1c04b4e7-c43a-4685-a976-2c383c7d587e",
              "display": "Oleg Salenko",
              "acceptedAnswers": [
                "Oleg Salenko",
                "Salenko",
                "ოლეგ სალენკო"
              ]
            },
            {
              "id": "28769775-2ad7-4330-ae7e-d667718f8b28",
              "display": "Gabriel Batistuta",
              "acceptedAnswers": [
                "Gabriel Batistuta",
                "Batistuta",
                "Batigol",
                "გაბრიელ ბატისტუტა"
              ]
            },
            {
              "id": "fc76787c-f37a-4508-b640-0dbb29fb5237",
              "display": "Pauleta",
              "acceptedAnswers": [
                "Pauleta",
                "Pedro Pauleta",
                "პაულეტა"
              ]
            },
            {
              "id": "9146a037-4053-460d-9db3-b8b2c5d08823",
              "display": "Miroslav Klose",
              "acceptedAnswers": [
                "Miroslav Klose",
                "Klose",
                "მიროსლავ კლოზე"
              ]
            },
            {
              "id": "771ab91c-1ee7-4069-8933-eac7fce62d5c",
              "display": "Gonzalo Higuain",
              "acceptedAnswers": [
                "Gonzalo Higuain",
                "Higuain",
                "Pipita",
                "გონსალო იგუაინი"
              ]
            },
            {
              "id": "cd719e68-aa1c-4c21-901b-33cc41b4d734",
              "display": "Thomas Müller",
              "acceptedAnswers": [
                "Thomas Muller",
                "Muller",
                "თომას მიულერი",
                "Thomas Müller",
                "Thomas Mueller",
                "Mueller"
              ]
            },
            {
              "id": "65891bc2-2c6f-4841-a2f1-5a3c36da0d4f",
              "display": "Xherdan Shaqiri",
              "acceptedAnswers": [
                "Xherdan Shaqiri",
                "Shaqiri",
                "ჯერდან შაქირი"
              ]
            },
            {
              "id": "db19fae4-8921-4825-9ee0-c877a6d0cba6",
              "display": "Cristiano Ronaldo",
              "acceptedAnswers": [
                "Cristiano Ronaldo",
                "Ronaldo",
                "CR7",
                "კრიშტიანუ რონალდუ"
              ]
            },
            {
              "id": "f30c1d95-1516-4c0a-87d9-345d8bc85d8c",
              "display": "Harry Kane",
              "acceptedAnswers": [
                "Harry Kane",
                "Kane",
                "ჰარი კეინი"
              ]
            },
            {
              "id": "ec58c3bf-e780-4865-be09-c48e4a2cf2a0",
              "display": "Kylian Mbappé",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "1c34274d-8cb1-4738-8db2-ba581bb4d22b",
              "display": "Goncalo Ramos",
              "acceptedAnswers": [
                "Goncalo Ramos",
                "Ramos",
                "გონსალუ რამოსი"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-5",
          "category": "Weltmeisterschaft",
          "prompt": "Alle Spieler, die seit 1998 in einem WM-Finale getroffen haben",
          "answerGroups": [
            {
              "id": "4a90e271-6272-4452-8643-5599833a0540",
              "display": "Zinedine Zidane",
              "acceptedAnswers": [
                "Zinedine Zidane",
                "Zidane",
                "Zizou",
                "ზინედინ ზიდანი"
              ]
            },
            {
              "id": "1fd7a05a-9f15-4c1d-8428-a7b41c8e0403",
              "display": "Emmanuel Petit",
              "acceptedAnswers": [
                "Emmanuel Petit",
                "Petit",
                "ემანუელ პეტი"
              ]
            },
            {
              "id": "101b0e9e-1fc7-4d74-9b85-e9a6b1242a3b",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "a9dea5f5-eb89-467b-b795-7cd63bec623a",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "fbcafd6c-5d83-42c7-9b5c-3600ecaa0d2a",
              "display": "Andrés Iniesta",
              "acceptedAnswers": [
                "Andres Iniesta",
                "Iniesta",
                "ანდრეს ინიესტა"
              ]
            },
            {
              "id": "05889171-f733-488d-a682-5b2dc882bb58",
              "display": "Mario Götze",
              "acceptedAnswers": [
                "Mario Gotze",
                "Gotze",
                "მარიო გიოტცე",
                "Mario Götze",
                "Mario Goetze",
                "Goetze"
              ]
            },
            {
              "id": "cf222d7a-b66b-4573-a3ca-97001d8151c6",
              "display": "Mario Mandzukic",
              "acceptedAnswers": [
                "Mario Mandzukic",
                "Mandzukic",
                "მარიო მანჯუკიჩი"
              ]
            },
            {
              "id": "fab16a9e-bbe4-4036-b1a1-9fba802eaf66",
              "display": "Ivan Perisic",
              "acceptedAnswers": [
                "Ivan Perisic",
                "Perisic",
                "ივან პერიშიჩი"
              ]
            },
            {
              "id": "907a34c0-9175-42c9-a5b7-7295a06dc23a",
              "display": "Antoine Griezmann",
              "acceptedAnswers": [
                "Antoine Griezmann",
                "Griezmann",
                "ანტუან გრიზმანი"
              ]
            },
            {
              "id": "5030357d-e1d9-45d1-a8f5-30290874fc2a",
              "display": "Paul Pogba",
              "acceptedAnswers": [
                "Paul Pogba",
                "Pogba",
                "პოლ პოგბა"
              ]
            },
            {
              "id": "34d9a023-1d08-4228-a511-27779f045fba",
              "display": "Kylian Mbappé",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "90b4aaa7-b31b-4015-88e7-61c0da99f1a6",
              "display": "Lionel Messi",
              "acceptedAnswers": [
                "Lionel Messi",
                "Messi",
                "Leo Messi",
                "ლიონელ მესი"
              ]
            },
            {
              "id": "444c701e-244e-4cdf-8de6-87c919d76cc4",
              "display": "Angel Di Maria",
              "acceptedAnswers": [
                "Angel Di Maria",
                "Di Maria",
                "ანხელ დი მარია"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-6",
          "category": "Weltmeisterschaft",
          "prompt": "Alle Spieler, die im WM-Finale 2006 gespielt haben",
          "answerGroups": [
            {
              "id": "761f7add-4219-4682-b99a-3570d8fb51c6",
              "display": "Gianluigi Buffon",
              "acceptedAnswers": [
                "Gianluigi Buffon",
                "Buffon",
                "Gigi Buffon",
                "ჯანლუიჯი ბუფონი"
              ]
            },
            {
              "id": "aa05d9e9-abb4-4e90-a310-298f297ec57c",
              "display": "Gianluca Zambrotta",
              "acceptedAnswers": [
                "Gianluca Zambrotta",
                "Zambrotta",
                "ჯანლუკა ძამბროტა"
              ]
            },
            {
              "id": "04f12dd5-c4bc-4a83-b5e8-aa675a666545",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            },
            {
              "id": "4223940f-ca69-419e-bff4-8488f509b03e",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "63269df2-6d7e-4e67-8ee7-fed83fc1153d",
              "display": "Fabio Grosso",
              "acceptedAnswers": [
                "Fabio Grosso",
                "Grosso",
                "ფაბიო გროსო"
              ]
            },
            {
              "id": "0e785189-efec-44ed-b9fc-a5e5cf18f725",
              "display": "Mauro Camoranesi",
              "acceptedAnswers": [
                "Mauro Camoranesi",
                "Camoranesi",
                "მაურო კამორანეზი"
              ]
            },
            {
              "id": "88c61f53-3f51-406d-8a00-1d9197022777",
              "display": "Gennaro Gattuso",
              "acceptedAnswers": [
                "Gennaro Gattuso",
                "Gattuso",
                "Rino Gattuso",
                "ჯენარო გატუზო"
              ]
            },
            {
              "id": "f868f04f-e985-4f22-8a54-ac3d345ed2e8",
              "display": "Andrea Pirlo",
              "acceptedAnswers": [
                "Andrea Pirlo",
                "Pirlo",
                "ანდრეა პირლო"
              ]
            },
            {
              "id": "a2ec8927-287d-4a97-80bd-e7a7e8f8c6f9",
              "display": "Simone Perrotta",
              "acceptedAnswers": [
                "Simone Perrotta",
                "Perrotta",
                "სიმონე პეროტა"
              ]
            },
            {
              "id": "d6218bca-f2a6-4999-a38c-ae1f060248d1",
              "display": "Francesco Totti",
              "acceptedAnswers": [
                "Francesco Totti",
                "Totti",
                "ფრანჩესკო ტოტი"
              ]
            },
            {
              "id": "8f80ea91-79d6-4278-be46-3c8e9b475419",
              "display": "Luca Toni",
              "acceptedAnswers": [
                "Luca Toni",
                "Toni",
                "ლუკა ტონი"
              ]
            },
            {
              "id": "84f67da4-aacc-497e-aff2-1be764a3e97b",
              "display": "Daniele De Rossi",
              "acceptedAnswers": [
                "Daniele De Rossi",
                "De Rossi",
                "დანიელე დე როსი"
              ]
            },
            {
              "id": "8a9e86f1-3914-4de2-a27a-c73465fc28ba",
              "display": "Vincenzo Iaquinta",
              "acceptedAnswers": [
                "Vincenzo Iaquinta",
                "Iaquinta",
                "ვინჩენცო იაკვინტა"
              ]
            },
            {
              "id": "7934f4d9-1578-4d85-aa61-0f17611038c2",
              "display": "Alessandro Del Piero",
              "acceptedAnswers": [
                "Alessandro Del Piero",
                "Del Piero",
                "ალესანდრო დელ პიერო"
              ]
            },
            {
              "id": "fc938b4d-eb41-446e-82fc-032efa8f707f",
              "display": "Fabien Barthez",
              "acceptedAnswers": [
                "Fabien Barthez",
                "Barthez",
                "ფაბიენ ბარტეზი"
              ]
            },
            {
              "id": "0fa2d341-21cd-4fea-95f7-50d3742bdb0e",
              "display": "Willy Sagnol",
              "acceptedAnswers": [
                "Willy Sagnol",
                "Sagnol",
                "ვილი სანიოლი"
              ]
            },
            {
              "id": "b52d06b4-269e-4a1b-8ef8-f699d7bcaa55",
              "display": "Lilian Thuram",
              "acceptedAnswers": [
                "Lilian Thuram",
                "Thuram",
                "ლილიან ტიურამი"
              ]
            },
            {
              "id": "daabef11-4158-404a-919c-1e26e7c841d3",
              "display": "William Gallas",
              "acceptedAnswers": [
                "William Gallas",
                "Gallas",
                "უილიამ გალასი"
              ]
            }
          ]
        }
      ]
    },
    "imposter": {
      "challengeType": "imposter",
      "title": "Wer passt nicht?",
      "description": "Wähle alle richtigen Antworten – meide die Hochstapler.",
      "questionCount": 10,
      "secondsPerQuestion": 30,
      "questions": [
        {
          "id": "pool-im-1",
          "category": "Hochstapler",
          "difficulty": "hard",
          "prompt": "Welche dieser Spieler haben in ihrer Karriere offiziell den Transferrekord gebrochen?",
          "options": [
            {
              "id": "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
              "text": "Neymar"
            },
            {
              "id": "8345d674-8713-4e71-9e71-33ad6fc41ca7",
              "text": "Paul Pogba"
            },
            {
              "id": "2082e185-aab4-4331-a5d4-07d00b36971d",
              "text": "Gareth Bale"
            },
            {
              "id": "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "8ef2ce16-488b-4ca1-ba94-db25b816de94",
              "text": "Zinedine Zidane"
            },
            {
              "id": "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0",
              "text": "Luis Figo"
            },
            {
              "id": "855e1a76-3e79-4234-bffb-0ea77304e4b4",
              "text": "Kylian Mbappé"
            },
            {
              "id": "0ff5663a-f4c1-419c-b122-e1f89c0a1d41",
              "text": "Lionel Messi"
            },
            {
              "id": "8c7b9499-8d9f-483a-9d7a-6d2927abddcd",
              "text": "Erling Haaland"
            },
            {
              "id": "f601f5af-ad31-4b7e-8a5f-a1cfaa647920",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
            "8345d674-8713-4e71-9e71-33ad6fc41ca7",
            "2082e185-aab4-4331-a5d4-07d00b36971d",
            "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
            "8ef2ce16-488b-4ca1-ba94-db25b816de94",
            "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0"
          ]
        },
        {
          "id": "pool-im-2",
          "category": "Hochstapler",
          "difficulty": "hard",
          "prompt": "Welche dieser Spieler haben den FIFA-Puskás-Preis für das schönste Tor des Jahres gewonnen?",
          "options": [
            {
              "id": "1e941467-d22d-4788-883b-9005a09b9a31",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
              "text": "Neymar"
            },
            {
              "id": "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
              "text": "Zlatan Ibrahimovic"
            },
            {
              "id": "9231e525-b0ee-410d-88f1-ac4b589b85b3",
              "text": "James Rodriguez"
            },
            {
              "id": "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
              "text": "Olivier Giroud"
            },
            {
              "id": "8b5e358c-ad2e-47c8-9b3e-dc79d2268330",
              "text": "Mohamed Salah"
            },
            {
              "id": "971c0f5d-f7ef-47c9-b49e-fdf3e216ff0a",
              "text": "Lionel Messi"
            },
            {
              "id": "209cc029-54cf-42b0-a3c7-5b97ac0f2a76",
              "text": "Wayne Rooney"
            },
            {
              "id": "c256f0bd-d46e-466e-acb9-82aee2b4f932",
              "text": "Gareth Bale"
            },
            {
              "id": "f9192ce0-99cb-48d9-95de-9c5c8abaefdc",
              "text": "Luis Suarez"
            }
          ],
          "correctOptionIds": [
            "1e941467-d22d-4788-883b-9005a09b9a31",
            "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
            "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
            "9231e525-b0ee-410d-88f1-ac4b589b85b3",
            "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
            "8b5e358c-ad2e-47c8-9b3e-dc79d2268330"
          ]
        },
        {
          "id": "pool-im-3",
          "category": "Hochstapler",
          "difficulty": "medium",
          "prompt": "Welche dieser Spieler haben Pflichtspiele für Chelsea und Arsenal bestritten?",
          "options": [
            {
              "id": "6b08478e-c982-43b6-8376-c7c221b97bdc",
              "text": "Ashley Cole"
            },
            {
              "id": "6f109426-07e3-48c9-99af-b5d14695e83a",
              "text": "Petr Čech"
            },
            {
              "id": "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
              "text": "Olivier Giroud"
            },
            {
              "id": "221f11ba-53da-4bc3-9417-79b799351963",
              "text": "Cesc Fabregas"
            },
            {
              "id": "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
              "text": "Pierre-Emerick Aubameyang"
            },
            {
              "id": "4bca8460-be51-4e6b-92c8-5d33cffcee0d",
              "text": "Kai Havertz"
            },
            {
              "id": "5460a318-e4b8-4491-914d-9e504b4f18eb",
              "text": "Eden Hazard"
            },
            {
              "id": "dc055843-a012-4f1a-9464-5c83da11c5b2",
              "text": "Frank Lampard"
            },
            {
              "id": "22998b99-33b7-405e-911b-b68eee1ac8c0",
              "text": "Mesut Özil"
            },
            {
              "id": "30b280ed-1957-4d4d-a4f5-38fea489a124",
              "text": "Alexis Sanchez"
            }
          ],
          "correctOptionIds": [
            "6b08478e-c982-43b6-8376-c7c221b97bdc",
            "6f109426-07e3-48c9-99af-b5d14695e83a",
            "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
            "221f11ba-53da-4bc3-9417-79b799351963",
            "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
            "4bca8460-be51-4e6b-92c8-5d33cffcee0d"
          ]
        },
        {
          "id": "pool-im-4",
          "category": "Hochstapler",
          "difficulty": "medium",
          "prompt": "Welche dieser Spieler haben mindestens 50 offizielle Tore für ihre A-Nationalmannschaft erzielt?",
          "options": [
            {
              "id": "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
              "text": "Lionel Messi"
            },
            {
              "id": "ce07e566-501e-49e9-a084-6bca158b0ccd",
              "text": "Robert Lewandowski"
            },
            {
              "id": "f3062504-1861-4a55-9e62-07cfdd1d2db3",
              "text": "Romelu Lukaku"
            },
            {
              "id": "88222b36-997c-4665-8aa1-2cfd4b7969ff",
              "text": "Harry Kane"
            },
            {
              "id": "202215ba-d933-41db-8f1d-9f3b8646bcc6",
              "text": "Neymar"
            },
            {
              "id": "5b65f1c5-a06a-40bf-a903-e017e4476f33",
              "text": "Karim Benzema"
            },
            {
              "id": "23efa1b9-3f20-4b54-8e4a-222ae6d6f90f",
              "text": "Sergio Aguero"
            },
            {
              "id": "0b25bd03-0772-4bff-bffe-27e2e4918b30",
              "text": "Eden Hazard"
            },
            {
              "id": "bb5a3905-c255-4b67-ba47-6da2454fc87c",
              "text": "Diego Maradona"
            }
          ],
          "correctOptionIds": [
            "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
            "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
            "ce07e566-501e-49e9-a084-6bca158b0ccd",
            "f3062504-1861-4a55-9e62-07cfdd1d2db3",
            "88222b36-997c-4665-8aa1-2cfd4b7969ff",
            "202215ba-d933-41db-8f1d-9f3b8646bcc6"
          ]
        },
        {
          "id": "pool-im-5",
          "category": "Hochstapler",
          "difficulty": "hard",
          "prompt": "Welche dieser Spieler haben den Ballon d’Or während ihrer Zeit bei Real Madrid gewonnen?",
          "options": [
            {
              "id": "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
              "text": "Luka Modric"
            },
            {
              "id": "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
              "text": "Karim Benzema"
            },
            {
              "id": "3373a54d-5c3b-43e3-a198-d231f6f5103a",
              "text": "Luis Figo"
            },
            {
              "id": "ba6c9db0-b437-45e5-9d7b-e49062124e06",
              "text": "Ronaldo Nazario"
            },
            {
              "id": "80d51981-d426-4ccf-904e-e6c6a0cff56a",
              "text": "Fabio Cannavaro"
            },
            {
              "id": "7c35cd7c-3794-420a-b138-d5960509f0b0",
              "text": "Zinedine Zidane"
            },
            {
              "id": "36a0e56d-44c7-491c-9487-eb67d28a9b26",
              "text": "Kaka"
            },
            {
              "id": "81b9afd7-8b48-4585-a04a-66ab87ec1540",
              "text": "Raul"
            },
            {
              "id": "f3b6e339-ad21-40ec-aad9-c14f21f97ce8",
              "text": "Gareth Bale"
            }
          ],
          "correctOptionIds": [
            "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
            "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
            "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
            "3373a54d-5c3b-43e3-a198-d231f6f5103a",
            "ba6c9db0-b437-45e5-9d7b-e49062124e06",
            "80d51981-d426-4ccf-904e-e6c6a0cff56a"
          ]
        },
        {
          "id": "pool-im-6",
          "category": "Hochstapler",
          "difficulty": "hard",
          "prompt": "Welche dieser Spieler haben in einem Finale der UEFA Champions League ein Tor für Liverpool erzielt?",
          "options": [
            {
              "id": "86e4998d-4799-4cf1-a04d-0c124335b490",
              "text": "Steven Gerrard"
            },
            {
              "id": "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
              "text": "Xabi Alonso"
            },
            {
              "id": "fc83e7da-54d8-42e4-93bc-5dcf78870902",
              "text": "Vladimir Smicer"
            },
            {
              "id": "23776345-2186-469a-bdd0-f12af53ca238",
              "text": "Mohamed Salah"
            },
            {
              "id": "65f09cd2-5a27-49fc-b32a-b44e96126236",
              "text": "Divock Origi"
            },
            {
              "id": "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47",
              "text": "Sadio Mane"
            },
            {
              "id": "c569d08d-5fb2-478d-b6d1-4b8d48b78a17",
              "text": "Roberto Firmino"
            },
            {
              "id": "5879509b-72ac-42b8-bb12-6832d49d0ec3",
              "text": "Fernando Torres"
            },
            {
              "id": "1b42316a-9565-4ac4-a9e0-e66ee915715a",
              "text": "Luis Suarez"
            },
            {
              "id": "e11e081e-4cbf-41a3-8ed6-782653ffc317",
              "text": "Michael Owen"
            }
          ],
          "correctOptionIds": [
            "86e4998d-4799-4cf1-a04d-0c124335b490",
            "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
            "fc83e7da-54d8-42e4-93bc-5dcf78870902",
            "23776345-2186-469a-bdd0-f12af53ca238",
            "65f09cd2-5a27-49fc-b32a-b44e96126236",
            "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47"
          ]
        },
        {
          "id": "pool-im-7",
          "category": "Hochstapler",
          "difficulty": "medium",
          "prompt": "Welche dieser Vereine haben seit der Umbenennung 1992/93 die englische Premier League gewonnen?",
          "options": [
            {
              "id": "db293312-8add-438e-94d4-79052af8761f",
              "text": "Blackburn Rovers"
            },
            {
              "id": "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
              "text": "Leicester City"
            },
            {
              "id": "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
              "text": "Chelsea"
            },
            {
              "id": "11e8c495-80b3-4319-be48-ce20ab4b80d6",
              "text": "Manchester City"
            },
            {
              "id": "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
              "text": "Arsenal"
            },
            {
              "id": "89310ddd-157b-4d0d-8a1b-ff892c086273",
              "text": "Liverpool"
            },
            {
              "id": "893d9e78-6ea4-49a2-b453-6214fa5cd9ed",
              "text": "Newcastle United"
            },
            {
              "id": "875f7e24-76e7-43a9-a417-8a6e93b2ed7b",
              "text": "Tottenham Hotspur"
            },
            {
              "id": "17d3f902-c6c8-4a12-a2ce-beb729941ac0",
              "text": "Aston Villa"
            },
            {
              "id": "b79019a1-6b6a-47c5-b681-f511d530153f",
              "text": "Everton"
            }
          ],
          "correctOptionIds": [
            "db293312-8add-438e-94d4-79052af8761f",
            "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
            "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
            "11e8c495-80b3-4319-be48-ce20ab4b80d6",
            "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
            "89310ddd-157b-4d0d-8a1b-ff892c086273"
          ]
        },
        {
          "id": "pool-im-8",
          "category": "Hochstapler",
          "difficulty": "hard",
          "prompt": "Welche dieser Spieler haben den Golden Boy Award gewonnen?",
          "options": [
            {
              "id": "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
              "text": "Wayne Rooney"
            },
            {
              "id": "d5065fb1-e01e-4fb7-a303-05081ecc936d",
              "text": "Lionel Messi"
            },
            {
              "id": "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
              "text": "Kylian Mbappé"
            },
            {
              "id": "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
              "text": "Erling Haaland"
            },
            {
              "id": "71e512eb-dcb6-41f9-8a99-e781a0864271",
              "text": "Pedri"
            },
            {
              "id": "3b2ca30a-c068-4fca-8811-423f7a7d0c63",
              "text": "Jude Bellingham"
            },
            {
              "id": "df25562a-cfad-496d-9513-743d0437a904",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "973489f8-7600-4ce8-b689-fe8733c29840",
              "text": "Neymar"
            },
            {
              "id": "ebb960ef-f3da-456a-96cc-f3f03c1e85f2",
              "text": "Harry Kane"
            },
            {
              "id": "577bdb16-e146-43b8-8838-87e3ad803754",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
            "d5065fb1-e01e-4fb7-a303-05081ecc936d",
            "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
            "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
            "71e512eb-dcb6-41f9-8a99-e781a0864271",
            "3b2ca30a-c068-4fca-8811-423f7a7d0c63"
          ]
        },
        {
          "id": "pool-im-9",
          "category": "Hochstapler",
          "difficulty": "easy",
          "prompt": "Welche dieser Spieler haben ein Pflichtspiel für den FC Arsenal bestritten?",
          "options": [
            {
              "id": "159c9f94-2e3b-42fb-b1c2-1c159896842d",
              "text": "Cesc Fabregas"
            },
            {
              "id": "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
              "text": "Robin van Persie"
            },
            {
              "id": "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
              "text": "Ashley Cole"
            },
            {
              "id": "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
              "text": "Samir Nasri"
            },
            {
              "id": "d204d645-b169-45b6-b923-188033a60b07",
              "text": "Olivier Giroud"
            },
            {
              "id": "6793ba14-c1ef-4432-a891-cecf3d210832",
              "text": "Alexis Sanchez"
            },
            {
              "id": "e0b71616-2ff1-4cc3-af4a-20256fd12a11",
              "text": "Gareth Bale"
            },
            {
              "id": "a1ff7a09-866f-4c04-b7ee-454ef1c38c07",
              "text": "Luka Modric"
            },
            {
              "id": "cca56fc4-9811-43b4-bfdd-a264323f38b6",
              "text": "Eden Hazard"
            },
            {
              "id": "f3075652-7e6c-48a2-b909-603c9f2bc905",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "159c9f94-2e3b-42fb-b1c2-1c159896842d",
            "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
            "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
            "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
            "d204d645-b169-45b6-b923-188033a60b07",
            "6793ba14-c1ef-4432-a891-cecf3d210832"
          ]
        },
        {
          "id": "pool-im-10",
          "category": "Hochstapler",
          "difficulty": "medium",
          "prompt": "Welche dieser Nationalmannschaften haben die UEFA-Europameisterschaft (EM) gewonnen?",
          "options": [
            {
              "id": "dd7649d9-19c7-4209-b043-1fca69c5c604",
              "text": "Italien"
            },
            {
              "id": "0a7860ce-6642-49e8-9e32-7d8784beae52",
              "text": "Portugal"
            },
            {
              "id": "023626b1-d025-421d-871d-e1af8387bc79",
              "text": "Niederlande"
            },
            {
              "id": "c81935a6-26fd-4175-84ee-a6271dd8063f",
              "text": "Griechenland"
            },
            {
              "id": "087b074e-ec0d-4140-9cb3-f67ef72fe091",
              "text": "Dänemark"
            },
            {
              "id": "85249799-7726-4e18-9754-052dec852365",
              "text": "Spanien"
            },
            {
              "id": "74c71a4d-3b05-4690-93a3-a61ecc9ae098",
              "text": "England"
            },
            {
              "id": "bee6aa86-fa7d-4e22-beae-4bde2962a19a",
              "text": "Belgien"
            },
            {
              "id": "2d36cf35-d987-42aa-a672-4e7a99f8fce5",
              "text": "Kroatien"
            },
            {
              "id": "2225dfa8-2a85-4cd7-b249-0d9a923804db",
              "text": "Schweden"
            }
          ],
          "correctOptionIds": [
            "dd7649d9-19c7-4209-b043-1fca69c5c604",
            "0a7860ce-6642-49e8-9e32-7d8784beae52",
            "023626b1-d025-421d-871d-e1af8387bc79",
            "c81935a6-26fd-4175-84ee-a6271dd8063f",
            "087b074e-ec0d-4140-9cb3-f67ef72fe091",
            "85249799-7726-4e18-9754-052dec852365"
          ]
        }
      ]
    },
    "careerPath": {
      "challengeType": "careerPath",
      "title": "Karrierestationen",
      "description": "Errate den Spieler anhand seiner Vereinswechsel.",
      "questionCount": 10,
      "secondsPerQuestion": 25,
      "questions": [
        {
          "id": "pool-cp-1",
          "category": "Weltmeisterschaft",
          "difficulty": "easy",
          "prompt": "Zu welchem Spieler gehört dieser Karriereweg?",
          "clubs": [
            "Southampton",
            "Tottenham Hotspur",
            "Real Madrid",
            "Los Angeles FC"
          ],
          "displayAnswer": "Gareth Bale",
          "acceptedAnswers": [
            "Gareth Bale",
            "Bale",
            "გარეთ ბეილი",
            "Gareth",
            "ბეილი",
            "გარეთ",
            "გარეთ ბეილ",
            "ბეილ"
          ]
        },
        {
          "id": "pool-cp-2",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Zu welchem Spieler gehört dieser Karriereweg?",
          "clubs": [
            "Schalke 04",
            "Werder Bremen",
            "Real Madrid",
            "Arsenal",
            "Fenerbahçe",
            "Başakşehir"
          ],
          "displayAnswer": "Mesut Özil",
          "acceptedAnswers": [
            "Mesut Özil",
            "Ozil",
            "Oezil",
            "მესუთ ოზილი",
            "Mesut",
            "ოზილი",
            "მესუთ",
            "მესუთ ოზილ",
            "ოზილ",
            "Mesut Oezil"
          ]
        },
        {
          "id": "pool-cp-3",
          "category": "Weltmeisterschaft",
          "difficulty": "easy",
          "prompt": "Zu welchem Spieler gehört dieser Karriereweg?",
          "clubs": [
            "Znicz Pruszków",
            "Lech Poznań",
            "Borussia Dortmund",
            "Bayern München",
            "Barcelona"
          ],
          "displayAnswer": "Robert Lewandowski",
          "acceptedAnswers": [
            "Robert Lewandowski",
            "Lewandowski",
            "Lewy",
            "რობერტ ლევანდოვსკი",
            "Robert",
            "ლევანდოვსკი",
            "რობერტ",
            "რობერტ ლევანდოვსკ",
            "ლევანდოვსკ"
          ]
        },
        {
          "id": "pool-cp-4",
          "category": "Weltmeisterschaft",
          "difficulty": "easy",
          "prompt": "Zu welchem Spieler gehört dieser Karriereweg?",
          "clubs": [
            "Barcelona",
            "Paris Saint-Germain",
            "Inter Miami"
          ],
          "displayAnswer": "Lionel Messi",
          "acceptedAnswers": [
            "Lionel Messi",
            "Messi",
            "LM10",
            "ლიონელ მესი",
            "Lionel",
            "მესი",
            "ლიონელ",
            "ლიონელ მეს",
            "მეს"
          ]
        },
        {
          "id": "pool-cp-5",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Zu welchem Spieler gehört dieser Karriereweg?",
          "clubs": [
            "Genk",
            "Chelsea",
            "Werder Bremen",
            "VfL Wolfsburg",
            "Manchester City",
            "Napoli"
          ],
          "displayAnswer": "Kevin De Bruyne",
          "acceptedAnswers": [
            "Kevin De Bruyne",
            "De Bruyne",
            "KDB",
            "კევინ დე ბრუინი",
            "Bruyne",
            "Kevin",
            "დე ბრუინი",
            "ბრუინი",
            "კევინ",
            "კევინ დე ბრუინ",
            "დე ბრუინ",
            "ბრუინ"
          ]
        },
        {
          "id": "pool-cp-6",
          "category": "Weltmeisterschaft",
          "difficulty": "easy",
          "prompt": "Zu welchem Spieler gehört dieser Karriereweg?",
          "clubs": [
            "Birmingham City",
            "Borussia Dortmund",
            "Real Madrid"
          ],
          "displayAnswer": "Jude Bellingham",
          "acceptedAnswers": [
            "Jude Bellingham",
            "Bellingham",
            "ჯუდ ბელინგემი",
            "Jude",
            "ბელინგემი",
            "ჯუდ",
            "ჯუდ ბელინგემ",
            "ბელინგემ"
          ]
        },
        {
          "id": "pool-cp-7",
          "category": "Weltmeisterschaft",
          "difficulty": "easy",
          "prompt": "Zu welchem Spieler gehört dieser Karriereweg?",
          "clubs": [
            "Bryne",
            "Molde",
            "Red Bull Salzburg",
            "Borussia Dortmund",
            "Manchester City"
          ],
          "displayAnswer": "Erling Haaland",
          "acceptedAnswers": [
            "Erling Haaland",
            "Haaland",
            "ერლინგ ჰოლანდი",
            "Erling",
            "ჰოლანდი",
            "ერლინგ",
            "ერლინგ ჰოლანდ",
            "ჰოლანდ"
          ]
        },
        {
          "id": "pool-cp-8",
          "category": "Weltmeisterschaft",
          "difficulty": "easy",
          "prompt": "Zu welchem Spieler gehört dieser Karriereweg?",
          "clubs": [
            "Tottenham Hotspur",
            "Leyton Orient",
            "Millwall",
            "Leicester City",
            "Norwich City",
            "Bayern München"
          ],
          "displayAnswer": "Harry Kane",
          "acceptedAnswers": [
            "Harry Kane",
            "Kane",
            "ჰარი კეინი",
            "Harry",
            "კეინი",
            "ჰარი",
            "ჰარი კეინ",
            "კეინ",
            "ჰარ"
          ]
        },
        {
          "id": "pool-cp-9",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Zu welchem Spieler gehört dieser Karriereweg?",
          "clubs": [
            "Bayern München",
            "Bayer Leverkusen",
            "Real Madrid"
          ],
          "displayAnswer": "Toni Kroos",
          "acceptedAnswers": [
            "Toni Kroos",
            "Kroos",
            "ტონი კროოსი",
            "Toni",
            "კროოსი",
            "ტონი",
            "ტონი კროოს",
            "კროოს",
            "ტონ"
          ]
        },
        {
          "id": "pool-cp-10",
          "category": "Weltmeisterschaft",
          "difficulty": "easy",
          "prompt": "Zu welchem Spieler gehört dieser Karriereweg?",
          "clubs": [
            "Dinamo Zagreb",
            "Zrinjski Mostar",
            "Inter Zaprešić",
            "Tottenham Hotspur",
            "Real Madrid"
          ],
          "displayAnswer": "Luka Modrić",
          "acceptedAnswers": [
            "Luka Modrić",
            "Modric",
            "ლუკა მოდრიჩი",
            "Luka",
            "მოდრიჩი",
            "ლუკა",
            "ლუკა მოდრიჩ",
            "მოდრიჩ"
          ]
        }
      ]
    },
    "highLow": {
      "challengeType": "highLow",
      "title": "Higher or Lower",
      "description": "Wähle den höheren Wert, um deine Serie fortzusetzen.",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-hl-1",
          "category": "Weltmeisterschaft",
          "difficulty": "medium",
          "prompt": "Wer hat insgesamt mehr Tore in der Premier League erzielt? (Der Sieger bleibt im Spiel)",
          "statLabel": "Premier-League-Tore insgesamt",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Robin van Persie",
              "rightValue": 144
            },
            {
              "id": "m1",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m2",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m3",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            },
            {
              "id": "m4",
              "leftName": "Andrew Cole",
              "leftValue": 187,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            }
          ]
        },
        {
          "id": "pool-hl-2",
          "category": "Weltmeisterschaft",
          "difficulty": "easy",
          "prompt": "Wer hat insgesamt mehr Tore in der UEFA Champions League erzielt? (Der Sieger bleibt im Spiel)",
          "statLabel": "Champions-League-Tore insgesamt",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Ruud van Nistelrooy",
              "leftValue": 56,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m1",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m2",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m3",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m4",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Cristiano Ronaldo",
              "rightValue": 140
            }
          ]
        }
      ]
    },
    "putInOrder": {
      "challengeType": "putInOrder",
      "title": "Richtig ordnen",
      "description": "Ziehe die Elemente in die richtige Reihenfolge.",
      "roundCount": 2,
      "itemsPerRound": 4,
      "rounds": [
        {
          "id": "pool-po-1",
          "category": "Serie A",
          "prompt": "Ordne diese Spieler nach der Anzahl ihrer Serie-A-Einsätze – die wenigsten zuerst.",
          "direction": "asc",
          "items": [
            {
              "id": "d8a6a6b5-d699-4e52-86f7-e6a21ca07709",
              "label": "Gabriel Batistuta",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "9453f3c4-4681-48db-8b7d-aa133b0e0091",
              "label": "Alessandro Del Piero",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "3b147471-63f4-45a2-8071-418cbb618954",
              "label": "Francesco Totti",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "822ce937-06f4-442a-812c-52614b737f5b",
              "label": "Paolo Maldini",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-2",
          "category": "WM Südafrika 2010",
          "prompt": "Ordne diese Stadien der WM 2010 nach offizieller Kapazität – vom größten zum kleinsten.",
          "direction": "desc",
          "items": [
            {
              "id": "015a242f-13db-4971-8327-c534aa3fc65f",
              "label": "Loftus Versfeld Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "e694e42b-f8ad-45d7-9382-50e4fd5b6233",
              "label": "Cape Town Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "6f926788-ec90-4fb0-8f37-efb61322da4d",
              "label": "Royal Bafokeng Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 4
            },
            {
              "id": "078741dd-d88d-4163-bdbd-c1195a76b4a1",
              "label": "Soccer City",
              "details": null,
              "emoji": null,
              "sortValue": 1
            }
          ]
        },
        {
          "id": "pool-po-3",
          "category": "Ballon d’Or",
          "prompt": "Ordne diese Spieler nach ihrem letzten Ballon-d’Or-Sieg – vom neuesten zum ältesten.",
          "direction": "desc",
          "items": [
            {
              "id": "d25f1f8c-373a-409c-89d5-230872bbf90e",
              "label": "Lionel Messi",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "2a3e26db-ccad-4710-8a5d-27dee1864d7c",
              "label": "Luka Modric",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "cc3e7b9a-b219-4b31-bc98-624dc18b78c7",
              "label": "Kaka",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "467b7bbb-2037-4953-8861-612ce03fb345",
              "label": "George Weah",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-4",
          "category": "2010er-Jahre",
          "prompt": "Ordne diese Spieler nach ihren gesamten Ablösesummen in den 2010er-Jahren – von hoch nach niedrig.",
          "direction": "desc",
          "items": [
            {
              "id": "5aa5f0bc-1369-4822-ab92-109b63916d93",
              "label": "Neymar (zu PSG)",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "0691cb88-2082-42f6-9e88-f0ec21ad382b",
              "label": "Kylian Mbappé (zu PSG)",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "dde07dcb-64e9-4296-b3ea-996b4180fa62",
              "label": "Paul Pogba (zu Man Utd)",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "b0d919d8-19bf-48c3-a875-bb817a202598",
              "label": "Alisson Becker (zum FC Liverpool)",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        }
      ]
    }
  },
  "tr": {
    "trueFalse": {
      "challengeType": "trueFalse",
      "title": "Doğru mu Yanlış mı",
      "description": "Her futbol ifadesi için doğru ya da yanlış de",
      "questionCount": 10,
      "secondsPerQuestion": 15,
      "questions": [
        {
          "id": "pool-tf-1",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "İtalya erkek milli takımı, 2022 FIFA Katar Dünya Kupası'na katılamadı.",
          "trueLabel": "Doğru",
          "falseLabel": "Yanlış",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-2",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "Gareth Bale, 2018 UEFA Şampiyonlar Ligi Finali'nde Liverpool'a karşı röveşata golü atmıştı.",
          "trueLabel": "Doğru",
          "falseLabel": "Yanlış",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-3",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "1930'daki ilk FIFA Dünya Kupası'nda tam olarak 32 takım mücadele etti.",
          "trueLabel": "Doğru",
          "falseLabel": "Yanlış",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-4",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "Portekiz, Cristiano Ronaldo ilk yarıda sakatlanarak oyundan alınmasına rağmen UEFA Euro 2016 Finali'ni kazandı.",
          "trueLabel": "Doğru",
          "falseLabel": "Yanlış",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-5",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "Brezilya, Erkekler FIFA Dünya Kupası turnuvalarının tamamına katılan tek ülkedir.",
          "trueLabel": "Doğru",
          "falseLabel": "Yanlış",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-6",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "Zlatan Ibrahimović, FC Barcelona'da oynadığı dönemde UEFA Şampiyonlar Ligi şampiyonluğunu kazandı.",
          "trueLabel": "Doğru",
          "falseLabel": "Yanlış",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-7",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "Pep Guardiola, hem oyuncu hem de teknik direktör olarak FC Barcelona ile Avrupa Kupası / UEFA Şampiyonlar Ligi'ni kazandı.",
          "trueLabel": "Doğru",
          "falseLabel": "Yanlış",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-8",
          "category": "Dünya Kupası",
          "difficulty": "hard",
          "prompt": "Uruguay milli takımı, Brezilya milli takımından daha fazla Copa América kazanmıştır.",
          "trueLabel": "Doğru",
          "falseLabel": "Yanlış",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-9",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "Manchester City, 2017-2018 sezonunda İngiltere Premier Lig'i tam 100 puanla kazandı.",
          "trueLabel": "Doğru",
          "falseLabel": "Yanlış",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-10",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "Brezilyalı efsane Pelé hiçbir zaman Avrupalı bir takım için profesyonel kulüp futbolu oynamadı.",
          "trueLabel": "Doğru",
          "falseLabel": "Yanlış",
          "correctAnswer": true
        }
      ]
    },
    "clues": {
      "challengeType": "clues",
      "title": "Ben Kimim?",
      "description": "İpuçlarından oyuncuyu bil — daha az ipucu, daha çok puan",
      "questionCount": 5,
      "secondsPerClueStep": 12,
      "questions": [
        {
          "id": "pool-cl-1",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "displayAnswer": "Kaka",
          "acceptedAnswers": [
            "Kaka",
            "Ricardo Izecson dos Santos Leite",
            "კაკა",
            "რიკარდო იზეკსონ დოს სანტოს ლეიტე"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Kariyerime São Paulo'da başladım, ardından 2003'te Avrupa'ya geldim."
            },
            {
              "type": "text",
              "content": "2005 İstanbul'daki Şampiyonlar Ligi finalinde Hernán Crespo'ya nefes kesen uzun mesafeli asisti ben yaptım."
            },
            {
              "type": "text",
              "content": "2007'de FIFA Yılın Futbolcusu ve Ballon d'Or ödüllerini kazandım, Messi-Ronaldo döneminden önce kazanan son oyuncuyum."
            },
            {
              "type": "text",
              "content": "2007 Şampiyonlar Ligi'ni Milan ile kazandım ve 2009'da Real Madrid'e transfer oldum."
            },
            {
              "type": "text",
              "content": "Milan'da 22 numaralı formayı, Real Madrid'de ise 8 numaralı formayı giyen, zarif driplingleriyle ünlü Brezilyalı bir oyun kurucuyum."
            }
          ]
        },
        {
          "id": "pool-cl-2",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "displayAnswer": "Xavi",
          "acceptedAnswers": [
            "Xavi",
            "Xavi Hernández",
            "Xavi Hernandez",
            "ჩავი",
            "ჩავი ერნანდესი",
            "ხავი",
            "ხავი ერნანდესი"
          ],
          "clues": [
            {
              "type": "text",
              "content": "1998'de Louis van Gaal yönetiminde FC Barcelona formasıyla ilk maçıma çıktım."
            },
            {
              "type": "text",
              "content": "2008-09 sezonunda La Liga'da tek bir sezonda 20 asist yaptım ve Euro 2008'in Oyuncusu seçildim."
            },
            {
              "type": "text",
              "content": "Hem Barcelona hem de İspanya için \"tiki-taka\" stilinin ustasıydım."
            },
            {
              "type": "text",
              "content": "2010 Dünya Kupası'nı ve 2008 ile 2012'de art arda Avrupa Şampiyonaları'nı kazandım."
            },
            {
              "type": "text",
              "content": "Barcelona'da 6 numaralı formayı giyen ve daha sonra kulübü yönetmek için geri dönen efsanevi bir İspanyol orta saha oyuncusuyum."
            }
          ]
        },
        {
          "id": "pool-cl-3",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "displayAnswer": "Samuel Eto'o",
          "acceptedAnswers": [
            "Samuel Eto'o",
            "სამუელ ეტო'ო",
            "Eto'o",
            "Samuel",
            "ეტო'ო",
            "სამუელ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Real Madrid'e genç bir oyuncu olarak transfer oldum ancak zamanımın çoğunu kiralık geçirdim ve Mallorca'da parladım."
            },
            {
              "type": "text",
              "content": "Tarihte iki farklı kulüple art arda iki Avrupa Üçlemesi kazanan tek oyuncuyum (2009'da Barcelona ve 2010'da Inter Milan)."
            },
            {
              "type": "text",
              "content": "FC Barcelona için iki ayrı UEFA Şampiyonlar Ligi finalinde (2006 ve 2009) gol attım."
            },
            {
              "type": "text",
              "content": "Dört kez Yılın Afrikalı Futbolcusu seçildim ve 2000 Olimpiyat Altın Madalyası'nı kazandım."
            },
            {
              "type": "text",
              "content": "Barcelona, Inter Milan ve Chelsea'nin hücum hattında yer almış efsanevi bir Kamerunlu forvetim."
            }
          ]
        },
        {
          "id": "pool-cl-4",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "displayAnswer": "Franck Ribery",
          "acceptedAnswers": [
            "Franck Ribery",
            "ფრანკ რიბერი",
            "Ribery",
            "Franck",
            "რიბერი",
            "ფრანკ",
            "ფრანკ რიბერ",
            "რიბერ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "2005'te Marsilya'ya imza atmadan önce Boulogne, Alès, Brest, Metz ve Galatasaray'da oynadım."
            },
            {
              "type": "text",
              "content": "Üç kez Fransa'da Yılın Futbolcusu seçildim ve 2013 Ballon d'Or oylamasında 3. oldum."
            },
            {
              "type": "text",
              "content": "12 sezon Bayern Münih'te geçirdim, 9 Bundesliga şampiyonluğu ve 2013 Şampiyonlar Ligi kazandım."
            },
            {
              "type": "text",
              "content": "Arjen Robben ile efsanevi \"Robbery\" kanat ortaklığını kurdum."
            },
            {
              "type": "text",
              "content": "Yüzümdeki yara izi, patlayıcı hızı ve Bayern Münih'te 7 numarayı giymemle tanınan Fransız bir kanat oyuncusuyum."
            }
          ]
        },
        {
          "id": "pool-cl-5",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "displayAnswer": "David Villa",
          "acceptedAnswers": [
            "David Villa",
            "დავიდ ვილია",
            "Villa",
            "David",
            "ვილია",
            "დავიდ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Kariyerime Sporting Gijón ve Real Zaragoza'da başladım, ardından 2005-2010 yılları arasında Valencia'da yıldızlaştım."
            },
            {
              "type": "text",
              "content": "İspanya turnuvayı kazandığında Euro 2008'de 4 golle Altın Ayakkabı'yı kazandım."
            },
            {
              "type": "text",
              "content": "2010 FIFA Dünya Kupası'nda İspanya'nın zaferinde kilit rol oynayarak 5 gol attım."
            },
            {
              "type": "text",
              "content": "2010'da Barcelona'ya transfer oldum ve 2011 Şampiyonlar Ligi Finali'nde Manchester United'a karşı kavisli bir gol attım."
            },
            {
              "type": "text",
              "content": "59 golle İspanya'nın tüm zamanların en golcü oyuncusuyum, lakabım \"El Guaje\" (Çocuk)."
            }
          ]
        }
      ]
    },
    "countdown": {
      "challengeType": "countdown",
      "title": "Geri Sayım",
      "description": "Süre bitmeden olabildiğince çok doğru cevap say",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-cd-1",
          "category": "Dünya Kupası",
          "prompt": "FIFA Dünya Kupası'nı kaldıran tüm kaptanlar",
          "answerGroups": [
            {
              "id": "641e6dd4-60f6-4a3c-9ba1-702591b9333c",
              "display": "Jose Nasazzi",
              "acceptedAnswers": [
                "Jose Nasazzi",
                "Nasazzi",
                "ხოსე ნასასი"
              ]
            },
            {
              "id": "787f3eb3-8e18-4b6f-8c37-00bab6dc2632",
              "display": "Gianpiero Combi",
              "acceptedAnswers": [
                "Gianpiero Combi",
                "Combi",
                "ჯანპიერო კომბი"
              ]
            },
            {
              "id": "97a8b60c-f2f9-43bc-97b0-565cf7a23296",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            },
            {
              "id": "0f48bae0-e9af-4a52-a577-f29df25ac5db",
              "display": "Obdulio Varela",
              "acceptedAnswers": [
                "Obdulio Varela",
                "Varela",
                "ობდულიო ვარელა"
              ]
            },
            {
              "id": "4390dd50-8720-4453-a757-09937d27a500",
              "display": "Fritz Walter",
              "acceptedAnswers": [
                "Fritz Walter",
                "Walter",
                "ფრიც ვალტერი"
              ]
            },
            {
              "id": "82294a5a-7626-4e60-9922-cb5ebce3a868",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "0ec7e730-261a-4156-bae5-92b24c2405f9",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "69809a40-8648-4d54-bacd-81ea14be10bf",
              "display": "Bobby Moore",
              "acceptedAnswers": [
                "Bobby Moore",
                "Moore",
                "ბობი მური"
              ]
            },
            {
              "id": "4bf64e04-982d-4203-af3e-df1541fd6ec4",
              "display": "Carlos Alberto",
              "acceptedAnswers": [
                "Carlos Alberto",
                "Carlos Alberto Torres",
                "კარლოს ალბერტო"
              ]
            },
            {
              "id": "0b236c65-6209-4976-b315-e2173d40be8a",
              "display": "Franz Beckenbauer",
              "acceptedAnswers": [
                "Franz Beckenbauer",
                "Beckenbauer",
                "Der Kaiser",
                "ფრანც ბეკენბაუერი"
              ]
            },
            {
              "id": "7d445ceb-4765-4ada-9cea-efb2b40b10b3",
              "display": "Daniel Passarella",
              "acceptedAnswers": [
                "Daniel Passarella",
                "Passarella",
                "დანიელ პასარელა"
              ]
            },
            {
              "id": "0328c7b6-ad3e-4a91-ac20-68f5a039b49f",
              "display": "Dino Zoff",
              "acceptedAnswers": [
                "Dino Zoff",
                "Zoff",
                "დინო ძოფი"
              ]
            },
            {
              "id": "d65a8d36-6dfd-4302-bd72-820689cb07e8",
              "display": "Diego Maradona",
              "acceptedAnswers": [
                "Diego Maradona",
                "Maradona",
                "El Diego",
                "დიეგო მარადონა"
              ]
            },
            {
              "id": "30dbdf79-f4f7-4b39-a1c5-5822497cd20b",
              "display": "Lothar Matthaus",
              "acceptedAnswers": [
                "Lothar Matthaus",
                "Matthaus",
                "ლოთარ მათეუსი"
              ]
            },
            {
              "id": "c2fe8b02-5551-4ef1-8b09-802f4d2bdc9b",
              "display": "Dunga",
              "acceptedAnswers": [
                "Dunga",
                "Carlos Caetano Bledorn Verri",
                "დუნგა"
              ]
            },
            {
              "id": "ccc447c4-a8b5-47f3-8dc3-a5ff70dd31dc",
              "display": "Didier Deschamps",
              "acceptedAnswers": [
                "Didier Deschamps",
                "Deschamps",
                "დიდიე დეშამი"
              ]
            },
            {
              "id": "2d4d3be7-cea9-481b-8a58-5296192ed5ce",
              "display": "Cafu",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "40a23e8e-b060-4d17-ad8b-1157c3699b9e",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-2",
          "category": "Dünya Kupası",
          "prompt": "FIFA Dünya Kupası'nı 2 veya daha fazla kez kazanan tüm oyuncular",
          "answerGroups": [
            {
              "id": "a6802d9d-b9af-42c6-aaa1-3e4f369c4dc8",
              "display": "Pele",
              "acceptedAnswers": [
                "Pele",
                "Edson Arantes do Nascimento",
                "პელე"
              ]
            },
            {
              "id": "8d65c7ca-8974-4379-bdf4-05345d9a2aa4",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "9a792ec4-4c8c-4220-99e2-420de24711a7",
              "display": "Cafu",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "c9666d25-5400-4364-baf8-a83c093590dc",
              "display": "Castilho",
              "acceptedAnswers": [
                "Castilho",
                "Carlos Jose Castilho",
                "კასტილიო"
              ]
            },
            {
              "id": "2b86138e-3128-4b09-b4a3-bb7a83ca608a",
              "display": "Didi",
              "acceptedAnswers": [
                "Didi",
                "Waldyr Pereira",
                "დიდი"
              ]
            },
            {
              "id": "c0e147e7-ed58-45ed-8489-acb3e1123320",
              "display": "Djalma Santos",
              "acceptedAnswers": [
                "Djalma Santos",
                "Santos",
                "ჯალმა სანტოსი"
              ]
            },
            {
              "id": "b6cf6fc4-39ac-46ab-a0be-5dc76b798f9d",
              "display": "Garrincha",
              "acceptedAnswers": [
                "Garrincha",
                "Manuel Francisco dos Santos",
                "გარინჩა"
              ]
            },
            {
              "id": "fd09e5c4-ff77-4d3e-ad27-621de3e336d9",
              "display": "Gilmar",
              "acceptedAnswers": [
                "Gilmar",
                "Gylmar dos Santos Neves",
                "ჟილმარი"
              ]
            },
            {
              "id": "eb674d1a-116a-4783-85b4-70b49b562c64",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "95e22f8d-49f7-4ca1-94c0-c8b389eff7e5",
              "display": "Nilton Santos",
              "acceptedAnswers": [
                "Nilton Santos",
                "Santos",
                "ნილტონ სანტოსი"
              ]
            },
            {
              "id": "f4250d72-0ff3-44c3-9c4e-54eada796605",
              "display": "Pepe",
              "acceptedAnswers": [
                "Pepe",
                "Jose Macia",
                "პეპე"
              ]
            },
            {
              "id": "ce92005b-b05e-4b0b-9c22-d517693e8d6d",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "bfa20c3b-49be-4232-9bea-92e532908593",
              "display": "Vava",
              "acceptedAnswers": [
                "Vava",
                "Edvaldo Izidio Neto",
                "ვავა"
              ]
            },
            {
              "id": "492209b5-ae77-4a9c-ab31-3f81454a5a63",
              "display": "Zagallo",
              "acceptedAnswers": [
                "Zagallo",
                "Mario Zagallo",
                "ზაგალო"
              ]
            },
            {
              "id": "e6891cd2-29d1-474f-88e6-082dd27aacbe",
              "display": "Zito",
              "acceptedAnswers": [
                "Zito",
                "Jose Ely de Miranda",
                "ზიტო"
              ]
            },
            {
              "id": "033eaaa9-cc2e-4209-9623-11564432b647",
              "display": "Giovanni Ferrari",
              "acceptedAnswers": [
                "Giovanni Ferrari",
                "Ferrari",
                "ჯოვანი ფერარი"
              ]
            },
            {
              "id": "66e2eddc-3a38-4db7-9667-7ca6eeb92b55",
              "display": "Guido Masetti",
              "acceptedAnswers": [
                "Guido Masetti",
                "Masetti",
                "გუიდო მასეტი"
              ]
            },
            {
              "id": "5ba9e187-1664-4637-8ed0-8a9712718342",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-3",
          "category": "Dünya Kupası",
          "prompt": "2002'den beri FIFA Dünya Kupası'nda yarı finale yükselen tüm ülkeler",
          "answerGroups": [
            {
              "id": "03e9926b-1b45-4de5-a506-728ed530cdbe",
              "display": "Brezilya",
              "acceptedAnswers": [
                "Brazil",
                "ბრაზილია",
                "Brezilya"
              ]
            },
            {
              "id": "a025db72-e262-4ff0-adf9-412001d97e72",
              "display": "Almanya",
              "acceptedAnswers": [
                "Germany",
                "გერმანია",
                "Almanya"
              ]
            },
            {
              "id": "9bd41960-66bc-4d88-8e4c-9bbb67e57cc1",
              "display": "Türkiye",
              "acceptedAnswers": [
                "Turkey",
                "თურქეთი",
                "Türkiye",
                "Tuerkiye"
              ]
            },
            {
              "id": "5168d3d6-042e-491d-94ed-cb955ea17ad6",
              "display": "Güney Kore",
              "acceptedAnswers": [
                "South Korea",
                "Korea Republic",
                "სამხრეთ კორეა",
                "Güney Kore",
                "Gueney Kore"
              ]
            },
            {
              "id": "a6bdbdaf-a2b1-41ea-8ac4-b5a1734407f5",
              "display": "İtalya",
              "acceptedAnswers": [
                "Italy",
                "იტალია",
                "İtalya"
              ]
            },
            {
              "id": "d31e6eed-ec51-4b72-9566-e16a5bb6ca39",
              "display": "Fransa",
              "acceptedAnswers": [
                "France",
                "საფრანგეთი",
                "Fransa"
              ]
            },
            {
              "id": "f0856e5a-317a-4e23-84be-7cb31a3cafe4",
              "display": "Portekiz",
              "acceptedAnswers": [
                "Portugal",
                "პორტუგალია",
                "Portekiz"
              ]
            },
            {
              "id": "e9f42a16-feec-47e5-833e-e981d50c1d7d",
              "display": "İspanya",
              "acceptedAnswers": [
                "Spain",
                "ესპანეთი",
                "İspanya"
              ]
            },
            {
              "id": "3c1a2990-1847-459c-a4f6-52b082ebc6b9",
              "display": "Hollanda",
              "acceptedAnswers": [
                "Netherlands",
                "ნიდერლანდები",
                "Hollanda"
              ]
            },
            {
              "id": "371c42c6-18cc-4c3c-b730-401152f4b022",
              "display": "Uruguay",
              "acceptedAnswers": [
                "Uruguay",
                "ურუგვაი"
              ]
            },
            {
              "id": "70619804-d46a-4120-acab-00e97b8095d1",
              "display": "Arjantin",
              "acceptedAnswers": [
                "Argentina",
                "არგენტინა",
                "Arjantin"
              ]
            },
            {
              "id": "e437d383-6847-4b69-bd7a-36d8303731b5",
              "display": "Hırvatistan",
              "acceptedAnswers": [
                "Croatia",
                "ხორვატია",
                "Hırvatistan"
              ]
            },
            {
              "id": "04d95f17-ea43-4c74-b5cf-68c58e3cb7bb",
              "display": "Belçika",
              "acceptedAnswers": [
                "Belgium",
                "ბელგია",
                "Belçika"
              ]
            },
            {
              "id": "a11d2b5b-4e85-4db4-bea9-e83be19d2df9",
              "display": "İngiltere",
              "acceptedAnswers": [
                "England",
                "ინგლისი",
                "İngiltere"
              ]
            },
            {
              "id": "02af830a-473d-4021-bd28-4a937a00ff50",
              "display": "Fas",
              "acceptedAnswers": [
                "Morocco",
                "მაროკო",
                "Fas"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-4",
          "category": "Dünya Kupası",
          "prompt": "1990'dan bu yana tek bir FIFA Dünya Kupası maçında 3 veya daha fazla gol atan tüm oyuncular",
          "answerGroups": [
            {
              "id": "71cd73b1-bd60-4f7a-a210-c97ad53bbc17",
              "display": "Michel",
              "acceptedAnswers": [
                "Michel",
                "Jose Miguel Gonzalez Martin del Campo",
                "მიჩელი"
              ]
            },
            {
              "id": "f3a874ed-d2db-444a-8633-748a82dd2d3a",
              "display": "Tomas Skuhravy",
              "acceptedAnswers": [
                "Tomas Skuhravy",
                "Skuhravy",
                "ტომაშ სკუჰრავი"
              ]
            },
            {
              "id": "1c04b4e7-c43a-4685-a976-2c383c7d587e",
              "display": "Oleg Salenko",
              "acceptedAnswers": [
                "Oleg Salenko",
                "Salenko",
                "ოლეგ სალენკო"
              ]
            },
            {
              "id": "28769775-2ad7-4330-ae7e-d667718f8b28",
              "display": "Gabriel Batistuta",
              "acceptedAnswers": [
                "Gabriel Batistuta",
                "Batistuta",
                "Batigol",
                "გაბრიელ ბატისტუტა"
              ]
            },
            {
              "id": "fc76787c-f37a-4508-b640-0dbb29fb5237",
              "display": "Pauleta",
              "acceptedAnswers": [
                "Pauleta",
                "Pedro Pauleta",
                "პაულეტა"
              ]
            },
            {
              "id": "9146a037-4053-460d-9db3-b8b2c5d08823",
              "display": "Miroslav Klose",
              "acceptedAnswers": [
                "Miroslav Klose",
                "Klose",
                "მიროსლავ კლოზე"
              ]
            },
            {
              "id": "771ab91c-1ee7-4069-8933-eac7fce62d5c",
              "display": "Gonzalo Higuain",
              "acceptedAnswers": [
                "Gonzalo Higuain",
                "Higuain",
                "Pipita",
                "გონსალო იგუაინი"
              ]
            },
            {
              "id": "cd719e68-aa1c-4c21-901b-33cc41b4d734",
              "display": "Thomas Müller",
              "acceptedAnswers": [
                "Thomas Muller",
                "Muller",
                "თომას მიულერი",
                "Thomas Müller",
                "Thomas Mueller"
              ]
            },
            {
              "id": "65891bc2-2c6f-4841-a2f1-5a3c36da0d4f",
              "display": "Xherdan Shaqiri",
              "acceptedAnswers": [
                "Xherdan Shaqiri",
                "Shaqiri",
                "ჯერდან შაქირი"
              ]
            },
            {
              "id": "db19fae4-8921-4825-9ee0-c877a6d0cba6",
              "display": "Cristiano Ronaldo",
              "acceptedAnswers": [
                "Cristiano Ronaldo",
                "Ronaldo",
                "CR7",
                "კრიშტიანუ რონალდუ"
              ]
            },
            {
              "id": "f30c1d95-1516-4c0a-87d9-345d8bc85d8c",
              "display": "Harry Kane",
              "acceptedAnswers": [
                "Harry Kane",
                "Kane",
                "ჰარი კეინი"
              ]
            },
            {
              "id": "ec58c3bf-e780-4865-be09-c48e4a2cf2a0",
              "display": "Kylian Mbappe",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "1c34274d-8cb1-4738-8db2-ba581bb4d22b",
              "display": "Goncalo Ramos",
              "acceptedAnswers": [
                "Goncalo Ramos",
                "Ramos",
                "გონსალუ რამოსი"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-5",
          "category": "Dünya Kupası",
          "prompt": "1998'den beri FIFA Dünya Kupası Finali'nde gol atan tüm oyuncular",
          "answerGroups": [
            {
              "id": "4a90e271-6272-4452-8643-5599833a0540",
              "display": "Zinedine Zidane",
              "acceptedAnswers": [
                "Zinedine Zidane",
                "Zidane",
                "Zizou",
                "ზინედინ ზიდანი"
              ]
            },
            {
              "id": "1fd7a05a-9f15-4c1d-8428-a7b41c8e0403",
              "display": "Emmanuel Petit",
              "acceptedAnswers": [
                "Emmanuel Petit",
                "Petit",
                "ემანუელ პეტი"
              ]
            },
            {
              "id": "101b0e9e-1fc7-4d74-9b85-e9a6b1242a3b",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "a9dea5f5-eb89-467b-b795-7cd63bec623a",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "fbcafd6c-5d83-42c7-9b5c-3600ecaa0d2a",
              "display": "Andrés Iniesta",
              "acceptedAnswers": [
                "Andres Iniesta",
                "Iniesta",
                "ანდრეს ინიესტა",
                "Andrés Iniesta"
              ]
            },
            {
              "id": "05889171-f733-488d-a682-5b2dc882bb58",
              "display": "Mario Götze",
              "acceptedAnswers": [
                "Mario Gotze",
                "Gotze",
                "მარიო გიოტცე",
                "Mario Götze",
                "Mario Goetze"
              ]
            },
            {
              "id": "cf222d7a-b66b-4573-a3ca-97001d8151c6",
              "display": "Mario Mandzukic",
              "acceptedAnswers": [
                "Mario Mandzukic",
                "Mandzukic",
                "მარიო მანჯუკიჩი"
              ]
            },
            {
              "id": "fab16a9e-bbe4-4036-b1a1-9fba802eaf66",
              "display": "Ivan Perisic",
              "acceptedAnswers": [
                "Ivan Perisic",
                "Perisic",
                "ივან პერიშიჩი"
              ]
            },
            {
              "id": "907a34c0-9175-42c9-a5b7-7295a06dc23a",
              "display": "Antoine Griezmann",
              "acceptedAnswers": [
                "Antoine Griezmann",
                "Griezmann",
                "ანტუან გრიზმანი"
              ]
            },
            {
              "id": "5030357d-e1d9-45d1-a8f5-30290874fc2a",
              "display": "Paul Pogba",
              "acceptedAnswers": [
                "Paul Pogba",
                "Pogba",
                "პოლ პოგბა"
              ]
            },
            {
              "id": "34d9a023-1d08-4228-a511-27779f045fba",
              "display": "Kylian Mbappe",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "90b4aaa7-b31b-4015-88e7-61c0da99f1a6",
              "display": "Lionel Messi",
              "acceptedAnswers": [
                "Lionel Messi",
                "Messi",
                "Leo Messi",
                "ლიონელ მესი"
              ]
            },
            {
              "id": "444c701e-244e-4cdf-8de6-87c919d76cc4",
              "display": "Angel Di Maria",
              "acceptedAnswers": [
                "Angel Di Maria",
                "Di Maria",
                "ანხელ დი მარია"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-6",
          "category": "Dünya Kupası",
          "prompt": "2006 FIFA Dünya Kupası Finali'nde oynayan tüm oyuncular",
          "answerGroups": [
            {
              "id": "761f7add-4219-4682-b99a-3570d8fb51c6",
              "display": "Gianluigi Buffon",
              "acceptedAnswers": [
                "Gianluigi Buffon",
                "Buffon",
                "Gigi Buffon",
                "ჯანლუიჯი ბუფონი"
              ]
            },
            {
              "id": "aa05d9e9-abb4-4e90-a310-298f297ec57c",
              "display": "Gianluca Zambrotta",
              "acceptedAnswers": [
                "Gianluca Zambrotta",
                "Zambrotta",
                "ჯანლუკა ძამბროტა"
              ]
            },
            {
              "id": "04f12dd5-c4bc-4a83-b5e8-aa675a666545",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            },
            {
              "id": "4223940f-ca69-419e-bff4-8488f509b03e",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "63269df2-6d7e-4e67-8ee7-fed83fc1153d",
              "display": "Fabio Grosso",
              "acceptedAnswers": [
                "Fabio Grosso",
                "Grosso",
                "ფაბიო გროსო"
              ]
            },
            {
              "id": "0e785189-efec-44ed-b9fc-a5e5cf18f725",
              "display": "Mauro Camoranesi",
              "acceptedAnswers": [
                "Mauro Camoranesi",
                "Camoranesi",
                "მაურო კამორანეზი"
              ]
            },
            {
              "id": "88c61f53-3f51-406d-8a00-1d9197022777",
              "display": "Gennaro Gattuso",
              "acceptedAnswers": [
                "Gennaro Gattuso",
                "Gattuso",
                "Rino Gattuso",
                "ჯენარო გატუზო"
              ]
            },
            {
              "id": "f868f04f-e985-4f22-8a54-ac3d345ed2e8",
              "display": "Andrea Pirlo",
              "acceptedAnswers": [
                "Andrea Pirlo",
                "Pirlo",
                "ანდრეა პირლო"
              ]
            },
            {
              "id": "a2ec8927-287d-4a97-80bd-e7a7e8f8c6f9",
              "display": "Simone Perrotta",
              "acceptedAnswers": [
                "Simone Perrotta",
                "Perrotta",
                "სიმონე პეროტა"
              ]
            },
            {
              "id": "d6218bca-f2a6-4999-a38c-ae1f060248d1",
              "display": "Francesco Totti",
              "acceptedAnswers": [
                "Francesco Totti",
                "Totti",
                "ფრანჩესკო ტოტი"
              ]
            },
            {
              "id": "8f80ea91-79d6-4278-be46-3c8e9b475419",
              "display": "Luca Toni",
              "acceptedAnswers": [
                "Luca Toni",
                "Toni",
                "ლუკა ტონი"
              ]
            },
            {
              "id": "84f67da4-aacc-497e-aff2-1be764a3e97b",
              "display": "Daniele De Rossi",
              "acceptedAnswers": [
                "Daniele De Rossi",
                "De Rossi",
                "დანიელე დე როსი"
              ]
            },
            {
              "id": "8a9e86f1-3914-4de2-a27a-c73465fc28ba",
              "display": "Vincenzo Iaquinta",
              "acceptedAnswers": [
                "Vincenzo Iaquinta",
                "Iaquinta",
                "ვინჩენცო იაკვინტა"
              ]
            },
            {
              "id": "7934f4d9-1578-4d85-aa61-0f17611038c2",
              "display": "Alessandro Del Piero",
              "acceptedAnswers": [
                "Alessandro Del Piero",
                "Del Piero",
                "ალესანდრო დელ პიერო"
              ]
            },
            {
              "id": "fc938b4d-eb41-446e-82fc-032efa8f707f",
              "display": "Fabien Barthez",
              "acceptedAnswers": [
                "Fabien Barthez",
                "Barthez",
                "ფაბიენ ბარტეზი"
              ]
            },
            {
              "id": "0fa2d341-21cd-4fea-95f7-50d3742bdb0e",
              "display": "Willy Sagnol",
              "acceptedAnswers": [
                "Willy Sagnol",
                "Sagnol",
                "ვილი სანიოლი"
              ]
            },
            {
              "id": "b52d06b4-269e-4a1b-8ef8-f699d7bcaa55",
              "display": "Lilian Thuram",
              "acceptedAnswers": [
                "Lilian Thuram",
                "Thuram",
                "ლილიან ტიურამი"
              ]
            },
            {
              "id": "daabef11-4158-404a-919c-1e26e7c841d3",
              "display": "William Gallas",
              "acceptedAnswers": [
                "William Gallas",
                "Gallas",
                "უილიამ გალასი"
              ]
            }
          ]
        }
      ]
    },
    "imposter": {
      "challengeType": "imposter",
      "title": "Sahtekâr",
      "description": "Tüm doğru cevapları seç — sahtekârlardan kaçın",
      "questionCount": 10,
      "secondsPerQuestion": 30,
      "questions": [
        {
          "id": "pool-im-1",
          "category": "Sahtekar",
          "difficulty": "hard",
          "prompt": "Bu oyunculardan hangisi kariyerinde resmi olarak en yüksek futbol transfer ücreti dünya rekorunu kırmıştır?",
          "options": [
            {
              "id": "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
              "text": "Neymar"
            },
            {
              "id": "8345d674-8713-4e71-9e71-33ad6fc41ca7",
              "text": "Paul Pogba"
            },
            {
              "id": "2082e185-aab4-4331-a5d4-07d00b36971d",
              "text": "Gareth Bale"
            },
            {
              "id": "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "8ef2ce16-488b-4ca1-ba94-db25b816de94",
              "text": "Zinedine Zidane"
            },
            {
              "id": "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0",
              "text": "Luis Figo"
            },
            {
              "id": "855e1a76-3e79-4234-bffb-0ea77304e4b4",
              "text": "Kylian Mbappe"
            },
            {
              "id": "0ff5663a-f4c1-419c-b122-e1f89c0a1d41",
              "text": "Lionel Messi"
            },
            {
              "id": "8c7b9499-8d9f-483a-9d7a-6d2927abddcd",
              "text": "Erling Haaland"
            },
            {
              "id": "f601f5af-ad31-4b7e-8a5f-a1cfaa647920",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
            "8345d674-8713-4e71-9e71-33ad6fc41ca7",
            "2082e185-aab4-4331-a5d4-07d00b36971d",
            "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
            "8ef2ce16-488b-4ca1-ba94-db25b816de94",
            "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0"
          ]
        },
        {
          "id": "pool-im-2",
          "category": "Sahtekar",
          "difficulty": "hard",
          "prompt": "Bu oyunculardan hangileri yılın en estetik açıdan önemli golü için FIFA Puskas Ödülü'nü kazandı?",
          "options": [
            {
              "id": "1e941467-d22d-4788-883b-9005a09b9a31",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
              "text": "Neymar"
            },
            {
              "id": "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
              "text": "Zlatan Ibrahimović"
            },
            {
              "id": "9231e525-b0ee-410d-88f1-ac4b589b85b3",
              "text": "James Rodriguez"
            },
            {
              "id": "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
              "text": "Olivier Giroud"
            },
            {
              "id": "8b5e358c-ad2e-47c8-9b3e-dc79d2268330",
              "text": "Mohamed Salah"
            },
            {
              "id": "971c0f5d-f7ef-47c9-b49e-fdf3e216ff0a",
              "text": "Lionel Messi"
            },
            {
              "id": "209cc029-54cf-42b0-a3c7-5b97ac0f2a76",
              "text": "Wayne Rooney"
            },
            {
              "id": "c256f0bd-d46e-466e-acb9-82aee2b4f932",
              "text": "Gareth Bale"
            },
            {
              "id": "f9192ce0-99cb-48d9-95de-9c5c8abaefdc",
              "text": "Luis Suarez"
            }
          ],
          "correctOptionIds": [
            "1e941467-d22d-4788-883b-9005a09b9a31",
            "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
            "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
            "9231e525-b0ee-410d-88f1-ac4b589b85b3",
            "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
            "8b5e358c-ad2e-47c8-9b3e-dc79d2268330"
          ]
        },
        {
          "id": "pool-im-3",
          "category": "Sahtekar",
          "difficulty": "medium",
          "prompt": "Bu oyunculardan hangileri hem Chelsea hem de Arsenal için rekabetçi A takımı maçlarına çıktı?",
          "options": [
            {
              "id": "6b08478e-c982-43b6-8376-c7c221b97bdc",
              "text": "Ashley Cole"
            },
            {
              "id": "6f109426-07e3-48c9-99af-b5d14695e83a",
              "text": "Petr Cech"
            },
            {
              "id": "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
              "text": "Olivier Giroud"
            },
            {
              "id": "221f11ba-53da-4bc3-9417-79b799351963",
              "text": "Cesc Fabregas"
            },
            {
              "id": "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
              "text": "Pierre-Emerick Aubameyang"
            },
            {
              "id": "4bca8460-be51-4e6b-92c8-5d33cffcee0d",
              "text": "Kai Havertz"
            },
            {
              "id": "5460a318-e4b8-4491-914d-9e504b4f18eb",
              "text": "Eden Hazard"
            },
            {
              "id": "dc055843-a012-4f1a-9464-5c83da11c5b2",
              "text": "Frank Lampard"
            },
            {
              "id": "22998b99-33b7-405e-911b-b68eee1ac8c0",
              "text": "Mesut Özil"
            },
            {
              "id": "30b280ed-1957-4d4d-a4f5-38fea489a124",
              "text": "Alexis Sanchez"
            }
          ],
          "correctOptionIds": [
            "6b08478e-c982-43b6-8376-c7c221b97bdc",
            "6f109426-07e3-48c9-99af-b5d14695e83a",
            "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
            "221f11ba-53da-4bc3-9417-79b799351963",
            "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
            "4bca8460-be51-4e6b-92c8-5d33cffcee0d"
          ]
        },
        {
          "id": "pool-im-4",
          "category": "Sahtekar",
          "difficulty": "medium",
          "prompt": "Bu oyunculardan hangileri A milli takımı için 50 veya daha fazla resmi gol attı?",
          "options": [
            {
              "id": "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
              "text": "Lionel Messi"
            },
            {
              "id": "ce07e566-501e-49e9-a084-6bca158b0ccd",
              "text": "Robert Lewandowski"
            },
            {
              "id": "f3062504-1861-4a55-9e62-07cfdd1d2db3",
              "text": "Romelu Lukaku"
            },
            {
              "id": "88222b36-997c-4665-8aa1-2cfd4b7969ff",
              "text": "Harry Kane"
            },
            {
              "id": "202215ba-d933-41db-8f1d-9f3b8646bcc6",
              "text": "Neymar"
            },
            {
              "id": "5b65f1c5-a06a-40bf-a903-e017e4476f33",
              "text": "Karim Benzema"
            },
            {
              "id": "23efa1b9-3f20-4b54-8e4a-222ae6d6f90f",
              "text": "Sergio Agüero"
            },
            {
              "id": "0b25bd03-0772-4bff-bffe-27e2e4918b30",
              "text": "Eden Hazard"
            },
            {
              "id": "bb5a3905-c255-4b67-ba47-6da2454fc87c",
              "text": "Diego Maradona"
            }
          ],
          "correctOptionIds": [
            "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
            "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
            "ce07e566-501e-49e9-a084-6bca158b0ccd",
            "f3062504-1861-4a55-9e62-07cfdd1d2db3",
            "88222b36-997c-4665-8aa1-2cfd4b7969ff",
            "202215ba-d933-41db-8f1d-9f3b8646bcc6"
          ]
        },
        {
          "id": "pool-im-5",
          "category": "Sahtekar",
          "difficulty": "hard",
          "prompt": "Bu oyunculardan hangisi Real Madrid'de oynarken Ballon d'Or kazanmıştır?",
          "options": [
            {
              "id": "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
              "text": "Luka Modric"
            },
            {
              "id": "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
              "text": "Karim Benzema"
            },
            {
              "id": "3373a54d-5c3b-43e3-a198-d231f6f5103a",
              "text": "Luis Figo"
            },
            {
              "id": "ba6c9db0-b437-45e5-9d7b-e49062124e06",
              "text": "Ronaldo Nazario"
            },
            {
              "id": "80d51981-d426-4ccf-904e-e6c6a0cff56a",
              "text": "Fabio Cannavaro"
            },
            {
              "id": "7c35cd7c-3794-420a-b138-d5960509f0b0",
              "text": "Zinedine Zidane"
            },
            {
              "id": "36a0e56d-44c7-491c-9487-eb67d28a9b26",
              "text": "Kaka"
            },
            {
              "id": "81b9afd7-8b48-4585-a04a-66ab87ec1540",
              "text": "Raul"
            },
            {
              "id": "f3b6e339-ad21-40ec-aad9-c14f21f97ce8",
              "text": "Gareth Bale"
            }
          ],
          "correctOptionIds": [
            "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
            "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
            "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
            "3373a54d-5c3b-43e3-a198-d231f6f5103a",
            "ba6c9db0-b437-45e5-9d7b-e49062124e06",
            "80d51981-d426-4ccf-904e-e6c6a0cff56a"
          ]
        },
        {
          "id": "pool-im-6",
          "category": "Sahtekar",
          "difficulty": "hard",
          "prompt": "Bu oyunculardan hangisi UEFA Şampiyonlar Ligi Finalinde Liverpool için gol attı?",
          "options": [
            {
              "id": "86e4998d-4799-4cf1-a04d-0c124335b490",
              "text": "Steven Gerrard"
            },
            {
              "id": "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
              "text": "Xabi Alonso"
            },
            {
              "id": "fc83e7da-54d8-42e4-93bc-5dcf78870902",
              "text": "Vladimir Smicer"
            },
            {
              "id": "23776345-2186-469a-bdd0-f12af53ca238",
              "text": "Mohamed Salah"
            },
            {
              "id": "65f09cd2-5a27-49fc-b32a-b44e96126236",
              "text": "Divock Origi"
            },
            {
              "id": "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47",
              "text": "Sadio Mane"
            },
            {
              "id": "c569d08d-5fb2-478d-b6d1-4b8d48b78a17",
              "text": "Roberto Firmino"
            },
            {
              "id": "5879509b-72ac-42b8-bb12-6832d49d0ec3",
              "text": "Fernando Torres"
            },
            {
              "id": "1b42316a-9565-4ac4-a9e0-e66ee915715a",
              "text": "Luis Suarez"
            },
            {
              "id": "e11e081e-4cbf-41a3-8ed6-782653ffc317",
              "text": "Michael Owen"
            }
          ],
          "correctOptionIds": [
            "86e4998d-4799-4cf1-a04d-0c124335b490",
            "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
            "fc83e7da-54d8-42e4-93bc-5dcf78870902",
            "23776345-2186-469a-bdd0-f12af53ca238",
            "65f09cd2-5a27-49fc-b32a-b44e96126236",
            "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47"
          ]
        },
        {
          "id": "pool-im-7",
          "category": "Sahtekar",
          "difficulty": "medium",
          "prompt": "Aşağıdaki kulüplerden hangisi İngiltere Premier League'i (1992/93 sezonundan beri yeniden markalaştıktan sonra) kazanmıştır?",
          "options": [
            {
              "id": "db293312-8add-438e-94d4-79052af8761f",
              "text": "Blackburn Rovers"
            },
            {
              "id": "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
              "text": "Leicester City"
            },
            {
              "id": "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
              "text": "Chelsea"
            },
            {
              "id": "11e8c495-80b3-4319-be48-ce20ab4b80d6",
              "text": "Manchester City"
            },
            {
              "id": "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
              "text": "Arsenal"
            },
            {
              "id": "89310ddd-157b-4d0d-8a1b-ff892c086273",
              "text": "Liverpool"
            },
            {
              "id": "893d9e78-6ea4-49a2-b453-6214fa5cd9ed",
              "text": "Newcastle United"
            },
            {
              "id": "875f7e24-76e7-43a9-a417-8a6e93b2ed7b",
              "text": "Tottenham Hotspur"
            },
            {
              "id": "17d3f902-c6c8-4a12-a2ce-beb729941ac0",
              "text": "Aston Villa"
            },
            {
              "id": "b79019a1-6b6a-47c5-b681-f511d530153f",
              "text": "Everton"
            }
          ],
          "correctOptionIds": [
            "db293312-8add-438e-94d4-79052af8761f",
            "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
            "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
            "11e8c495-80b3-4319-be48-ce20ab4b80d6",
            "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
            "89310ddd-157b-4d0d-8a1b-ff892c086273"
          ]
        },
        {
          "id": "pool-im-8",
          "category": "Sahtekar",
          "difficulty": "hard",
          "prompt": "Bu oyunculardan hangileri Avrupa Altın Çocuk ödülünü kazandı?",
          "options": [
            {
              "id": "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
              "text": "Wayne Rooney"
            },
            {
              "id": "d5065fb1-e01e-4fb7-a303-05081ecc936d",
              "text": "Lionel Messi"
            },
            {
              "id": "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
              "text": "Kylian Mbappe"
            },
            {
              "id": "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
              "text": "Erling Haaland"
            },
            {
              "id": "71e512eb-dcb6-41f9-8a99-e781a0864271",
              "text": "Pedri"
            },
            {
              "id": "3b2ca30a-c068-4fca-8811-423f7a7d0c63",
              "text": "Jude Bellingham"
            },
            {
              "id": "df25562a-cfad-496d-9513-743d0437a904",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "973489f8-7600-4ce8-b689-fe8733c29840",
              "text": "Neymar"
            },
            {
              "id": "ebb960ef-f3da-456a-96cc-f3f03c1e85f2",
              "text": "Harry Kane"
            },
            {
              "id": "577bdb16-e146-43b8-8838-87e3ad803754",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
            "d5065fb1-e01e-4fb7-a303-05081ecc936d",
            "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
            "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
            "71e512eb-dcb6-41f9-8a99-e781a0864271",
            "3b2ca30a-c068-4fca-8811-423f7a7d0c63"
          ]
        },
        {
          "id": "pool-im-9",
          "category": "Sahtekar",
          "difficulty": "easy",
          "prompt": "Bu oyunculardan hangileri resmi olarak Arsenal FC için bir maça çıktı?",
          "options": [
            {
              "id": "159c9f94-2e3b-42fb-b1c2-1c159896842d",
              "text": "Cesc Fabregas"
            },
            {
              "id": "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
              "text": "Robin van Persie"
            },
            {
              "id": "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
              "text": "Ashley Cole"
            },
            {
              "id": "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
              "text": "Samir Nasri"
            },
            {
              "id": "d204d645-b169-45b6-b923-188033a60b07",
              "text": "Olivier Giroud"
            },
            {
              "id": "6793ba14-c1ef-4432-a891-cecf3d210832",
              "text": "Alexis Sanchez"
            },
            {
              "id": "e0b71616-2ff1-4cc3-af4a-20256fd12a11",
              "text": "Gareth Bale"
            },
            {
              "id": "a1ff7a09-866f-4c04-b7ee-454ef1c38c07",
              "text": "Luka Modric"
            },
            {
              "id": "cca56fc4-9811-43b4-bfdd-a264323f38b6",
              "text": "Eden Hazard"
            },
            {
              "id": "f3075652-7e6c-48a2-b909-603c9f2bc905",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "159c9f94-2e3b-42fb-b1c2-1c159896842d",
            "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
            "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
            "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
            "d204d645-b169-45b6-b923-188033a60b07",
            "6793ba14-c1ef-4432-a891-cecf3d210832"
          ]
        },
        {
          "id": "pool-im-10",
          "category": "Sahtekar",
          "difficulty": "medium",
          "prompt": "Aşağıdaki milli takımlardan hangisi UEFA Avrupa Şampiyonası'nı (Euro) kazandı?",
          "options": [
            {
              "id": "dd7649d9-19c7-4209-b043-1fca69c5c604",
              "text": "İtalya"
            },
            {
              "id": "0a7860ce-6642-49e8-9e32-7d8784beae52",
              "text": "Portekiz"
            },
            {
              "id": "023626b1-d025-421d-871d-e1af8387bc79",
              "text": "Hollanda"
            },
            {
              "id": "c81935a6-26fd-4175-84ee-a6271dd8063f",
              "text": "Yunanistan"
            },
            {
              "id": "087b074e-ec0d-4140-9cb3-f67ef72fe091",
              "text": "Danimarka"
            },
            {
              "id": "85249799-7726-4e18-9754-052dec852365",
              "text": "İspanya"
            },
            {
              "id": "74c71a4d-3b05-4690-93a3-a61ecc9ae098",
              "text": "İngiltere"
            },
            {
              "id": "bee6aa86-fa7d-4e22-beae-4bde2962a19a",
              "text": "Belçika"
            },
            {
              "id": "2d36cf35-d987-42aa-a672-4e7a99f8fce5",
              "text": "Hırvatistan"
            },
            {
              "id": "2225dfa8-2a85-4cd7-b249-0d9a923804db",
              "text": "İsveç"
            }
          ],
          "correctOptionIds": [
            "dd7649d9-19c7-4209-b043-1fca69c5c604",
            "0a7860ce-6642-49e8-9e32-7d8784beae52",
            "023626b1-d025-421d-871d-e1af8387bc79",
            "c81935a6-26fd-4175-84ee-a6271dd8063f",
            "087b074e-ec0d-4140-9cb3-f67ef72fe091",
            "85249799-7726-4e18-9754-052dec852365"
          ]
        }
      ]
    },
    "careerPath": {
      "challengeType": "careerPath",
      "title": "Kariyer Yolu",
      "description": "Transfer geçmişinden oyuncuyu bil",
      "questionCount": 10,
      "secondsPerQuestion": 25,
      "questions": [
        {
          "id": "pool-cp-1",
          "category": "Dünya Kupası",
          "difficulty": "easy",
          "prompt": "Bu kimin kariyer yolu?",
          "clubs": [
            "Southampton",
            "Tottenham Hotspur",
            "Real Madrid",
            "Los Angeles FC"
          ],
          "displayAnswer": "Gareth Bale",
          "acceptedAnswers": [
            "Gareth Bale",
            "Bale",
            "გარეთ ბეილი",
            "Gareth",
            "ბეილი",
            "გარეთ",
            "გარეთ ბეილ",
            "ბეილ"
          ]
        },
        {
          "id": "pool-cp-2",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "Bu kimin kariyer yolu?",
          "clubs": [
            "Schalke 04",
            "Werder Bremen",
            "Real Madrid",
            "Arsenal",
            "Fenerbahçe",
            "Başakşehir"
          ],
          "displayAnswer": "Mesut Özil",
          "acceptedAnswers": [
            "Mesut Özil",
            "Ozil",
            "Oezil",
            "მესუთ ოზილი",
            "Mesut",
            "ოზილი",
            "მესუთ",
            "მესუთ ოზილ",
            "ოზილ",
            "Mesut Oezil"
          ]
        },
        {
          "id": "pool-cp-3",
          "category": "Dünya Kupası",
          "difficulty": "easy",
          "prompt": "Bu kimin kariyer yolu?",
          "clubs": [
            "Znicz Pruszków",
            "Lech Poznań",
            "Borussia Dortmund",
            "Bayern Münih",
            "Barcelona"
          ],
          "displayAnswer": "Robert Lewandowski",
          "acceptedAnswers": [
            "Robert Lewandowski",
            "Lewandowski",
            "Lewy",
            "რობერტ ლევანდოვსკი",
            "Robert",
            "ლევანდოვსკი",
            "რობერტ",
            "რობერტ ლევანდოვსკ",
            "ლევანდოვსკ"
          ]
        },
        {
          "id": "pool-cp-4",
          "category": "Dünya Kupası",
          "difficulty": "easy",
          "prompt": "Bu kimin kariyer yolu?",
          "clubs": [
            "Barcelona",
            "Paris Saint-Germain",
            "Inter Miami"
          ],
          "displayAnswer": "Lionel Messi",
          "acceptedAnswers": [
            "Lionel Messi",
            "Messi",
            "LM10",
            "ლიონელ მესი",
            "Lionel",
            "მესი",
            "ლიონელ",
            "ლიონელ მეს",
            "მეს"
          ]
        },
        {
          "id": "pool-cp-5",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "Bu kimin kariyer yolu?",
          "clubs": [
            "Genk",
            "Chelsea",
            "Werder Bremen",
            "VfL Wolfsburg",
            "Manchester City",
            "Napoli"
          ],
          "displayAnswer": "Kevin De Bruyne",
          "acceptedAnswers": [
            "Kevin De Bruyne",
            "De Bruyne",
            "KDB",
            "კევინ დე ბრუინი",
            "Bruyne",
            "Kevin",
            "დე ბრუინი",
            "ბრუინი",
            "კევინ",
            "კევინ დე ბრუინ",
            "დე ბრუინ",
            "ბრუინ"
          ]
        },
        {
          "id": "pool-cp-6",
          "category": "Dünya Kupası",
          "difficulty": "easy",
          "prompt": "Bu kimin kariyer yolu?",
          "clubs": [
            "Birmingham City",
            "Borussia Dortmund",
            "Real Madrid"
          ],
          "displayAnswer": "Jude Bellingham",
          "acceptedAnswers": [
            "Jude Bellingham",
            "Bellingham",
            "ჯუდ ბელინგემი",
            "Jude",
            "ბელინგემი",
            "ჯუდ",
            "ჯუდ ბელინგემ",
            "ბელინგემ"
          ]
        },
        {
          "id": "pool-cp-7",
          "category": "Dünya Kupası",
          "difficulty": "easy",
          "prompt": "Bu kimin kariyer yolu?",
          "clubs": [
            "Bryne",
            "Molde",
            "Red Bull Salzburg",
            "Borussia Dortmund",
            "Manchester City"
          ],
          "displayAnswer": "Erling Haaland",
          "acceptedAnswers": [
            "Erling Haaland",
            "Haaland",
            "ერლინგ ჰოლანდი",
            "Erling",
            "ჰოლანდი",
            "ერლინგ",
            "ერლინგ ჰოლანდ",
            "ჰოლანდ"
          ]
        },
        {
          "id": "pool-cp-8",
          "category": "Dünya Kupası",
          "difficulty": "easy",
          "prompt": "Bu kimin kariyer yolu?",
          "clubs": [
            "Tottenham Hotspur",
            "Leyton Orient",
            "Millwall",
            "Leicester City",
            "Norwich City",
            "Bayern Münih"
          ],
          "displayAnswer": "Harry Kane",
          "acceptedAnswers": [
            "Harry Kane",
            "Kane",
            "ჰარი კეინი",
            "Harry",
            "კეინი",
            "ჰარი",
            "ჰარი კეინ",
            "კეინ",
            "ჰარ"
          ]
        },
        {
          "id": "pool-cp-9",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "Bu kimin kariyer yolu?",
          "clubs": [
            "Bayern Münih",
            "Bayer Leverkusen",
            "Real Madrid"
          ],
          "displayAnswer": "Toni Kroos",
          "acceptedAnswers": [
            "Toni Kroos",
            "Kroos",
            "ტონი კროოსი",
            "Toni",
            "კროოსი",
            "ტონი",
            "ტონი კროოს",
            "კროოს",
            "ტონ"
          ]
        },
        {
          "id": "pool-cp-10",
          "category": "Dünya Kupası",
          "difficulty": "easy",
          "prompt": "Bu kimin kariyer yolu?",
          "clubs": [
            "Dinamo Zagreb",
            "Zrinjski Mostar",
            "Inter Zaprešić",
            "Tottenham Hotspur",
            "Real Madrid"
          ],
          "displayAnswer": "Luka Modrić",
          "acceptedAnswers": [
            "Luka Modrić",
            "Modric",
            "ლუკა მოდრიჩი",
            "Luka",
            "მოდრიჩი",
            "ლუკა",
            "ლუკა მოდრიჩ",
            "მოდრიჩ"
          ]
        }
      ]
    },
    "highLow": {
      "challengeType": "highLow",
      "title": "Higher or Lower Futbolcu",
      "description": "Serini sürdürmek için daha yüksek değeri seç",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-hl-1",
          "category": "Dünya Kupası",
          "difficulty": "medium",
          "prompt": "Premier Lig'de tüm zamanlarda daha çok gol atan kim? (Kazanan devam eder)",
          "statLabel": "Tüm zamanların Premier Lig golleri",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Robin van Persie",
              "rightValue": 144
            },
            {
              "id": "m1",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m2",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m3",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            },
            {
              "id": "m4",
              "leftName": "Andrew Cole",
              "leftValue": 187,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            }
          ]
        },
        {
          "id": "pool-hl-2",
          "category": "Dünya Kupası",
          "difficulty": "easy",
          "prompt": "Tüm zamanlarda daha fazla UEFA Şampiyonlar Ligi golü kimin? (Kazanan devam eder)",
          "statLabel": "Tüm zamanların UEFA Şampiyonlar Ligi golleri",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Ruud van Nistelrooy",
              "leftValue": 56,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m1",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m2",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m3",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m4",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Cristiano Ronaldo",
              "rightValue": 140
            }
          ]
        }
      ]
    },
    "putInOrder": {
      "challengeType": "putInOrder",
      "title": "Sıraya Koy",
      "description": "Öğeleri doğru sıraya sürükle",
      "roundCount": 2,
      "itemsPerRound": 4,
      "rounds": [
        {
          "id": "pool-po-1",
          "category": "Serie A",
          "prompt": "Bu oyuncuları kariyerlerindeki Serie A maç sayısına göre sırala (Az'dan Çoğa).",
          "direction": "asc",
          "items": [
            {
              "id": "d8a6a6b5-d699-4e52-86f7-e6a21ca07709",
              "label": "Gabriel Batistuta",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "9453f3c4-4681-48db-8b7d-aa133b0e0091",
              "label": "Alessandro Del Piero",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "3b147471-63f4-45a2-8071-418cbb618954",
              "label": "Francesco Totti",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "822ce937-06f4-442a-812c-52614b737f5b",
              "label": "Paolo Maldini",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-2",
          "category": "Dünya Kupası Güney Afrika 2010",
          "prompt": "Bu 2010 Dünya Kupası stadyumlarını resmi kapasitelerine göre (En Büyükten En Küçüğe) sıralayın",
          "direction": "desc",
          "items": [
            {
              "id": "015a242f-13db-4971-8327-c534aa3fc65f",
              "label": "Loftus Versfeld Stadyumu",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "e694e42b-f8ad-45d7-9382-50e4fd5b6233",
              "label": "Cape Town Stadyumu",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "6f926788-ec90-4fb0-8f37-efb61322da4d",
              "label": "Royal Bafokeng Stadyumu",
              "details": null,
              "emoji": null,
              "sortValue": 4
            },
            {
              "id": "078741dd-d88d-4163-bdbd-c1195a76b4a1",
              "label": "Soccer City",
              "details": null,
              "emoji": null,
              "sortValue": 1
            }
          ]
        },
        {
          "id": "pool-po-3",
          "category": "Ballon D'or",
          "prompt": "Bu oyuncuları SON Ballon d'Or kazandıkları yıla göre sıralayın (En Yeni - En Eski)",
          "direction": "desc",
          "items": [
            {
              "id": "d25f1f8c-373a-409c-89d5-230872bbf90e",
              "label": "Lionel Messi",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "2a3e26db-ccad-4710-8a5d-27dee1864d7c",
              "label": "Luka Modric",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "cc3e7b9a-b219-4b31-bc98-624dc18b78c7",
              "label": "Kaka",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "467b7bbb-2037-4953-8861-612ce03fb345",
              "label": "George Weah",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-4",
          "category": "2010'lu Yıllar Devri",
          "prompt": "Bu oyuncuları 2010'lu yıllardaki toplam bonservis bedellerine göre sırala (Yüksekten Düşüğe)",
          "direction": "desc",
          "items": [
            {
              "id": "5aa5f0bc-1369-4822-ab92-109b63916d93",
              "label": "Neymar (PSG'ye)",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "0691cb88-2082-42f6-9e88-f0ec21ad382b",
              "label": "Kylian Mbappe (PSG'ye)",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "dde07dcb-64e9-4296-b3ea-996b4180fa62",
              "label": "Paul Pogba (Man Utd'a transfer oldu)",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "b0d919d8-19bf-48c3-a875-bb817a202598",
              "label": "Alisson Becker (Liverpool'a)",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        }
      ]
    }
  },
  "it": {
    "trueFalse": {
      "challengeType": "trueFalse",
      "title": "Vero o falso",
      "description": "Indica se ogni affermazione calcistica è vera o falsa",
      "questionCount": 10,
      "secondsPerQuestion": 15,
      "questions": [
        {
          "id": "pool-tf-1",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "La nazionale maschile italiana non si è qualificata ai Mondiali FIFA 2022 in Qatar.",
          "trueLabel": "Vero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-2",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "Gareth Bale ha segnato in rovesciata nella finale di UEFA Champions League del 2018 contro il Liverpool.",
          "trueLabel": "Vero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-3",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "Alla prima edizione dei Mondiali FIFA maschili, nel 1930, parteciparono esattamente 32 squadre.",
          "trueLabel": "Vero",
          "falseLabel": "Falso",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-4",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "Il Portogallo ha vinto la finale di UEFA Euro 2016 nonostante Cristiano Ronaldo fosse uscito per infortunio nel primo tempo.",
          "trueLabel": "Vero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-5",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "Il Brasile è l'unico Paese ad aver partecipato a tutte le edizioni dei Mondiali FIFA maschili.",
          "trueLabel": "Vero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-6",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "Zlatan Ibrahimović ha vinto la UEFA Champions League durante la sua esperienza al Barcellona.",
          "trueLabel": "Vero",
          "falseLabel": "Falso",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-7",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "Pep Guardiola ha vinto la Coppa dei Campioni / UEFA Champions League con il Barcellona sia da giocatore sia da allenatore.",
          "trueLabel": "Vero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-8",
          "category": "Mondiali",
          "difficulty": "hard",
          "prompt": "La nazionale uruguaiana ha vinto la Copa América più volte di quella brasiliana.",
          "trueLabel": "Vero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-9",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "Il Manchester City ha vinto la Premier League inglese con esattamente 100 punti nella stagione 2017-2018.",
          "trueLabel": "Vero",
          "falseLabel": "Falso",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-10",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "La leggenda brasiliana Pelé non ha mai giocato a livello professionistico in un club europeo.",
          "trueLabel": "Vero",
          "falseLabel": "Falso",
          "correctAnswer": true
        }
      ]
    },
    "clues": {
      "challengeType": "clues",
      "title": "Chi sono?",
      "description": "Indovina il calciatore dagli indizi: meno indizi, più punti",
      "questionCount": 5,
      "secondsPerClueStep": 12,
      "questions": [
        {
          "id": "pool-cl-1",
          "category": "Mondiali",
          "difficulty": "medium",
          "displayAnswer": "Kaka",
          "acceptedAnswers": [
            "Kaka",
            "Ricardo Izecson dos Santos Leite",
            "კაკა",
            "რიკარდო იზეკსონ დოს სანტოს ლეიტე"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Ho iniziato la mia carriera al São Paulo prima di trasferirmi in Europa nel 2003."
            },
            {
              "type": "text",
              "content": "Ho servito uno splendido assist dalla lunga distanza per Hernán Crespo nella finale di Champions League del 2005 a Istanbul."
            },
            {
              "type": "text",
              "content": "Nel 2007 ho vinto il premio FIFA World Player of the Year e il Pallone d’oro: sono stato l'ultimo a vincerlo prima dell'era Messi-Ronaldo."
            },
            {
              "type": "text",
              "content": "Ho vinto la Champions League 2007 con il Milan e poi mi sono trasferito al Real Madrid nel 2009."
            },
            {
              "type": "text",
              "content": "Sono un trequartista brasiliano, ho indossato la maglia numero 22 al Milan e la numero 8 al Real Madrid, e sono famoso per il mio dribbling elegante."
            }
          ]
        },
        {
          "id": "pool-cl-2",
          "category": "Mondiali",
          "difficulty": "medium",
          "displayAnswer": "Xavi",
          "acceptedAnswers": [
            "Xavi",
            "Xavi Hernández",
            "Xavi Hernandez",
            "ჩავი",
            "ჩავი ერნანდესი"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Ho esordito in prima squadra con il Barcellona sotto la guida di Louis van Gaal nel 1998."
            },
            {
              "type": "text",
              "content": "Ho servito 20 assist in una sola stagione di Liga, nel 2008-09, e sono stato nominato miglior giocatore di Euro 2008."
            },
            {
              "type": "text",
              "content": "Sono stato il metronomo del celebre stile «tiki-taka» del Barcellona e della Spagna."
            },
            {
              "type": "text",
              "content": "Ho vinto i Mondiali nel 2010 e due Europei consecutivi, nel 2008 e nel 2012."
            },
            {
              "type": "text",
              "content": "Sono un leggendario centrocampista spagnolo, ho indossato la maglia numero 6 al Barcellona e poi sono tornato ad allenare il club."
            }
          ]
        },
        {
          "id": "pool-cl-3",
          "category": "Mondiali",
          "difficulty": "medium",
          "displayAnswer": "Samuel Eto'o",
          "acceptedAnswers": [
            "Samuel Eto'o",
            "სამუელ ეტო'ო",
            "Eto'o",
            "Samuel",
            "ეტო'ო",
            "სამუელ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Il Real Madrid mi ha ingaggiato da giovane, ma ho trascorso gran parte del tempo in prestito prima di affermarmi al Mallorca."
            },
            {
              "type": "text",
              "content": "Sono l'unico calciatore nella storia ad aver vinto il triplete europeo per due anni di fila con due club diversi (Barcellona nel 2009 e Inter nel 2010)."
            },
            {
              "type": "text",
              "content": "Ho segnato in due diverse finali di UEFA Champions League (2006 e 2009) con il Barcellona."
            },
            {
              "type": "text",
              "content": "Ho vinto quattro premi di Calciatore africano dell'anno e la medaglia d'oro alle Olimpiadi del 2000."
            },
            {
              "type": "text",
              "content": "Sono un leggendario attaccante camerunese e ho guidato l'attacco di Barcellona, Inter e Chelsea."
            }
          ]
        },
        {
          "id": "pool-cl-4",
          "category": "Mondiali",
          "difficulty": "medium",
          "displayAnswer": "Franck Ribery",
          "acceptedAnswers": [
            "Franck Ribery",
            "ფრანკ რიბერი",
            "Ribery",
            "Franck",
            "რიბერი",
            "ფრანკ",
            "ფრანკ რიბერ",
            "რიბერ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Ho giocato nel Boulogne, nell'Alès, nel Brest, nel Metz e nel Galatasaray prima di firmare per il Marsiglia nel 2005."
            },
            {
              "type": "text",
              "content": "Sono stato nominato Calciatore francese dell'anno tre volte e mi sono classificato terzo nella votazione per il Pallone d’oro 2013."
            },
            {
              "type": "text",
              "content": "Ho trascorso 12 stagioni al Bayern Monaco, vincendo 9 titoli di Bundesliga e la Champions League nel 2013."
            },
            {
              "type": "text",
              "content": "Ho formato con Arjen Robben la leggendaria coppia di esterni «Robbery»."
            },
            {
              "type": "text",
              "content": "Sono un'ala francese, famoso per la cicatrice sul viso, la velocità esplosiva e la maglia numero 7 del Bayern Monaco."
            }
          ]
        },
        {
          "id": "pool-cl-5",
          "category": "Mondiali",
          "difficulty": "medium",
          "displayAnswer": "David Villa",
          "acceptedAnswers": [
            "David Villa",
            "დავიდ ვილია",
            "Villa",
            "David",
            "ვილია",
            "დავიდ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Ho iniziato la carriera nello Sporting Gijón e nel Real Zaragoza, prima di brillare nel Valencia dal 2005 al 2010."
            },
            {
              "type": "text",
              "content": "Ho vinto la Scarpa d'oro a Euro 2008 con 4 gol, mentre la Spagna conquistava il torneo."
            },
            {
              "type": "text",
              "content": "Ho segnato 5 gol ai Mondiali FIFA 2010, dando un contributo fondamentale alla vittoria della Spagna."
            },
            {
              "type": "text",
              "content": "Nel 2010 mi sono trasferito al Barcellona e ho segnato un gol a giro nella finale di Champions League 2011 contro il Manchester United."
            },
            {
              "type": "text",
              "content": "Sono il miglior marcatore di sempre della Spagna con 59 gol e mi chiamano «El Guaje» (Il ragazzino)."
            }
          ]
        }
      ]
    },
    "countdown": {
      "challengeType": "countdown",
      "title": "Conto alla rovescia",
      "description": "Dai più risposte corrette che puoi prima che scada il tempo",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-cd-1",
          "category": "Mondiali",
          "prompt": "Tutti i capitani che hanno sollevato il trofeo dei Mondiali FIFA",
          "answerGroups": [
            {
              "id": "641e6dd4-60f6-4a3c-9ba1-702591b9333c",
              "display": "Jose Nasazzi",
              "acceptedAnswers": [
                "Jose Nasazzi",
                "Nasazzi",
                "ხოსე ნასასი"
              ]
            },
            {
              "id": "787f3eb3-8e18-4b6f-8c37-00bab6dc2632",
              "display": "Gianpiero Combi",
              "acceptedAnswers": [
                "Gianpiero Combi",
                "Combi",
                "ჯანპიერო კომბი"
              ]
            },
            {
              "id": "97a8b60c-f2f9-43bc-97b0-565cf7a23296",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            },
            {
              "id": "0f48bae0-e9af-4a52-a577-f29df25ac5db",
              "display": "Obdulio Varela",
              "acceptedAnswers": [
                "Obdulio Varela",
                "Varela",
                "ობდულიო ვარელა"
              ]
            },
            {
              "id": "4390dd50-8720-4453-a757-09937d27a500",
              "display": "Fritz Walter",
              "acceptedAnswers": [
                "Fritz Walter",
                "Walter",
                "ფრიც ვალტერი"
              ]
            },
            {
              "id": "82294a5a-7626-4e60-9922-cb5ebce3a868",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "0ec7e730-261a-4156-bae5-92b24c2405f9",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "69809a40-8648-4d54-bacd-81ea14be10bf",
              "display": "Bobby Moore",
              "acceptedAnswers": [
                "Bobby Moore",
                "Moore",
                "ბობი მური"
              ]
            },
            {
              "id": "4bf64e04-982d-4203-af3e-df1541fd6ec4",
              "display": "Carlos Alberto",
              "acceptedAnswers": [
                "Carlos Alberto",
                "Carlos Alberto Torres",
                "კარლოს ალბერტო"
              ]
            },
            {
              "id": "0b236c65-6209-4976-b315-e2173d40be8a",
              "display": "Franz Beckenbauer",
              "acceptedAnswers": [
                "Franz Beckenbauer",
                "Beckenbauer",
                "Der Kaiser",
                "ფრანც ბეკენბაუერი"
              ]
            },
            {
              "id": "7d445ceb-4765-4ada-9cea-efb2b40b10b3",
              "display": "Daniel Passarella",
              "acceptedAnswers": [
                "Daniel Passarella",
                "Passarella",
                "დანიელ პასარელა"
              ]
            },
            {
              "id": "0328c7b6-ad3e-4a91-ac20-68f5a039b49f",
              "display": "Dino Zoff",
              "acceptedAnswers": [
                "Dino Zoff",
                "Zoff",
                "დინო ძოფი"
              ]
            },
            {
              "id": "d65a8d36-6dfd-4302-bd72-820689cb07e8",
              "display": "Diego Maradona",
              "acceptedAnswers": [
                "Diego Maradona",
                "Maradona",
                "El Diego",
                "დიეგო მარადონა"
              ]
            },
            {
              "id": "30dbdf79-f4f7-4b39-a1c5-5822497cd20b",
              "display": "Lothar Matthaus",
              "acceptedAnswers": [
                "Lothar Matthaus",
                "Matthaus",
                "ლოთარ მათეუსი"
              ]
            },
            {
              "id": "c2fe8b02-5551-4ef1-8b09-802f4d2bdc9b",
              "display": "Dunga",
              "acceptedAnswers": [
                "Dunga",
                "Carlos Caetano Bledorn Verri",
                "დუნგა"
              ]
            },
            {
              "id": "ccc447c4-a8b5-47f3-8dc3-a5ff70dd31dc",
              "display": "Didier Deschamps",
              "acceptedAnswers": [
                "Didier Deschamps",
                "Deschamps",
                "დიდიე დეშამი"
              ]
            },
            {
              "id": "2d4d3be7-cea9-481b-8a58-5296192ed5ce",
              "display": "Cafu",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "40a23e8e-b060-4d17-ad8b-1157c3699b9e",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-2",
          "category": "Mondiali",
          "prompt": "Tutti i calciatori che hanno vinto i Mondiali almeno 2 volte",
          "answerGroups": [
            {
              "id": "a6802d9d-b9af-42c6-aaa1-3e4f369c4dc8",
              "display": "Pele",
              "acceptedAnswers": [
                "Pele",
                "Edson Arantes do Nascimento",
                "პელე"
              ]
            },
            {
              "id": "8d65c7ca-8974-4379-bdf4-05345d9a2aa4",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "9a792ec4-4c8c-4220-99e2-420de24711a7",
              "display": "Cafu",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "c9666d25-5400-4364-baf8-a83c093590dc",
              "display": "Castilho",
              "acceptedAnswers": [
                "Castilho",
                "Carlos Jose Castilho",
                "კასტილიო"
              ]
            },
            {
              "id": "2b86138e-3128-4b09-b4a3-bb7a83ca608a",
              "display": "Didi",
              "acceptedAnswers": [
                "Didi",
                "Waldyr Pereira",
                "დიდი"
              ]
            },
            {
              "id": "c0e147e7-ed58-45ed-8489-acb3e1123320",
              "display": "Djalma Santos",
              "acceptedAnswers": [
                "Djalma Santos",
                "Santos",
                "ჯალმა სანტოსი"
              ]
            },
            {
              "id": "b6cf6fc4-39ac-46ab-a0be-5dc76b798f9d",
              "display": "Garrincha",
              "acceptedAnswers": [
                "Garrincha",
                "Manuel Francisco dos Santos",
                "გარინჩა"
              ]
            },
            {
              "id": "fd09e5c4-ff77-4d3e-ad27-621de3e336d9",
              "display": "Gilmar",
              "acceptedAnswers": [
                "Gilmar",
                "Gylmar dos Santos Neves",
                "ჟილმარი"
              ]
            },
            {
              "id": "eb674d1a-116a-4783-85b4-70b49b562c64",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "95e22f8d-49f7-4ca1-94c0-c8b389eff7e5",
              "display": "Nilton Santos",
              "acceptedAnswers": [
                "Nilton Santos",
                "Santos",
                "ნილტონ სანტოსი"
              ]
            },
            {
              "id": "f4250d72-0ff3-44c3-9c4e-54eada796605",
              "display": "Pepe",
              "acceptedAnswers": [
                "Pepe",
                "Jose Macia",
                "პეპე"
              ]
            },
            {
              "id": "ce92005b-b05e-4b0b-9c22-d517693e8d6d",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "bfa20c3b-49be-4232-9bea-92e532908593",
              "display": "Vava",
              "acceptedAnswers": [
                "Vava",
                "Edvaldo Izidio Neto",
                "ვავა"
              ]
            },
            {
              "id": "492209b5-ae77-4a9c-ab31-3f81454a5a63",
              "display": "Zagallo",
              "acceptedAnswers": [
                "Zagallo",
                "Mario Zagallo",
                "ზაგალო"
              ]
            },
            {
              "id": "e6891cd2-29d1-474f-88e6-082dd27aacbe",
              "display": "Zito",
              "acceptedAnswers": [
                "Zito",
                "Jose Ely de Miranda",
                "ზიტო"
              ]
            },
            {
              "id": "033eaaa9-cc2e-4209-9623-11564432b647",
              "display": "Giovanni Ferrari",
              "acceptedAnswers": [
                "Giovanni Ferrari",
                "Ferrari",
                "ჯოვანი ფერარი"
              ]
            },
            {
              "id": "66e2eddc-3a38-4db7-9667-7ca6eeb92b55",
              "display": "Guido Masetti",
              "acceptedAnswers": [
                "Guido Masetti",
                "Masetti",
                "გუიდო მასეტი"
              ]
            },
            {
              "id": "5ba9e187-1664-4637-8ed0-8a9712718342",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-3",
          "category": "Mondiali",
          "prompt": "Tutte le nazionali che hanno raggiunto le semifinali dei Mondiali dal 2002",
          "answerGroups": [
            {
              "id": "03e9926b-1b45-4de5-a506-728ed530cdbe",
              "display": "Brasile",
              "acceptedAnswers": [
                "Brazil",
                "ბრაზილია",
                "Brasile"
              ]
            },
            {
              "id": "a025db72-e262-4ff0-adf9-412001d97e72",
              "display": "Germania",
              "acceptedAnswers": [
                "Germany",
                "გერმანია",
                "Germania"
              ]
            },
            {
              "id": "9bd41960-66bc-4d88-8e4c-9bbb67e57cc1",
              "display": "Turchia",
              "acceptedAnswers": [
                "Turkey",
                "თურქეთი",
                "Turchia"
              ]
            },
            {
              "id": "5168d3d6-042e-491d-94ed-cb955ea17ad6",
              "display": "Corea del Sud",
              "acceptedAnswers": [
                "South Korea",
                "Korea Republic",
                "სამხრეთ კორეა",
                "Corea del Sud"
              ]
            },
            {
              "id": "a6bdbdaf-a2b1-41ea-8ac4-b5a1734407f5",
              "display": "Italia",
              "acceptedAnswers": [
                "Italy",
                "იტალია",
                "Italia"
              ]
            },
            {
              "id": "d31e6eed-ec51-4b72-9566-e16a5bb6ca39",
              "display": "Francia",
              "acceptedAnswers": [
                "France",
                "საფრანგეთი",
                "Francia"
              ]
            },
            {
              "id": "f0856e5a-317a-4e23-84be-7cb31a3cafe4",
              "display": "Portogallo",
              "acceptedAnswers": [
                "Portugal",
                "პორტუგალია",
                "Portogallo"
              ]
            },
            {
              "id": "e9f42a16-feec-47e5-833e-e981d50c1d7d",
              "display": "Spagna",
              "acceptedAnswers": [
                "Spain",
                "ესპანეთი",
                "Spagna"
              ]
            },
            {
              "id": "3c1a2990-1847-459c-a4f6-52b082ebc6b9",
              "display": "Paesi Bassi",
              "acceptedAnswers": [
                "Netherlands",
                "ნიდერლანდები",
                "Paesi Bassi"
              ]
            },
            {
              "id": "371c42c6-18cc-4c3c-b730-401152f4b022",
              "display": "Uruguay",
              "acceptedAnswers": [
                "Uruguay",
                "ურუგვაი"
              ]
            },
            {
              "id": "70619804-d46a-4120-acab-00e97b8095d1",
              "display": "Argentina",
              "acceptedAnswers": [
                "Argentina",
                "არგენტინა"
              ]
            },
            {
              "id": "e437d383-6847-4b69-bd7a-36d8303731b5",
              "display": "Croazia",
              "acceptedAnswers": [
                "Croatia",
                "ხორვატია",
                "Croazia"
              ]
            },
            {
              "id": "04d95f17-ea43-4c74-b5cf-68c58e3cb7bb",
              "display": "Belgio",
              "acceptedAnswers": [
                "Belgium",
                "ბელგია",
                "Belgio"
              ]
            },
            {
              "id": "a11d2b5b-4e85-4db4-bea9-e83be19d2df9",
              "display": "Inghilterra",
              "acceptedAnswers": [
                "England",
                "ინგლისი",
                "Inghilterra"
              ]
            },
            {
              "id": "02af830a-473d-4021-bd28-4a937a00ff50",
              "display": "Marocco",
              "acceptedAnswers": [
                "Morocco",
                "მაროკო",
                "Marocco"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-4",
          "category": "Mondiali",
          "prompt": "Tutti i calciatori che hanno segnato almeno 3 gol in una singola partita dei Mondiali dal 1990",
          "answerGroups": [
            {
              "id": "71cd73b1-bd60-4f7a-a210-c97ad53bbc17",
              "display": "Michel",
              "acceptedAnswers": [
                "Michel",
                "Jose Miguel Gonzalez Martin del Campo",
                "მიჩელი"
              ]
            },
            {
              "id": "f3a874ed-d2db-444a-8633-748a82dd2d3a",
              "display": "Tomas Skuhravy",
              "acceptedAnswers": [
                "Tomas Skuhravy",
                "Skuhravy",
                "ტომაშ სკუჰრავი"
              ]
            },
            {
              "id": "1c04b4e7-c43a-4685-a976-2c383c7d587e",
              "display": "Oleg Salenko",
              "acceptedAnswers": [
                "Oleg Salenko",
                "Salenko",
                "ოლეგ სალენკო"
              ]
            },
            {
              "id": "28769775-2ad7-4330-ae7e-d667718f8b28",
              "display": "Gabriel Batistuta",
              "acceptedAnswers": [
                "Gabriel Batistuta",
                "Batistuta",
                "Batigol",
                "გაბრიელ ბატისტუტა"
              ]
            },
            {
              "id": "fc76787c-f37a-4508-b640-0dbb29fb5237",
              "display": "Pauleta",
              "acceptedAnswers": [
                "Pauleta",
                "Pedro Pauleta",
                "პაულეტა"
              ]
            },
            {
              "id": "9146a037-4053-460d-9db3-b8b2c5d08823",
              "display": "Miroslav Klose",
              "acceptedAnswers": [
                "Miroslav Klose",
                "Klose",
                "მიროსლავ კლოზე"
              ]
            },
            {
              "id": "771ab91c-1ee7-4069-8933-eac7fce62d5c",
              "display": "Gonzalo Higuain",
              "acceptedAnswers": [
                "Gonzalo Higuain",
                "Higuain",
                "Pipita",
                "გონსალო იგუაინი"
              ]
            },
            {
              "id": "cd719e68-aa1c-4c21-901b-33cc41b4d734",
              "display": "Thomas Muller",
              "acceptedAnswers": [
                "Thomas Muller",
                "Muller",
                "თომას მიულერი"
              ]
            },
            {
              "id": "65891bc2-2c6f-4841-a2f1-5a3c36da0d4f",
              "display": "Xherdan Shaqiri",
              "acceptedAnswers": [
                "Xherdan Shaqiri",
                "Shaqiri",
                "ჯერდან შაქირი"
              ]
            },
            {
              "id": "db19fae4-8921-4825-9ee0-c877a6d0cba6",
              "display": "Cristiano Ronaldo",
              "acceptedAnswers": [
                "Cristiano Ronaldo",
                "Ronaldo",
                "CR7",
                "კრიშტიანუ რონალდუ"
              ]
            },
            {
              "id": "f30c1d95-1516-4c0a-87d9-345d8bc85d8c",
              "display": "Harry Kane",
              "acceptedAnswers": [
                "Harry Kane",
                "Kane",
                "ჰარი კეინი"
              ]
            },
            {
              "id": "ec58c3bf-e780-4865-be09-c48e4a2cf2a0",
              "display": "Kylian Mbappe",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "1c34274d-8cb1-4738-8db2-ba581bb4d22b",
              "display": "Goncalo Ramos",
              "acceptedAnswers": [
                "Goncalo Ramos",
                "Ramos",
                "გონსალუ რამოსი"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-5",
          "category": "Mondiali",
          "prompt": "Tutti i calciatori che hanno segnato in una finale dei Mondiali dal 1998",
          "answerGroups": [
            {
              "id": "4a90e271-6272-4452-8643-5599833a0540",
              "display": "Zinedine Zidane",
              "acceptedAnswers": [
                "Zinedine Zidane",
                "Zidane",
                "Zizou",
                "ზინედინ ზიდანი"
              ]
            },
            {
              "id": "1fd7a05a-9f15-4c1d-8428-a7b41c8e0403",
              "display": "Emmanuel Petit",
              "acceptedAnswers": [
                "Emmanuel Petit",
                "Petit",
                "ემანუელ პეტი"
              ]
            },
            {
              "id": "101b0e9e-1fc7-4d74-9b85-e9a6b1242a3b",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "a9dea5f5-eb89-467b-b795-7cd63bec623a",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "fbcafd6c-5d83-42c7-9b5c-3600ecaa0d2a",
              "display": "Andres Iniesta",
              "acceptedAnswers": [
                "Andres Iniesta",
                "Iniesta",
                "ანდრეს ინიესტა"
              ]
            },
            {
              "id": "05889171-f733-488d-a682-5b2dc882bb58",
              "display": "Mario Gotze",
              "acceptedAnswers": [
                "Mario Gotze",
                "Gotze",
                "მარიო გიოტცე"
              ]
            },
            {
              "id": "cf222d7a-b66b-4573-a3ca-97001d8151c6",
              "display": "Mario Mandzukic",
              "acceptedAnswers": [
                "Mario Mandzukic",
                "Mandzukic",
                "მარიო მანჯუკიჩი"
              ]
            },
            {
              "id": "fab16a9e-bbe4-4036-b1a1-9fba802eaf66",
              "display": "Ivan Perisic",
              "acceptedAnswers": [
                "Ivan Perisic",
                "Perisic",
                "ივან პერიშიჩი"
              ]
            },
            {
              "id": "907a34c0-9175-42c9-a5b7-7295a06dc23a",
              "display": "Antoine Griezmann",
              "acceptedAnswers": [
                "Antoine Griezmann",
                "Griezmann",
                "ანტუან გრიზმანი"
              ]
            },
            {
              "id": "5030357d-e1d9-45d1-a8f5-30290874fc2a",
              "display": "Paul Pogba",
              "acceptedAnswers": [
                "Paul Pogba",
                "Pogba",
                "პოლ პოგბა"
              ]
            },
            {
              "id": "34d9a023-1d08-4228-a511-27779f045fba",
              "display": "Kylian Mbappe",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "90b4aaa7-b31b-4015-88e7-61c0da99f1a6",
              "display": "Lionel Messi",
              "acceptedAnswers": [
                "Lionel Messi",
                "Messi",
                "Leo Messi",
                "ლიონელ მესი"
              ]
            },
            {
              "id": "444c701e-244e-4cdf-8de6-87c919d76cc4",
              "display": "Angel Di Maria",
              "acceptedAnswers": [
                "Angel Di Maria",
                "Di Maria",
                "ანხელ დი მარია"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-6",
          "category": "Mondiali",
          "prompt": "Tutti i calciatori scesi in campo nella finale dei Mondiali 2006",
          "answerGroups": [
            {
              "id": "761f7add-4219-4682-b99a-3570d8fb51c6",
              "display": "Gianluigi Buffon",
              "acceptedAnswers": [
                "Gianluigi Buffon",
                "Buffon",
                "Gigi Buffon",
                "ჯანლუიჯი ბუფონი"
              ]
            },
            {
              "id": "aa05d9e9-abb4-4e90-a310-298f297ec57c",
              "display": "Gianluca Zambrotta",
              "acceptedAnswers": [
                "Gianluca Zambrotta",
                "Zambrotta",
                "ჯანლუკა ძამბროტა"
              ]
            },
            {
              "id": "04f12dd5-c4bc-4a83-b5e8-aa675a666545",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            },
            {
              "id": "4223940f-ca69-419e-bff4-8488f509b03e",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "63269df2-6d7e-4e67-8ee7-fed83fc1153d",
              "display": "Fabio Grosso",
              "acceptedAnswers": [
                "Fabio Grosso",
                "Grosso",
                "ფაბიო გროსო"
              ]
            },
            {
              "id": "0e785189-efec-44ed-b9fc-a5e5cf18f725",
              "display": "Mauro Camoranesi",
              "acceptedAnswers": [
                "Mauro Camoranesi",
                "Camoranesi",
                "მაურო კამორანეზი"
              ]
            },
            {
              "id": "88c61f53-3f51-406d-8a00-1d9197022777",
              "display": "Gennaro Gattuso",
              "acceptedAnswers": [
                "Gennaro Gattuso",
                "Gattuso",
                "Rino Gattuso",
                "ჯენარო გატუზო"
              ]
            },
            {
              "id": "f868f04f-e985-4f22-8a54-ac3d345ed2e8",
              "display": "Andrea Pirlo",
              "acceptedAnswers": [
                "Andrea Pirlo",
                "Pirlo",
                "ანდრეა პირლო"
              ]
            },
            {
              "id": "a2ec8927-287d-4a97-80bd-e7a7e8f8c6f9",
              "display": "Simone Perrotta",
              "acceptedAnswers": [
                "Simone Perrotta",
                "Perrotta",
                "სიმონე პეროტა"
              ]
            },
            {
              "id": "d6218bca-f2a6-4999-a38c-ae1f060248d1",
              "display": "Francesco Totti",
              "acceptedAnswers": [
                "Francesco Totti",
                "Totti",
                "ფრანჩესკო ტოტი"
              ]
            },
            {
              "id": "8f80ea91-79d6-4278-be46-3c8e9b475419",
              "display": "Luca Toni",
              "acceptedAnswers": [
                "Luca Toni",
                "Toni",
                "ლუკა ტონი"
              ]
            },
            {
              "id": "84f67da4-aacc-497e-aff2-1be764a3e97b",
              "display": "Daniele De Rossi",
              "acceptedAnswers": [
                "Daniele De Rossi",
                "De Rossi",
                "დანიელე დე როსი"
              ]
            },
            {
              "id": "8a9e86f1-3914-4de2-a27a-c73465fc28ba",
              "display": "Vincenzo Iaquinta",
              "acceptedAnswers": [
                "Vincenzo Iaquinta",
                "Iaquinta",
                "ვინჩენცო იაკვინტა"
              ]
            },
            {
              "id": "7934f4d9-1578-4d85-aa61-0f17611038c2",
              "display": "Alessandro Del Piero",
              "acceptedAnswers": [
                "Alessandro Del Piero",
                "Del Piero",
                "ალესანდრო დელ პიერო"
              ]
            },
            {
              "id": "fc938b4d-eb41-446e-82fc-032efa8f707f",
              "display": "Fabien Barthez",
              "acceptedAnswers": [
                "Fabien Barthez",
                "Barthez",
                "ფაბიენ ბარტეზი"
              ]
            },
            {
              "id": "0fa2d341-21cd-4fea-95f7-50d3742bdb0e",
              "display": "Willy Sagnol",
              "acceptedAnswers": [
                "Willy Sagnol",
                "Sagnol",
                "ვილი სანიოლი"
              ]
            },
            {
              "id": "b52d06b4-269e-4a1b-8ef8-f699d7bcaa55",
              "display": "Lilian Thuram",
              "acceptedAnswers": [
                "Lilian Thuram",
                "Thuram",
                "ლილიან ტიურამი"
              ]
            },
            {
              "id": "daabef11-4158-404a-919c-1e26e7c841d3",
              "display": "William Gallas",
              "acceptedAnswers": [
                "William Gallas",
                "Gallas",
                "უილიამ გალასი"
              ]
            }
          ]
        }
      ]
    },
    "imposter": {
      "challengeType": "imposter",
      "title": "L’impostore",
      "description": "Seleziona tutte le risposte corrette — evita gli impostori",
      "questionCount": 10,
      "secondsPerQuestion": 30,
      "questions": [
        {
          "id": "pool-im-1",
          "category": "L’impostore",
          "difficulty": "hard",
          "prompt": "Quali di questi calciatori hanno detenuto ufficialmente il record mondiale per il trasferimento più costoso della storia?",
          "options": [
            {
              "id": "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
              "text": "Neymar"
            },
            {
              "id": "8345d674-8713-4e71-9e71-33ad6fc41ca7",
              "text": "Paul Pogba"
            },
            {
              "id": "2082e185-aab4-4331-a5d4-07d00b36971d",
              "text": "Gareth Bale"
            },
            {
              "id": "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "8ef2ce16-488b-4ca1-ba94-db25b816de94",
              "text": "Zinedine Zidane"
            },
            {
              "id": "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0",
              "text": "Luis Figo"
            },
            {
              "id": "855e1a76-3e79-4234-bffb-0ea77304e4b4",
              "text": "Kylian Mbappe"
            },
            {
              "id": "0ff5663a-f4c1-419c-b122-e1f89c0a1d41",
              "text": "Lionel Messi"
            },
            {
              "id": "8c7b9499-8d9f-483a-9d7a-6d2927abddcd",
              "text": "Erling Haaland"
            },
            {
              "id": "f601f5af-ad31-4b7e-8a5f-a1cfaa647920",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
            "8345d674-8713-4e71-9e71-33ad6fc41ca7",
            "2082e185-aab4-4331-a5d4-07d00b36971d",
            "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
            "8ef2ce16-488b-4ca1-ba94-db25b816de94",
            "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0"
          ]
        },
        {
          "id": "pool-im-2",
          "category": "L’impostore",
          "difficulty": "hard",
          "prompt": "Quali di questi calciatori hanno vinto il Premio Puskás FIFA per il gol più spettacolare dell’anno?",
          "options": [
            {
              "id": "1e941467-d22d-4788-883b-9005a09b9a31",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
              "text": "Neymar"
            },
            {
              "id": "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
              "text": "Zlatan Ibrahimovic"
            },
            {
              "id": "9231e525-b0ee-410d-88f1-ac4b589b85b3",
              "text": "James Rodriguez"
            },
            {
              "id": "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
              "text": "Olivier Giroud"
            },
            {
              "id": "8b5e358c-ad2e-47c8-9b3e-dc79d2268330",
              "text": "Mohamed Salah"
            },
            {
              "id": "971c0f5d-f7ef-47c9-b49e-fdf3e216ff0a",
              "text": "Lionel Messi"
            },
            {
              "id": "209cc029-54cf-42b0-a3c7-5b97ac0f2a76",
              "text": "Wayne Rooney"
            },
            {
              "id": "c256f0bd-d46e-466e-acb9-82aee2b4f932",
              "text": "Gareth Bale"
            },
            {
              "id": "f9192ce0-99cb-48d9-95de-9c5c8abaefdc",
              "text": "Luis Suarez"
            }
          ],
          "correctOptionIds": [
            "1e941467-d22d-4788-883b-9005a09b9a31",
            "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
            "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
            "9231e525-b0ee-410d-88f1-ac4b589b85b3",
            "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
            "8b5e358c-ad2e-47c8-9b3e-dc79d2268330"
          ]
        },
        {
          "id": "pool-im-3",
          "category": "L’impostore",
          "difficulty": "medium",
          "prompt": "Quali di questi calciatori hanno collezionato presenze ufficiali in prima squadra sia con il Chelsea sia con l’Arsenal?",
          "options": [
            {
              "id": "6b08478e-c982-43b6-8376-c7c221b97bdc",
              "text": "Ashley Cole"
            },
            {
              "id": "6f109426-07e3-48c9-99af-b5d14695e83a",
              "text": "Petr Cech"
            },
            {
              "id": "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
              "text": "Olivier Giroud"
            },
            {
              "id": "221f11ba-53da-4bc3-9417-79b799351963",
              "text": "Cesc Fabregas"
            },
            {
              "id": "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
              "text": "Pierre-Emerick Aubameyang"
            },
            {
              "id": "4bca8460-be51-4e6b-92c8-5d33cffcee0d",
              "text": "Kai Havertz"
            },
            {
              "id": "5460a318-e4b8-4491-914d-9e504b4f18eb",
              "text": "Eden Hazard"
            },
            {
              "id": "dc055843-a012-4f1a-9464-5c83da11c5b2",
              "text": "Frank Lampard"
            },
            {
              "id": "22998b99-33b7-405e-911b-b68eee1ac8c0",
              "text": "Mesut Ozil"
            },
            {
              "id": "30b280ed-1957-4d4d-a4f5-38fea489a124",
              "text": "Alexis Sanchez"
            }
          ],
          "correctOptionIds": [
            "6b08478e-c982-43b6-8376-c7c221b97bdc",
            "6f109426-07e3-48c9-99af-b5d14695e83a",
            "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
            "221f11ba-53da-4bc3-9417-79b799351963",
            "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
            "4bca8460-be51-4e6b-92c8-5d33cffcee0d"
          ]
        },
        {
          "id": "pool-im-4",
          "category": "L’impostore",
          "difficulty": "medium",
          "prompt": "Quali di questi calciatori hanno segnato almeno 50 gol ufficiali con la propria nazionale maggiore?",
          "options": [
            {
              "id": "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
              "text": "Lionel Messi"
            },
            {
              "id": "ce07e566-501e-49e9-a084-6bca158b0ccd",
              "text": "Robert Lewandowski"
            },
            {
              "id": "f3062504-1861-4a55-9e62-07cfdd1d2db3",
              "text": "Romelu Lukaku"
            },
            {
              "id": "88222b36-997c-4665-8aa1-2cfd4b7969ff",
              "text": "Harry Kane"
            },
            {
              "id": "202215ba-d933-41db-8f1d-9f3b8646bcc6",
              "text": "Neymar"
            },
            {
              "id": "5b65f1c5-a06a-40bf-a903-e017e4476f33",
              "text": "Karim Benzema"
            },
            {
              "id": "23efa1b9-3f20-4b54-8e4a-222ae6d6f90f",
              "text": "Sergio Aguero"
            },
            {
              "id": "0b25bd03-0772-4bff-bffe-27e2e4918b30",
              "text": "Eden Hazard"
            },
            {
              "id": "bb5a3905-c255-4b67-ba47-6da2454fc87c",
              "text": "Diego Maradona"
            }
          ],
          "correctOptionIds": [
            "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
            "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
            "ce07e566-501e-49e9-a084-6bca158b0ccd",
            "f3062504-1861-4a55-9e62-07cfdd1d2db3",
            "88222b36-997c-4665-8aa1-2cfd4b7969ff",
            "202215ba-d933-41db-8f1d-9f3b8646bcc6"
          ]
        },
        {
          "id": "pool-im-5",
          "category": "L’impostore",
          "difficulty": "hard",
          "prompt": "Quali di questi calciatori hanno vinto il Pallone d’oro mentre giocavano nel Real Madrid?",
          "options": [
            {
              "id": "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
              "text": "Luka Modric"
            },
            {
              "id": "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
              "text": "Karim Benzema"
            },
            {
              "id": "3373a54d-5c3b-43e3-a198-d231f6f5103a",
              "text": "Luis Figo"
            },
            {
              "id": "ba6c9db0-b437-45e5-9d7b-e49062124e06",
              "text": "Ronaldo Nazario"
            },
            {
              "id": "80d51981-d426-4ccf-904e-e6c6a0cff56a",
              "text": "Fabio Cannavaro"
            },
            {
              "id": "7c35cd7c-3794-420a-b138-d5960509f0b0",
              "text": "Zinedine Zidane"
            },
            {
              "id": "36a0e56d-44c7-491c-9487-eb67d28a9b26",
              "text": "Kaka"
            },
            {
              "id": "81b9afd7-8b48-4585-a04a-66ab87ec1540",
              "text": "Raul"
            },
            {
              "id": "f3b6e339-ad21-40ec-aad9-c14f21f97ce8",
              "text": "Gareth Bale"
            }
          ],
          "correctOptionIds": [
            "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
            "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
            "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
            "3373a54d-5c3b-43e3-a198-d231f6f5103a",
            "ba6c9db0-b437-45e5-9d7b-e49062124e06",
            "80d51981-d426-4ccf-904e-e6c6a0cff56a"
          ]
        },
        {
          "id": "pool-im-6",
          "category": "L’impostore",
          "difficulty": "hard",
          "prompt": "Quali di questi calciatori hanno segnato un gol per il Liverpool in una finale di UEFA Champions League?",
          "options": [
            {
              "id": "86e4998d-4799-4cf1-a04d-0c124335b490",
              "text": "Steven Gerrard"
            },
            {
              "id": "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
              "text": "Xabi Alonso"
            },
            {
              "id": "fc83e7da-54d8-42e4-93bc-5dcf78870902",
              "text": "Vladimir Smicer"
            },
            {
              "id": "23776345-2186-469a-bdd0-f12af53ca238",
              "text": "Mohamed Salah"
            },
            {
              "id": "65f09cd2-5a27-49fc-b32a-b44e96126236",
              "text": "Divock Origi"
            },
            {
              "id": "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47",
              "text": "Sadio Mane"
            },
            {
              "id": "c569d08d-5fb2-478d-b6d1-4b8d48b78a17",
              "text": "Roberto Firmino"
            },
            {
              "id": "5879509b-72ac-42b8-bb12-6832d49d0ec3",
              "text": "Fernando Torres"
            },
            {
              "id": "1b42316a-9565-4ac4-a9e0-e66ee915715a",
              "text": "Luis Suarez"
            },
            {
              "id": "e11e081e-4cbf-41a3-8ed6-782653ffc317",
              "text": "Michael Owen"
            }
          ],
          "correctOptionIds": [
            "86e4998d-4799-4cf1-a04d-0c124335b490",
            "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
            "fc83e7da-54d8-42e4-93bc-5dcf78870902",
            "23776345-2186-469a-bdd0-f12af53ca238",
            "65f09cd2-5a27-49fc-b32a-b44e96126236",
            "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47"
          ]
        },
        {
          "id": "pool-im-7",
          "category": "L’impostore",
          "difficulty": "medium",
          "prompt": "Quali di questi club hanno vinto la Premier League inglese (dalla sua ridenominazione nella stagione 1992/93)?",
          "options": [
            {
              "id": "db293312-8add-438e-94d4-79052af8761f",
              "text": "Blackburn Rovers"
            },
            {
              "id": "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
              "text": "Leicester City"
            },
            {
              "id": "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
              "text": "Chelsea"
            },
            {
              "id": "11e8c495-80b3-4319-be48-ce20ab4b80d6",
              "text": "Manchester City"
            },
            {
              "id": "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
              "text": "Arsenal"
            },
            {
              "id": "89310ddd-157b-4d0d-8a1b-ff892c086273",
              "text": "Liverpool"
            },
            {
              "id": "893d9e78-6ea4-49a2-b453-6214fa5cd9ed",
              "text": "Newcastle United"
            },
            {
              "id": "875f7e24-76e7-43a9-a417-8a6e93b2ed7b",
              "text": "Tottenham Hotspur"
            },
            {
              "id": "17d3f902-c6c8-4a12-a2ce-beb729941ac0",
              "text": "Aston Villa"
            },
            {
              "id": "b79019a1-6b6a-47c5-b681-f511d530153f",
              "text": "Everton"
            }
          ],
          "correctOptionIds": [
            "db293312-8add-438e-94d4-79052af8761f",
            "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
            "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
            "11e8c495-80b3-4319-be48-ce20ab4b80d6",
            "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
            "89310ddd-157b-4d0d-8a1b-ff892c086273"
          ]
        },
        {
          "id": "pool-im-8",
          "category": "L’impostore",
          "difficulty": "hard",
          "prompt": "Quali di questi calciatori hanno vinto il premio Golden Boy europeo?",
          "options": [
            {
              "id": "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
              "text": "Wayne Rooney"
            },
            {
              "id": "d5065fb1-e01e-4fb7-a303-05081ecc936d",
              "text": "Lionel Messi"
            },
            {
              "id": "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
              "text": "Kylian Mbappe"
            },
            {
              "id": "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
              "text": "Erling Haaland"
            },
            {
              "id": "71e512eb-dcb6-41f9-8a99-e781a0864271",
              "text": "Pedri"
            },
            {
              "id": "3b2ca30a-c068-4fca-8811-423f7a7d0c63",
              "text": "Jude Bellingham"
            },
            {
              "id": "df25562a-cfad-496d-9513-743d0437a904",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "973489f8-7600-4ce8-b689-fe8733c29840",
              "text": "Neymar"
            },
            {
              "id": "ebb960ef-f3da-456a-96cc-f3f03c1e85f2",
              "text": "Harry Kane"
            },
            {
              "id": "577bdb16-e146-43b8-8838-87e3ad803754",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
            "d5065fb1-e01e-4fb7-a303-05081ecc936d",
            "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
            "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
            "71e512eb-dcb6-41f9-8a99-e781a0864271",
            "3b2ca30a-c068-4fca-8811-423f7a7d0c63"
          ]
        },
        {
          "id": "pool-im-9",
          "category": "L’impostore",
          "difficulty": "easy",
          "prompt": "Quali di questi calciatori hanno collezionato almeno una presenza ufficiale con l’Arsenal FC?",
          "options": [
            {
              "id": "159c9f94-2e3b-42fb-b1c2-1c159896842d",
              "text": "Cesc Fabregas"
            },
            {
              "id": "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
              "text": "Robin van Persie"
            },
            {
              "id": "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
              "text": "Ashley Cole"
            },
            {
              "id": "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
              "text": "Samir Nasri"
            },
            {
              "id": "d204d645-b169-45b6-b923-188033a60b07",
              "text": "Olivier Giroud"
            },
            {
              "id": "6793ba14-c1ef-4432-a891-cecf3d210832",
              "text": "Alexis Sanchez"
            },
            {
              "id": "e0b71616-2ff1-4cc3-af4a-20256fd12a11",
              "text": "Gareth Bale"
            },
            {
              "id": "a1ff7a09-866f-4c04-b7ee-454ef1c38c07",
              "text": "Luka Modric"
            },
            {
              "id": "cca56fc4-9811-43b4-bfdd-a264323f38b6",
              "text": "Eden Hazard"
            },
            {
              "id": "f3075652-7e6c-48a2-b909-603c9f2bc905",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "159c9f94-2e3b-42fb-b1c2-1c159896842d",
            "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
            "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
            "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
            "d204d645-b169-45b6-b923-188033a60b07",
            "6793ba14-c1ef-4432-a891-cecf3d210832"
          ]
        },
        {
          "id": "pool-im-10",
          "category": "L’impostore",
          "difficulty": "medium",
          "prompt": "Quali di queste nazionali hanno vinto il Campionato europeo UEFA?",
          "options": [
            {
              "id": "dd7649d9-19c7-4209-b043-1fca69c5c604",
              "text": "Italia"
            },
            {
              "id": "0a7860ce-6642-49e8-9e32-7d8784beae52",
              "text": "Portogallo"
            },
            {
              "id": "023626b1-d025-421d-871d-e1af8387bc79",
              "text": "Paesi Bassi"
            },
            {
              "id": "c81935a6-26fd-4175-84ee-a6271dd8063f",
              "text": "Grecia"
            },
            {
              "id": "087b074e-ec0d-4140-9cb3-f67ef72fe091",
              "text": "Danimarca"
            },
            {
              "id": "85249799-7726-4e18-9754-052dec852365",
              "text": "Spagna"
            },
            {
              "id": "74c71a4d-3b05-4690-93a3-a61ecc9ae098",
              "text": "Inghilterra"
            },
            {
              "id": "bee6aa86-fa7d-4e22-beae-4bde2962a19a",
              "text": "Belgio"
            },
            {
              "id": "2d36cf35-d987-42aa-a672-4e7a99f8fce5",
              "text": "Croazia"
            },
            {
              "id": "2225dfa8-2a85-4cd7-b249-0d9a923804db",
              "text": "Svezia"
            }
          ],
          "correctOptionIds": [
            "dd7649d9-19c7-4209-b043-1fca69c5c604",
            "0a7860ce-6642-49e8-9e32-7d8784beae52",
            "023626b1-d025-421d-871d-e1af8387bc79",
            "c81935a6-26fd-4175-84ee-a6271dd8063f",
            "087b074e-ec0d-4140-9cb3-f67ef72fe091",
            "85249799-7726-4e18-9754-052dec852365"
          ]
        }
      ]
    },
    "careerPath": {
      "challengeType": "careerPath",
      "title": "Carriera del calciatore",
      "description": "Indovina il calciatore dalle squadre in cui ha giocato",
      "questionCount": 10,
      "secondsPerQuestion": 25,
      "questions": [
        {
          "id": "pool-cp-1",
          "category": "Mondiali",
          "difficulty": "easy",
          "prompt": "Di quale calciatore è questa carriera?",
          "clubs": [
            "Southampton",
            "Tottenham Hotspur",
            "Real Madrid",
            "Los Angeles FC"
          ],
          "displayAnswer": "Gareth Bale",
          "acceptedAnswers": [
            "Gareth Bale",
            "Bale",
            "გარეთ ბეილი",
            "Gareth",
            "ბეილი",
            "გარეთ",
            "გარეთ ბეილ",
            "ბეილ"
          ]
        },
        {
          "id": "pool-cp-2",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "Di quale calciatore è questa carriera?",
          "clubs": [
            "Schalke 04",
            "Werder Bremen",
            "Real Madrid",
            "Arsenal",
            "Fenerbahçe",
            "Başakşehir"
          ],
          "displayAnswer": "Mesut Özil",
          "acceptedAnswers": [
            "Mesut Özil",
            "Ozil",
            "Oezil",
            "მესუთ ოზილი",
            "Mesut",
            "ოზილი",
            "მესუთ",
            "მესუთ ოზილ",
            "ოზილ",
            "Mesut Oezil"
          ]
        },
        {
          "id": "pool-cp-3",
          "category": "Mondiali",
          "difficulty": "easy",
          "prompt": "Di quale calciatore è questa carriera?",
          "clubs": [
            "Znicz Pruszków",
            "Lech Poznań",
            "Borussia Dortmund",
            "Bayern Monaco",
            "Barcellona"
          ],
          "displayAnswer": "Robert Lewandowski",
          "acceptedAnswers": [
            "Robert Lewandowski",
            "Lewandowski",
            "Lewy",
            "რობერტ ლევანდოვსკი",
            "Robert",
            "ლევანდოვსკი",
            "რობერტ",
            "რობერტ ლევანდოვსკ",
            "ლევანდოვსკ"
          ]
        },
        {
          "id": "pool-cp-4",
          "category": "Mondiali",
          "difficulty": "easy",
          "prompt": "Di quale calciatore è questa carriera?",
          "clubs": [
            "Barcellona",
            "Paris Saint-Germain",
            "Inter Miami"
          ],
          "displayAnswer": "Lionel Messi",
          "acceptedAnswers": [
            "Lionel Messi",
            "Messi",
            "LM10",
            "ლიონელ მესი",
            "Lionel",
            "მესი",
            "ლიონელ",
            "ლიონელ მეს",
            "მეს"
          ]
        },
        {
          "id": "pool-cp-5",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "Di quale calciatore è questa carriera?",
          "clubs": [
            "Genk",
            "Chelsea",
            "Werder Bremen",
            "VfL Wolfsburg",
            "Manchester City",
            "Napoli"
          ],
          "displayAnswer": "Kevin De Bruyne",
          "acceptedAnswers": [
            "Kevin De Bruyne",
            "De Bruyne",
            "KDB",
            "კევინ დე ბრუინი",
            "Bruyne",
            "Kevin",
            "დე ბრუინი",
            "ბრუინი",
            "კევინ",
            "კევინ დე ბრუინ",
            "დე ბრუინ",
            "ბრუინ"
          ]
        },
        {
          "id": "pool-cp-6",
          "category": "Mondiali",
          "difficulty": "easy",
          "prompt": "Di quale calciatore è questa carriera?",
          "clubs": [
            "Birmingham City",
            "Borussia Dortmund",
            "Real Madrid"
          ],
          "displayAnswer": "Jude Bellingham",
          "acceptedAnswers": [
            "Jude Bellingham",
            "Bellingham",
            "ჯუდ ბელინგემი",
            "Jude",
            "ბელინგემი",
            "ჯუდ",
            "ჯუდ ბელინგემ",
            "ბელინგემ"
          ]
        },
        {
          "id": "pool-cp-7",
          "category": "Mondiali",
          "difficulty": "easy",
          "prompt": "Di quale calciatore è questa carriera?",
          "clubs": [
            "Bryne",
            "Molde",
            "Red Bull Salzburg",
            "Borussia Dortmund",
            "Manchester City"
          ],
          "displayAnswer": "Erling Haaland",
          "acceptedAnswers": [
            "Erling Haaland",
            "Haaland",
            "ერლინგ ჰოლანდი",
            "Erling",
            "ჰოლანდი",
            "ერლინგ",
            "ერლინგ ჰოლანდ",
            "ჰოლანდ"
          ]
        },
        {
          "id": "pool-cp-8",
          "category": "Mondiali",
          "difficulty": "easy",
          "prompt": "Di quale calciatore è questa carriera?",
          "clubs": [
            "Tottenham Hotspur",
            "Leyton Orient",
            "Millwall",
            "Leicester City",
            "Norwich City",
            "Bayern Monaco"
          ],
          "displayAnswer": "Harry Kane",
          "acceptedAnswers": [
            "Harry Kane",
            "Kane",
            "ჰარი კეინი",
            "Harry",
            "კეინი",
            "ჰარი",
            "ჰარი კეინ",
            "კეინ",
            "ჰარ"
          ]
        },
        {
          "id": "pool-cp-9",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "Di quale calciatore è questa carriera?",
          "clubs": [
            "Bayern Monaco",
            "Bayer Leverkusen",
            "Real Madrid"
          ],
          "displayAnswer": "Toni Kroos",
          "acceptedAnswers": [
            "Toni Kroos",
            "Kroos",
            "ტონი კროოსი",
            "Toni",
            "კროოსი",
            "ტონი",
            "ტონი კროოს",
            "კროოს",
            "ტონ"
          ]
        },
        {
          "id": "pool-cp-10",
          "category": "Mondiali",
          "difficulty": "easy",
          "prompt": "Di quale calciatore è questa carriera?",
          "clubs": [
            "Dinamo Zagreb",
            "Zrinjski Mostar",
            "Inter Zaprešić",
            "Tottenham Hotspur",
            "Real Madrid"
          ],
          "displayAnswer": "Luka Modrić",
          "acceptedAnswers": [
            "Luka Modrić",
            "Modric",
            "ლუკა მოდრიჩი",
            "Luka",
            "მოდრიჩი",
            "ლუკა",
            "ლუკა მოდრიჩ",
            "მოდრიჩ"
          ]
        }
      ]
    },
    "highLow": {
      "challengeType": "highLow",
      "title": "Higher or Lower",
      "description": "Scegli il valore più alto per mantenere viva la tua serie",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-hl-1",
          "category": "Mondiali",
          "difficulty": "medium",
          "prompt": "Chi ha segnato più gol nella storia della Premier League? (Chi vince resta in gioco)",
          "statLabel": "Gol segnati in carriera in Premier League",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Robin van Persie",
              "rightValue": 144
            },
            {
              "id": "m1",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m2",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m3",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            },
            {
              "id": "m4",
              "leftName": "Andrew Cole",
              "leftValue": 187,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            }
          ]
        },
        {
          "id": "pool-hl-2",
          "category": "Mondiali",
          "difficulty": "easy",
          "prompt": "Chi ha segnato più gol nella storia della UEFA Champions League? (Chi vince resta in gioco)",
          "statLabel": "Gol segnati in carriera in UEFA Champions League",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Ruud van Nistelrooy",
              "leftValue": 56,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m1",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m2",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m3",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m4",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Cristiano Ronaldo",
              "rightValue": 140
            }
          ]
        }
      ]
    },
    "putInOrder": {
      "challengeType": "putInOrder",
      "title": "Metti in ordine",
      "description": "Trascina gli elementi nell’ordine corretto",
      "roundCount": 2,
      "itemsPerRound": 4,
      "rounds": [
        {
          "id": "pool-po-1",
          "category": "Serie A",
          "prompt": "Ordina i calciatori per presenze in Serie A, partendo da chi ne ha meno.",
          "direction": "asc",
          "items": [
            {
              "id": "d8a6a6b5-d699-4e52-86f7-e6a21ca07709",
              "label": "Gabriel Batistuta",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "9453f3c4-4681-48db-8b7d-aa133b0e0091",
              "label": "Alessandro Del Piero",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "3b147471-63f4-45a2-8071-418cbb618954",
              "label": "Francesco Totti",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "822ce937-06f4-442a-812c-52614b737f5b",
              "label": "Paolo Maldini",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-2",
          "category": "Mondiali 2010 in Sudafrica",
          "prompt": "Ordina questi stadi dei Mondiali 2010 in base alla capienza ufficiale, dal più grande al più piccolo",
          "direction": "desc",
          "items": [
            {
              "id": "015a242f-13db-4971-8327-c534aa3fc65f",
              "label": "Loftus Versfeld Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "e694e42b-f8ad-45d7-9382-50e4fd5b6233",
              "label": "Cape Town Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "6f926788-ec90-4fb0-8f37-efb61322da4d",
              "label": "Royal Bafokeng Stadium",
              "details": null,
              "emoji": null,
              "sortValue": 4
            },
            {
              "id": "078741dd-d88d-4163-bdbd-c1195a76b4a1",
              "label": "Soccer City",
              "details": null,
              "emoji": null,
              "sortValue": 1
            }
          ]
        },
        {
          "id": "pool-po-3",
          "category": "Pallone d’oro",
          "prompt": "Ordina i calciatori in base all’ULTIMO Pallone d’oro vinto, dal più recente al meno recente.",
          "direction": "desc",
          "items": [
            {
              "id": "d25f1f8c-373a-409c-89d5-230872bbf90e",
              "label": "Lionel Messi",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "2a3e26db-ccad-4710-8a5d-27dee1864d7c",
              "label": "Luka Modric",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "cc3e7b9a-b219-4b31-bc98-624dc18b78c7",
              "label": "Kaka",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "467b7bbb-2037-4953-8861-612ce03fb345",
              "label": "George Weah",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-4",
          "category": "Gli anni 2010",
          "prompt": "Ordina i calciatori per costo totale dei trasferimenti negli anni 2010, dal più alto al più basso.",
          "direction": "desc",
          "items": [
            {
              "id": "5aa5f0bc-1369-4822-ab92-109b63916d93",
              "label": "Neymar (al PSG)",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "0691cb88-2082-42f6-9e88-f0ec21ad382b",
              "label": "Kylian Mbappe (al PSG)",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "dde07dcb-64e9-4296-b3ea-996b4180fa62",
              "label": "Paul Pogba (al Manchester United)",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "b0d919d8-19bf-48c3-a875-bb817a202598",
              "label": "Alisson Becker (al Liverpool)",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        }
      ]
    }
  },
  "id": {
    "trueFalse": {
      "challengeType": "trueFalse",
      "title": "Benar atau Salah",
      "description": "Tentukan apakah setiap pernyataan tentang sepak bola ini benar atau salah",
      "questionCount": 10,
      "secondsPerQuestion": 15,
      "questions": [
        {
          "id": "pool-tf-1",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Timnas putra Italia gagal lolos ke Piala Dunia FIFA 2022 di Qatar.",
          "trueLabel": "Benar",
          "falseLabel": "Salah",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-2",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Gareth Bale mencetak gol tendangan salto pada final Liga Champions UEFA 2018 melawan Liverpool.",
          "trueLabel": "Benar",
          "falseLabel": "Salah",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-3",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Piala Dunia FIFA putra pertama pada 1930 diikuti tepat 32 tim.",
          "trueLabel": "Benar",
          "falseLabel": "Salah",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-4",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Portugal menjuarai final Euro UEFA 2016 meski Cristiano Ronaldo ditarik keluar karena cedera pada babak pertama.",
          "trueLabel": "Benar",
          "falseLabel": "Salah",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-5",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Brasil adalah satu-satunya negara yang selalu berpartisipasi di setiap turnamen Piala Dunia FIFA putra.",
          "trueLabel": "Benar",
          "falseLabel": "Salah",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-6",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Zlatan Ibrahimović menjuarai Liga Champions UEFA saat bermain untuk FC Barcelona.",
          "trueLabel": "Benar",
          "falseLabel": "Salah",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-7",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Pep Guardiola menjuarai Piala Eropa / Liga Champions UEFA sebagai pemain dan pelatih bersama FC Barcelona.",
          "trueLabel": "Benar",
          "falseLabel": "Salah",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-8",
          "category": "Piala Dunia",
          "difficulty": "hard",
          "prompt": "Timnas Uruguay telah menjuarai Copa América lebih banyak daripada timnas Brasil.",
          "trueLabel": "Benar",
          "falseLabel": "Salah",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-9",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Manchester City menjuarai Liga Inggris dengan tepat 100 poin pada musim 2017-2018.",
          "trueLabel": "Benar",
          "falseLabel": "Salah",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-10",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Legenda Brasil Pelé tidak pernah bermain sepak bola profesional untuk klub Eropa.",
          "trueLabel": "Benar",
          "falseLabel": "Salah",
          "correctAnswer": true
        }
      ]
    },
    "clues": {
      "challengeType": "clues",
      "title": "Siapa Saya?",
      "description": "Tebak pemain dari petunjuk — makin sedikit petunjuk, makin banyak poin",
      "questionCount": 5,
      "secondsPerClueStep": 12,
      "questions": [
        {
          "id": "pool-cl-1",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "displayAnswer": "Kaka",
          "acceptedAnswers": [
            "Kaka",
            "Ricardo Izecson dos Santos Leite",
            "კაკა",
            "რიკარდო იზეკსონ დოს სანტოს ლეიტე"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Saya memulai karier di São Paulo sebelum pindah ke Eropa pada 2003."
            },
            {
              "type": "text",
              "content": "Saya memberikan asis jarak jauh yang luar biasa kepada Hernán Crespo pada final Liga Champions 2005 di Istanbul."
            },
            {
              "type": "text",
              "content": "Saya meraih penghargaan Pemain Terbaik Dunia FIFA dan Ballon d’Or pada 2007, menjadi pemain terakhir yang meraihnya sebelum era Messi-Ronaldo."
            },
            {
              "type": "text",
              "content": "Saya menjuarai Liga Champions 2007 bersama AC Milan, lalu pindah ke Real Madrid pada 2009."
            },
            {
              "type": "text",
              "content": "Saya gelandang serang Brasil yang mengenakan nomor punggung 22 di Milan dan nomor 8 di Real Madrid, terkenal karena dribel elegan."
            }
          ]
        },
        {
          "id": "pool-cl-2",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "displayAnswer": "Xavi",
          "acceptedAnswers": [
            "Xavi",
            "Xavi Hernández",
            "Xavi Hernandez",
            "ჩავი",
            "ჩავი ერნანდესი"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Saya menjalani debut senior bersama FC Barcelona di bawah asuhan Louis van Gaal pada 1998."
            },
            {
              "type": "text",
              "content": "Saya mencatat 20 asis dalam satu musim La Liga pada 2008-09 dan terpilih sebagai Pemain Terbaik Turnamen Euro 2008."
            },
            {
              "type": "text",
              "content": "Saya adalah pengatur tempo andalan dalam gaya \"tiki-taka\" FC Barcelona dan timnas Spanyol."
            },
            {
              "type": "text",
              "content": "Saya menjuarai Piala Dunia 2010 dan dua Kejuaraan Eropa berturut-turut pada 2008 dan 2012."
            },
            {
              "type": "text",
              "content": "Saya gelandang legendaris Spanyol yang mengenakan nomor punggung 6 di Barcelona, lalu kembali untuk melatih klub tersebut."
            }
          ]
        },
        {
          "id": "pool-cl-3",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "displayAnswer": "Samuel Eto'o",
          "acceptedAnswers": [
            "Samuel Eto'o",
            "სამუელ ეტო'ო",
            "Eto'o",
            "Samuel",
            "ეტო'ო",
            "სამუელ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Real Madrid merekrut saya sebagai pemain muda, tetapi sebagian besar waktu saya habiskan dengan status pinjaman sebelum bersinar di Mallorca."
            },
            {
              "type": "text",
              "content": "Saya satu-satunya pemain dalam sejarah yang menjuarai treble domestik secara beruntun bersama dua klub berbeda (Barcelona pada 2009 dan Inter Milan pada 2010)."
            },
            {
              "type": "text",
              "content": "Saya mencetak gol di dua final Liga Champions UEFA yang berbeda (2006 dan 2009) untuk FC Barcelona."
            },
            {
              "type": "text",
              "content": "Saya meraih empat penghargaan Pemain Terbaik Afrika dan medali emas Olimpiade 2000."
            },
            {
              "type": "text",
              "content": "Saya penyerang legendaris Kamerun yang memimpin lini depan Barcelona, Inter Milan, dan Chelsea."
            }
          ]
        },
        {
          "id": "pool-cl-4",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "displayAnswer": "Franck Ribéry",
          "acceptedAnswers": [
            "Franck Ribery",
            "ფრანკ რიბერი",
            "Ribery",
            "Franck",
            "რიბერი",
            "ფრანკ",
            "ფრანკ რიბერ",
            "რიბერ",
            "Franck Ribéry"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Saya pernah bermain untuk Boulogne, Alès, Brest, Metz, dan Galatasaray sebelum bergabung dengan Marseille pada 2005."
            },
            {
              "type": "text",
              "content": "Saya tiga kali terpilih sebagai Pemain Terbaik Prancis dan finis di posisi ke-3 dalam pemungutan suara Ballon d’Or 2013."
            },
            {
              "type": "text",
              "content": "Saya menghabiskan 12 musim di Bayern Munich, meraih 9 gelar Bundesliga dan gelar Liga Champions 2013."
            },
            {
              "type": "text",
              "content": "Saya membentuk duet sayap legendaris \"Robbery\" bersama Arjen Robben."
            },
            {
              "type": "text",
              "content": "Saya winger Prancis yang dikenal karena bekas luka di wajah, kecepatan eksplosif, dan nomor punggung 7 di Bayern Munich."
            }
          ]
        },
        {
          "id": "pool-cl-5",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "displayAnswer": "David Villa",
          "acceptedAnswers": [
            "David Villa",
            "დავიდ ვილია",
            "Villa",
            "David",
            "ვილია",
            "დავიდ"
          ],
          "clues": [
            {
              "type": "text",
              "content": "Saya memulai karier di Sporting Gijón dan Real Zaragoza sebelum menjadi bintang Valencia pada 2005 hingga 2010."
            },
            {
              "type": "text",
              "content": "Saya meraih Sepatu Emas Euro 2008 dengan 4 gol saat Spanyol menjuarai turnamen."
            },
            {
              "type": "text",
              "content": "Saya mencetak 5 gol di Piala Dunia FIFA 2010 dan berperan penting dalam kemenangan Spanyol."
            },
            {
              "type": "text",
              "content": "Saya pindah ke Barcelona pada 2010 dan mencetak gol melengkung di final Liga Champions 2011 melawan Manchester United."
            },
            {
              "type": "text",
              "content": "Saya adalah pencetak gol terbanyak sepanjang masa timnas Spanyol dengan 59 gol, dijuluki \"El Guaje\" (Si Bocah)."
            }
          ]
        }
      ]
    },
    "countdown": {
      "challengeType": "countdown",
      "title": "Hitung Mundur",
      "description": "Sebutkan sebanyak mungkin jawaban yang benar sebelum waktu habis",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-cd-1",
          "category": "Piala Dunia",
          "prompt": "Semua kapten yang mengangkat trofi Piala Dunia FIFA",
          "answerGroups": [
            {
              "id": "641e6dd4-60f6-4a3c-9ba1-702591b9333c",
              "display": "Jose Nasazzi",
              "acceptedAnswers": [
                "Jose Nasazzi",
                "Nasazzi",
                "ხოსე ნასასი"
              ]
            },
            {
              "id": "787f3eb3-8e18-4b6f-8c37-00bab6dc2632",
              "display": "Gianpiero Combi",
              "acceptedAnswers": [
                "Gianpiero Combi",
                "Combi",
                "ჯანპიერო კომბი"
              ]
            },
            {
              "id": "97a8b60c-f2f9-43bc-97b0-565cf7a23296",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            },
            {
              "id": "0f48bae0-e9af-4a52-a577-f29df25ac5db",
              "display": "Obdulio Varela",
              "acceptedAnswers": [
                "Obdulio Varela",
                "Varela",
                "ობდულიო ვარელა"
              ]
            },
            {
              "id": "4390dd50-8720-4453-a757-09937d27a500",
              "display": "Fritz Walter",
              "acceptedAnswers": [
                "Fritz Walter",
                "Walter",
                "ფრიც ვალტერი"
              ]
            },
            {
              "id": "82294a5a-7626-4e60-9922-cb5ebce3a868",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "0ec7e730-261a-4156-bae5-92b24c2405f9",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "69809a40-8648-4d54-bacd-81ea14be10bf",
              "display": "Bobby Moore",
              "acceptedAnswers": [
                "Bobby Moore",
                "Moore",
                "ბობი მური"
              ]
            },
            {
              "id": "4bf64e04-982d-4203-af3e-df1541fd6ec4",
              "display": "Carlos Alberto",
              "acceptedAnswers": [
                "Carlos Alberto",
                "Carlos Alberto Torres",
                "კარლოს ალბერტო"
              ]
            },
            {
              "id": "0b236c65-6209-4976-b315-e2173d40be8a",
              "display": "Franz Beckenbauer",
              "acceptedAnswers": [
                "Franz Beckenbauer",
                "Beckenbauer",
                "Der Kaiser",
                "ფრანც ბეკენბაუერი"
              ]
            },
            {
              "id": "7d445ceb-4765-4ada-9cea-efb2b40b10b3",
              "display": "Daniel Passarella",
              "acceptedAnswers": [
                "Daniel Passarella",
                "Passarella",
                "დანიელ პასარელა"
              ]
            },
            {
              "id": "0328c7b6-ad3e-4a91-ac20-68f5a039b49f",
              "display": "Dino Zoff",
              "acceptedAnswers": [
                "Dino Zoff",
                "Zoff",
                "დინო ძოფი"
              ]
            },
            {
              "id": "d65a8d36-6dfd-4302-bd72-820689cb07e8",
              "display": "Diego Maradona",
              "acceptedAnswers": [
                "Diego Maradona",
                "Maradona",
                "El Diego",
                "დიეგო მარადონა"
              ]
            },
            {
              "id": "30dbdf79-f4f7-4b39-a1c5-5822497cd20b",
              "display": "Lothar Matthaus",
              "acceptedAnswers": [
                "Lothar Matthaus",
                "Matthaus",
                "ლოთარ მათეუსი"
              ]
            },
            {
              "id": "c2fe8b02-5551-4ef1-8b09-802f4d2bdc9b",
              "display": "Dunga",
              "acceptedAnswers": [
                "Dunga",
                "Carlos Caetano Bledorn Verri",
                "დუნგა"
              ]
            },
            {
              "id": "ccc447c4-a8b5-47f3-8dc3-a5ff70dd31dc",
              "display": "Didier Deschamps",
              "acceptedAnswers": [
                "Didier Deschamps",
                "Deschamps",
                "დიდიე დეშამი"
              ]
            },
            {
              "id": "2d4d3be7-cea9-481b-8a58-5296192ed5ce",
              "display": "Cafu",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "40a23e8e-b060-4d17-ad8b-1157c3699b9e",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-2",
          "category": "Piala Dunia",
          "prompt": "Semua pemain yang menjuarai Piala Dunia FIFA 2 kali atau lebih",
          "answerGroups": [
            {
              "id": "a6802d9d-b9af-42c6-aaa1-3e4f369c4dc8",
              "display": "Pele",
              "acceptedAnswers": [
                "Pele",
                "Edson Arantes do Nascimento",
                "პელე"
              ]
            },
            {
              "id": "8d65c7ca-8974-4379-bdf4-05345d9a2aa4",
              "display": "Bellini",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი"
              ]
            },
            {
              "id": "9a792ec4-4c8c-4220-99e2-420de24711a7",
              "display": "Cafu",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ"
              ]
            },
            {
              "id": "c9666d25-5400-4364-baf8-a83c093590dc",
              "display": "Castilho",
              "acceptedAnswers": [
                "Castilho",
                "Carlos Jose Castilho",
                "კასტილიო"
              ]
            },
            {
              "id": "2b86138e-3128-4b09-b4a3-bb7a83ca608a",
              "display": "Didi",
              "acceptedAnswers": [
                "Didi",
                "Waldyr Pereira",
                "დიდი"
              ]
            },
            {
              "id": "c0e147e7-ed58-45ed-8489-acb3e1123320",
              "display": "Djalma Santos",
              "acceptedAnswers": [
                "Djalma Santos",
                "Santos",
                "ჯალმა სანტოსი"
              ]
            },
            {
              "id": "b6cf6fc4-39ac-46ab-a0be-5dc76b798f9d",
              "display": "Garrincha",
              "acceptedAnswers": [
                "Garrincha",
                "Manuel Francisco dos Santos",
                "გარინჩა"
              ]
            },
            {
              "id": "fd09e5c4-ff77-4d3e-ad27-621de3e336d9",
              "display": "Gilmar",
              "acceptedAnswers": [
                "Gilmar",
                "Gylmar dos Santos Neves",
                "ჟილმარი"
              ]
            },
            {
              "id": "eb674d1a-116a-4783-85b4-70b49b562c64",
              "display": "Mauro",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო"
              ]
            },
            {
              "id": "95e22f8d-49f7-4ca1-94c0-c8b389eff7e5",
              "display": "Nilton Santos",
              "acceptedAnswers": [
                "Nilton Santos",
                "Santos",
                "ნილტონ სანტოსი"
              ]
            },
            {
              "id": "f4250d72-0ff3-44c3-9c4e-54eada796605",
              "display": "Pepe",
              "acceptedAnswers": [
                "Pepe",
                "Jose Macia",
                "პეპე"
              ]
            },
            {
              "id": "ce92005b-b05e-4b0b-9c22-d517693e8d6d",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "bfa20c3b-49be-4232-9bea-92e532908593",
              "display": "Vava",
              "acceptedAnswers": [
                "Vava",
                "Edvaldo Izidio Neto",
                "ვავა"
              ]
            },
            {
              "id": "492209b5-ae77-4a9c-ab31-3f81454a5a63",
              "display": "Zagallo",
              "acceptedAnswers": [
                "Zagallo",
                "Mario Zagallo",
                "ზაგალო"
              ]
            },
            {
              "id": "e6891cd2-29d1-474f-88e6-082dd27aacbe",
              "display": "Zito",
              "acceptedAnswers": [
                "Zito",
                "Jose Ely de Miranda",
                "ზიტო"
              ]
            },
            {
              "id": "033eaaa9-cc2e-4209-9623-11564432b647",
              "display": "Giovanni Ferrari",
              "acceptedAnswers": [
                "Giovanni Ferrari",
                "Ferrari",
                "ჯოვანი ფერარი"
              ]
            },
            {
              "id": "66e2eddc-3a38-4db7-9667-7ca6eeb92b55",
              "display": "Guido Masetti",
              "acceptedAnswers": [
                "Guido Masetti",
                "Masetti",
                "გუიდო მასეტი"
              ]
            },
            {
              "id": "5ba9e187-1664-4637-8ed0-8a9712718342",
              "display": "Giuseppe Meazza",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-3",
          "category": "Piala Dunia",
          "prompt": "Semua negara yang mencapai semifinal Piala Dunia FIFA sejak 2002",
          "answerGroups": [
            {
              "id": "03e9926b-1b45-4de5-a506-728ed530cdbe",
              "display": "Brasil",
              "acceptedAnswers": [
                "Brazil",
                "ბრაზილია",
                "Brasil"
              ]
            },
            {
              "id": "a025db72-e262-4ff0-adf9-412001d97e72",
              "display": "Jerman",
              "acceptedAnswers": [
                "Germany",
                "გერმანია",
                "Jerman"
              ]
            },
            {
              "id": "9bd41960-66bc-4d88-8e4c-9bbb67e57cc1",
              "display": "Turki",
              "acceptedAnswers": [
                "Turkey",
                "თურქეთი",
                "Turki"
              ]
            },
            {
              "id": "5168d3d6-042e-491d-94ed-cb955ea17ad6",
              "display": "Korea Selatan",
              "acceptedAnswers": [
                "South Korea",
                "Korea Republic",
                "სამხრეთ კორეა",
                "Korea Selatan"
              ]
            },
            {
              "id": "a6bdbdaf-a2b1-41ea-8ac4-b5a1734407f5",
              "display": "Italia",
              "acceptedAnswers": [
                "Italy",
                "იტალია",
                "Italia"
              ]
            },
            {
              "id": "d31e6eed-ec51-4b72-9566-e16a5bb6ca39",
              "display": "Prancis",
              "acceptedAnswers": [
                "France",
                "საფრანგეთი",
                "Prancis"
              ]
            },
            {
              "id": "f0856e5a-317a-4e23-84be-7cb31a3cafe4",
              "display": "Portugal",
              "acceptedAnswers": [
                "Portugal",
                "პორტუგალია"
              ]
            },
            {
              "id": "e9f42a16-feec-47e5-833e-e981d50c1d7d",
              "display": "Spanyol",
              "acceptedAnswers": [
                "Spain",
                "ესპანეთი",
                "Spanyol"
              ]
            },
            {
              "id": "3c1a2990-1847-459c-a4f6-52b082ebc6b9",
              "display": "Belanda",
              "acceptedAnswers": [
                "Netherlands",
                "ნიდერლანდები",
                "Belanda"
              ]
            },
            {
              "id": "371c42c6-18cc-4c3c-b730-401152f4b022",
              "display": "Uruguay",
              "acceptedAnswers": [
                "Uruguay",
                "ურუგვაი"
              ]
            },
            {
              "id": "70619804-d46a-4120-acab-00e97b8095d1",
              "display": "Argentina",
              "acceptedAnswers": [
                "Argentina",
                "არგენტინა"
              ]
            },
            {
              "id": "e437d383-6847-4b69-bd7a-36d8303731b5",
              "display": "Kroasia",
              "acceptedAnswers": [
                "Croatia",
                "ხორვატია",
                "Kroasia"
              ]
            },
            {
              "id": "04d95f17-ea43-4c74-b5cf-68c58e3cb7bb",
              "display": "Belgia",
              "acceptedAnswers": [
                "Belgium",
                "ბელგია",
                "Belgia"
              ]
            },
            {
              "id": "a11d2b5b-4e85-4db4-bea9-e83be19d2df9",
              "display": "Inggris",
              "acceptedAnswers": [
                "England",
                "ინგლისი",
                "Inggris"
              ]
            },
            {
              "id": "02af830a-473d-4021-bd28-4a937a00ff50",
              "display": "Maroko",
              "acceptedAnswers": [
                "Morocco",
                "მაროკო",
                "Maroko"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-4",
          "category": "Piala Dunia",
          "prompt": "Semua pemain yang mencetak 3 gol atau lebih dalam satu pertandingan Piala Dunia FIFA sejak 1990",
          "answerGroups": [
            {
              "id": "71cd73b1-bd60-4f7a-a210-c97ad53bbc17",
              "display": "Michel",
              "acceptedAnswers": [
                "Michel",
                "Jose Miguel Gonzalez Martin del Campo",
                "მიჩელი"
              ]
            },
            {
              "id": "f3a874ed-d2db-444a-8633-748a82dd2d3a",
              "display": "Tomas Skuhravy",
              "acceptedAnswers": [
                "Tomas Skuhravy",
                "Skuhravy",
                "ტომაშ სკუჰრავი"
              ]
            },
            {
              "id": "1c04b4e7-c43a-4685-a976-2c383c7d587e",
              "display": "Oleg Salenko",
              "acceptedAnswers": [
                "Oleg Salenko",
                "Salenko",
                "ოლეგ სალენკო"
              ]
            },
            {
              "id": "28769775-2ad7-4330-ae7e-d667718f8b28",
              "display": "Gabriel Batistuta",
              "acceptedAnswers": [
                "Gabriel Batistuta",
                "Batistuta",
                "Batigol",
                "გაბრიელ ბატისტუტა"
              ]
            },
            {
              "id": "fc76787c-f37a-4508-b640-0dbb29fb5237",
              "display": "Pauleta",
              "acceptedAnswers": [
                "Pauleta",
                "Pedro Pauleta",
                "პაულეტა"
              ]
            },
            {
              "id": "9146a037-4053-460d-9db3-b8b2c5d08823",
              "display": "Miroslav Klose",
              "acceptedAnswers": [
                "Miroslav Klose",
                "Klose",
                "მიროსლავ კლოზე"
              ]
            },
            {
              "id": "771ab91c-1ee7-4069-8933-eac7fce62d5c",
              "display": "Gonzalo Higuain",
              "acceptedAnswers": [
                "Gonzalo Higuain",
                "Higuain",
                "Pipita",
                "გონსალო იგუაინი"
              ]
            },
            {
              "id": "cd719e68-aa1c-4c21-901b-33cc41b4d734",
              "display": "Thomas Muller",
              "acceptedAnswers": [
                "Thomas Muller",
                "Muller",
                "თომას მიულერი"
              ]
            },
            {
              "id": "65891bc2-2c6f-4841-a2f1-5a3c36da0d4f",
              "display": "Xherdan Shaqiri",
              "acceptedAnswers": [
                "Xherdan Shaqiri",
                "Shaqiri",
                "ჯერდან შაქირი"
              ]
            },
            {
              "id": "db19fae4-8921-4825-9ee0-c877a6d0cba6",
              "display": "Cristiano Ronaldo",
              "acceptedAnswers": [
                "Cristiano Ronaldo",
                "Ronaldo",
                "CR7",
                "კრიშტიანუ რონალდუ"
              ]
            },
            {
              "id": "f30c1d95-1516-4c0a-87d9-345d8bc85d8c",
              "display": "Harry Kane",
              "acceptedAnswers": [
                "Harry Kane",
                "Kane",
                "ჰარი კეინი"
              ]
            },
            {
              "id": "ec58c3bf-e780-4865-be09-c48e4a2cf2a0",
              "display": "Kylian Mbappe",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "1c34274d-8cb1-4738-8db2-ba581bb4d22b",
              "display": "Goncalo Ramos",
              "acceptedAnswers": [
                "Goncalo Ramos",
                "Ramos",
                "გონსალუ რამოსი"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-5",
          "category": "Piala Dunia",
          "prompt": "Semua pemain yang mencetak gol di final Piala Dunia FIFA sejak 1998",
          "answerGroups": [
            {
              "id": "4a90e271-6272-4452-8643-5599833a0540",
              "display": "Zinedine Zidane",
              "acceptedAnswers": [
                "Zinedine Zidane",
                "Zidane",
                "Zizou",
                "ზინედინ ზიდანი"
              ]
            },
            {
              "id": "1fd7a05a-9f15-4c1d-8428-a7b41c8e0403",
              "display": "Emmanuel Petit",
              "acceptedAnswers": [
                "Emmanuel Petit",
                "Petit",
                "ემანუელ პეტი"
              ]
            },
            {
              "id": "101b0e9e-1fc7-4d74-9b85-e9a6b1242a3b",
              "display": "Ronaldo",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო"
              ]
            },
            {
              "id": "a9dea5f5-eb89-467b-b795-7cd63bec623a",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "fbcafd6c-5d83-42c7-9b5c-3600ecaa0d2a",
              "display": "Andres Iniesta",
              "acceptedAnswers": [
                "Andres Iniesta",
                "Iniesta",
                "ანდრეს ინიესტა"
              ]
            },
            {
              "id": "05889171-f733-488d-a682-5b2dc882bb58",
              "display": "Mario Gotze",
              "acceptedAnswers": [
                "Mario Gotze",
                "Gotze",
                "მარიო გიოტცე"
              ]
            },
            {
              "id": "cf222d7a-b66b-4573-a3ca-97001d8151c6",
              "display": "Mario Mandzukic",
              "acceptedAnswers": [
                "Mario Mandzukic",
                "Mandzukic",
                "მარიო მანჯუკიჩი"
              ]
            },
            {
              "id": "fab16a9e-bbe4-4036-b1a1-9fba802eaf66",
              "display": "Ivan Perisic",
              "acceptedAnswers": [
                "Ivan Perisic",
                "Perisic",
                "ივან პერიშიჩი"
              ]
            },
            {
              "id": "907a34c0-9175-42c9-a5b7-7295a06dc23a",
              "display": "Antoine Griezmann",
              "acceptedAnswers": [
                "Antoine Griezmann",
                "Griezmann",
                "ანტუან გრიზმანი"
              ]
            },
            {
              "id": "5030357d-e1d9-45d1-a8f5-30290874fc2a",
              "display": "Paul Pogba",
              "acceptedAnswers": [
                "Paul Pogba",
                "Pogba",
                "პოლ პოგბა"
              ]
            },
            {
              "id": "34d9a023-1d08-4228-a511-27779f045fba",
              "display": "Kylian Mbappe",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე"
              ]
            },
            {
              "id": "90b4aaa7-b31b-4015-88e7-61c0da99f1a6",
              "display": "Lionel Messi",
              "acceptedAnswers": [
                "Lionel Messi",
                "Messi",
                "Leo Messi",
                "ლიონელ მესი"
              ]
            },
            {
              "id": "444c701e-244e-4cdf-8de6-87c919d76cc4",
              "display": "Angel Di Maria",
              "acceptedAnswers": [
                "Angel Di Maria",
                "Di Maria",
                "ანხელ დი მარია"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-6",
          "category": "Piala Dunia",
          "prompt": "Semua pemain yang tampil di final Piala Dunia FIFA 2006",
          "answerGroups": [
            {
              "id": "761f7add-4219-4682-b99a-3570d8fb51c6",
              "display": "Gianluigi Buffon",
              "acceptedAnswers": [
                "Gianluigi Buffon",
                "Buffon",
                "Gigi Buffon",
                "ჯანლუიჯი ბუფონი"
              ]
            },
            {
              "id": "aa05d9e9-abb4-4e90-a310-298f297ec57c",
              "display": "Gianluca Zambrotta",
              "acceptedAnswers": [
                "Gianluca Zambrotta",
                "Zambrotta",
                "ჯანლუკა ძამბროტა"
              ]
            },
            {
              "id": "04f12dd5-c4bc-4a83-b5e8-aa675a666545",
              "display": "Fabio Cannavaro",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო"
              ]
            },
            {
              "id": "4223940f-ca69-419e-bff4-8488f509b03e",
              "display": "Marco Materazzi",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი"
              ]
            },
            {
              "id": "63269df2-6d7e-4e67-8ee7-fed83fc1153d",
              "display": "Fabio Grosso",
              "acceptedAnswers": [
                "Fabio Grosso",
                "Grosso",
                "ფაბიო გროსო"
              ]
            },
            {
              "id": "0e785189-efec-44ed-b9fc-a5e5cf18f725",
              "display": "Mauro Camoranesi",
              "acceptedAnswers": [
                "Mauro Camoranesi",
                "Camoranesi",
                "მაურო კამორანეზი"
              ]
            },
            {
              "id": "88c61f53-3f51-406d-8a00-1d9197022777",
              "display": "Gennaro Gattuso",
              "acceptedAnswers": [
                "Gennaro Gattuso",
                "Gattuso",
                "Rino Gattuso",
                "ჯენარო გატუზო"
              ]
            },
            {
              "id": "f868f04f-e985-4f22-8a54-ac3d345ed2e8",
              "display": "Andrea Pirlo",
              "acceptedAnswers": [
                "Andrea Pirlo",
                "Pirlo",
                "ანდრეა პირლო"
              ]
            },
            {
              "id": "a2ec8927-287d-4a97-80bd-e7a7e8f8c6f9",
              "display": "Simone Perrotta",
              "acceptedAnswers": [
                "Simone Perrotta",
                "Perrotta",
                "სიმონე პეროტა"
              ]
            },
            {
              "id": "d6218bca-f2a6-4999-a38c-ae1f060248d1",
              "display": "Francesco Totti",
              "acceptedAnswers": [
                "Francesco Totti",
                "Totti",
                "ფრანჩესკო ტოტი"
              ]
            },
            {
              "id": "8f80ea91-79d6-4278-be46-3c8e9b475419",
              "display": "Luca Toni",
              "acceptedAnswers": [
                "Luca Toni",
                "Toni",
                "ლუკა ტონი"
              ]
            },
            {
              "id": "84f67da4-aacc-497e-aff2-1be764a3e97b",
              "display": "Daniele De Rossi",
              "acceptedAnswers": [
                "Daniele De Rossi",
                "De Rossi",
                "დანიელე დე როსი"
              ]
            },
            {
              "id": "8a9e86f1-3914-4de2-a27a-c73465fc28ba",
              "display": "Vincenzo Iaquinta",
              "acceptedAnswers": [
                "Vincenzo Iaquinta",
                "Iaquinta",
                "ვინჩენცო იაკვინტა"
              ]
            },
            {
              "id": "7934f4d9-1578-4d85-aa61-0f17611038c2",
              "display": "Alessandro Del Piero",
              "acceptedAnswers": [
                "Alessandro Del Piero",
                "Del Piero",
                "ალესანდრო დელ პიერო"
              ]
            },
            {
              "id": "fc938b4d-eb41-446e-82fc-032efa8f707f",
              "display": "Fabien Barthez",
              "acceptedAnswers": [
                "Fabien Barthez",
                "Barthez",
                "ფაბიენ ბარტეზი"
              ]
            },
            {
              "id": "0fa2d341-21cd-4fea-95f7-50d3742bdb0e",
              "display": "Willy Sagnol",
              "acceptedAnswers": [
                "Willy Sagnol",
                "Sagnol",
                "ვილი სანიოლი"
              ]
            },
            {
              "id": "b52d06b4-269e-4a1b-8ef8-f699d7bcaa55",
              "display": "Lilian Thuram",
              "acceptedAnswers": [
                "Lilian Thuram",
                "Thuram",
                "ლილიან ტიურამი"
              ]
            },
            {
              "id": "daabef11-4158-404a-919c-1e26e7c841d3",
              "display": "William Gallas",
              "acceptedAnswers": [
                "William Gallas",
                "Gallas",
                "უილიამ გალასი"
              ]
            }
          ]
        }
      ]
    },
    "imposter": {
      "challengeType": "imposter",
      "title": "Penyusup",
      "description": "Pilih semua jawaban yang benar — hindari para penyusup",
      "questionCount": 10,
      "secondsPerQuestion": 30,
      "questions": [
        {
          "id": "pool-im-1",
          "category": "Penyusup",
          "difficulty": "hard",
          "prompt": "Pemain mana di antara mereka yang pernah secara resmi memecahkan rekor dunia biaya transfer sepak bola tertinggi sepanjang kariernya?",
          "options": [
            {
              "id": "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
              "text": "Neymar"
            },
            {
              "id": "8345d674-8713-4e71-9e71-33ad6fc41ca7",
              "text": "Paul Pogba"
            },
            {
              "id": "2082e185-aab4-4331-a5d4-07d00b36971d",
              "text": "Gareth Bale"
            },
            {
              "id": "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "8ef2ce16-488b-4ca1-ba94-db25b816de94",
              "text": "Zinedine Zidane"
            },
            {
              "id": "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0",
              "text": "Luis Figo"
            },
            {
              "id": "855e1a76-3e79-4234-bffb-0ea77304e4b4",
              "text": "Kylian Mbappe"
            },
            {
              "id": "0ff5663a-f4c1-419c-b122-e1f89c0a1d41",
              "text": "Lionel Messi"
            },
            {
              "id": "8c7b9499-8d9f-483a-9d7a-6d2927abddcd",
              "text": "Erling Haaland"
            },
            {
              "id": "f601f5af-ad31-4b7e-8a5f-a1cfaa647920",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
            "8345d674-8713-4e71-9e71-33ad6fc41ca7",
            "2082e185-aab4-4331-a5d4-07d00b36971d",
            "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
            "8ef2ce16-488b-4ca1-ba94-db25b816de94",
            "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0"
          ]
        },
        {
          "id": "pool-im-2",
          "category": "Penyusup",
          "difficulty": "hard",
          "prompt": "Pemain mana di antara mereka yang pernah memenangkan Penghargaan FIFA Puskás untuk gol paling indah tahun ini?",
          "options": [
            {
              "id": "1e941467-d22d-4788-883b-9005a09b9a31",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
              "text": "Neymar"
            },
            {
              "id": "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
              "text": "Zlatan Ibrahimovic"
            },
            {
              "id": "9231e525-b0ee-410d-88f1-ac4b589b85b3",
              "text": "James Rodriguez"
            },
            {
              "id": "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
              "text": "Olivier Giroud"
            },
            {
              "id": "8b5e358c-ad2e-47c8-9b3e-dc79d2268330",
              "text": "Mohamed Salah"
            },
            {
              "id": "971c0f5d-f7ef-47c9-b49e-fdf3e216ff0a",
              "text": "Lionel Messi"
            },
            {
              "id": "209cc029-54cf-42b0-a3c7-5b97ac0f2a76",
              "text": "Wayne Rooney"
            },
            {
              "id": "c256f0bd-d46e-466e-acb9-82aee2b4f932",
              "text": "Gareth Bale"
            },
            {
              "id": "f9192ce0-99cb-48d9-95de-9c5c8abaefdc",
              "text": "Luis Suarez"
            }
          ],
          "correctOptionIds": [
            "1e941467-d22d-4788-883b-9005a09b9a31",
            "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
            "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
            "9231e525-b0ee-410d-88f1-ac4b589b85b3",
            "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
            "8b5e358c-ad2e-47c8-9b3e-dc79d2268330"
          ]
        },
        {
          "id": "pool-im-3",
          "category": "Penyusup",
          "difficulty": "medium",
          "prompt": "Manakah pemain berikut yang pernah tampil di laga resmi level senior untuk Chelsea dan Arsenal?",
          "options": [
            {
              "id": "6b08478e-c982-43b6-8376-c7c221b97bdc",
              "text": "Ashley Cole"
            },
            {
              "id": "6f109426-07e3-48c9-99af-b5d14695e83a",
              "text": "Petr Cech"
            },
            {
              "id": "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
              "text": "Olivier Giroud"
            },
            {
              "id": "221f11ba-53da-4bc3-9417-79b799351963",
              "text": "Cesc Fabregas"
            },
            {
              "id": "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
              "text": "Pierre-Emerick Aubameyang"
            },
            {
              "id": "4bca8460-be51-4e6b-92c8-5d33cffcee0d",
              "text": "Kai Havertz"
            },
            {
              "id": "5460a318-e4b8-4491-914d-9e504b4f18eb",
              "text": "Eden Hazard"
            },
            {
              "id": "dc055843-a012-4f1a-9464-5c83da11c5b2",
              "text": "Frank Lampard"
            },
            {
              "id": "22998b99-33b7-405e-911b-b68eee1ac8c0",
              "text": "Mesut Ozil"
            },
            {
              "id": "30b280ed-1957-4d4d-a4f5-38fea489a124",
              "text": "Alexis Sanchez"
            }
          ],
          "correctOptionIds": [
            "6b08478e-c982-43b6-8376-c7c221b97bdc",
            "6f109426-07e3-48c9-99af-b5d14695e83a",
            "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
            "221f11ba-53da-4bc3-9417-79b799351963",
            "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
            "4bca8460-be51-4e6b-92c8-5d33cffcee0d"
          ]
        },
        {
          "id": "pool-im-4",
          "category": "Penyusup",
          "difficulty": "medium",
          "prompt": "Manakah pemain berikut yang mencetak 50 gol atau lebih untuk tim nasional seniornya di laga resmi?",
          "options": [
            {
              "id": "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
              "text": "Lionel Messi"
            },
            {
              "id": "ce07e566-501e-49e9-a084-6bca158b0ccd",
              "text": "Robert Lewandowski"
            },
            {
              "id": "f3062504-1861-4a55-9e62-07cfdd1d2db3",
              "text": "Romelu Lukaku"
            },
            {
              "id": "88222b36-997c-4665-8aa1-2cfd4b7969ff",
              "text": "Harry Kane"
            },
            {
              "id": "202215ba-d933-41db-8f1d-9f3b8646bcc6",
              "text": "Neymar"
            },
            {
              "id": "5b65f1c5-a06a-40bf-a903-e017e4476f33",
              "text": "Karim Benzema"
            },
            {
              "id": "23efa1b9-3f20-4b54-8e4a-222ae6d6f90f",
              "text": "Sergio Aguero"
            },
            {
              "id": "0b25bd03-0772-4bff-bffe-27e2e4918b30",
              "text": "Eden Hazard"
            },
            {
              "id": "bb5a3905-c255-4b67-ba47-6da2454fc87c",
              "text": "Diego Maradona"
            }
          ],
          "correctOptionIds": [
            "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
            "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
            "ce07e566-501e-49e9-a084-6bca158b0ccd",
            "f3062504-1861-4a55-9e62-07cfdd1d2db3",
            "88222b36-997c-4665-8aa1-2cfd4b7969ff",
            "202215ba-d933-41db-8f1d-9f3b8646bcc6"
          ]
        },
        {
          "id": "pool-im-5",
          "category": "Penyusup",
          "difficulty": "hard",
          "prompt": "Manakah pemain berikut yang meraih Ballon d'Or saat masih aktif bermain untuk Real Madrid?",
          "options": [
            {
              "id": "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
              "text": "Luka Modric"
            },
            {
              "id": "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
              "text": "Karim Benzema"
            },
            {
              "id": "3373a54d-5c3b-43e3-a198-d231f6f5103a",
              "text": "Luis Figo"
            },
            {
              "id": "ba6c9db0-b437-45e5-9d7b-e49062124e06",
              "text": "Ronaldo Nazario"
            },
            {
              "id": "80d51981-d426-4ccf-904e-e6c6a0cff56a",
              "text": "Fabio Cannavaro"
            },
            {
              "id": "7c35cd7c-3794-420a-b138-d5960509f0b0",
              "text": "Zinedine Zidane"
            },
            {
              "id": "36a0e56d-44c7-491c-9487-eb67d28a9b26",
              "text": "Kaka"
            },
            {
              "id": "81b9afd7-8b48-4585-a04a-66ab87ec1540",
              "text": "Raul"
            },
            {
              "id": "f3b6e339-ad21-40ec-aad9-c14f21f97ce8",
              "text": "Gareth Bale"
            }
          ],
          "correctOptionIds": [
            "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
            "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
            "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
            "3373a54d-5c3b-43e3-a198-d231f6f5103a",
            "ba6c9db0-b437-45e5-9d7b-e49062124e06",
            "80d51981-d426-4ccf-904e-e6c6a0cff56a"
          ]
        },
        {
          "id": "pool-im-6",
          "category": "Penyusup",
          "difficulty": "hard",
          "prompt": "Manakah pemain berikut yang mencetak gol untuk Liverpool di final Liga Champions UEFA?",
          "options": [
            {
              "id": "86e4998d-4799-4cf1-a04d-0c124335b490",
              "text": "Steven Gerrard"
            },
            {
              "id": "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
              "text": "Xabi Alonso"
            },
            {
              "id": "fc83e7da-54d8-42e4-93bc-5dcf78870902",
              "text": "Vladimir Smicer"
            },
            {
              "id": "23776345-2186-469a-bdd0-f12af53ca238",
              "text": "Mohamed Salah"
            },
            {
              "id": "65f09cd2-5a27-49fc-b32a-b44e96126236",
              "text": "Divock Origi"
            },
            {
              "id": "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47",
              "text": "Sadio Mane"
            },
            {
              "id": "c569d08d-5fb2-478d-b6d1-4b8d48b78a17",
              "text": "Roberto Firmino"
            },
            {
              "id": "5879509b-72ac-42b8-bb12-6832d49d0ec3",
              "text": "Fernando Torres"
            },
            {
              "id": "1b42316a-9565-4ac4-a9e0-e66ee915715a",
              "text": "Luis Suarez"
            },
            {
              "id": "e11e081e-4cbf-41a3-8ed6-782653ffc317",
              "text": "Michael Owen"
            }
          ],
          "correctOptionIds": [
            "86e4998d-4799-4cf1-a04d-0c124335b490",
            "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
            "fc83e7da-54d8-42e4-93bc-5dcf78870902",
            "23776345-2186-469a-bdd0-f12af53ca238",
            "65f09cd2-5a27-49fc-b32a-b44e96126236",
            "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47"
          ]
        },
        {
          "id": "pool-im-7",
          "category": "Penyusup",
          "difficulty": "medium",
          "prompt": "Manakah klub berikut yang pernah menjuarai Liga Inggris (sejak berganti nama pada 1992/93)?",
          "options": [
            {
              "id": "db293312-8add-438e-94d4-79052af8761f",
              "text": "Blackburn Rovers"
            },
            {
              "id": "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
              "text": "Leicester City"
            },
            {
              "id": "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
              "text": "Chelsea"
            },
            {
              "id": "11e8c495-80b3-4319-be48-ce20ab4b80d6",
              "text": "Manchester City"
            },
            {
              "id": "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
              "text": "Arsenal"
            },
            {
              "id": "89310ddd-157b-4d0d-8a1b-ff892c086273",
              "text": "Liverpool"
            },
            {
              "id": "893d9e78-6ea4-49a2-b453-6214fa5cd9ed",
              "text": "Newcastle United"
            },
            {
              "id": "875f7e24-76e7-43a9-a417-8a6e93b2ed7b",
              "text": "Tottenham Hotspur"
            },
            {
              "id": "17d3f902-c6c8-4a12-a2ce-beb729941ac0",
              "text": "Aston Villa"
            },
            {
              "id": "b79019a1-6b6a-47c5-b681-f511d530153f",
              "text": "Everton"
            }
          ],
          "correctOptionIds": [
            "db293312-8add-438e-94d4-79052af8761f",
            "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
            "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
            "11e8c495-80b3-4319-be48-ce20ab4b80d6",
            "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
            "89310ddd-157b-4d0d-8a1b-ff892c086273"
          ]
        },
        {
          "id": "pool-im-8",
          "category": "Penyusup",
          "difficulty": "hard",
          "prompt": "Manakah pemain berikut yang pernah meraih penghargaan European Golden Boy?",
          "options": [
            {
              "id": "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
              "text": "Wayne Rooney"
            },
            {
              "id": "d5065fb1-e01e-4fb7-a303-05081ecc936d",
              "text": "Lionel Messi"
            },
            {
              "id": "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
              "text": "Kylian Mbappe"
            },
            {
              "id": "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
              "text": "Erling Haaland"
            },
            {
              "id": "71e512eb-dcb6-41f9-8a99-e781a0864271",
              "text": "Pedri"
            },
            {
              "id": "3b2ca30a-c068-4fca-8811-423f7a7d0c63",
              "text": "Jude Bellingham"
            },
            {
              "id": "df25562a-cfad-496d-9513-743d0437a904",
              "text": "Cristiano Ronaldo"
            },
            {
              "id": "973489f8-7600-4ce8-b689-fe8733c29840",
              "text": "Neymar"
            },
            {
              "id": "ebb960ef-f3da-456a-96cc-f3f03c1e85f2",
              "text": "Harry Kane"
            },
            {
              "id": "577bdb16-e146-43b8-8838-87e3ad803754",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
            "d5065fb1-e01e-4fb7-a303-05081ecc936d",
            "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
            "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
            "71e512eb-dcb6-41f9-8a99-e781a0864271",
            "3b2ca30a-c068-4fca-8811-423f7a7d0c63"
          ]
        },
        {
          "id": "pool-im-9",
          "category": "Penyusup",
          "difficulty": "easy",
          "prompt": "Manakah pemain berikut yang pernah tampil di laga kompetitif resmi untuk Arsenal FC?",
          "options": [
            {
              "id": "159c9f94-2e3b-42fb-b1c2-1c159896842d",
              "text": "Cesc Fabregas"
            },
            {
              "id": "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
              "text": "Robin van Persie"
            },
            {
              "id": "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
              "text": "Ashley Cole"
            },
            {
              "id": "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
              "text": "Samir Nasri"
            },
            {
              "id": "d204d645-b169-45b6-b923-188033a60b07",
              "text": "Olivier Giroud"
            },
            {
              "id": "6793ba14-c1ef-4432-a891-cecf3d210832",
              "text": "Alexis Sanchez"
            },
            {
              "id": "e0b71616-2ff1-4cc3-af4a-20256fd12a11",
              "text": "Gareth Bale"
            },
            {
              "id": "a1ff7a09-866f-4c04-b7ee-454ef1c38c07",
              "text": "Luka Modric"
            },
            {
              "id": "cca56fc4-9811-43b4-bfdd-a264323f38b6",
              "text": "Eden Hazard"
            },
            {
              "id": "f3075652-7e6c-48a2-b909-603c9f2bc905",
              "text": "Kevin De Bruyne"
            }
          ],
          "correctOptionIds": [
            "159c9f94-2e3b-42fb-b1c2-1c159896842d",
            "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
            "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
            "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
            "d204d645-b169-45b6-b923-188033a60b07",
            "6793ba14-c1ef-4432-a891-cecf3d210832"
          ]
        },
        {
          "id": "pool-im-10",
          "category": "Penyusup",
          "difficulty": "medium",
          "prompt": "Manakah tim nasional berikut yang pernah menjuarai Kejuaraan Eropa UEFA (Euro)?",
          "options": [
            {
              "id": "dd7649d9-19c7-4209-b043-1fca69c5c604",
              "text": "Italia"
            },
            {
              "id": "0a7860ce-6642-49e8-9e32-7d8784beae52",
              "text": "Portugal"
            },
            {
              "id": "023626b1-d025-421d-871d-e1af8387bc79",
              "text": "Belanda"
            },
            {
              "id": "c81935a6-26fd-4175-84ee-a6271dd8063f",
              "text": "Yunani"
            },
            {
              "id": "087b074e-ec0d-4140-9cb3-f67ef72fe091",
              "text": "Denmark"
            },
            {
              "id": "85249799-7726-4e18-9754-052dec852365",
              "text": "Spanyol"
            },
            {
              "id": "74c71a4d-3b05-4690-93a3-a61ecc9ae098",
              "text": "Inggris"
            },
            {
              "id": "bee6aa86-fa7d-4e22-beae-4bde2962a19a",
              "text": "Belgia"
            },
            {
              "id": "2d36cf35-d987-42aa-a672-4e7a99f8fce5",
              "text": "Kroasia"
            },
            {
              "id": "2225dfa8-2a85-4cd7-b249-0d9a923804db",
              "text": "Swedia"
            }
          ],
          "correctOptionIds": [
            "dd7649d9-19c7-4209-b043-1fca69c5c604",
            "0a7860ce-6642-49e8-9e32-7d8784beae52",
            "023626b1-d025-421d-871d-e1af8387bc79",
            "c81935a6-26fd-4175-84ee-a6271dd8063f",
            "087b074e-ec0d-4140-9cb3-f67ef72fe091",
            "85249799-7726-4e18-9754-052dec852365"
          ]
        }
      ]
    },
    "careerPath": {
      "challengeType": "careerPath",
      "title": "Jejak Karier",
      "description": "Tebak pemain dari riwayat transfernya",
      "questionCount": 10,
      "secondsPerQuestion": 25,
      "questions": [
        {
          "id": "pool-cp-1",
          "category": "Piala Dunia",
          "difficulty": "easy",
          "prompt": "Ini jejak karier siapa?",
          "clubs": [
            "Southampton",
            "Tottenham Hotspur",
            "Real Madrid",
            "Los Angeles FC"
          ],
          "displayAnswer": "Gareth Bale",
          "acceptedAnswers": [
            "Gareth Bale",
            "Bale",
            "გარეთ ბეილი",
            "Gareth",
            "ბეილი",
            "გარეთ",
            "გარეთ ბეილ",
            "ბეილ"
          ]
        },
        {
          "id": "pool-cp-2",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Ini jejak karier siapa?",
          "clubs": [
            "Schalke 04",
            "Werder Bremen",
            "Real Madrid",
            "Arsenal",
            "Fenerbahçe",
            "Başakşehir"
          ],
          "displayAnswer": "Mesut Özil",
          "acceptedAnswers": [
            "Mesut Özil",
            "Ozil",
            "Oezil",
            "მესუთ ოზილი",
            "Mesut",
            "ოზილი",
            "მესუთ",
            "მესუთ ოზილ",
            "ოზილ",
            "Mesut Oezil"
          ]
        },
        {
          "id": "pool-cp-3",
          "category": "Piala Dunia",
          "difficulty": "easy",
          "prompt": "Ini jejak karier siapa?",
          "clubs": [
            "Znicz Pruszków",
            "Lech Poznań",
            "Borussia Dortmund",
            "Bayern Munich",
            "Barcelona"
          ],
          "displayAnswer": "Robert Lewandowski",
          "acceptedAnswers": [
            "Robert Lewandowski",
            "Lewandowski",
            "Lewy",
            "რობერტ ლევანდოვსკი",
            "Robert",
            "ლევანდოვსკი",
            "რობერტ",
            "რობერტ ლევანდოვსკ",
            "ლევანდოვსკ"
          ]
        },
        {
          "id": "pool-cp-4",
          "category": "Piala Dunia",
          "difficulty": "easy",
          "prompt": "Ini jejak karier siapa?",
          "clubs": [
            "Barcelona",
            "Paris Saint-Germain",
            "Inter Miami"
          ],
          "displayAnswer": "Lionel Messi",
          "acceptedAnswers": [
            "Lionel Messi",
            "Messi",
            "LM10",
            "ლიონელ მესი",
            "Lionel",
            "მესი",
            "ლიონელ",
            "ლიონელ მეს",
            "მეს"
          ]
        },
        {
          "id": "pool-cp-5",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Ini jejak karier siapa?",
          "clubs": [
            "Genk",
            "Chelsea",
            "Werder Bremen",
            "VfL Wolfsburg",
            "Manchester City",
            "Napoli"
          ],
          "displayAnswer": "Kevin De Bruyne",
          "acceptedAnswers": [
            "Kevin De Bruyne",
            "De Bruyne",
            "KDB",
            "კევინ დე ბრუინი",
            "Bruyne",
            "Kevin",
            "დე ბრუინი",
            "ბრუინი",
            "კევინ",
            "კევინ დე ბრუინ",
            "დე ბრუინ",
            "ბრუინ"
          ]
        },
        {
          "id": "pool-cp-6",
          "category": "Piala Dunia",
          "difficulty": "easy",
          "prompt": "Ini jejak karier siapa?",
          "clubs": [
            "Birmingham City",
            "Borussia Dortmund",
            "Real Madrid"
          ],
          "displayAnswer": "Jude Bellingham",
          "acceptedAnswers": [
            "Jude Bellingham",
            "Bellingham",
            "ჯუდ ბელინგემი",
            "Jude",
            "ბელინგემი",
            "ჯუდ",
            "ჯუდ ბელინგემ",
            "ბელინგემ"
          ]
        },
        {
          "id": "pool-cp-7",
          "category": "Piala Dunia",
          "difficulty": "easy",
          "prompt": "Ini jejak karier siapa?",
          "clubs": [
            "Bryne",
            "Molde",
            "Red Bull Salzburg",
            "Borussia Dortmund",
            "Manchester City"
          ],
          "displayAnswer": "Erling Haaland",
          "acceptedAnswers": [
            "Erling Haaland",
            "Haaland",
            "ერლინგ ჰოლანდი",
            "Erling",
            "ჰოლანდი",
            "ერლინგ",
            "ერლინგ ჰოლანდ",
            "ჰოლანდ"
          ]
        },
        {
          "id": "pool-cp-8",
          "category": "Piala Dunia",
          "difficulty": "easy",
          "prompt": "Ini jejak karier siapa?",
          "clubs": [
            "Tottenham Hotspur",
            "Leyton Orient",
            "Millwall",
            "Leicester City",
            "Norwich City",
            "Bayern Munich"
          ],
          "displayAnswer": "Harry Kane",
          "acceptedAnswers": [
            "Harry Kane",
            "Kane",
            "ჰარი კეინი",
            "Harry",
            "კეინი",
            "ჰარი",
            "ჰარი კეინ",
            "კეინ",
            "ჰარ"
          ]
        },
        {
          "id": "pool-cp-9",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Ini jejak karier siapa?",
          "clubs": [
            "Bayern Munich",
            "Bayer Leverkusen",
            "Real Madrid"
          ],
          "displayAnswer": "Toni Kroos",
          "acceptedAnswers": [
            "Toni Kroos",
            "Kroos",
            "ტონი კროოსი",
            "Toni",
            "კროოსი",
            "ტონი",
            "ტონი კროოს",
            "კროოს",
            "ტონ"
          ]
        },
        {
          "id": "pool-cp-10",
          "category": "Piala Dunia",
          "difficulty": "easy",
          "prompt": "Ini jejak karier siapa?",
          "clubs": [
            "Dinamo Zagreb",
            "Zrinjski Mostar",
            "Inter Zaprešić",
            "Tottenham Hotspur",
            "Real Madrid"
          ],
          "displayAnswer": "Luka Modrić",
          "acceptedAnswers": [
            "Luka Modrić",
            "Modric",
            "ლუკა მოდრიჩი",
            "Luka",
            "მოდრიჩი",
            "ლუკა",
            "ლუკა მოდრიჩ",
            "მოდრიჩ"
          ]
        }
      ]
    },
    "highLow": {
      "challengeType": "highLow",
      "title": "Lebih Tinggi atau Lebih Rendah",
      "description": "Pilih nilai yang lebih tinggi agar rantaimu tetap berlanjut",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-hl-1",
          "category": "Piala Dunia",
          "difficulty": "medium",
          "prompt": "Siapa yang mencetak lebih banyak gol sepanjang sejarah Premier League? (Pemenang tetap bermain)",
          "statLabel": "Gol sepanjang sejarah Premier League",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Robin van Persie",
              "rightValue": 144
            },
            {
              "id": "m1",
              "leftName": "Michael Owen",
              "leftValue": 150,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m2",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Jermain Defoe",
              "rightValue": 162
            },
            {
              "id": "m3",
              "leftName": "Thierry Henry",
              "leftValue": 175,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            },
            {
              "id": "m4",
              "leftName": "Andrew Cole",
              "leftValue": 187,
              "rightName": "Sergio Agüero",
              "rightValue": 184
            }
          ]
        },
        {
          "id": "pool-hl-2",
          "category": "Piala Dunia",
          "difficulty": "easy",
          "prompt": "Siapa yang mencetak lebih banyak gol sepanjang sejarah Liga Champions UEFA? (Pemenang tetap bermain)",
          "statLabel": "Gol sepanjang sejarah Liga Champions UEFA",
          "matchups": [
            {
              "id": "m0",
              "leftName": "Ruud van Nistelrooy",
              "leftValue": 56,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m1",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Raúl",
              "rightValue": 71
            },
            {
              "id": "m2",
              "leftName": "Karim Benzema",
              "leftValue": 90,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m3",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Robert Lewandowski",
              "rightValue": 94
            },
            {
              "id": "m4",
              "leftName": "Lionel Messi",
              "leftValue": 129,
              "rightName": "Cristiano Ronaldo",
              "rightValue": 140
            }
          ]
        }
      ]
    },
    "putInOrder": {
      "challengeType": "putInOrder",
      "title": "Urutkan",
      "description": "Seret item ke urutan yang benar",
      "roundCount": 2,
      "itemsPerRound": 4,
      "rounds": [
        {
          "id": "pool-po-1",
          "category": "Serie A",
          "prompt": "Urutkan pemain-pemain ini berdasarkan jumlah penampilan mereka di Serie A sepanjang karier, mulai dari yang paling sedikit.",
          "direction": "asc",
          "items": [
            {
              "id": "d8a6a6b5-d699-4e52-86f7-e6a21ca07709",
              "label": "Gabriel Batistuta",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "9453f3c4-4681-48db-8b7d-aa133b0e0091",
              "label": "Alessandro Del Piero",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "3b147471-63f4-45a2-8071-418cbb618954",
              "label": "Francesco Totti",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "822ce937-06f4-442a-812c-52614b737f5b",
              "label": "Paolo Maldini",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-2",
          "category": "Piala Dunia Afrika Selatan 2010",
          "prompt": "Urutkan stadion Piala Dunia 2010 ini berdasarkan kapasitas resminya (terbesar hingga terkecil)",
          "direction": "desc",
          "items": [
            {
              "id": "015a242f-13db-4971-8327-c534aa3fc65f",
              "label": "Stadion Loftus Versfeld",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "e694e42b-f8ad-45d7-9382-50e4fd5b6233",
              "label": "Stadion Cape Town",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "6f926788-ec90-4fb0-8f37-efb61322da4d",
              "label": "Stadion Royal Bafokeng",
              "details": null,
              "emoji": null,
              "sortValue": 4
            },
            {
              "id": "078741dd-d88d-4163-bdbd-c1195a76b4a1",
              "label": "Soccer City",
              "details": null,
              "emoji": null,
              "sortValue": 1
            }
          ]
        },
        {
          "id": "pool-po-3",
          "category": "Ballon d'Or",
          "prompt": "Urutkan pemain ini berdasarkan tahun terakhir mereka meraih Ballon d'Or (Terbaru ke Terlama)",
          "direction": "desc",
          "items": [
            {
              "id": "d25f1f8c-373a-409c-89d5-230872bbf90e",
              "label": "Lionel Messi",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "2a3e26db-ccad-4710-8a5d-27dee1864d7c",
              "label": "Luka Modric",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "cc3e7b9a-b219-4b31-bc98-624dc18b78c7",
              "label": "Kaka",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "467b7bbb-2037-4953-8861-612ce03fb345",
              "label": "George Weah",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-4",
          "category": "Era 2010-an",
          "prompt": "Urutkan pemain ini berdasarkan total biaya transfer selama dekade 2010-an (Tertinggi ke Terendah)",
          "direction": "desc",
          "items": [
            {
              "id": "5aa5f0bc-1369-4822-ab92-109b63916d93",
              "label": "Neymar (ke PSG)",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "0691cb88-2082-42f6-9e88-f0ec21ad382b",
              "label": "Kylian Mbappe (ke PSG)",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "dde07dcb-64e9-4296-b3ea-996b4180fa62",
              "label": "Paul Pogba (ke Man Utd)",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "b0d919d8-19bf-48c3-a875-bb817a202598",
              "label": "Alisson Becker (ke Liverpool)",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        }
      ]
    }
  },
  "ar": {
    "trueFalse": {
      "challengeType": "trueFalse",
      "title": "صح أم خطأ",
      "description": "حدد ما إذا كانت كل عبارة عن كرة القدم صحيحة أم خاطئة",
      "questionCount": 10,
      "secondsPerQuestion": 15,
      "questions": [
        {
          "id": "pool-tf-1",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "لم يتأهل منتخب إيطاليا إلى كأس العالم 2022 في قطر.",
          "trueLabel": "صحيح",
          "falseLabel": "خطأ",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-2",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "سجل غاريث بيل هدفًا بضربة مقصية في نهائي دوري أبطال أوروبا 2018 أمام ليفربول.",
          "trueLabel": "صحيح",
          "falseLabel": "خطأ",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-3",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "شهدت النسخة الأولى من كأس العالم للرجال عام 1930 مشاركة 32 منتخبًا بالضبط.",
          "trueLabel": "صحيح",
          "falseLabel": "خطأ",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-4",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "فازت البرتغال بنهائي يورو 2016 رغم خروج كريستيانو رونالدو مصابًا في الشوط الأول.",
          "trueLabel": "صحيح",
          "falseLabel": "خطأ",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-5",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "البرازيل هي الدولة الوحيدة التي شاركت في جميع نسخ كأس العالم للرجال.",
          "trueLabel": "صحيح",
          "falseLabel": "خطأ",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-6",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "فاز زلاتان إبراهيموفيتش بلقب دوري أبطال أوروبا خلال لعبه مع برشلونة.",
          "trueLabel": "صحيح",
          "falseLabel": "خطأ",
          "correctAnswer": false
        },
        {
          "id": "pool-tf-7",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "فاز بيب غوارديولا بكأس أوروبا / دوري أبطال أوروبا لاعبًا ومدربًا مع برشلونة.",
          "trueLabel": "صحيح",
          "falseLabel": "خطأ",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-8",
          "category": "كأس العالم",
          "difficulty": "hard",
          "prompt": "فاز منتخب أوروغواي بكوبا أمريكا مرات أكثر من منتخب البرازيل.",
          "trueLabel": "صحيح",
          "falseLabel": "خطأ",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-9",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "فاز مانشستر سيتي بالدوري الإنجليزي الممتاز برصيد 100 نقطة بالضبط في موسم 2017-2018.",
          "trueLabel": "صحيح",
          "falseLabel": "خطأ",
          "correctAnswer": true
        },
        {
          "id": "pool-tf-10",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "لم يلعب الأسطورة البرازيلي بيليه كرة قدم احترافية مع أي نادٍ أوروبي.",
          "trueLabel": "صحيح",
          "falseLabel": "خطأ",
          "correctAnswer": true
        }
      ]
    },
    "clues": {
      "challengeType": "clues",
      "title": "من أنا؟",
      "description": "خمن اللاعب من خلال التلميحات — تلميحات أقل، نقاط أكثر",
      "questionCount": 5,
      "secondsPerClueStep": 12,
      "questions": [
        {
          "id": "pool-cl-1",
          "category": "كأس العالم",
          "difficulty": "medium",
          "displayAnswer": "كاكا",
          "acceptedAnswers": [
            "Kaka",
            "Ricardo Izecson dos Santos Leite",
            "კაკა",
            "რიკარდო იზეკსონ დოს სანტოს ლეიტე",
            "كاكا"
          ],
          "clues": [
            {
              "type": "text",
              "content": "بدأت مسيرتي في ساو باولو قبل الانتقال إلى أوروبا عام 2003."
            },
            {
              "type": "text",
              "content": "قدمت التمريرة الحاسمة المذهلة من مسافة بعيدة إلى هرنان كريسبو في نهائي دوري أبطال أوروبا 2005 في إسطنبول."
            },
            {
              "type": "text",
              "content": "فزت بجائزة أفضل لاعب في العالم من FIFA والكرة الذهبية عام 2007، وكنت آخر من فاز بها قبل حقبة ميسي ورونالدو."
            },
            {
              "type": "text",
              "content": "فزت بدوري أبطال أوروبا عام 2007 مع ميلان، ثم انتقلت إلى ريال مدريد عام 2009."
            },
            {
              "type": "text",
              "content": "أنا صانع ألعاب برازيلي ارتديت الرقم 22 مع ميلان والرقم 8 مع ريال مدريد، وأشتهر بمراوغاتي الرشيقة."
            }
          ]
        },
        {
          "id": "pool-cl-2",
          "category": "كأس العالم",
          "difficulty": "medium",
          "displayAnswer": "تشافي",
          "acceptedAnswers": [
            "Xavi",
            "Xavi Hernández",
            "Xavi Hernandez",
            "ჩავი",
            "ჩავი ერნანდესი",
            "تشافي"
          ],
          "clues": [
            {
              "type": "text",
              "content": "خضت مباراتي الأولى مع الفريق الأول لبرشلونة تحت قيادة لويس فان خال عام 1998."
            },
            {
              "type": "text",
              "content": "قدمت 20 تمريرة حاسمة في موسم واحد من الدوري الإسباني 2008-09، واختيرت أفضل لاعب في يورو 2008."
            },
            {
              "type": "text",
              "content": "كنت المايسترو الذي يضبط إيقاع أسلوب «تيكي تاكا» في برشلونة وإسبانيا."
            },
            {
              "type": "text",
              "content": "فزت بكأس العالم عام 2010 وببطولتي أوروبا متتاليتين عامي 2008 و2012."
            },
            {
              "type": "text",
              "content": "أنا لاعب وسط إسباني أسطوري ارتديت الرقم 6 مع برشلونة، ثم عدت لاحقًا لتدريب النادي."
            }
          ]
        },
        {
          "id": "pool-cl-3",
          "category": "كأس العالم",
          "difficulty": "medium",
          "displayAnswer": "صامويل إيتو",
          "acceptedAnswers": [
            "Samuel Eto'o",
            "სამუელ ეტო'ო",
            "Eto'o",
            "Samuel",
            "ეტო'ო",
            "სამუელ",
            "صامويل إيتو"
          ],
          "clues": [
            {
              "type": "text",
              "content": "تعاقد معي ريال مدريد لاعبًا شابًا، لكنني قضيت معظم وقتي معارًا قبل أن أتألق مع مايوركا."
            },
            {
              "type": "text",
              "content": "أنا اللاعب الوحيد في التاريخ الذي فاز بالثلاثية الأوروبية في موسمين متتاليين مع ناديين مختلفين (برشلونة عام 2009 وإنتر ميلان عام 2010)."
            },
            {
              "type": "text",
              "content": "سجلت في نهائيين منفصلين لدوري أبطال أوروبا (2006 و2009) مع برشلونة."
            },
            {
              "type": "text",
              "content": "فزت بجائزة أفضل لاعب أفريقي أربع مرات وبالميدالية الذهبية الأولمبية عام 2000."
            },
            {
              "type": "text",
              "content": "أنا مهاجم كاميروني أسطوري قُدت هجوم برشلونة وإنتر ميلان وتشيلسي."
            }
          ]
        },
        {
          "id": "pool-cl-4",
          "category": "كأس العالم",
          "difficulty": "medium",
          "displayAnswer": "فرانك ريبيري",
          "acceptedAnswers": [
            "Franck Ribery",
            "ფრანკ რიბერი",
            "Ribery",
            "Franck",
            "რიბერი",
            "ფრანკ",
            "ფრანკ რიბერ",
            "რიბერ",
            "فرانك ريبيري"
          ],
          "clues": [
            {
              "type": "text",
              "content": "لعبت مع بولوني وأليه وبريست وميتز وغلطة سراي قبل التوقيع لمارسيليا عام 2005."
            },
            {
              "type": "text",
              "content": "اختيرت أفضل لاعب فرنسي ثلاث مرات، وحللت ثالثًا في تصويت الكرة الذهبية لعام 2013."
            },
            {
              "type": "text",
              "content": "قضيت 12 موسمًا مع بايرن ميونخ، وفزت بـ9 ألقاب في الدوري الألماني وبدوري أبطال أوروبا عام 2013."
            },
            {
              "type": "text",
              "content": "شكلت شراكة الأجنحة الأسطورية «روبينيري» مع أريين روبن."
            },
            {
              "type": "text",
              "content": "أنا جناح فرنسي معروف بندبتي على الوجه وسرعتي الانفجارية وارتدائي الرقم 7 مع بايرن ميونخ."
            }
          ]
        },
        {
          "id": "pool-cl-5",
          "category": "كأس العالم",
          "difficulty": "medium",
          "displayAnswer": "دافيد فيا",
          "acceptedAnswers": [
            "David Villa",
            "დავიდ ვილია",
            "Villa",
            "David",
            "ვილია",
            "დავიდ",
            "دافيد فيا"
          ],
          "clues": [
            {
              "type": "text",
              "content": "بدأت مسيرتي مع سبورتينغ خيخون وريال سرقسطة قبل أن أتألق مع فالنسيا من 2005 إلى 2010."
            },
            {
              "type": "text",
              "content": "فزت بالحذاء الذهبي في يورو 2008 بتسجيل 4 أهداف، فيما فازت إسبانيا بالبطولة."
            },
            {
              "type": "text",
              "content": "سجلت 5 أهداف في كأس العالم 2010، ولعبت دورًا حاسمًا في فوز إسبانيا."
            },
            {
              "type": "text",
              "content": "انتقلت إلى برشلونة عام 2010 وسجلت هدفًا مقوسًا في نهائي دوري أبطال أوروبا 2011 أمام مانشستر يونايتد."
            },
            {
              "type": "text",
              "content": "أنا الهداف التاريخي لمنتخب إسبانيا برصيد 59 هدفًا، ولقبي «إل غواخي» (الفتى)."
            }
          ]
        }
      ]
    },
    "countdown": {
      "challengeType": "countdown",
      "title": "العد التنازلي",
      "description": "اذكر أكبر عدد ممكن من الإجابات الصحيحة قبل انتهاء الوقت",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-cd-1",
          "category": "كأس العالم",
          "prompt": "جميع القادة الذين رفعوا كأس العالم",
          "answerGroups": [
            {
              "id": "641e6dd4-60f6-4a3c-9ba1-702591b9333c",
              "display": "خوسيه نازاسي",
              "acceptedAnswers": [
                "Jose Nasazzi",
                "Nasazzi",
                "ხოსე ნასასი",
                "خوسيه نازاسي"
              ]
            },
            {
              "id": "787f3eb3-8e18-4b6f-8c37-00bab6dc2632",
              "display": "جانبييرو كومبي",
              "acceptedAnswers": [
                "Gianpiero Combi",
                "Combi",
                "ჯანპიერო კომბი",
                "جانبييرو كومبي"
              ]
            },
            {
              "id": "97a8b60c-f2f9-43bc-97b0-565cf7a23296",
              "display": "جوزيبي مياتزا",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა",
                "جوزيبي مياتزا"
              ]
            },
            {
              "id": "0f48bae0-e9af-4a52-a577-f29df25ac5db",
              "display": "أوبدوليو فاريلا",
              "acceptedAnswers": [
                "Obdulio Varela",
                "Varela",
                "ობდულიო ვარელა",
                "أوبدوليو فاريلا"
              ]
            },
            {
              "id": "4390dd50-8720-4453-a757-09937d27a500",
              "display": "فريتز فالتر",
              "acceptedAnswers": [
                "Fritz Walter",
                "Walter",
                "ფრიც ვალტერი",
                "فريتز فالتر"
              ]
            },
            {
              "id": "82294a5a-7626-4e60-9922-cb5ebce3a868",
              "display": "بيليني",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი",
                "بيليني"
              ]
            },
            {
              "id": "0ec7e730-261a-4156-bae5-92b24c2405f9",
              "display": "ماورو",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო",
                "ماورو"
              ]
            },
            {
              "id": "69809a40-8648-4d54-bacd-81ea14be10bf",
              "display": "بوبي مور",
              "acceptedAnswers": [
                "Bobby Moore",
                "Moore",
                "ბობი მური",
                "بوبي مور"
              ]
            },
            {
              "id": "4bf64e04-982d-4203-af3e-df1541fd6ec4",
              "display": "كارلوس ألبرتو",
              "acceptedAnswers": [
                "Carlos Alberto",
                "Carlos Alberto Torres",
                "კარლოს ალბერტო",
                "كارلوس ألبرتو"
              ]
            },
            {
              "id": "0b236c65-6209-4976-b315-e2173d40be8a",
              "display": "فرانز بيكنباور",
              "acceptedAnswers": [
                "Franz Beckenbauer",
                "Beckenbauer",
                "Der Kaiser",
                "ფრანც ბეკენბაუერი",
                "فرانز بيكنباور"
              ]
            },
            {
              "id": "7d445ceb-4765-4ada-9cea-efb2b40b10b3",
              "display": "دانييل باساريلا",
              "acceptedAnswers": [
                "Daniel Passarella",
                "Passarella",
                "დანიელ პასარელა",
                "دانييل باساريلا"
              ]
            },
            {
              "id": "0328c7b6-ad3e-4a91-ac20-68f5a039b49f",
              "display": "دينو زوف",
              "acceptedAnswers": [
                "Dino Zoff",
                "Zoff",
                "დინო ძოფი",
                "دينو زوف"
              ]
            },
            {
              "id": "d65a8d36-6dfd-4302-bd72-820689cb07e8",
              "display": "دييغو مارادونا",
              "acceptedAnswers": [
                "Diego Maradona",
                "Maradona",
                "El Diego",
                "დიეგო მარადონა",
                "دييغو مارادونا"
              ]
            },
            {
              "id": "30dbdf79-f4f7-4b39-a1c5-5822497cd20b",
              "display": "لوثار ماتيوس",
              "acceptedAnswers": [
                "Lothar Matthaus",
                "Matthaus",
                "ლოთარ მათეუსი",
                "لوثار ماتيوس"
              ]
            },
            {
              "id": "c2fe8b02-5551-4ef1-8b09-802f4d2bdc9b",
              "display": "دونغا",
              "acceptedAnswers": [
                "Dunga",
                "Carlos Caetano Bledorn Verri",
                "დუნგა",
                "دونغا"
              ]
            },
            {
              "id": "ccc447c4-a8b5-47f3-8dc3-a5ff70dd31dc",
              "display": "ديدييه ديشان",
              "acceptedAnswers": [
                "Didier Deschamps",
                "Deschamps",
                "დიდიე დეშამი",
                "ديدييه ديشان"
              ]
            },
            {
              "id": "2d4d3be7-cea9-481b-8a58-5296192ed5ce",
              "display": "كافو",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ",
                "كافو"
              ]
            },
            {
              "id": "40a23e8e-b060-4d17-ad8b-1157c3699b9e",
              "display": "فابيو كانافارو",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო",
                "فابيو كانافارو"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-2",
          "category": "كأس العالم",
          "prompt": "جميع اللاعبين الذين فازوا بكأس العالم مرتين أو أكثر",
          "answerGroups": [
            {
              "id": "a6802d9d-b9af-42c6-aaa1-3e4f369c4dc8",
              "display": "بيليه",
              "acceptedAnswers": [
                "Pele",
                "Edson Arantes do Nascimento",
                "პელე",
                "بيليه"
              ]
            },
            {
              "id": "8d65c7ca-8974-4379-bdf4-05345d9a2aa4",
              "display": "بيليني",
              "acceptedAnswers": [
                "Bellini",
                "Hilderaldo Bellini",
                "ბელინი",
                "بيليني"
              ]
            },
            {
              "id": "9a792ec4-4c8c-4220-99e2-420de24711a7",
              "display": "كافو",
              "acceptedAnswers": [
                "Cafu",
                "Marcos Evangelista de Morais",
                "კაფუ",
                "كافو"
              ]
            },
            {
              "id": "c9666d25-5400-4364-baf8-a83c093590dc",
              "display": "كاستيلو",
              "acceptedAnswers": [
                "Castilho",
                "Carlos Jose Castilho",
                "კასტილიო",
                "كاستيلو"
              ]
            },
            {
              "id": "2b86138e-3128-4b09-b4a3-bb7a83ca608a",
              "display": "ديدي",
              "acceptedAnswers": [
                "Didi",
                "Waldyr Pereira",
                "დიდი",
                "ديدي"
              ]
            },
            {
              "id": "c0e147e7-ed58-45ed-8489-acb3e1123320",
              "display": "جالما سانتوس",
              "acceptedAnswers": [
                "Djalma Santos",
                "Santos",
                "ჯალმა სანტოსი",
                "جالما سانتوس"
              ]
            },
            {
              "id": "b6cf6fc4-39ac-46ab-a0be-5dc76b798f9d",
              "display": "غارينشا",
              "acceptedAnswers": [
                "Garrincha",
                "Manuel Francisco dos Santos",
                "გარინჩა",
                "غارينشا"
              ]
            },
            {
              "id": "fd09e5c4-ff77-4d3e-ad27-621de3e336d9",
              "display": "جيلمار",
              "acceptedAnswers": [
                "Gilmar",
                "Gylmar dos Santos Neves",
                "ჟილმარი",
                "جيلمار"
              ]
            },
            {
              "id": "eb674d1a-116a-4783-85b4-70b49b562c64",
              "display": "ماورو",
              "acceptedAnswers": [
                "Mauro",
                "Mauro Ramos",
                "მაურო",
                "ماورو"
              ]
            },
            {
              "id": "95e22f8d-49f7-4ca1-94c0-c8b389eff7e5",
              "display": "نينتون سانتوس",
              "acceptedAnswers": [
                "Nilton Santos",
                "Santos",
                "ნილტონ სანტოსი",
                "نينتون سانتوس"
              ]
            },
            {
              "id": "f4250d72-0ff3-44c3-9c4e-54eada796605",
              "display": "بيبي",
              "acceptedAnswers": [
                "Pepe",
                "Jose Macia",
                "პეპე",
                "بيبي"
              ]
            },
            {
              "id": "ce92005b-b05e-4b0b-9c22-d517693e8d6d",
              "display": "رونالدو",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო",
                "رونالدو"
              ]
            },
            {
              "id": "bfa20c3b-49be-4232-9bea-92e532908593",
              "display": "فافا",
              "acceptedAnswers": [
                "Vava",
                "Edvaldo Izidio Neto",
                "ვავა",
                "فافا"
              ]
            },
            {
              "id": "492209b5-ae77-4a9c-ab31-3f81454a5a63",
              "display": "زاجالو",
              "acceptedAnswers": [
                "Zagallo",
                "Mario Zagallo",
                "ზაგალო",
                "زاجالو"
              ]
            },
            {
              "id": "e6891cd2-29d1-474f-88e6-082dd27aacbe",
              "display": "زيتو",
              "acceptedAnswers": [
                "Zito",
                "Jose Ely de Miranda",
                "ზიტო",
                "زيتو"
              ]
            },
            {
              "id": "033eaaa9-cc2e-4209-9623-11564432b647",
              "display": "جيوفاني فيراري",
              "acceptedAnswers": [
                "Giovanni Ferrari",
                "Ferrari",
                "ჯოვანი ფერარი",
                "جيوفاني فيراري"
              ]
            },
            {
              "id": "66e2eddc-3a38-4db7-9667-7ca6eeb92b55",
              "display": "غويدو ماسيتّي",
              "acceptedAnswers": [
                "Guido Masetti",
                "Masetti",
                "გუიდო მასეტი",
                "غويدو ماسيتّي"
              ]
            },
            {
              "id": "5ba9e187-1664-4637-8ed0-8a9712718342",
              "display": "جوزيبي مياتزا",
              "acceptedAnswers": [
                "Giuseppe Meazza",
                "Meazza",
                "ჯუზეპე მეაცა",
                "جوزيبي مياتزا"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-3",
          "category": "كأس العالم",
          "prompt": "جميع المنتخبات التي بلغت نصف نهائي كأس العالم FIFA منذ 2002",
          "answerGroups": [
            {
              "id": "03e9926b-1b45-4de5-a506-728ed530cdbe",
              "display": "البرازيل",
              "acceptedAnswers": [
                "Brazil",
                "ბრაზილია",
                "البرازيل"
              ]
            },
            {
              "id": "a025db72-e262-4ff0-adf9-412001d97e72",
              "display": "ألمانيا",
              "acceptedAnswers": [
                "Germany",
                "გერმანია",
                "ألمانيا"
              ]
            },
            {
              "id": "9bd41960-66bc-4d88-8e4c-9bbb67e57cc1",
              "display": "تركيا",
              "acceptedAnswers": [
                "Turkey",
                "თურქეთი",
                "تركيا"
              ]
            },
            {
              "id": "5168d3d6-042e-491d-94ed-cb955ea17ad6",
              "display": "كوريا الجنوبية",
              "acceptedAnswers": [
                "South Korea",
                "Korea Republic",
                "სამხრეთ კორეა",
                "كوريا الجنوبية"
              ]
            },
            {
              "id": "a6bdbdaf-a2b1-41ea-8ac4-b5a1734407f5",
              "display": "إيطاليا",
              "acceptedAnswers": [
                "Italy",
                "იტალია",
                "إيطاليا"
              ]
            },
            {
              "id": "d31e6eed-ec51-4b72-9566-e16a5bb6ca39",
              "display": "فرنسا",
              "acceptedAnswers": [
                "France",
                "საფრანგეთი",
                "فرنسا"
              ]
            },
            {
              "id": "f0856e5a-317a-4e23-84be-7cb31a3cafe4",
              "display": "البرتغال",
              "acceptedAnswers": [
                "Portugal",
                "პორტუგალია",
                "البرتغال"
              ]
            },
            {
              "id": "e9f42a16-feec-47e5-833e-e981d50c1d7d",
              "display": "إسبانيا",
              "acceptedAnswers": [
                "Spain",
                "ესპანეთი",
                "إسبانيا"
              ]
            },
            {
              "id": "3c1a2990-1847-459c-a4f6-52b082ebc6b9",
              "display": "هولندا",
              "acceptedAnswers": [
                "Netherlands",
                "ნიდერლანდები",
                "هولندا"
              ]
            },
            {
              "id": "371c42c6-18cc-4c3c-b730-401152f4b022",
              "display": "أوروغواي",
              "acceptedAnswers": [
                "Uruguay",
                "ურუგვაი",
                "أوروغواي"
              ]
            },
            {
              "id": "70619804-d46a-4120-acab-00e97b8095d1",
              "display": "الأرجنتين",
              "acceptedAnswers": [
                "Argentina",
                "არგენტინა",
                "الأرجنتين"
              ]
            },
            {
              "id": "e437d383-6847-4b69-bd7a-36d8303731b5",
              "display": "كرواتيا",
              "acceptedAnswers": [
                "Croatia",
                "ხორვატია",
                "كرواتيا"
              ]
            },
            {
              "id": "04d95f17-ea43-4c74-b5cf-68c58e3cb7bb",
              "display": "بلجيكا",
              "acceptedAnswers": [
                "Belgium",
                "ბელგია",
                "بلجيكا"
              ]
            },
            {
              "id": "a11d2b5b-4e85-4db4-bea9-e83be19d2df9",
              "display": "إنجلترا",
              "acceptedAnswers": [
                "England",
                "ინგლისი",
                "إنجلترا"
              ]
            },
            {
              "id": "02af830a-473d-4021-bd28-4a937a00ff50",
              "display": "المغرب",
              "acceptedAnswers": [
                "Morocco",
                "მაროკო",
                "المغرب"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-4",
          "category": "كأس العالم",
          "prompt": "جميع اللاعبين الذين سجلوا 3 أهداف أو أكثر في مباراة واحدة بكأس العالم FIFA منذ 1990",
          "answerGroups": [
            {
              "id": "71cd73b1-bd60-4f7a-a210-c97ad53bbc17",
              "display": "ميشيل",
              "acceptedAnswers": [
                "Michel",
                "Jose Miguel Gonzalez Martin del Campo",
                "მიჩელი",
                "ميشيل"
              ]
            },
            {
              "id": "f3a874ed-d2db-444a-8633-748a82dd2d3a",
              "display": "توماش سكوهرافي",
              "acceptedAnswers": [
                "Tomas Skuhravy",
                "Skuhravy",
                "ტომაშ სკუჰრავი",
                "توماش سكوهرافي"
              ]
            },
            {
              "id": "1c04b4e7-c43a-4685-a976-2c383c7d587e",
              "display": "أوليغ سالينكو",
              "acceptedAnswers": [
                "Oleg Salenko",
                "Salenko",
                "ოლეგ სალენკო",
                "أوليغ سالينكو"
              ]
            },
            {
              "id": "28769775-2ad7-4330-ae7e-d667718f8b28",
              "display": "غابرييل باتيستوتا",
              "acceptedAnswers": [
                "Gabriel Batistuta",
                "Batistuta",
                "Batigol",
                "გაბრიელ ბატისტუტა",
                "غابرييل باتيستوتا"
              ]
            },
            {
              "id": "fc76787c-f37a-4508-b640-0dbb29fb5237",
              "display": "باوليتا",
              "acceptedAnswers": [
                "Pauleta",
                "Pedro Pauleta",
                "პაულეტა",
                "باوليتا"
              ]
            },
            {
              "id": "9146a037-4053-460d-9db3-b8b2c5d08823",
              "display": "ميروسلاف كلوزه",
              "acceptedAnswers": [
                "Miroslav Klose",
                "Klose",
                "მიროსლავ კლოზე",
                "ميروسلاف كلوزه"
              ]
            },
            {
              "id": "771ab91c-1ee7-4069-8933-eac7fce62d5c",
              "display": "غونزالو هيغواين",
              "acceptedAnswers": [
                "Gonzalo Higuain",
                "Higuain",
                "Pipita",
                "გონსალო იგუაინი",
                "غونزالو هيغواين"
              ]
            },
            {
              "id": "cd719e68-aa1c-4c21-901b-33cc41b4d734",
              "display": "توماس مولر",
              "acceptedAnswers": [
                "Thomas Muller",
                "Muller",
                "თომას მიულერი",
                "توماس مولر"
              ]
            },
            {
              "id": "65891bc2-2c6f-4841-a2f1-5a3c36da0d4f",
              "display": "شيردان شاكيري",
              "acceptedAnswers": [
                "Xherdan Shaqiri",
                "Shaqiri",
                "ჯერდან შაქირი",
                "شيردان شاكيري"
              ]
            },
            {
              "id": "db19fae4-8921-4825-9ee0-c877a6d0cba6",
              "display": "كريستيانو رونالدو",
              "acceptedAnswers": [
                "Cristiano Ronaldo",
                "Ronaldo",
                "CR7",
                "კრიშტიანუ რონალდუ",
                "كريستيانو رونالدو"
              ]
            },
            {
              "id": "f30c1d95-1516-4c0a-87d9-345d8bc85d8c",
              "display": "هاري كين",
              "acceptedAnswers": [
                "Harry Kane",
                "Kane",
                "ჰარი კეინი",
                "هاري كين"
              ]
            },
            {
              "id": "ec58c3bf-e780-4865-be09-c48e4a2cf2a0",
              "display": "كيليان مبابي",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე",
                "كيليان مبابي"
              ]
            },
            {
              "id": "1c34274d-8cb1-4738-8db2-ba581bb4d22b",
              "display": "غونزالو راموس",
              "acceptedAnswers": [
                "Goncalo Ramos",
                "Ramos",
                "გონსალუ რამოსი",
                "غونزالو راموس"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-5",
          "category": "كأس العالم",
          "prompt": "جميع اللاعبين الذين سجلوا أهدافًا في نهائي كأس العالم FIFA منذ 1998",
          "answerGroups": [
            {
              "id": "4a90e271-6272-4452-8643-5599833a0540",
              "display": "زين الدين زيدان",
              "acceptedAnswers": [
                "Zinedine Zidane",
                "Zidane",
                "Zizou",
                "ზინედინ ზიდანი",
                "زين الدين زيدان"
              ]
            },
            {
              "id": "1fd7a05a-9f15-4c1d-8428-a7b41c8e0403",
              "display": "إيمانويل بيتي",
              "acceptedAnswers": [
                "Emmanuel Petit",
                "Petit",
                "ემანუელ პეტი",
                "إيمانويل بيتي"
              ]
            },
            {
              "id": "101b0e9e-1fc7-4d74-9b85-e9a6b1242a3b",
              "display": "رونالدو",
              "acceptedAnswers": [
                "Ronaldo",
                "Ronaldo Nazario",
                "R9",
                "რონალდო",
                "رونالدو"
              ]
            },
            {
              "id": "a9dea5f5-eb89-467b-b795-7cd63bec623a",
              "display": "ماركو ماتيراتزي",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი",
                "ماركو ماتيراتزي"
              ]
            },
            {
              "id": "fbcafd6c-5d83-42c7-9b5c-3600ecaa0d2a",
              "display": "أندريس إنييستا",
              "acceptedAnswers": [
                "Andres Iniesta",
                "Iniesta",
                "ანდრეს ინიესტა",
                "أندريس إنييستا"
              ]
            },
            {
              "id": "05889171-f733-488d-a682-5b2dc882bb58",
              "display": "ماريو غوتزه",
              "acceptedAnswers": [
                "Mario Gotze",
                "Gotze",
                "მარიო გიოტცე",
                "ماريو غوتزه"
              ]
            },
            {
              "id": "cf222d7a-b66b-4573-a3ca-97001d8151c6",
              "display": "ماريو ماندجوكيتش",
              "acceptedAnswers": [
                "Mario Mandzukic",
                "Mandzukic",
                "მარიო მანჯუკიჩი",
                "ماريو ماندجوكيتش"
              ]
            },
            {
              "id": "fab16a9e-bbe4-4036-b1a1-9fba802eaf66",
              "display": "إيفان بيريشيتش",
              "acceptedAnswers": [
                "Ivan Perisic",
                "Perisic",
                "ივან პერიშიჩი",
                "إيفان بيريشيتش"
              ]
            },
            {
              "id": "907a34c0-9175-42c9-a5b7-7295a06dc23a",
              "display": "أنطوان غريزمان",
              "acceptedAnswers": [
                "Antoine Griezmann",
                "Griezmann",
                "ანტუან გრიზმანი",
                "أنطوان غريزمان"
              ]
            },
            {
              "id": "5030357d-e1d9-45d1-a8f5-30290874fc2a",
              "display": "بول بوغبا",
              "acceptedAnswers": [
                "Paul Pogba",
                "Pogba",
                "პოლ პოგბა",
                "بول بوغبا"
              ]
            },
            {
              "id": "34d9a023-1d08-4228-a511-27779f045fba",
              "display": "كيليان مبابي",
              "acceptedAnswers": [
                "Kylian Mbappe",
                "Mbappe",
                "კილიან მბაპე",
                "كيليان مبابي"
              ]
            },
            {
              "id": "90b4aaa7-b31b-4015-88e7-61c0da99f1a6",
              "display": "ليونيل ميسي",
              "acceptedAnswers": [
                "Lionel Messi",
                "Messi",
                "Leo Messi",
                "ლიონელ მესი",
                "ليونيل ميسي"
              ]
            },
            {
              "id": "444c701e-244e-4cdf-8de6-87c919d76cc4",
              "display": "أنخيل دي ماريا",
              "acceptedAnswers": [
                "Angel Di Maria",
                "Di Maria",
                "ანხელ დი მარია",
                "أنخيل دي ماريا"
              ]
            }
          ]
        },
        {
          "id": "pool-cd-6",
          "category": "كأس العالم",
          "prompt": "جميع اللاعبين الذين شاركوا في نهائي كأس العالم FIFA 2006",
          "answerGroups": [
            {
              "id": "761f7add-4219-4682-b99a-3570d8fb51c6",
              "display": "جانلويجي بوفون",
              "acceptedAnswers": [
                "Gianluigi Buffon",
                "Buffon",
                "Gigi Buffon",
                "ჯანლუიჯი ბუფონი",
                "جانلويجي بوفون"
              ]
            },
            {
              "id": "aa05d9e9-abb4-4e90-a310-298f297ec57c",
              "display": "جانلوكا زامبروتا",
              "acceptedAnswers": [
                "Gianluca Zambrotta",
                "Zambrotta",
                "ჯანლუკა ძამბროტა",
                "جانلوكا زامبروتا"
              ]
            },
            {
              "id": "04f12dd5-c4bc-4a83-b5e8-aa675a666545",
              "display": "فابيو كانافارو",
              "acceptedAnswers": [
                "Fabio Cannavaro",
                "Cannavaro",
                "ფაბიო კანავარო",
                "فابيو كانافارو"
              ]
            },
            {
              "id": "4223940f-ca69-419e-bff4-8488f509b03e",
              "display": "ماركو ماتيراتزي",
              "acceptedAnswers": [
                "Marco Materazzi",
                "Materazzi",
                "Matrix",
                "მარკო მატერაცი",
                "ماركو ماتيراتزي"
              ]
            },
            {
              "id": "63269df2-6d7e-4e67-8ee7-fed83fc1153d",
              "display": "فابيو غروسو",
              "acceptedAnswers": [
                "Fabio Grosso",
                "Grosso",
                "ფაბიო გროსო",
                "فابيو غروسو"
              ]
            },
            {
              "id": "0e785189-efec-44ed-b9fc-a5e5cf18f725",
              "display": "ماورو كامورانيزي",
              "acceptedAnswers": [
                "Mauro Camoranesi",
                "Camoranesi",
                "მაურო კამორანეზი",
                "ماورو كامورانيزي"
              ]
            },
            {
              "id": "88c61f53-3f51-406d-8a00-1d9197022777",
              "display": "جينارو غاتوزو",
              "acceptedAnswers": [
                "Gennaro Gattuso",
                "Gattuso",
                "Rino Gattuso",
                "ჯენარო გატუზო",
                "جينارو غاتوزو"
              ]
            },
            {
              "id": "f868f04f-e985-4f22-8a54-ac3d345ed2e8",
              "display": "أندريا بيرلو",
              "acceptedAnswers": [
                "Andrea Pirlo",
                "Pirlo",
                "ანდრეა პირლო",
                "أندريا بيرلو"
              ]
            },
            {
              "id": "a2ec8927-287d-4a97-80bd-e7a7e8f8c6f9",
              "display": "سيموني بيروتا",
              "acceptedAnswers": [
                "Simone Perrotta",
                "Perrotta",
                "სიმონე პეროტა",
                "سيموني بيروتا"
              ]
            },
            {
              "id": "d6218bca-f2a6-4999-a38c-ae1f060248d1",
              "display": "فرانشيسكو توتي",
              "acceptedAnswers": [
                "Francesco Totti",
                "Totti",
                "ფრანჩესკო ტოტი",
                "فرانشيسكو توتي"
              ]
            },
            {
              "id": "8f80ea91-79d6-4278-be46-3c8e9b475419",
              "display": "لوكا توني",
              "acceptedAnswers": [
                "Luca Toni",
                "Toni",
                "ლუკა ტონი",
                "لوكا توني"
              ]
            },
            {
              "id": "84f67da4-aacc-497e-aff2-1be764a3e97b",
              "display": "دانييلي دي روسي",
              "acceptedAnswers": [
                "Daniele De Rossi",
                "De Rossi",
                "დანიელე დე როსი",
                "دانييلي دي روسي"
              ]
            },
            {
              "id": "8a9e86f1-3914-4de2-a27a-c73465fc28ba",
              "display": "فينتشنزو ياكوينتا",
              "acceptedAnswers": [
                "Vincenzo Iaquinta",
                "Iaquinta",
                "ვინჩენცო იაკვინტა",
                "فينتشنزو ياكوينتا"
              ]
            },
            {
              "id": "7934f4d9-1578-4d85-aa61-0f17611038c2",
              "display": "أليساندرو ديل بييرو",
              "acceptedAnswers": [
                "Alessandro Del Piero",
                "Del Piero",
                "ალესანდრო დელ პიერო",
                "أليساندرو ديل بييرو"
              ]
            },
            {
              "id": "fc938b4d-eb41-446e-82fc-032efa8f707f",
              "display": "فابيان بارتيز",
              "acceptedAnswers": [
                "Fabien Barthez",
                "Barthez",
                "ფაბიენ ბარტეზი",
                "فابيان بارتيز"
              ]
            },
            {
              "id": "0fa2d341-21cd-4fea-95f7-50d3742bdb0e",
              "display": "ويلي سانيول",
              "acceptedAnswers": [
                "Willy Sagnol",
                "Sagnol",
                "ვილი სანიოლი",
                "ويلي سانيول"
              ]
            },
            {
              "id": "b52d06b4-269e-4a1b-8ef8-f699d7bcaa55",
              "display": "ليليان تورام",
              "acceptedAnswers": [
                "Lilian Thuram",
                "Thuram",
                "ლილიან ტიურამი",
                "ليليان تورام"
              ]
            },
            {
              "id": "daabef11-4158-404a-919c-1e26e7c841d3",
              "display": "ويليام غالاس",
              "acceptedAnswers": [
                "William Gallas",
                "Gallas",
                "უილიამ გალასი",
                "ويليام غالاس"
              ]
            }
          ]
        }
      ]
    },
    "imposter": {
      "challengeType": "imposter",
      "title": "الدخيل",
      "description": "اختر كل الإجابات الصحيحة — وتجنب الدخلاء",
      "questionCount": 10,
      "secondsPerQuestion": 30,
      "questions": [
        {
          "id": "pool-im-1",
          "category": "الدخيل",
          "difficulty": "hard",
          "prompt": "أي من هؤلاء اللاعبين حطم رسميًا الرقم القياسي لأعلى رسوم انتقال في تاريخ كرة القدم خلال مسيرته؟",
          "options": [
            {
              "id": "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
              "text": "نيمار"
            },
            {
              "id": "8345d674-8713-4e71-9e71-33ad6fc41ca7",
              "text": "بول بوغبا"
            },
            {
              "id": "2082e185-aab4-4331-a5d4-07d00b36971d",
              "text": "غاريث بيل"
            },
            {
              "id": "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
              "text": "كريستيانو رونالدو"
            },
            {
              "id": "8ef2ce16-488b-4ca1-ba94-db25b816de94",
              "text": "زين الدين زيدان"
            },
            {
              "id": "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0",
              "text": "لويس فيغو"
            },
            {
              "id": "855e1a76-3e79-4234-bffb-0ea77304e4b4",
              "text": "كيليان مبابي"
            },
            {
              "id": "0ff5663a-f4c1-419c-b122-e1f89c0a1d41",
              "text": "ليونيل ميسي"
            },
            {
              "id": "8c7b9499-8d9f-483a-9d7a-6d2927abddcd",
              "text": "إرلينغ هالاند"
            },
            {
              "id": "f601f5af-ad31-4b7e-8a5f-a1cfaa647920",
              "text": "كيفن دي بروين"
            }
          ],
          "correctOptionIds": [
            "cd283be0-4a85-4f8e-868e-fb1af1f87e01",
            "8345d674-8713-4e71-9e71-33ad6fc41ca7",
            "2082e185-aab4-4331-a5d4-07d00b36971d",
            "278c1e03-bf9c-4315-9aeb-dc159d57f8d7",
            "8ef2ce16-488b-4ca1-ba94-db25b816de94",
            "d6e9d49e-447e-4e3c-a9fd-fb9e4aea76c0"
          ]
        },
        {
          "id": "pool-im-2",
          "category": "الدخيل",
          "difficulty": "hard",
          "prompt": "أي من هؤلاء اللاعبين فاز بجائزة FIFA بوشكاش لأجمل هدف في العام؟",
          "options": [
            {
              "id": "1e941467-d22d-4788-883b-9005a09b9a31",
              "text": "كريستيانو رونالدو"
            },
            {
              "id": "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
              "text": "نيمار"
            },
            {
              "id": "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
              "text": "زلاتان إبراهيموفيتش"
            },
            {
              "id": "9231e525-b0ee-410d-88f1-ac4b589b85b3",
              "text": "خاميس رودريغيز"
            },
            {
              "id": "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
              "text": "أوليفييه جيرو"
            },
            {
              "id": "8b5e358c-ad2e-47c8-9b3e-dc79d2268330",
              "text": "محمد صلاح"
            },
            {
              "id": "971c0f5d-f7ef-47c9-b49e-fdf3e216ff0a",
              "text": "ليونيل ميسي"
            },
            {
              "id": "209cc029-54cf-42b0-a3c7-5b97ac0f2a76",
              "text": "واين روني"
            },
            {
              "id": "c256f0bd-d46e-466e-acb9-82aee2b4f932",
              "text": "غاريث بيل"
            },
            {
              "id": "f9192ce0-99cb-48d9-95de-9c5c8abaefdc",
              "text": "لويس سواريز"
            }
          ],
          "correctOptionIds": [
            "1e941467-d22d-4788-883b-9005a09b9a31",
            "48c0af0a-a39b-4bf3-8ab0-7a3a5fda9829",
            "3cb4d290-d83e-4034-bf2d-f738cb58d1c2",
            "9231e525-b0ee-410d-88f1-ac4b589b85b3",
            "bb3e30e8-67c7-42d0-9aa8-e2c6889ff6e9",
            "8b5e358c-ad2e-47c8-9b3e-dc79d2268330"
          ]
        },
        {
          "id": "pool-im-3",
          "category": "الدخيل",
          "difficulty": "medium",
          "prompt": "أي من هؤلاء اللاعبين شارك في مباريات رسمية مع الفريق الأول لكل من تشيلسي وأرسنال؟",
          "options": [
            {
              "id": "6b08478e-c982-43b6-8376-c7c221b97bdc",
              "text": "أي من هؤلاء اللاعبين شارك في مباريات رسمية مع الفريق الأول لتشيلسي وأرسنال؟"
            },
            {
              "id": "6f109426-07e3-48c9-99af-b5d14695e83a",
              "text": "بيتر تشيك"
            },
            {
              "id": "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
              "text": "أوليفييه جيرو"
            },
            {
              "id": "221f11ba-53da-4bc3-9417-79b799351963",
              "text": "سيسك فابريغاس"
            },
            {
              "id": "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
              "text": "بيير إيميريك أوباميانغ"
            },
            {
              "id": "4bca8460-be51-4e6b-92c8-5d33cffcee0d",
              "text": "كاي هافيرتز"
            },
            {
              "id": "5460a318-e4b8-4491-914d-9e504b4f18eb",
              "text": "إيدين هازارد"
            },
            {
              "id": "dc055843-a012-4f1a-9464-5c83da11c5b2",
              "text": "فرانك لامبارد"
            },
            {
              "id": "22998b99-33b7-405e-911b-b68eee1ac8c0",
              "text": "مسعود أوزيل"
            },
            {
              "id": "30b280ed-1957-4d4d-a4f5-38fea489a124",
              "text": "أليكسيس سانشيز"
            }
          ],
          "correctOptionIds": [
            "6b08478e-c982-43b6-8376-c7c221b97bdc",
            "6f109426-07e3-48c9-99af-b5d14695e83a",
            "e43b1bb1-d234-4159-8fca-a1d2ee720d0a",
            "221f11ba-53da-4bc3-9417-79b799351963",
            "fb42f673-b1a7-46e8-8d2c-bf19447cf350",
            "4bca8460-be51-4e6b-92c8-5d33cffcee0d"
          ]
        },
        {
          "id": "pool-im-4",
          "category": "الدخيل",
          "difficulty": "medium",
          "prompt": "أي من هؤلاء اللاعبين سجل 50 هدفًا رسميًا أو أكثر لمنتخب بلاده الأول؟",
          "options": [
            {
              "id": "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
              "text": "كريستيانو رونالدو"
            },
            {
              "id": "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
              "text": "ليونيل ميسي"
            },
            {
              "id": "ce07e566-501e-49e9-a084-6bca158b0ccd",
              "text": "روبرت ليفاندوفسكي"
            },
            {
              "id": "f3062504-1861-4a55-9e62-07cfdd1d2db3",
              "text": "روميلو لوكاكو"
            },
            {
              "id": "88222b36-997c-4665-8aa1-2cfd4b7969ff",
              "text": "هاري كين"
            },
            {
              "id": "202215ba-d933-41db-8f1d-9f3b8646bcc6",
              "text": "نيمار"
            },
            {
              "id": "5b65f1c5-a06a-40bf-a903-e017e4476f33",
              "text": "كريم بنزيما"
            },
            {
              "id": "23efa1b9-3f20-4b54-8e4a-222ae6d6f90f",
              "text": "سيرخيو أغويرو"
            },
            {
              "id": "0b25bd03-0772-4bff-bffe-27e2e4918b30",
              "text": "إيدين هازارد"
            },
            {
              "id": "bb5a3905-c255-4b67-ba47-6da2454fc87c",
              "text": "دييغو مارادونا"
            }
          ],
          "correctOptionIds": [
            "75fe5d1a-6655-4114-ae51-71ce9e5b6bdc",
            "7b0444f8-ce9c-44fb-962a-94ecb93dddf0",
            "ce07e566-501e-49e9-a084-6bca158b0ccd",
            "f3062504-1861-4a55-9e62-07cfdd1d2db3",
            "88222b36-997c-4665-8aa1-2cfd4b7969ff",
            "202215ba-d933-41db-8f1d-9f3b8646bcc6"
          ]
        },
        {
          "id": "pool-im-5",
          "category": "الدخيل",
          "difficulty": "hard",
          "prompt": "أي من هؤلاء اللاعبين فاز بالكرة الذهبية أثناء لعبه لريال مدريد؟",
          "options": [
            {
              "id": "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
              "text": "كريستيانو رونالدو"
            },
            {
              "id": "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
              "text": "لوكا مودريتش"
            },
            {
              "id": "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
              "text": "كريم بنزيما"
            },
            {
              "id": "3373a54d-5c3b-43e3-a198-d231f6f5103a",
              "text": "لويس فيغو"
            },
            {
              "id": "ba6c9db0-b437-45e5-9d7b-e49062124e06",
              "text": "رونالدو نازاريو"
            },
            {
              "id": "80d51981-d426-4ccf-904e-e6c6a0cff56a",
              "text": "فابيو كانافارو"
            },
            {
              "id": "7c35cd7c-3794-420a-b138-d5960509f0b0",
              "text": "زين الدين زيدان"
            },
            {
              "id": "36a0e56d-44c7-491c-9487-eb67d28a9b26",
              "text": "كاكا"
            },
            {
              "id": "81b9afd7-8b48-4585-a04a-66ab87ec1540",
              "text": "راؤول"
            },
            {
              "id": "f3b6e339-ad21-40ec-aad9-c14f21f97ce8",
              "text": "غاريث بيل"
            }
          ],
          "correctOptionIds": [
            "c2a2bcef-29e4-43e8-a001-7ea0258e701d",
            "6f6fcb16-b42b-4dde-876e-3e66b66e6746",
            "14dc6772-e3c7-4695-bfe8-4ecd6d72f115",
            "3373a54d-5c3b-43e3-a198-d231f6f5103a",
            "ba6c9db0-b437-45e5-9d7b-e49062124e06",
            "80d51981-d426-4ccf-904e-e6c6a0cff56a"
          ]
        },
        {
          "id": "pool-im-6",
          "category": "الدخيل",
          "difficulty": "hard",
          "prompt": "أي من هؤلاء اللاعبين سجل هدفًا لليفربول في نهائي دوري أبطال أوروبا؟",
          "options": [
            {
              "id": "86e4998d-4799-4cf1-a04d-0c124335b490",
              "text": "ستيفن جيرارد"
            },
            {
              "id": "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
              "text": "تشابي ألونسو"
            },
            {
              "id": "fc83e7da-54d8-42e4-93bc-5dcf78870902",
              "text": "فلاديمير شميتسر"
            },
            {
              "id": "23776345-2186-469a-bdd0-f12af53ca238",
              "text": "محمد صلاح"
            },
            {
              "id": "65f09cd2-5a27-49fc-b32a-b44e96126236",
              "text": "ديوغو جوتا"
            },
            {
              "id": "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47",
              "text": "ساديو ماني"
            },
            {
              "id": "c569d08d-5fb2-478d-b6d1-4b8d48b78a17",
              "text": "روبرتو فيرمينو"
            },
            {
              "id": "5879509b-72ac-42b8-bb12-6832d49d0ec3",
              "text": "فرناندو توريس"
            },
            {
              "id": "1b42316a-9565-4ac4-a9e0-e66ee915715a",
              "text": "لويس سواريز"
            },
            {
              "id": "e11e081e-4cbf-41a3-8ed6-782653ffc317",
              "text": "مايكل أوين"
            }
          ],
          "correctOptionIds": [
            "86e4998d-4799-4cf1-a04d-0c124335b490",
            "cbce1a7f-d147-413a-8e70-3a2db3d792a0",
            "fc83e7da-54d8-42e4-93bc-5dcf78870902",
            "23776345-2186-469a-bdd0-f12af53ca238",
            "65f09cd2-5a27-49fc-b32a-b44e96126236",
            "51b55aaa-c0ee-4bf9-bb9c-ab7db80f3e47"
          ]
        },
        {
          "id": "pool-im-7",
          "category": "الدخيل",
          "difficulty": "medium",
          "prompt": "أي من هذه الأندية فاز بالدوري الإنجليزي الممتاز منذ انطلاقه بصيغته الجديدة في موسم 1992/93؟",
          "options": [
            {
              "id": "db293312-8add-438e-94d4-79052af8761f",
              "text": "بلاكبيرن روفرز"
            },
            {
              "id": "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
              "text": "ليستر سيتي"
            },
            {
              "id": "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
              "text": "تشيلسي"
            },
            {
              "id": "11e8c495-80b3-4319-be48-ce20ab4b80d6",
              "text": "مانشستر سيتي"
            },
            {
              "id": "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
              "text": "أرسنال"
            },
            {
              "id": "89310ddd-157b-4d0d-8a1b-ff892c086273",
              "text": "ليفربول"
            },
            {
              "id": "893d9e78-6ea4-49a2-b453-6214fa5cd9ed",
              "text": "نيوكاسل يونايتد"
            },
            {
              "id": "875f7e24-76e7-43a9-a417-8a6e93b2ed7b",
              "text": "توتنهام هوتسبير"
            },
            {
              "id": "17d3f902-c6c8-4a12-a2ce-beb729941ac0",
              "text": "أستون فيلا"
            },
            {
              "id": "b79019a1-6b6a-47c5-b681-f511d530153f",
              "text": "إيفرتون"
            }
          ],
          "correctOptionIds": [
            "db293312-8add-438e-94d4-79052af8761f",
            "a94d081b-38c8-44cb-ba52-a4aa15dff7ef",
            "9844b8d9-eaf0-4e82-9357-a158d0ab5a7e",
            "11e8c495-80b3-4319-be48-ce20ab4b80d6",
            "67e686c9-4d25-4e08-8102-6d7b9ebe7a15",
            "89310ddd-157b-4d0d-8a1b-ff892c086273"
          ]
        },
        {
          "id": "pool-im-8",
          "category": "الدخيل",
          "difficulty": "hard",
          "prompt": "أي من هؤلاء اللاعبين فاز بجائزة الفتى الذهبي الأوروبية؟",
          "options": [
            {
              "id": "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
              "text": "واين روني"
            },
            {
              "id": "d5065fb1-e01e-4fb7-a303-05081ecc936d",
              "text": "ليونيل ميسي"
            },
            {
              "id": "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
              "text": "كيليان مبابي"
            },
            {
              "id": "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
              "text": "إرلينغ هالاند"
            },
            {
              "id": "71e512eb-dcb6-41f9-8a99-e781a0864271",
              "text": "بيدري"
            },
            {
              "id": "3b2ca30a-c068-4fca-8811-423f7a7d0c63",
              "text": "جود بيلينغهام"
            },
            {
              "id": "df25562a-cfad-496d-9513-743d0437a904",
              "text": "كريستيانو رونالدو"
            },
            {
              "id": "973489f8-7600-4ce8-b689-fe8733c29840",
              "text": "نيمار"
            },
            {
              "id": "ebb960ef-f3da-456a-96cc-f3f03c1e85f2",
              "text": "هاري كين"
            },
            {
              "id": "577bdb16-e146-43b8-8838-87e3ad803754",
              "text": "كيفن دي بروين"
            }
          ],
          "correctOptionIds": [
            "91aa0c4d-f7ec-4902-991f-c4569d2c63bf",
            "d5065fb1-e01e-4fb7-a303-05081ecc936d",
            "bb9e6db3-0a78-4be9-9c91-18049febeaa7",
            "21e4a79e-85bb-4bb1-a248-88b10f8152d5",
            "71e512eb-dcb6-41f9-8a99-e781a0864271",
            "3b2ca30a-c068-4fca-8811-423f7a7d0c63"
          ]
        },
        {
          "id": "pool-im-9",
          "category": "الدخيل",
          "difficulty": "easy",
          "prompt": "أي من هؤلاء اللاعبين شارك رسميًا في مباراة رسمية مع أرسنال؟",
          "options": [
            {
              "id": "159c9f94-2e3b-42fb-b1c2-1c159896842d",
              "text": "سيسك فابريغاس"
            },
            {
              "id": "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
              "text": "روبن فان بيرسي"
            },
            {
              "id": "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
              "text": "أي من هؤلاء اللاعبين شارك في مباريات رسمية مع الفريق الأول لتشيلسي وأرسنال؟"
            },
            {
              "id": "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
              "text": "سمير نصري"
            },
            {
              "id": "d204d645-b169-45b6-b923-188033a60b07",
              "text": "أوليفييه جيرو"
            },
            {
              "id": "6793ba14-c1ef-4432-a891-cecf3d210832",
              "text": "أليكسيس سانشيز"
            },
            {
              "id": "e0b71616-2ff1-4cc3-af4a-20256fd12a11",
              "text": "غاريث بيل"
            },
            {
              "id": "a1ff7a09-866f-4c04-b7ee-454ef1c38c07",
              "text": "لوكا مودريتش"
            },
            {
              "id": "cca56fc4-9811-43b4-bfdd-a264323f38b6",
              "text": "إيدين هازارد"
            },
            {
              "id": "f3075652-7e6c-48a2-b909-603c9f2bc905",
              "text": "كيفن دي بروين"
            }
          ],
          "correctOptionIds": [
            "159c9f94-2e3b-42fb-b1c2-1c159896842d",
            "aa263574-b7f4-4ca9-ad3d-52caa13b60ed",
            "bbcb32be-beaa-4fb7-a9cb-500aa7cb69a4",
            "5b884a4d-53fd-4f7e-b879-2d98b62362f4",
            "d204d645-b169-45b6-b923-188033a60b07",
            "6793ba14-c1ef-4432-a891-cecf3d210832"
          ]
        },
        {
          "id": "pool-im-10",
          "category": "الدخيل",
          "difficulty": "medium",
          "prompt": "أي من هذه المنتخبات فاز ببطولة أمم أوروبا؟",
          "options": [
            {
              "id": "dd7649d9-19c7-4209-b043-1fca69c5c604",
              "text": "إيطاليا"
            },
            {
              "id": "0a7860ce-6642-49e8-9e32-7d8784beae52",
              "text": "البرتغال"
            },
            {
              "id": "023626b1-d025-421d-871d-e1af8387bc79",
              "text": "هولندا"
            },
            {
              "id": "c81935a6-26fd-4175-84ee-a6271dd8063f",
              "text": "اليونان"
            },
            {
              "id": "087b074e-ec0d-4140-9cb3-f67ef72fe091",
              "text": "الدنمارك"
            },
            {
              "id": "85249799-7726-4e18-9754-052dec852365",
              "text": "إسبانيا"
            },
            {
              "id": "74c71a4d-3b05-4690-93a3-a61ecc9ae098",
              "text": "إنجلترا"
            },
            {
              "id": "bee6aa86-fa7d-4e22-beae-4bde2962a19a",
              "text": "بلجيكا"
            },
            {
              "id": "2d36cf35-d987-42aa-a672-4e7a99f8fce5",
              "text": "كرواتيا"
            },
            {
              "id": "2225dfa8-2a85-4cd7-b249-0d9a923804db",
              "text": "السويد"
            }
          ],
          "correctOptionIds": [
            "dd7649d9-19c7-4209-b043-1fca69c5c604",
            "0a7860ce-6642-49e8-9e32-7d8784beae52",
            "023626b1-d025-421d-871d-e1af8387bc79",
            "c81935a6-26fd-4175-84ee-a6271dd8063f",
            "087b074e-ec0d-4140-9cb3-f67ef72fe091",
            "85249799-7726-4e18-9754-052dec852365"
          ]
        }
      ]
    },
    "careerPath": {
      "challengeType": "careerPath",
      "title": "مسيرة اللاعب",
      "description": "خمن اللاعب من سجل انتقالاته",
      "questionCount": 10,
      "secondsPerQuestion": 25,
      "questions": [
        {
          "id": "pool-cp-1",
          "category": "كأس العالم",
          "difficulty": "easy",
          "prompt": "لمن هذه المسيرة الاحترافية؟",
          "clubs": [
            "ساوثهامبتون",
            "توتنهام هوتسبير",
            "ريال مدريد",
            "لوس أنجلوس إف سي"
          ],
          "displayAnswer": "غاريث بيل",
          "acceptedAnswers": [
            "Gareth Bale",
            "Bale",
            "გარეთ ბეილი",
            "Gareth",
            "ბეილი",
            "გარეთ",
            "გარეთ ბეილ",
            "ბეილ",
            "غاريث بيل"
          ]
        },
        {
          "id": "pool-cp-2",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "لمن هذه المسيرة الاحترافية؟",
          "clubs": [
            "شالكه 04",
            "فيردر بريمن",
            "ريال مدريد",
            "أرسنال",
            "فنربخشة",
            "باشاك شهير"
          ],
          "displayAnswer": "مسعود أوزيل",
          "acceptedAnswers": [
            "Mesut Özil",
            "Ozil",
            "Oezil",
            "მესუთ ოზილი",
            "Mesut",
            "ოზილი",
            "მესუთ",
            "მესუთ ოზილ",
            "ოზილ",
            "Mesut Oezil",
            "مسعود أوزيل"
          ]
        },
        {
          "id": "pool-cp-3",
          "category": "كأس العالم",
          "difficulty": "easy",
          "prompt": "لمن هذه المسيرة الاحترافية؟",
          "clubs": [
            "زنيتش بروشكوڤ",
            "ليخ بوزنان",
            "بوروسيا دورتموند",
            "بايرن ميونخ",
            "برشلونة"
          ],
          "displayAnswer": "روبرت ليفاندوفسكي",
          "acceptedAnswers": [
            "Robert Lewandowski",
            "Lewandowski",
            "Lewy",
            "რობერტ ლევანდოვსკი",
            "Robert",
            "ლევანდოვსკი",
            "რობერტ",
            "რობერტ ლევანდოვსკ",
            "ლევანდოვსკ",
            "روبرت ليفاندوفسكي"
          ]
        },
        {
          "id": "pool-cp-4",
          "category": "كأس العالم",
          "difficulty": "easy",
          "prompt": "لمن هذه المسيرة الاحترافية؟",
          "clubs": [
            "برشلونة",
            "باريس سان جيرمان",
            "إنتر ميامي"
          ],
          "displayAnswer": "ليونيل ميسي",
          "acceptedAnswers": [
            "Lionel Messi",
            "Messi",
            "LM10",
            "ლიონელ მესი",
            "Lionel",
            "მესი",
            "ლიონელ",
            "ლიონელ მეს",
            "მეს",
            "ليونيل ميسي"
          ]
        },
        {
          "id": "pool-cp-5",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "لمن هذه المسيرة الاحترافية؟",
          "clubs": [
            "جينك",
            "تشيلسي",
            "فيردر بريمن",
            "فولفسبورغ",
            "مانشستر سيتي",
            "نابولي"
          ],
          "displayAnswer": "كيفن دي بروين",
          "acceptedAnswers": [
            "Kevin De Bruyne",
            "De Bruyne",
            "KDB",
            "კევინ დე ბრუინი",
            "Bruyne",
            "Kevin",
            "დე ბრუინი",
            "ბრუინი",
            "კევინ",
            "კევინ დე ბრუინ",
            "დე ბრუინ",
            "ბრუინ",
            "كيفن دي بروين"
          ]
        },
        {
          "id": "pool-cp-6",
          "category": "كأس العالم",
          "difficulty": "easy",
          "prompt": "لمن هذه المسيرة الاحترافية؟",
          "clubs": [
            "برمنغهام سيتي",
            "بوروسيا دورتموند",
            "ريال مدريد"
          ],
          "displayAnswer": "جود بيلينغهام",
          "acceptedAnswers": [
            "Jude Bellingham",
            "Bellingham",
            "ჯუდ ბელინგემი",
            "Jude",
            "ბელინგემი",
            "ჯუდ",
            "ჯუდ ბელინგემ",
            "ბელინგემ",
            "جود بيلينغهام"
          ]
        },
        {
          "id": "pool-cp-7",
          "category": "كأس العالم",
          "difficulty": "easy",
          "prompt": "لمن هذه المسيرة الاحترافية؟",
          "clubs": [
            "برينه",
            "مولده",
            "ريد بول سالزبورغ",
            "بوروسيا دورتموند",
            "مانشستر سيتي"
          ],
          "displayAnswer": "إرلينغ هالاند",
          "acceptedAnswers": [
            "Erling Haaland",
            "Haaland",
            "ერლინგ ჰოლანდი",
            "Erling",
            "ჰოლანდი",
            "ერლინგ",
            "ერლინგ ჰოლანდ",
            "ჰოლანდ",
            "إرلينغ هالاند"
          ]
        },
        {
          "id": "pool-cp-8",
          "category": "كأس العالم",
          "difficulty": "easy",
          "prompt": "لمن هذه المسيرة الاحترافية؟",
          "clubs": [
            "توتنهام هوتسبير",
            "ليتون أورينت",
            "ميلوول",
            "ليستر سيتي",
            "نورويتش سيتي",
            "بايرن ميونخ"
          ],
          "displayAnswer": "هاري كين",
          "acceptedAnswers": [
            "Harry Kane",
            "Kane",
            "ჰარი კეინი",
            "Harry",
            "კეინი",
            "ჰარი",
            "ჰარი კეინ",
            "კეინ",
            "ჰარ",
            "هاري كين"
          ]
        },
        {
          "id": "pool-cp-9",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "لمن هذه المسيرة الاحترافية؟",
          "clubs": [
            "بايرن ميونخ",
            "باير ليفركوزن",
            "ريال مدريد"
          ],
          "displayAnswer": "توني كروس",
          "acceptedAnswers": [
            "Toni Kroos",
            "Kroos",
            "ტონი კროოსი",
            "Toni",
            "კროოსი",
            "ტონი",
            "ტონი კროოს",
            "კროოს",
            "ტონ",
            "توني كروس"
          ]
        },
        {
          "id": "pool-cp-10",
          "category": "كأس العالم",
          "difficulty": "easy",
          "prompt": "لمن هذه المسيرة الاحترافية؟",
          "clubs": [
            "دينامو زغرب",
            "زرينيسكي موستار",
            "إنتر زابريشيتش",
            "توتنهام هوتسبير",
            "ريال مدريد"
          ],
          "displayAnswer": "لوكا مودريتش",
          "acceptedAnswers": [
            "Luka Modrić",
            "Modric",
            "ლუკა მოდრიჩი",
            "Luka",
            "მოდრიჩი",
            "ლუკა",
            "ლუკა მოდრიჩ",
            "მოდრიჩ",
            "لوكا مودريتش"
          ]
        }
      ]
    },
    "highLow": {
      "challengeType": "highLow",
      "title": "أعلى أم أقل",
      "description": "اختر القيمة الأعلى لتواصل سلسلتك",
      "roundCount": 2,
      "secondsPerRound": 30,
      "rounds": [
        {
          "id": "pool-hl-1",
          "category": "كأس العالم",
          "difficulty": "medium",
          "prompt": "من سجل أهدافًا أكثر في تاريخ الدوري الإنجليزي الممتاز؟ (يواصل الفائز اللعب)",
          "statLabel": "أهداف الدوري الإنجليزي الممتاز عبر التاريخ",
          "matchups": [
            {
              "id": "m0",
              "leftName": "مايكل أوين",
              "leftValue": 150,
              "rightName": "روبن فان بيرسي",
              "rightValue": 144
            },
            {
              "id": "m1",
              "leftName": "مايكل أوين",
              "leftValue": 150,
              "rightName": "جيرمين ديفو",
              "rightValue": 162
            },
            {
              "id": "m2",
              "leftName": "تييري هنري",
              "leftValue": 175,
              "rightName": "جيرمين ديفو",
              "rightValue": 162
            },
            {
              "id": "m3",
              "leftName": "تييري هنري",
              "leftValue": 175,
              "rightName": "سيرخيو أغويرو",
              "rightValue": 184
            },
            {
              "id": "m4",
              "leftName": "أندرو كول",
              "leftValue": 187,
              "rightName": "سيرخيو أغويرو",
              "rightValue": 184
            }
          ]
        },
        {
          "id": "pool-hl-2",
          "category": "كأس العالم",
          "difficulty": "easy",
          "prompt": "من سجل أهدافًا أكثر في تاريخ دوري أبطال أوروبا؟ (يواصل الفائز اللعب)",
          "statLabel": "أهداف دوري أبطال أوروبا عبر التاريخ",
          "matchups": [
            {
              "id": "m0",
              "leftName": "رود فان نيستلروي",
              "leftValue": 56,
              "rightName": "راؤول",
              "rightValue": 71
            },
            {
              "id": "m1",
              "leftName": "كريم بنزيما",
              "leftValue": 90,
              "rightName": "راؤول",
              "rightValue": 71
            },
            {
              "id": "m2",
              "leftName": "كريم بنزيما",
              "leftValue": 90,
              "rightName": "روبرت ليفاندوفسكي",
              "rightValue": 94
            },
            {
              "id": "m3",
              "leftName": "ليونيل ميسي",
              "leftValue": 129,
              "rightName": "روبرت ليفاندوفسكي",
              "rightValue": 94
            },
            {
              "id": "m4",
              "leftName": "ليونيل ميسي",
              "leftValue": 129,
              "rightName": "كريستيانو رونالدو",
              "rightValue": 140
            }
          ]
        }
      ]
    },
    "putInOrder": {
      "challengeType": "putInOrder",
      "title": "رتّب",
      "description": "اسحب العناصر لترتيبها ترتيبًا صحيحًا",
      "roundCount": 2,
      "itemsPerRound": 4,
      "rounds": [
        {
          "id": "pool-po-1",
          "category": "الدوري الإيطالي",
          "prompt": "رتب هؤلاء اللاعبين حسب عدد مشاركاتهم في الدوري الإيطالي خلال مسيرتهم، من الأقل إلى الأكثر.",
          "direction": "asc",
          "items": [
            {
              "id": "d8a6a6b5-d699-4e52-86f7-e6a21ca07709",
              "label": "غابرييل باتيستوتا",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "9453f3c4-4681-48db-8b7d-aa133b0e0091",
              "label": "أليساندرو ديل بييرو",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "3b147471-63f4-45a2-8071-418cbb618954",
              "label": "فرانشيسكو توتي",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "822ce937-06f4-442a-812c-52614b737f5b",
              "label": "باولو مالديني",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-2",
          "category": "كأس العالم جنوب أفريقيا 2010",
          "prompt": "رتب ملاعب كأس العالم 2010 حسب سعتها الرسمية (من الأكبر إلى الأصغر)",
          "direction": "desc",
          "items": [
            {
              "id": "015a242f-13db-4971-8327-c534aa3fc65f",
              "label": "ملعب لوفتوس فيرسفيلد",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "e694e42b-f8ad-45d7-9382-50e4fd5b6233",
              "label": "ملعب كيب تاون",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "6f926788-ec90-4fb0-8f37-efb61322da4d",
              "label": "ملعب رويال بافوكينغ",
              "details": null,
              "emoji": null,
              "sortValue": 4
            },
            {
              "id": "078741dd-d88d-4163-bdbd-c1195a76b4a1",
              "label": "سوكر سيتي",
              "details": null,
              "emoji": null,
              "sortValue": 1
            }
          ]
        },
        {
          "id": "pool-po-3",
          "category": "الكرة الذهبية",
          "prompt": "رتب هؤلاء اللاعبين حسب آخر فوز لهم بالكرة الذهبية، من الأحدث إلى الأقدم",
          "direction": "desc",
          "items": [
            {
              "id": "d25f1f8c-373a-409c-89d5-230872bbf90e",
              "label": "ليونيل ميسي",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "2a3e26db-ccad-4710-8a5d-27dee1864d7c",
              "label": "لوكا مودريتش",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "cc3e7b9a-b219-4b31-bc98-624dc18b78c7",
              "label": "كاكا",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "467b7bbb-2037-4953-8861-612ce03fb345",
              "label": "جورج ويا",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        },
        {
          "id": "pool-po-4",
          "category": "عقد 2010",
          "prompt": "رتب هؤلاء اللاعبين حسب إجمالي رسوم انتقالاتهم خلال عقد 2010، من الأعلى إلى الأقل",
          "direction": "desc",
          "items": [
            {
              "id": "5aa5f0bc-1369-4822-ab92-109b63916d93",
              "label": "نيمار (إلى باريس سان جيرمان)",
              "details": null,
              "emoji": null,
              "sortValue": 1
            },
            {
              "id": "0691cb88-2082-42f6-9e88-f0ec21ad382b",
              "label": "كيليان مبابي (إلى باريس سان جيرمان)",
              "details": null,
              "emoji": null,
              "sortValue": 2
            },
            {
              "id": "dde07dcb-64e9-4296-b3ea-996b4180fa62",
              "label": "بول بوغبا (إلى مانشستر يونايتد)",
              "details": null,
              "emoji": null,
              "sortValue": 3
            },
            {
              "id": "b0d919d8-19bf-48c3-a875-bb817a202598",
              "label": "أليسون بيكر (إلى ليفربول)",
              "details": null,
              "emoji": null,
              "sortValue": 4
            }
          ]
        }
      ]
    }
  }
} as const;

export type PoolSessions = {
  trueFalse: TrueFalseSession;
  clues: CluesSession;
  countdown: CountdownSession;
  imposter: ImposterSession;
  careerPath: CareerPathSession;
  highLow: HighLowSession;
  putInOrder: PutInOrderSession;
};

export function getPoolSessions(locale: Locale): PoolSessions {
  const byLocale = SESSIONS as unknown as Partial<Record<Locale, PoolSessions>>;
  return byLocale[locale] ?? (SESSIONS.en as unknown as PoolSessions);
}
