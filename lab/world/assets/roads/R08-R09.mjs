// Référentiel généré explicitement ; ne pas régénérer au chargement.
export const roadsR08R09 = {
  "schema": 1,
  "generatorVersion": 1,
  "protectedExclusions": [],
  "regionIds": [
    "R08",
    "R09"
  ],
  "source": "a8efb747d7aa7751bfdcca2298045280b4a53a1a",
  "nodes": [
    {
      "id": "R08-R09:BB-D0362/BB-D0365:boundary",
      "x": 1136.5384615384614,
      "y": 461.15384615384613,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R08-R09:BB-D0085/BB-D0365:boundary",
      "x": 1134.7519872813991,
      "y": 461.749337572867,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R08-R09:BB-D0359/BB-D0368:boundary",
      "x": 1102.5405405405406,
      "y": 456.18918918918916,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    }
  ],
  "segments": [
    {
      "id": "R08-R09:BB-D0362/BB-D0365:R08",
      "routeId": "R08-R09:BB-D0362/BB-D0365",
      "from": "BB-D0362",
      "to": "R08-R09:BB-D0362/BB-D0365:boundary",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 14.912764081295533,
      "regionIds": [
        "R08"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R08-R09:BB-D0362/BB-D0365:R09",
      "routeId": "R08-R09:BB-D0362/BB-D0365",
      "from": "R08-R09:BB-D0362/BB-D0365:boundary",
      "to": "BB-D0365",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 6.6278951472424845,
      "regionIds": [
        "R09"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R08-R09:BB-D0085/BB-D0365:R08",
      "routeId": "R08-R09:BB-D0085/BB-D0365",
      "from": "BB-D0085",
      "to": "R08-R09:BB-D0085/BB-D0365:boundary",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 29.64672331520322,
      "regionIds": [
        "R08"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R08-R09:BB-D0085/BB-D0365:R09",
      "routeId": "R08-R09:BB-D0085/BB-D0365",
      "from": "R08-R09:BB-D0085/BB-D0365:boundary",
      "to": "BB-D0365",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 7.974908759973916,
      "regionIds": [
        "R09"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R08-R09:BB-D0359/BB-D0368:R08",
      "routeId": "R08-R09:BB-D0359/BB-D0368",
      "from": "BB-D0359",
      "to": "R08-R09:BB-D0359/BB-D0368:boundary",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 19.00222969501299,
      "regionIds": [
        "R08"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R08-R09:BB-D0359/BB-D0368:R09",
      "routeId": "R08-R09:BB-D0359/BB-D0368",
      "from": "R08-R09:BB-D0359/BB-D0368:boundary",
      "to": "BB-D0368",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 6.236629233234938,
      "regionIds": [
        "R09"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    }
  ],
  "routes": [
    {
      "id": "R08-R09:BB-D0362/BB-D0365",
      "from": "BB-D0362",
      "to": "BB-D0365",
      "category": "RS",
      "lengthBB": 21.54065922853802,
      "bidirectional": true,
      "regionIds": [
        "R08",
        "R09"
      ],
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R08-R09:BB-D0085/BB-D0365",
      "from": "BB-D0085",
      "to": "BB-D0365",
      "category": "RS",
      "lengthBB": 37.62163207517713,
      "bidirectional": true,
      "regionIds": [
        "R08",
        "R09"
      ],
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R08-R09:BB-D0359/BB-D0368",
      "from": "BB-D0359",
      "to": "BB-D0368",
      "category": "CH",
      "lengthBB": 25.238858928247925,
      "bidirectional": true,
      "regionIds": [
        "R08",
        "R09"
      ],
      "origin": "auto",
      "protected": false
    }
  ],
  "report": {
    "candidateCount": 17,
    "selected": [
      {
        "from": "Greenville",
        "to": "Newport News",
        "category": "RS",
        "distance": 21.54065922853802,
        "territories": [
          "NC",
          "VA"
        ]
      },
      {
        "from": "Raleigh",
        "to": "Newport News",
        "category": "RS",
        "distance": 37.62163207517713,
        "territories": [
          "NC",
          "VA"
        ]
      },
      {
        "from": "Greensboro",
        "to": "South Hill",
        "category": "CH",
        "distance": 25.238858928247925,
        "territories": [
          "NC",
          "VA"
        ]
      }
    ],
    "degrees": [
      {
        "id": "BB-D0082",
        "name": "Atlanta",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0083",
        "name": "Tallahassee",
        "category": "M",
        "degree": 2
      },
      {
        "id": "BB-D0084",
        "name": "Columbia",
        "category": "M",
        "degree": 4
      },
      {
        "id": "BB-D0085",
        "name": "Raleigh",
        "category": "M",
        "degree": 5
      },
      {
        "id": "BB-D0115",
        "name": "Charlotte",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0116",
        "name": "Jacksonville",
        "category": "V",
        "degree": 1
      },
      {
        "id": "BB-D0117",
        "name": "Tampa",
        "category": "V",
        "degree": 1
      },
      {
        "id": "BB-D0118",
        "name": "Miami",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0337",
        "name": "Savannah",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0338",
        "name": "Augusta",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0339",
        "name": "Macon",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0340",
        "name": "Columbus",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0341",
        "name": "Albany",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0342",
        "name": "Valdosta",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0343",
        "name": "Athens",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0344",
        "name": "Waycross",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0345",
        "name": "Orlando",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0346",
        "name": "Pensacola",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0347",
        "name": "Panama City",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0348",
        "name": "Gainesville",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0349",
        "name": "Fort Myers",
        "category": "V",
        "degree": 5
      },
      {
        "id": "BB-D0350",
        "name": "West Palm Beach",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0351",
        "name": "Key West",
        "category": "V",
        "degree": 1
      },
      {
        "id": "BB-D0352",
        "name": "Vero Beach",
        "category": "V",
        "degree": 1
      },
      {
        "id": "BB-D0353",
        "name": "Sebring",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0354",
        "name": "Charleston",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0355",
        "name": "Greenville",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0356",
        "name": "Florence",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0357",
        "name": "Myrtle Beach",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0358",
        "name": "Asheville",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0359",
        "name": "Greensboro",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0360",
        "name": "Wilmington",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0361",
        "name": "Fayetteville",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0362",
        "name": "Greenville",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0363",
        "name": "Elizabeth City",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0364",
        "name": "Hatteras",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0086",
        "name": "Richmond",
        "category": "M",
        "degree": 6
      },
      {
        "id": "BB-D0087",
        "name": "Charleston",
        "category": "M",
        "degree": 5
      },
      {
        "id": "BB-D0089",
        "name": "Dover",
        "category": "M",
        "degree": 1
      },
      {
        "id": "BB-D0119",
        "name": "Baltimore",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0120",
        "name": "Philadelphia",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0121",
        "name": "Pittsburgh",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0365",
        "name": "Newport News",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0366",
        "name": "Charlottesville",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0367",
        "name": "Roanoke",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0368",
        "name": "South Hill",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0369",
        "name": "Bluefield",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0370",
        "name": "Elkins",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0371",
        "name": "Atlantic City",
        "category": "M",
        "degree": 4
      },
      {
        "id": "BB-D0372",
        "name": "Salisbury",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0373",
        "name": "Cumberland",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0374",
        "name": "Erie",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0375",
        "name": "Harrisburg",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0376",
        "name": "Scranton",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0377",
        "name": "Altoona",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0378",
        "name": "Williamsport",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0379",
        "name": "Bradford",
        "category": "P",
        "degree": 1
      }
    ]
  }
};
