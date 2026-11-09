#!/usr/bin/env python3
"""Bundle the split project back into ONE self-contained html file.
Usage: python3 build.py [output.html]   (default: dist/LastDoctrine.html)"""
import re, sys, os
root=os.path.dirname(os.path.abspath(__file__))
out=sys.argv[1] if len(sys.argv)>1 else os.path.join(root,'dist','LastDoctrine.html')
rd=lambda p: open(os.path.join(root,p),encoding='utf-8').read()
html=rd('index.html')
html=html.replace('<link rel="stylesheet" href="css/style.css">','<style>\n'+rd('css/style.css').rstrip('\n')+'\n</style>')
def inline(m):
    src=m.group(1)
    if src.startswith('http'): return m.group(0)
    body=rd(src).rstrip('\n')
    assert '</script' not in body.lower(), src
    return '<script>'+body+'</script>'
html=re.sub(r'<script src="([^"]+)"></script>',inline,html)
os.makedirs(os.path.dirname(out),exist_ok=True)
open(out,'w',encoding='utf-8').write(html)
import shutil
ad=os.path.join(root,'audio')
if os.path.isdir(ad):
    dst=os.path.join(os.path.dirname(out),'audio');shutil.rmtree(dst,ignore_errors=True);shutil.copytree(ad,dst);print('copied audio/ next to',out,'(keep it beside the html)')
print('wrote',out,round(len(html.encode())/1e6,2),'MB')
