// Référentiel généré explicitement ; ne pas régénérer au chargement.
export const roadsR05R07 = {
  "schema": 1,
  "generatorVersion": 1,
  "protectedExclusions": [],
  "regionIds": [
    "R05",
    "R07"
  ],
  "source": "a8efb747d7aa7751bfdcca2298045280b4a53a1a",
  "nodes": [
    {
      "id": "R05-R07:BB-D0266/BB-D0330:boundary",
      "x": 879.0460959548448,
      "y": 517.7102539981186,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R05-R07:BB-D0259/BB-D0323:boundary",
      "x": 764.2068965517242,
      "y": 563,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R05-R07:BB-D0271/BB-D0336:boundary",
      "x": 925.9565217391304,
      "y": 518,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    }
  ],
  "segments": [
    {
      "id": "R05-R07:BB-D0266/BB-D0330:R05",
      "routeId": "R05-R07:BB-D0266/BB-D0330",
      "from": "BB-D0266",
      "to": "R05-R07:BB-D0266/BB-D0330:boundary",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 36.65501754036728,
      "regionIds": [
        "R05"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R05-R07:BB-D0266/BB-D0330:R07",
      "routeId": "R05-R07:BB-D0266/BB-D0330",
      "from": "R05-R07:BB-D0266/BB-D0330:boundary",
      "to": "BB-D0330",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 11.449036342855488,
      "regionIds": [
        "R07"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R05-R07:BB-D0259/BB-D0323:R05",
      "routeId": "R05-R07:BB-D0259/BB-D0323",
      "from": "BB-D0259",
      "to": "R05-R07:BB-D0259/BB-D0323:boundary",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 19.04010411746232,
      "regionIds": [
        "R05"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R05-R07:BB-D0259/BB-D0323:R07",
      "routeId": "R05-R07:BB-D0259/BB-D0323",
      "from": "R05-R07:BB-D0259/BB-D0323:boundary",
      "to": "BB-D0323",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 42.311342483249554,
      "regionIds": [
        "R07"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R05-R07:BB-D0271/BB-D0336:R05",
      "routeId": "R05-R07:BB-D0271/BB-D0336",
      "from": "BB-D0271",
      "to": "R05-R07:BB-D0271/BB-D0336:boundary",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 22.05629504764423,
      "regionIds": [
        "R05"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R05-R07:BB-D0271/BB-D0336:R07",
      "routeId": "R05-R07:BB-D0271/BB-D0336",
      "from": "R05-R07:BB-D0271/BB-D0336:boundary",
      "to": "BB-D0336",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 14.179046816342648,
      "regionIds": [
        "R07"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    }
  ],
  "routes": [
    {
      "id": "R05-R07:BB-D0266/BB-D0330",
      "from": "BB-D0266",
      "to": "BB-D0330",
      "category": "RS",
      "lengthBB": 48.104053883222775,
      "bidirectional": true,
      "regionIds": [
        "R05",
        "R07"
      ],
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R05-R07:BB-D0259/BB-D0323",
      "from": "BB-D0259",
      "to": "BB-D0323",
      "category": "RS",
      "lengthBB": 61.351446600711874,
      "bidirectional": true,
      "regionIds": [
        "R05",
        "R07"
      ],
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R05-R07:BB-D0271/BB-D0336",
      "from": "BB-D0271",
      "to": "BB-D0336",
      "category": "CH",
      "lengthBB": 36.235341863986875,
      "bidirectional": true,
      "regionIds": [
        "R05",
        "R07"
      ],
      "origin": "auto",
      "protected": false
    }
  ],
  "report": {
    "candidateCount": 31,
    "selected": [
      {
        "from": "Tupelo",
        "to": "Memphis",
        "category": "RS",
        "distance": 48.104053883222775,
        "territories": [
          "MS",
          "TN"
        ]
      },
      {
        "from": "Monroe",
        "to": "Russellville",
        "category": "RS",
        "distance": 61.351446600711874,
        "territories": [
          "LA",
          "AR"
        ]
      },
      {
        "from": "Huntsville",
        "to": "Lawrenceburg",
        "category": "CH",
        "distance": 36.235341863986875,
        "territories": [
          "AL",
          "TN"
        ]
      }
    ],
    "degrees": [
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
        "degree": 3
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
        "degree": 3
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
        "degree": 3
      },
      {
        "id": "BB-D0272",
        "name": "Dothan",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0077",
        "name": "Des Moines",
        "category": "M",
        "degree": 6
      },
      {
        "id": "BB-D0079",
        "name": "Little Rock",
        "category": "M",
        "degree": 4
      },
      {
        "id": "BB-D0080",
        "name": "Frankfort",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0081",
        "name": "Nashville",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0114",
        "name": "Kansas City",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0307",
        "name": "Sioux City",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0308",
        "name": "Cedar Rapids",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0309",
        "name": "Davenport",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0310",
        "name": "Dubuque",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0311",
        "name": "Mason City",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0312",
        "name": "Fort Dodge",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0313",
        "name": "Spencer",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0314",
        "name": "St Louis",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0315",
        "name": "Columbia",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0316",
        "name": "Springfield",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0317",
        "name": "Poplar Bluff",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0318",
        "name": "Rolla",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0319",
        "name": "Kirksville",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0320",
        "name": "Maryville",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0321",
        "name": "Fayetteville",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0322",
        "name": "Jonesboro",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0323",
        "name": "Russellville",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0324",
        "name": "Mountain Home",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0325",
        "name": "Camden",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0326",
        "name": "Bowling Green",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0327",
        "name": "Paducah",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0328",
        "name": "Somerset",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0329",
        "name": "Pikeville",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0330",
        "name": "Memphis",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0331",
        "name": "Jackson",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0332",
        "name": "Knoxville",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0333",
        "name": "Chattanooga",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0334",
        "name": "Johnson City",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0335",
        "name": "Cookeville",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0336",
        "name": "Lawrenceburg",
        "category": "P",
        "degree": 2
      }
    ]
  }
};
