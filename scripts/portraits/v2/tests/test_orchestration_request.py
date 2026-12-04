import tempfile
import unittest
from pathlib import Path
from scripts.portraits.ci_request import REQUEST, RUNS, parse_request, select, production_id, ensure_new

M = "scripts/portraits/v2/manifests/tattoo-m.json"
C = "scripts/portraits/v2/catalogues/tattoo-m.json"
RAW = '{"manifest":"' + M + '","catalogue":"' + C + '"}'
HEAD, BEFORE = "a"*40, "b"*40

class OrchestrationRequestTests(unittest.TestCase):
    def test_push_selects_exact_head(self):
        self.assertEqual(select("push", HEAD, BEFORE, None, None, None, [REQUEST], RAW), (HEAD,M,C))

    def test_unrelated_push_and_removal_do_not_produce(self):
        for changed, raw in [(["evidence.png"], RAW), ([REQUEST], None)]:
            self.assertIsNone(select("push", HEAD, BEFORE, None, None, None, changed, raw))

    def test_manual(self):
        self.assertEqual(select("workflow_dispatch", HEAD, "", BEFORE, M, C, [], None), (BEFORE,M,C))

    def test_invalid_requests(self):
        for raw in ["[]", "{}", RAW.replace(M,C), RAW.replace(M,"../x.json"), RAW.replace(M,M+"\\n"), RAW[:-1]+',"extra":1}', RAW[:-1]+',"manifest":"x"}', " "*4097]:
            with self.subTest(raw=raw[:90]), self.assertRaises((ValueError,TypeError)):
                parse_request(raw)

    def test_invalid_event_and_sha(self):
        for event, head, before in [("pull_request",HEAD,BEFORE),("push","bad",BEFORE),("push",HEAD,"0"*40)]:
            with self.assertRaises(ValueError):
                select(event,head,before,None,None,None,[REQUEST],RAW)

    def test_production_identity(self):
        self.assertEqual(production_id('{"schemaVersion":2,"productionId":"T-M01"}'),"T-M01")
        for raw in ['[]','{"schemaVersion":1,"productionId":"T-M01"}','{"schemaVersion":2,"productionId":"../x"}']:
            with self.assertRaises(ValueError):
                production_id(raw)

    def test_duplicate_across_commits_and_partial_publication(self):
        with tempfile.TemporaryDirectory() as root:
            ensure_new(root,"T-M01")
            (Path(root)/RUNS/BEFORE/"T-M01").mkdir(parents=True)
            with self.assertRaises(ValueError):
                ensure_new(root,"T-M01")
