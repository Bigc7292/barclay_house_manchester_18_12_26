import math,unittest
from radiance_probe_validation import illuminance,parse_output,convergence,sanity_control
class ProbeQA(unittest.TestCase):
 def test_neutral_white(self):self.assertAlmostEqual(illuminance((1,1,1)),179)
 def test_weighted_rgb(self):self.assertAlmostEqual(illuminance((1,0,0)),47.435)
 def test_bad_values(self):
  for rgb in ((-1,0,0),(math.inf,0,0),(math.nan,1,0),(1,2)):
   with self.assertRaises(ValueError):illuminance(rgb)
 def test_relative(self):
  x=parse_output("10 10 10\n1 1 1\n",["external","probe"])
  self.assertAlmostEqual(x[1]["relativeToExternalPercent"],10)
 def test_count_duplicate_zero(self):
  for text,ids in [("1 1 1",["a","b"]),("1 1 1\n2 2 2",["a","a"]),("0 0 0\n1 1 1",["a","b"])]:
   with self.assertRaises(ValueError):parse_output(text,ids)
 def test_sanity(self):
  self.assertTrue(sanity_control(parse_output("10 10 10\n9.99 9.99 9.99",["external","inside"]),"empty-sky",.2))
  self.assertFalse(sanity_control(parse_output("10 10 10\n1 1 1",["external","inside"]),"sealed",.05))
  self.assertTrue(sanity_control(parse_output("10 10 10\n0.002 0.002 0.002",["external","inside"]),"sealed",.05))
 def test_convergence(self):
  a=parse_output("10 10 10\n1 1 1\n.01 .01 .01",["external","near","deep"])
  b=parse_output("10 10 10\n1.02 1.02 1.02\n.02 .02 .02",["external","near","deep"])
  self.assertTrue(convergence(a,b)[0]["withinLimit"]);self.assertFalse(convergence(a,b)[1]["withinLimit"])
 def test_convergence_identity(self):
  a=parse_output("10 10 10\n1 1 1",["external","near"])
  b=parse_output("10 10 10\n1 1 1",["external","other"])
  with self.assertRaises(ValueError):convergence(a,b)
if __name__=="__main__":unittest.main()
