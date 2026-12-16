// Référentiel généré explicitement ; ne pas régénérer au chargement.
export const roadsR02R03 = {
  "schema": 1,
  "generatorVersion": 1,
  "protectedExclusions": [],
  "regionIds": [
    "R02",
    "R03"
  ],
  "source": "a8efb747d7aa7751bfdcca2298045280b4a53a1a",
  "nodes": [
    {
      "id": "R02-R03:BB-D0177/BB-D0189:boundary",
      "x": 326.29064004052395,
      "y": 381.1477835008066,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R02-R03:BB-D0183/BB-D0061:boundary",
      "x": 361.27145007526343,
      "y": 450,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R02-R03:BB-D0177/BB-D0192:boundary",
      "x": 328.53846153846155,
      "y": 370.38461538461536,
      "kind": "boundary",
      "origin": "auto",
      "protected": false
    }
  ],
  "segments": [
    {
      "id": "R02-R03:BB-D0177/BB-D0189:R02",
      "routeId": "R02-R03:BB-D0177/BB-D0189",
      "from": "BB-D0177",
      "to": "R02-R03:BB-D0177/BB-D0189:boundary",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 10.660590643886227,
      "regionIds": [
        "R02"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R02-R03:BB-D0177/BB-D0189:R03",
      "routeId": "R02-R03:BB-D0177/BB-D0189",
      "from": "R02-R03:BB-D0177/BB-D0189:boundary",
      "to": "BB-D0189",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 30.95671344948339,
      "regionIds": [
        "R03"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R02-R03:BB-D0183/BB-D0061:R02",
      "routeId": "R02-R03:BB-D0183/BB-D0061",
      "from": "BB-D0183",
      "to": "R02-R03:BB-D0183/BB-D0061:boundary",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 13.114415154413358,
      "regionIds": [
        "R02"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R02-R03:BB-D0183/BB-D0061:R03",
      "routeId": "R02-R03:BB-D0183/BB-D0061",
      "from": "R02-R03:BB-D0183/BB-D0061:boundary",
      "to": "BB-D0061",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 47.201806544230884,
      "regionIds": [
        "R03"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R02-R03:BB-D0177/BB-D0192:R02",
      "routeId": "R02-R03:BB-D0177/BB-D0192",
      "from": "BB-D0177",
      "to": "R02-R03:BB-D0177/BB-D0192:boundary",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 7.940607938808586,
      "regionIds": [
        "R02"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R02-R03:BB-D0177/BB-D0192:R03",
      "routeId": "R02-R03:BB-D0177/BB-D0192",
      "from": "R02-R03:BB-D0177/BB-D0192:boundary",
      "to": "BB-D0192",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 9.264042595276665,
      "regionIds": [
        "R03"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    }
  ],
  "routes": [
    {
      "id": "R02-R03:BB-D0177/BB-D0189",
      "from": "BB-D0177",
      "to": "BB-D0189",
      "category": "RS",
      "lengthBB": 41.617304093369626,
      "bidirectional": true,
      "regionIds": [
        "R02",
        "R03"
      ],
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R02-R03:BB-D0183/BB-D0061",
      "from": "BB-D0183",
      "to": "BB-D0061",
      "category": "RS",
      "lengthBB": 60.31622169864424,
      "bidirectional": true,
      "regionIds": [
        "R02",
        "R03"
      ],
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R02-R03:BB-D0177/BB-D0192",
      "from": "BB-D0177",
      "to": "BB-D0192",
      "category": "CH",
      "lengthBB": 17.204650534085253,
      "bidirectional": true,
      "regionIds": [
        "R02",
        "R03"
      ],
      "origin": "auto",
      "protected": false
    }
  ],
  "report": {
    "candidateCount": 17,
    "selected": [
      {
        "from": "St George",
        "to": "Flagstaff",
        "category": "RS",
        "distance": 41.617304093369626,
        "territories": [
          "UT",
          "AZ"
        ]
      },
      {
        "from": "Durango",
        "to": "Santa Fe",
        "category": "RS",
        "distance": 60.31622169864424,
        "territories": [
          "CO",
          "NM"
        ]
      },
      {
        "from": "St George",
        "to": "Page",
        "category": "CH",
        "distance": 17.204650534085253,
        "territories": [
          "UT",
          "AZ"
        ]
      }
    ],
    "degrees": [
      {
        "id": "BB-D0055",
        "name": "Boise",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0056",
        "name": "Helena",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0057",
        "name": "Cheyenne",
        "category": "M",
        "degree": 4
      },
      {
        "id": "BB-D0058",
        "name": "Salt Lake City",
        "category": "M",
        "degree": 6
      },
      {
        "id": "BB-D0059",
        "name": "Denver",
        "category": "M",
        "degree": 3
      },
      {
        "id": "BB-D0159",
        "name": "Lewiston",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0160",
        "name": "Twin Falls",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0161",
        "name": "Idaho Falls",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0162",
        "name": "Salmon",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0163",
        "name": "Missoula",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0164",
        "name": "Great Falls",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0165",
        "name": "Billings",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0166",
        "name": "Bozeman",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0167",
        "name": "Kalispell",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0168",
        "name": "Miles City",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0169",
        "name": "Havre",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0170",
        "name": "Casper",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0171",
        "name": "Jackson",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0172",
        "name": "Cody",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0173",
        "name": "Sheridan",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0174",
        "name": "Rock Springs",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0175",
        "name": "Gillette",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0176",
        "name": "Riverton",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0177",
        "name": "St George",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0178",
        "name": "Moab",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0179",
        "name": "Vernal",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0180",
        "name": "Price",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0181",
        "name": "Colorado Springs",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0182",
        "name": "Grand Junction",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0183",
        "name": "Durango",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0184",
        "name": "Steamboat Springs",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0185",
        "name": "Alamosa",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0186",
        "name": "Sterling",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0060",
        "name": "Phoenix",
        "category": "M",
        "degree": 4
      },
      {
        "id": "BB-D0061",
        "name": "Santa Fe",
        "category": "M",
        "degree": 6
      },
      {
        "id": "BB-D0187",
        "name": "Tucson",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0188",
        "name": "Yuma",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0189",
        "name": "Flagstaff",
        "category": "V",
        "degree": 4
      },
      {
        "id": "BB-D0190",
        "name": "Kingman",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0191",
        "name": "Prescott",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0192",
        "name": "Page",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0193",
        "name": "Show Low",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0194",
        "name": "Safford",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0195",
        "name": "Albuquerque",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0196",
        "name": "Las Cruces",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0197",
        "name": "Roswell",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0198",
        "name": "Gallup",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0199",
        "name": "Clovis",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0200",
        "name": "Hobbs",
        "category": "V",
        "degree": 3
      },
      {
        "id": "BB-D0201",
        "name": "Carlsbad",
        "category": "V",
        "degree": 2
      },
      {
        "id": "BB-D0202",
        "name": "Socorro",
        "category": "P",
        "degree": 2
      },
      {
        "id": "BB-D0203",
        "name": "Silver City",
        "category": "P",
        "degree": 1
      },
      {
        "id": "BB-D0204",
        "name": "Raton",
        "category": "P",
        "degree": 1
      }
    ]
  }
};
