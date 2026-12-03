import hashlib
import subprocess
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from scripts.portraits.v2.migration import migrate

class MigrationTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.git('init','-q')
        self.git('config','user.email','fixture@example.invalid')
        self.git('config','user.name','Fixture')
        Image.new('RGBA',(512,512)).save(self.root/'scar.png')
        (self.root/'legacy.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg"/>')
        self.entries=[self.entry('SC13','scar.png'),self.entry('legacy','legacy.svg')]
        self.commit=self.save()
    def git(self,*args):
        return subprocess.check_output(['git','-C',str(self.root),*args]).decode().strip()
    def save(self):
        self.git('add','.')
        self.git('commit','-qm','fixture')
        return self.git('rev-parse','HEAD')
    def entry(self,id,path):
        return dict(id=id,revision=1,path=path,sha256=hashlib.sha256((self.root/path).read_bytes()).hexdigest(),status='candidate')
    def test_formats_and_immutability(self):
        result=migrate(self.root,self.commit,self.entries)
        self.assertEqual({r['kind'] for r in result},{'historical-svg','png-reference'})
        self.assertEqual(result,migrate(self.root,self.commit,self.entries,result))
        self.assertEqual(self.git('status','--porcelain'),'')
    def test_bad_hash(self):
        with self.assertRaises(ValueError): migrate(self.root,self.commit,[dict(self.entries[0],sha256='0'*64)])
    def test_silent_replacement(self):
        result=migrate(self.root,self.commit,self.entries)
        Image.new('RGBA',(512,512),(1,2,3,255)).save(self.root/'scar.png')
        commit=self.save()
        with self.assertRaises(ValueError): migrate(self.root,commit,[self.entry('SC13','scar.png')],result)
        new=migrate(self.root,commit,[dict(self.entry('SC13','scar.png'),revision=2)],result)
        self.assertEqual(len(new),3)
    def test_approval_and_duplicates(self):
        for id in ('SC13','T03'):
            with self.assertRaises(ValueError): migrate(self.root,self.commit,[dict(self.entries[0],id=id,status='approved')])
        with self.assertRaises(ValueError): migrate(self.root,self.commit,[self.entries[0]]*2)
    def test_path_escape(self):
        with self.assertRaises(ValueError): migrate(self.root,self.commit,[dict(self.entries[0],path='../scar.png')])
