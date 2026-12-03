import hashlib
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from scripts.portraits.v2.context_packet import summarize

class ContextPacketTests(unittest.TestCase):
    def test_summary_does_not_expose_catalogue(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            Image.new('RGBA',(1024,1024)).save(root/'assemblages.png')
            manifest=dict(productionId='T03-r1',componentId='T03',componentRevision=1,sourceCommit='a'*40,component={'privateCatalogue':'large payload'})
            audit=dict(sourceCommit='a'*40,scenarioCount=4,outsideSupport='PASS',outputHashes={'assemblages.png':hashlib.sha256((root/'assemblages.png').read_bytes()).hexdigest()})
            packet=summarize(root,manifest,audit)
            self.assertEqual(packet['portraitsProduced'],4)
            self.assertNotIn('privateCatalogue',str(packet))
            self.assertEqual(packet['publication'],'UNVERIFIED')
            self.assertIsNone(packet['baseShaUnchanged'])
            self.assertEqual(packet['pixelsOutsideAllowedArea'],0)
    def test_modified_preview_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            Image.new('RGBA',(1024,1024)).save(root/'assemblages.png')
            with self.assertRaises(ValueError):
                summarize(root,dict(productionId='x',componentId='x',componentRevision=1,sourceCommit='a'*40),dict(sourceCommit='a'*40,scenarioCount=4,outputHashes={'assemblages.png':'0'*64}))
