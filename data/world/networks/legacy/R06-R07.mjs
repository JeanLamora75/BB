// Référentiel généré explicitement ; ne pas régénérer au chargement.
export const roadsR06R07 = {
  "schema": 1,
  "generatorVersion": 1,
  "protectedExclusions": [],
  "regionIds": [
    "R06",
    "R07"
  ],
  "source": "a8efb747d7aa7751bfdcca2298045280b4a53a1a",
  "nodes": [
    {
      "id": "R06-R07:BB-D0113/BB-D0080:boundary",
      "x": 959.6564379562044,
      "y": 426,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R06-R07:BB-D0274/BB-D0310:boundary",
      "x": 798.4117647058823,
      "y": 265,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R06-R07:BB-D0305/BB-D0329:boundary",
      "x": 978.8630136986301,
      "y": 414.56164383561645,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    }
  ],
  "segments": [
    {
      "id": "R06-R07:BB-D0113/BB-D0080:R06",
      "routeId": "R06-R07:BB-D0113/BB-D0080",
      "from": "BB-D0113",
      "to": "R06-R07:BB-D0113/BB-D0080:boundary",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 16.65498317798486,
      "regionIds": [
        "R06"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R06-R07:BB-D0113/BB-D0080:R07",
      "routeId": "R06-R07:BB-D0113/BB-D0080",
      "from": "R06-R07:BB-D0113/BB-D0080:boundary",
      "to": "BB-D0080",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 11.307427304661287,
      "regionIds": [
        "R07"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R06-R07:BB-D0274/BB-D0310:R06",
      "routeId": "R06-R07:BB-D0274/BB-D0310",
      "from": "BB-D0274",
      "to": "R06-R07:BB-D0274/BB-D0310:boundary",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 10.929943632977661,
      "regionIds": [
        "R06"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R06-R07:BB-D0274/BB-D0310:R07",
      "routeId": "R06-R07:BB-D0274/BB-D0310",
      "from": "R06-R07:BB-D0274/BB-D0310:boundary",
      "to": "BB-D0310",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 26.23186471914643,
      "regionIds": [
        "R07"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R06-R07:BB-D0305/BB-D0329:R06",
      "routeId": "R06-R07:BB-D0305/BB-D0329",
      "from": "BB-D0305",
      "to": "R06-R07:BB-D0305/BB-D0329:boundary",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 3.2612235292697087,
      "regionIds": [
        "R06"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R06-R07:BB-D0305/BB-D0329:R07",
      "routeId": "R06-R07:BB-D0305/BB-D0329",
      "from": "R06-R07:BB-D0305/BB-D0329:boundary",
      "to": "BB-D0329",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 34.3286687291553,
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
      "id": "R06-R07:BB-D0113/BB-D0080",
      "from": "BB-D0113",
      "to": "BB-D0080",
      "category": "RS",
      "lengthBB": 27.96241048264615,
      "bidirectional": true,
      "regionIds": [
        "R06",
        "R07"
      ],
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R06-R07:BB-D0274/BB-D0310",
      "from": "BB-D0274",
      "to": "BB-D0310",
      "category": "RS",
      "lengthBB": 37.16180835212409,
      "bidirectional": true,
      "regionIds": [
        "R06",
        "R07"
      ],
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R06-R07:BB-D0305/BB-D0329",
      "from": "BB-D0305",
      "to": "BB-D0329",
      "category": "CH",
      "lengthBB": 37.589892258425,
      "bidirectional": true,
      "regionIds": [
        "R06",
        "R07"
      ],
      "origin": "auto",
      "protected": false
    }
  ],
  "report": {
    "candidateCount": 36,
    "selected": [
      {
        "from": "Cincinnati",
        "to": "Frankfort",
        "category": "RS",
        "distance": 27.96241048264615,
        "territories": [
          "OH",
          "KY"
        ]
      },
      {
        "from": "Rochester",
        "to": "Dubuque",
        "category": "RS",
        "distance": 37.16180835212409,
        "territories": [
          "MN",
          "IA"
        ]
      },
      {
        "from": "Portsmouth",
        "to": "Pikeville",
        "category": "CH",
        "distance": 37.589892258425,
        "territories": [
          "OH",
          "KY"
        ]
      }
    ],
    "degrees": [
      {
        "id": "BB-D0072",
        "name": "Madison",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0073",
        "name": "Lansing",
        "category": "M",
        "degree": 6
      },
      {
        "id": "BB-D0074",
        "name": "Springfield",
        "category": "M",
        "degree": 5
      },
      {
        "id": "BB-D0075",
        "name": "Indianapolis",
        "category": "M",
        "degree": 4
      },
      {
        "id": "BB-D0076",
        "name": "Columbus",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0108",
        "name": "Minneapolis",
        "category": "M",
        "degree": 5
      },
      {
        "id": "BB-D0109",
        "name": "Green Bay",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0110",
        "name": "Chicago",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0111",
        "name": "Detroit",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0112",
        "name": "Cleveland",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0113",
        "name": "Cincinnati",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0273",
        "name": "Duluth",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0274",
        "name": "Rochester",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0275",
        "name": "St Cloud",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0276",
        "name": "Mankato",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0277",
        "name": "Bemidji",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0278",
        "name": "International Falls",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0279",
        "name": "Marshall",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0280",
        "name": "Grand Rapids",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0281",
        "name": "Alexandria",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0282",
        "name": "Milwaukee",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0283",
        "name": "Eau Claire",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0284",
        "name": "La Crosse",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0285",
        "name": "Wausau",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0286",
        "name": "Grand Rapids",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0287",
        "name": "Traverse City",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0288",
        "name": "Sault Ste Marie",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0289",
        "name": "Marquette",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0290",
        "name": "Saginaw",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0291",
        "name": "Alpena",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0292",
        "name": "Houghton",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0293",
        "name": "Rockford",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0294",
        "name": "Peoria",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0295",
        "name": "Champaign",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0296",
        "name": "Quincy",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0297",
        "name": "Carbondale",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0298",
        "name": "Effingham",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0299",
        "name": "Fort Wayne",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0300",
        "name": "South Bend",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0301",
        "name": "Evansville",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0302",
        "name": "Terre Haute",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0303",
        "name": "Toledo",
        "category": "V",
        "degree": 5
      },
      {
        "id": "BB-D0304",
        "name": "Mansfield",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0305",
        "name": "Portsmouth",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0306",
        "name": "Marietta",
        "category": "P",
        "degree": 1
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
        "degree": 4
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
        "degree": 3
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
        "degree": 2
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
