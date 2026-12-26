"""Quick offline unit tests; no audio model loaded."""
import re
import unittest
from pathlib import Path
from render_nightfall import chunks, sha, verify_model, ROOT
class PipelineTests(unittest.TestCase):
    def test_manuscript_preservation(self):
        original=(ROOT/'audition.txt').read_text()
        for p in (ROOT.parent/'stories').glob('*.txt'):
            script=p.read_text()
            self.assertEqual(' '.join(x for x,_ in chunks(script)),re.sub(r'\s+',' ',script).strip(),str(p))
        self.assertEqual(' '.join(x for x,_ in chunks(original)),re.sub(r'\s+',' ',original).strip())
        self.assertEqual(list(chunks(original))[-1][1],2.2)
    def test_long_sentence_splits_without_loss(self):
        original='The quiet path ' + 'went on and on, ' * 50 + 'until dawn.'
        result=list(chunks(original))
        self.assertTrue(all(len(x)<=245 for x,_ in result))
        self.assertEqual(' '.join(x for x,_ in result),re.sub(r'\s+',' ',original).strip())
    def test_model_hash_check(self):
        verified=verify_model(ROOT/'model-cache/kokoro-v1.0.onnx',ROOT/'model-cache/voices-v1.0.bin')
        self.assertEqual(verified['model']['precision'],'fp32')
        with self.assertRaises(ValueError): verify_model(ROOT/'audition.txt',ROOT/'model-cache/voices-v1.0.bin')
if __name__=='__main__': unittest.main()
