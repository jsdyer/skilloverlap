import json
from pathlib import Path
import sys
import unittest
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from skills import score,FILES,VERSION

class Edition(unittest.TestCase):
    def test_scale(self):
        self.assertEqual([score(s) for s in ('1','2.12','3','3.50','4.12','5')],[0,28,50,63,78,100])
        for value in ("0","5.01"):
            with self.assertRaises(ValueError):score(value)

    def test_sources(self):
        data=json.loads((root/'web/skills.json').read_text())
        self.assertEqual(data['version'],VERSION)
        self.assertEqual(set(data['checksums']),{k+'.csv' for k in FILES})
        self.assertTrue(all(len(v)==64 for v in data['checksums'].values()))
        for role in data['roles']:
            self.assertRegex(role['code'],r'^\d\d-\d{4}\.\d\d$')
            self.assertRegex(role['date'],r'^\d\d/\d{4}$')
        self.assertEqual(sum(len(role['values']) for role in data['roles']),31850)
