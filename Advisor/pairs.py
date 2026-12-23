"""Extract exact-name matches from guide recommendation tables. Run on guide updates."""
import json,re,pymupdf
from pathlib import Path
root=Path(__file__).resolve().parent
db=json.loads((root/'data/catalog.json').read_text())
def norm(s):return re.sub(r'[\W_]+','',s or '').lower()
names={norm(n):n for n,c,p,_ in db['tracks'] if p}
result={}
with pymupdf.open(root.parent/'Proposal/sources/252.pdf') as doc:
 for n,col,page,_ in db['tracks']:
  if not page:continue
  result[n]={}
  for t in doc[page].find_tables().tables:
   rows=t.extract()
   if '추천트랙' not in norm(''.join(v or '' for v in rows[0])):continue
   group=''
   for row in rows[1:]:
    if row[0]:group=norm(row[0])
    for item in row[:-1]:
     target=names.get(norm(item))
     if target and target!=n:
      result[n][target]=[group,' '.join((row[-1] or '').split()),page+1]
(root/'data/pairs.json').write_text(json.dumps(result,ensure_ascii=False,indent=1))
print(sum(map(len,result.values())), result['웹공학트랙'])
