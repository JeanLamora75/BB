// Référentiel généré explicitement ; ne pas régénérer au chargement.
export const roadsR04R05 = {
  "schema": 1,
  "generatorVersion": 1,
  "protectedExclusions": [],
  "regionIds": [
    "R04",
    "R05"
  ],
  "source": "a8efb747d7aa7751bfdcca2298045280b4a53a1a",
  "nodes": [
    {
      "id": "R04-R05:BB-D0236/BB-D0252:boundary",
      "x": 646.6344086021505,
      "y": 568.8387096774194,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R04-R05:BB-D0236/BB-D0105:boundary",
      "x": 650.9645163927725,
      "y": 573.710080941869,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R04-R05:BB-D0236/BB-D0257:boundary",
      "x": 625.906103286385,
      "y": 565.7840375586854,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    }
  ],
  "segments": [
    {
      "id": "R04-R05:BB-D0236/BB-D0252:R04",
      "routeId": "R04-R05:BB-D0236/BB-D0252",
      "from": "BB-D0236",
      "to": "R04-R05:BB-D0236/BB-D0252:boundary",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 11.505421565582951,
      "regionIds": [
        "R04"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R04-R05:BB-D0236/BB-D0252:R05",
      "routeId": "R04-R05:BB-D0236/BB-D0252",
      "from": "R04-R05:BB-D0236/BB-D0252:boundary",
      "to": "BB-D0252",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 4.115077786230358,
      "regionIds": [
        "R05"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R04-R05:BB-D0236/BB-D0105:R04",
      "routeId": "R04-R05:BB-D0236/BB-D0105",
      "from": "BB-D0236",
      "to": "R04-R05:BB-D0236/BB-D0105:boundary",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 14.0420967153181,
      "regionIds": [
        "R04"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R04-R05:BB-D0236/BB-D0105:R05",
      "routeId": "R04-R05:BB-D0236/BB-D0105",
      "from": "R04-R05:BB-D0236/BB-D0105:boundary",
      "to": "BB-D0105",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 11.030733200748424,
      "regionIds": [
        "R05"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R04-R05:BB-D0236/BB-D0257:R04",
      "routeId": "R04-R05:BB-D0236/BB-D0257",
      "from": "BB-D0236",
      "to": "R04-R05:BB-D0236/BB-D0257:boundary",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 28.683133075651803,
      "regionIds": [
        "R04"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R04-R05:BB-D0236/BB-D0257:R05",
      "routeId": "R04-R05:BB-D0236/BB-D0257",
      "from": "R04-R05:BB-D0236/BB-D0257:boundary",
      "to": "BB-D0257",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 6.029976839767761,
      "regionIds": [
        "R05"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    }
  ],
  "routes": [
    {
      "id": "R04-R05:BB-D0236/BB-D0252",
      "from": "BB-D0236",
      "to": "BB-D0252",
      "category": "RS",
      "lengthBB": 15.620499351813312,
      "bidirectional": true,
      "regionIds": [
        "R04",
        "R05"
      ],
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R04-R05:BB-D0236/BB-D0105",
      "from": "BB-D0236",
      "to": "BB-D0105",
      "category": "RS",
      "lengthBB": 25.072829916066528,
      "bidirectional": true,
      "regionIds": [
        "R04",
        "R05"
      ],
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R04-R05:BB-D0236/BB-D0257",
      "from": "BB-D0236",
      "to": "BB-D0257",
      "category": "CH",
      "lengthBB": 34.713109915419565,
      "bidirectional": true,
      "regionIds": [
        "R04",
        "R05"
      ],
      "origin": "auto",
      "protected": false
    }
  ],
  "report": {
    "candidateCount": 21,
    "selected": [
      {
        "from": "Ardmore",
        "to": "Texarkana",
        "category": "RS",
        "distance": 15.620499351813312,
        "territories": [
          "OK",
          "TX"
        ]
      },
      {
        "from": "Ardmore",
        "to": "Dallas",
        "category": "RS",
        "distance": 25.072829916066528,
        "territories": [
          "OK",
          "TX"
        ]
      },
      {
        "from": "Ardmore",
        "to": "Paris",
        "category": "CH",
        "distance": 34.713109915419565,
        "territories": [
          "OK",
          "TX"
        ]
      }
    ],
    "degrees": [
      {
        "id": "BB-D0062",
        "name": "Bismarck",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0063",
        "name": "Pierre",
        "category": "M",
        "degree": 4
      },
      {
        "id": "BB-D0064",
        "name": "Lincoln",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0065",
        "name": "Topeka",
        "category": "M",
        "degree": 5
      },
      {
        "id": "BB-D0066",
        "name": "Oklahoma City",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0205",
        "name": "Fargo",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0206",
        "name": "Grand Forks",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0207",
        "name": "Minot",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0208",
        "name": "Dickinson",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0209",
        "name": "Williston",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0210",
        "name": "Jamestown",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0211",
        "name": "Devils Lake",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0212",
        "name": "Rapid City",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0213",
        "name": "Sioux Falls",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0214",
        "name": "Aberdeen",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0215",
        "name": "Watertown",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0216",
        "name": "Mitchell",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0217",
        "name": "Mobridge",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0218",
        "name": "Omaha",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0219",
        "name": "Norfolk",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0220",
        "name": "Grand Island",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0221",
        "name": "North Platte",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0222",
        "name": "Scottsbluff",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0223",
        "name": "Chadron",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0224",
        "name": "Valentine",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0225",
        "name": "McCook",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0226",
        "name": "Wichita",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0227",
        "name": "Dodge City",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0228",
        "name": "Hays",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0229",
        "name": "Salina",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0230",
        "name": "Liberal",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0231",
        "name": "Pittsburg",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0232",
        "name": "Goodland",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0233",
        "name": "Tulsa",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0234",
        "name": "Lawton",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0235",
        "name": "Enid",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0236",
        "name": "Ardmore",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0237",
        "name": "McAlester",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0238",
        "name": "Woodward",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0239",
        "name": "Elk City",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0067",
        "name": "Austin",
        "category": "M",
        "degree": 4
      },
      {
        "id": "BB-D0068",
        "name": "Baton Rouge",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0069",
        "name": "Jackson",
        "category": "M",
        "degree": 5
      },
      {
        "id": "BB-D0070",
        "name": "Montgomery",
        "category": "M",
        "degree": 5
      },
      {
        "id": "BB-D0105",
        "name": "Dallas",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0106",
        "name": "Houston",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0107",
        "name": "New Orleans",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0240",
        "name": "San Antonio",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0241",
        "name": "Lubbock",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0242",
        "name": "Amarillo",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0243",
        "name": "Midland",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0244",
        "name": "Abilene",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0245",
        "name": "San Angelo",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0246",
        "name": "Corpus Christi",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0247",
        "name": "Laredo",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0248",
        "name": "Brownsville",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0249",
        "name": "Waco",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0250",
        "name": "Tyler",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0251",
        "name": "Beaumont",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0252",
        "name": "Texarkana",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0253",
        "name": "Victoria",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0254",
        "name": "Del Rio",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0255",
        "name": "Alpine",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0256",
        "name": "Pecos",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0257",
        "name": "Paris",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0258",
        "name": "Shreveport",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0259",
        "name": "Monroe",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0260",
        "name": "Alexandria",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0261",
        "name": "Lake Charles",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0262",
        "name": "Lafayette",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0263",
        "name": "Gulfport",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0264",
        "name": "Hattiesburg",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0265",
        "name": "Meridian",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0266",
        "name": "Tupelo",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0267",
        "name": "Greenville",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0268",
        "name": "Natchez",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0269",
        "name": "Birmingham",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0270",
        "name": "Mobile",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0271",
        "name": "Huntsville",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0272",
        "name": "Dothan",
        "category": "V",
        "degree": 2
      }
    ]
  }
};
