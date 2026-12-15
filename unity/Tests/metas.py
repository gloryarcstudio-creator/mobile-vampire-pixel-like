#!/usr/bin/env python3
# Writes the .meta file Unity expects beside every file and folder under Assets/ that has none yet.
# GUIDs come from the path (md5 of "twilight:" + path), so running it again, on any machine, gives the same ones.
# Usage: python3 Tests/metas.py   (from the unity/ folder)
import hashlib, os, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ASSETS = os.path.join(ROOT, 'Assets')

def guid(rel):
    return hashlib.md5(('twilight:' + rel.replace(os.sep, '/')).encode()).hexdigest()

def body(rel, is_dir):
    g = guid(rel)
    if is_dir:
        return f"fileFormatVersion: 2\nguid: {g}\nfolderAsset: yes\nDefaultImporter:\n  externalObjects: {{}}\n  userData: \n  assetBundleName: \n  assetBundleVariant: \n"
    ext = os.path.splitext(rel)[1].lower()
    if ext == '.cs':
        return (f"fileFormatVersion: 2\nguid: {g}\nMonoImporter:\n  externalObjects: {{}}\n  serializedVersion: 2\n  defaultReferences: []\n"
                "  executionOrder: 0\n  icon: {instanceID: 0}\n  userData: \n  assetBundleName: \n  assetBundleVariant: \n")
    if ext == '.asmdef':
        return f"fileFormatVersion: 2\nguid: {g}\nAssemblyDefinitionImporter:\n  externalObjects: {{}}\n  userData: \n  assetBundleName: \n  assetBundleVariant: \n"
    if ext in ('.json', '.txt', '.bytes', '.csv', '.uxml', '.uss', '.md'):
        imp = 'TextScriptImporter' if ext in ('.json', '.txt', '.bytes', '.csv', '.md') else 'ScriptedImporter'
        if imp == 'TextScriptImporter':
            return f"fileFormatVersion: 2\nguid: {g}\nTextScriptImporter:\n  externalObjects: {{}}\n  userData: \n  assetBundleName: \n  assetBundleVariant: \n"
        return None   # UXML/USS metas need their importer's script reference: leave those to Unity
    return None       # textures, audio and the like get their own importer settings elsewhere

made = 0
for dirpath, dirnames, filenames in os.walk(ASSETS):
    dirnames[:] = [d for d in dirnames if not d.endswith('~') and not d.startswith('.')]
    for name in dirnames + filenames:
        if name.endswith('.meta'):
            continue
        full = os.path.join(dirpath, name)
        rel = os.path.relpath(full, ROOT)
        meta = full + '.meta'
        if os.path.exists(meta):
            continue
        text = body(rel, os.path.isdir(full))
        if text is None:
            print('no meta written for', rel, file=sys.stderr)
            continue
        with open(meta, 'w') as f:
            f.write(text)
        made += 1
# the Assets folder itself has no meta
print('metas written:', made)
