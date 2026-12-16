# Unit-level isolation of the migration branch, not production homologation.
import io,json,unittest
from unittest.mock import patch
from scripts.portraits.v2.por01 import write_validation as w
class Guard(unittest.TestCase):
 def run_guard(self,current,previous,errors):
  payload={"current":current,"previous":previous,"permanentPaths":[],"normalize":False}
  with patch("sys.stdin",io.StringIO(json.dumps(payload))),patch("sys.stdout",new_callable=io.StringIO) as out,patch.object(w,"validate_player",return_value=[]),patch.object(w,"validate_graphics",return_value=errors),patch.object(w,"validate_engine",return_value=[]),patch.object(w,"validate_structure",return_value=[{"code":"INVALID_STRUCTURE"}]),patch.object(w,"validate_transition",return_value=[]) as transition,patch.object(w,"digest",side_effect=lambda b:"x"),patch.object(w.Path,"read_bytes",return_value=b"{}"):
   w.main()
   result=json.loads(out.getvalue())
   return result,transition.call_count
 def test_guard_after_prior_checks_pass(self):
  c={"portrait_config":{"provenance":{"catalogueSha256":"x","resourceManifestSha256":"x"}}}
  result,calls=self.run_guard(c,{"portrait_config":{"legacy":True}},[])
  self.assertEqual(result["errors"],[{"code":"EXPLICIT_MIGRATION_REQUIRED"}]);self.assertEqual(calls,0)
 def test_removal_does_not_require_migration(self):
  result,calls=self.run_guard({"portrait_config":None},{"portrait_config":{"legacy":True}},[])
  self.assertEqual(result["errors"],[]);self.assertEqual(calls,1)
if __name__=="__main__":unittest.main(verbosity=2)
