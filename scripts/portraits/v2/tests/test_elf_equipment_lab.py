import unittest
from pathlib import Path
from scripts.portraits.v2 import lab_elf, lab_equipment
from PIL import ImageChops

ROOT=Path(__file__).resolve().parents[4]

class ElfEquipmentTests(unittest.TestCase):
    def test_equipment(self):
        self.assertEqual(len(lab_elf.catalog(ROOT)['equipment']['positions']),5)
        selection={'eyes':'E01','eyebrows':'S01','noses':'N01','mouths':'B01','hair':'NONE'}
        bare=lab_elf.render_selection(ROOT,selection)
        data,components=lab_equipment.equipment_catalogue(ROOT,'elf')
        self.assertEqual(len(components),10)
        for item in components.values():
            neutral=lab_equipment.component_layer(ROOT,item,("",""),'elf')
            colored=lab_equipment.component_layer(ROOT,item,("#224488","#ddaa22"),'elf')
            self.assertEqual(neutral.getchannel("A").tobytes(),colored.getchannel("A").tobytes())
            self.assertNotEqual(neutral.tobytes(),colored.tobytes())
        for pos in (row['id'] for row in lab_equipment.options(ROOT, 'elf')['positions']):
            for helmet in ('0','1'):
                for skin in ('C00','C05'):
                    image=lab_elf.render_selection(ROOT,dict(selection,position=pos,helmet_visible=helmet,skin=skin,team_primary='#224488',team_secondary='#ddaa22'))
                    self.assertEqual(image.size,(512,512))
                    self.assertIsNotNone(ImageChops.difference(bare.convert('RGB'),image.convert('RGB')).getbbox())
        rows=lab_elf.random_rows(ROOT,{'count':'2','position':'blitzer','helmet_visible':'1','team_primary':'#123456'})
        self.assertTrue(all(r['position']=='blitzer' for r in rows))
        for row in rows: self.assertEqual(lab_elf.render_selection(ROOT,row).size,(512,512))
