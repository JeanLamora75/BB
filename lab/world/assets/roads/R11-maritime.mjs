// Référentiel généré explicitement ; ne pas régénérer au chargement.
export const roadsR11Maritime = {
  "schema": 1,
  "generatorVersion": 1,
  "protectedExclusions": [],
  "regionIds": [
    "R01",
    "R11"
  ],
  "source": "a8efb747d7aa7751bfdcca2298045280b4a53a1a",
  "nodes": [
    {
      "id": "R01-R11:LM:BB-D0103/BB-D0131:port0",
      "x": 189,
      "y": 591,
      "kind": "port",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R01-R11:LM:BB-D0103/BB-D0131:port1",
      "x": 225,
      "y": 730,
      "kind": "port",
      "origin": "auto",
      "protected": false
    }
  ],
  "segments": [
    {
      "id": "R01-R11:LM:BB-D0103/BB-D0131:access0",
      "routeId": "R01-R11:LM:BB-D0103/BB-D0131",
      "from": "BB-D0103",
      "to": "R01-R11:LM:BB-D0103/BB-D0131:port0",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 26.207849969045512,
      "regionIds": [
        "R01"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R01-R11:LM:BB-D0103/BB-D0131:sea",
      "routeId": "R01-R11:LM:BB-D0103/BB-D0131",
      "from": "R01-R11:LM:BB-D0103/BB-D0131:port0",
      "to": "R01-R11:LM:BB-D0103/BB-D0131:port1",
      "category": "LM-M",
      "bidirectional": true,
      "lengthBB": 143.58621103713267,
      "regionIds": [
        "R01",
        "R11"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R01-R11:LM:BB-D0103/BB-D0131:access1",
      "routeId": "R01-R11:LM:BB-D0103/BB-D0131",
      "from": "R01-R11:LM:BB-D0103/BB-D0131:port1",
      "to": "BB-D0131",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 1.5206906325745546,
      "regionIds": [
        "R11"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    }
  ],
  "routes": [
    {
      "id": "R01-R11:LM:BB-D0103/BB-D0131",
      "from": "BB-D0103",
      "to": "BB-D0131",
      "category": "LM-M",
      "lengthBB": 171.31475163875274,
      "bidirectional": true,
      "regionIds": [
        "R01",
        "R11"
      ],
      "origin": "auto",
      "protected": false
    }
  ],
  "report": {
    "reason": "désenclavement candidat ; aucune liaison terrestre directe admissible",
    "from": "Los Angeles",
    "to": "Utqiagvik",
    "waterLengthBB": 143.58621103713267,
    "totalLengthBB": 171.31475163875274,
    "accessRatios": [
      1,
      1
    ]
  }
};
