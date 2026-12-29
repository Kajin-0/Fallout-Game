"""Limit page retirement to links in a disposable, independently owned view."""
import os
from pathlib import Path


def writable(path):
    """Reject protected paths, including lexical names and linked ancestors."""
    path = Path(path).absolute()
    for candidate in (path, Path(os.path.normpath(path)), path.resolve()):
        for parent in (candidate, *candidate.parents):
            if (parent.name.casefold() in {'protectedassets', 'masters', 'accepted-masters'}
                    or (parent/'DO-NOT-DELETE.md').exists()):
                raise ValueError('Protected production input')
    return path


def retire_link(stage, path):
    root = writable(stage)
    item = writable(path)
    if (not item.is_symlink() or root != root.resolve() or
            not item.is_relative_to(root) or item.parent != item.parent.resolve()):
        raise ValueError('Expected a disposable staging link')
    item.unlink()
