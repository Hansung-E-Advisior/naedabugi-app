"""Create a rebuildable source archive and verify the standalone site."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import tempfile, subprocess, sys
root=Path(__file__).resolve().parent.parent
subprocess.run([sys.executable,root/'Advisor/build.py'],check=True)
archive=root/'내다부기-소스.zip'
with ZipFile(archive,'w',ZIP_DEFLATED) as z:
 for folder in ['Advisor','Proposal/sources','Proposal/data']:
  for file in sorted((root/folder).rglob('*')):
   if file.is_file() and file.suffix in {'.py','.html','.js','.css','.svg','.cjs','.md','.json','.pdf','.png','.csv'} and file.name!='desktop.png':
    z.write(file,file.relative_to(root))
 z.write(root/'Proposal/사용안내.txt','Proposal/사용안내.txt')
with tempfile.TemporaryDirectory() as folder,ZipFile(archive) as src:
 src.extractall(folder)
 subprocess.run([sys.executable,Path(folder)/'Advisor/build.py'],check=True)
 for file in ['Proposal/roadmap.html','내다부기-실행본.zip']:
  if file.endswith('.html'):
   assert (root/file).read_bytes()==(Path(folder)/file).read_bytes()
  else:
   with ZipFile(root/file) as a,ZipFile(Path(folder)/file) as b:
    assert {x.filename:x.CRC for x in a.infolist()}=={x.filename:x.CRC for x in b.infolist()}
print('Verified source rebuild and deployment')
