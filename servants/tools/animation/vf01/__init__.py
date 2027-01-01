"""Explicit, offline VF01 replay. No production registration."""

import hashlib
import io
import json
from pathlib import Path
import tokenize
from types import SimpleNamespace

import numpy as np
from . import p05, r01

HERE = Path(__file__).parent
MANIFEST = json.loads((HERE / "manifest.json").read_text())


def digest(data):
    return hashlib.sha256(data).hexdigest()


def verify_sources():
    for name, expected in MANIFEST["files"].items():
        if digest((HERE / name).read_bytes()) != expected:
            raise ValueError(f"Frozen source mismatch in {name}")


def configuration(path):
    """Read a private JSON sidecar or extract numeric tokens from verified archives.

    Original solver files are treated solely as data. No import or evaluation.
    """
    path = Path(path)
    if path.is_dir():
        values = []
        for name, expected in MANIFEST["original"].items():
            data = (path / name).read_bytes()
            if digest(data) != expected:
                raise ValueError(f"Incorrect archived {name}")
            for token in tokenize.tokenize(io.BytesIO(data).readline):
                if token.type == tokenize.NUMBER and token.string not in {
                    "0",
                    "1",
                    "2",
                    "3",
                    "4",
                    "5",
                    "6",
                    "1.",
                    ".0",
                    ".5",
                    "1.e-8",
                }:
                    values.append(float(token.string))
        obj = dict(zip(MANIFEST["parameters"], values, strict=True))
    else:
        obj = json.loads(path.read_text())
    if (
        digest(json.dumps(obj, sort_keys=True).encode())
        != MANIFEST["configuration_sha256"]
    ):
        raise ValueError("Incorrect private calibration")
    return SimpleNamespace(**obj)


class Frozen:
    def __init__(self, mesh, calibration):
        if mesh.name != MANIFEST["actor"]:
            raise ValueError("Incompatible actor")
        verify_sources()
        cfg = configuration(calibration)
        self.p05 = p05.Correction(mesh, cfg)
        self.r01 = r01.Correction(self.p05, cfg)

    def pair(self, pose, native):
        first = self.p05.apply(pose, native.copy())
        second = self.r01.apply(pose, first.copy())
        if not np.isfinite(second).all():
            raise ValueError("Nonfinite output")
        return first, second
