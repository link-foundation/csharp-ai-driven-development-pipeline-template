"""Offline regression checks for the temporary DocFX security update."""

from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import docfx


class DocfxTests(unittest.TestCase):
    def test_rejects_unverified_package_before_staging(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'docfx.deps.json').write_text('{"libraries":{"YamlDotNet/18.1.0":{}}}')
            with patch.object(docfx, 'urlopen', return_value=BytesIO(b'corrupt')):
                with self.assertRaisesRegex(SystemExit, 'digest'):
                    docfx.prepare(root, root / 'staged')
            self.assertFalse((root / 'staged').exists())

    def test_never_overwrites_a_new_bundle(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'docfx.deps.json').write_text('{"libraries":{"YamlDotNet/19.0.0":{}}}')
            with patch.object(docfx, 'urlopen') as download:
                with self.assertRaisesRegex(SystemExit, 'dependencies changed'):
                    docfx.prepare(root, root / 'staged')
                download.assert_not_called()
