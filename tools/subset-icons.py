"""Genera un subconjunto de Material Symbols Rounded (Apache-2.0) solo con los iconos usados.
Uso: python3 tools/subset-icons.py  (requiere fonttools + brotli; ejecutar tras añadir iconos)."""
import glob, re, sys
from fontTools.ttLib import TTFont
from fontTools import subset

SRC = 'node_modules/material-symbols/material-symbols-rounded.woff2'
OUT = 'public/assets/fonts/material-symbols-rounded-subset.woff2'
EXTRA = {'more_horiz', 'close', 'menu', 'expand_more', 'chevron_right', 'filter_list', 'sort',
         'my_location', 'layers', 'policy', 'visibility'}

allnames = set(re.findall(r'"([a-z0-9_]+)"', open('node_modules/material-symbols/index.d.ts').read()))
used = set(EXTRA)
for f in glob.glob('public/js/**/*.js', recursive=True) + glob.glob('public/*.html'):
    s = open(f, encoding='utf-8').read()
    used |= set(re.findall(r"['\"`>]\s*([a-z][a-z0-9_]{2,})\s*['\"`<]", s)) & allnames

font = TTFont(SRC)
cmap = font.getBestCmap()
rev = {g: chr(c) for c, g in cmap.items()}
lig_glyphs = {}
for lookup in font['GSUB'].table.LookupList.Lookup:
    for st in lookup.SubTable:
        st = getattr(st, 'ExtSubTable', st)
        for first, ligs in getattr(st, 'ligatures', {}).items():
            for lig in ligs:
                word = ''.join(rev.get(g, '?') for g in [first, *lig.Component])
                if word in used:
                    lig_glyphs[word] = lig.LigGlyph
missing = sorted(used - set(lig_glyphs))
opts = subset.Options()
opts.flavor = 'woff2'
opts.layout_features = ['liga', 'rlig', 'calt']
opts.layout_closure = False
opts.notdef_outline = True
sub = subset.Subsetter(opts)
letters = [cmap[ord(c)] for c in 'abcdefghijklmnopqrstuvwxyz0123456789_' if ord(c) in cmap]
sub.populate(glyphs=letters + sorted(set(lig_glyphs.values())))
sub.subset(font)
font.flavor = 'woff2'
font.save(OUT)
print(f'iconos: {len(lig_glyphs)} · sin glifo: {missing}')
