// Référentiel généré explicitement ; ne pas régénérer au chargement.
export const roadsR04Maritime = {
  "schema": 1,
  "generatorVersion": 1,
  "protectedExclusions": [],
  "regionIds": [
    "R02",
    "R04"
  ],
  "source": "a8efb747d7aa7751bfdcca2298045280b4a53a1a",
  "nodes": [
    {
      "id": "R02-R04:LM:BB-D0186/BB-D0232:port0",
      "x": 533,
      "y": 328,
      "kind": "port",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R02-R04:LM:BB-D0186/BB-D0232:port1",
      "x": 546,
      "y": 334,
      "kind": "port",
      "origin": "auto",
      "protected": false
    }
  ],
  "segments": [
    {
      "id": "R02-R04:LM:BB-D0186/BB-D0232:access0",
      "routeId": "R02-R04:LM:BB-D0186/BB-D0232",
      "from": "BB-D0186",
      "to": "R02-R04:LM:BB-D0186/BB-D0232:port0",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 13.341664064126334,
      "regionIds": [
        "R02"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R02-R04:LM:BB-D0186/BB-D0232:sea",
      "routeId": "R02-R04:LM:BB-D0186/BB-D0232",
      "from": "R02-R04:LM:BB-D0186/BB-D0232:port0",
      "to": "R02-R04:LM:BB-D0186/BB-D0232:port1",
      "category": "LM-M",
      "bidirectional": true,
      "lengthBB": 14.317821063276352,
      "regionIds": [
        "R02",
        "R04"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R02-R04:LM:BB-D0186/BB-D0232:access1",
      "routeId": "R02-R04:LM:BB-D0186/BB-D0232",
      "from": "R02-R04:LM:BB-D0186/BB-D0232:port1",
      "to": "BB-D0232",
      "category": "CH",
      "bidirectional": true,
      "lengthBB": 9.486832980505138,
      "regionIds": [
        "R04"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    }
  ],
  "routes": [
    {
      "id": "R02-R04:LM:BB-D0186/BB-D0232",
      "from": "BB-D0186",
      "to": "BB-D0232",
      "category": "LM-M",
      "lengthBB": 37.146318107907824,
      "bidirectional": true,
      "regionIds": [
        "R02",
        "R04"
      ],
      "origin": "auto",
      "protected": false
    }
  ],
  "report": {
    "reason": "désenclavement candidat ; aucune liaison terrestre directe admissible",
    "from": "Sterling",
    "to": "Goodland",
    "waterLengthBB": 14.317821063276352,
    "totalLengthBB": 37.146318107907824,
    "accessRatios": [
      1,
      1
    ]
  }
};
