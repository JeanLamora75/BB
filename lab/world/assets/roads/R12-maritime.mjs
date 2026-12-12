// Référentiel généré explicitement ; ne pas régénérer au chargement.
export const roadsR12Maritime = {
  "schema": 1,
  "generatorVersion": 1,
  "protectedExclusions": [],
  "regionIds": [
    "R08",
    "R12"
  ],
  "source": "a8efb747d7aa7751bfdcca2298045280b4a53a1a",
  "nodes": [
    {
      "id": "R08-R12:LM:BB-D0118/BB-D0133:port0",
      "x": 1141,
      "y": 777,
      "kind": "port",
      "origin": "auto",
      "protected": false
    },
    {
      "id": "R08-R12:LM:BB-D0118/BB-D0133:port1",
      "x": 1132,
      "y": 848,
      "kind": "port",
      "origin": "auto",
      "protected": false
    }
  ],
  "segments": [
    {
      "id": "R08-R12:LM:BB-D0118/BB-D0133:access0",
      "routeId": "R08-R12:LM:BB-D0118/BB-D0133",
      "from": "BB-D0118",
      "to": "R08-R12:LM:BB-D0118/BB-D0133:port0",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 16.600415657446625,
      "regionIds": [
        "R08"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R08-R12:LM:BB-D0118/BB-D0133:sea",
      "routeId": "R08-R12:LM:BB-D0118/BB-D0133",
      "from": "R08-R12:LM:BB-D0118/BB-D0133:port0",
      "to": "R08-R12:LM:BB-D0118/BB-D0133:port1",
      "category": "LM-M",
      "bidirectional": true,
      "lengthBB": 71.56814934033156,
      "regionIds": [
        "R08",
        "R12"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    },
    {
      "id": "R08-R12:LM:BB-D0118/BB-D0133:access1",
      "routeId": "R08-R12:LM:BB-D0118/BB-D0133",
      "from": "R08-R12:LM:BB-D0118/BB-D0133:port1",
      "to": "BB-D0133",
      "category": "RS",
      "bidirectional": true,
      "lengthBB": 6.0827625302982185,
      "regionIds": [
        "R12"
      ],
      "origin": "auto",
      "version": 1,
      "protected": false
    }
  ],
  "routes": [
    {
      "id": "R08-R12:LM:BB-D0118/BB-D0133",
      "from": "BB-D0118",
      "to": "BB-D0133",
      "category": "LM-M",
      "lengthBB": 94.25132752807642,
      "bidirectional": true,
      "regionIds": [
        "R08",
        "R12"
      ],
      "origin": "auto",
      "protected": false
    }
  ],
  "report": {
    "reason": "désenclavement candidat ; aucune liaison terrestre directe admissible",
    "from": "Miami",
    "to": "Kapaa",
    "waterLengthBB": 71.56814934033156,
    "totalLengthBB": 94.25132752807642,
    "accessRatios": [
      1,
      1
    ]
  }
};
