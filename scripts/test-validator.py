import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class ValidatorSelectionTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.temp = Path(temp.name)
        self.project = self.temp / 'project'
        script = self.project / 'scripts' / 'validate.sh'
        script.parent.mkdir(parents=True)
        shutil.copyfile(ROOT / 'scripts' / 'validate.sh', script)
        self.write('app.js', '')
        self.write('service-worker.js', '')
        self.write('manifest.webmanifest', '{}')
        self.write('.gitignore', 'ignored/\n')

    def write(self, path, content):
        file = self.project / path
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(content, encoding='utf-8')

    def validate(self):
        git_dir = subprocess.check_output(
            ['git', 'rev-parse', '--absolute-git-dir'], cwd=ROOT, text=True
        ).strip()
        return subprocess.run(
            ['bash', 'scripts/validate.sh'], cwd=self.project,
            env=dict(os.environ, GIT_DIR=git_dir, GIT_WORK_TREE=str(ROOT)),
            capture_output=True, text=True,
        )

    def test_excludes_only_matching_boundaries(self):
        self.write('.git/secret.js', 'hero-card')
        self.write('wrong.HTML', 'hero-card')
        self.write('wrong.txt', 'hero-card')
        for filename in ('.ENV.local', 'wrong.PEM', 'wrong.P12', 'secret-dir/ordinary'):
            self.write(filename, '')
        external = self.temp / 'external'
        external.mkdir()
        target = external / 'secret.js'
        target.write_text('hero-card', encoding='utf-8')
        (self.project / 'key-link.js').symlink_to(target)
        (self.project / 'linked').symlink_to(external, target_is_directory=True)
        os.mkfifo(self.project / 'secret-pipe.js')

        result = self.validate()
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_includes_all_source_types_and_legacy_patterns(self):
        cases = {
            '.hidden.html': 'hero-card',
            'ignored/spaced file.css': 'font-size: 2vw',
            'module.js': 'game-layout',
            'notes.md': '#ffadc7',
            'sample.webmanifest': '#fff8fb',
            '.hidden/config.yaml': '2048cupcakes-static-v4',
            'nested/.git/config.yml': 'letter-spacing: -1px\nmini-board',
        }
        for filename, content in cases.items():
            self.write(filename, content)

        result = self.validate()
        self.assertEqual(result.returncode, 1, result.stderr)
        self.assertIn('Unexpected legacy UI pattern found.', result.stderr)
        for filename, content in cases.items():
            for line, match in enumerate(content.splitlines(), 1):
                self.assertIn(f'./{filename}:{line}:{match}', result.stderr)

    def test_includes_all_sensitive_name_patterns(self):
        files = (
            '.env', 'ignored/.env.local', '.hidden/test-SeCrEt', 'test-CrEdEnTiAl',
            'nested/.git/test-KeY', 'spaced file.pem', 'sample.p12',
        )
        for filename in files:
            self.write(filename, '')

        result = self.validate()
        self.assertEqual(result.returncode, 1, result.stderr)
        lines = result.stderr.splitlines()
        self.assertIn('Potential secret-like file found.', lines)
        self.assertCountEqual(lines[:-1], [f'./{filename}' for filename in files])


if __name__ == '__main__':
    unittest.main()
