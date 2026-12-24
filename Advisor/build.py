"""Build the offline app and its distributable without contacting the university."""
import json, zipfile, csv
from pathlib import Path
root=Path(__file__).resolve().parent
target=root.parent/'Proposal'
def read(file):return (root/file).read_text(encoding='utf-8')
def data(file):return json.loads(read('data/'+file+'.json'))
def js(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
db=data('catalog')
rules=data('rules')
url='https://info.hansung.ac.kr/jsp_21/student/kyomu/siganpyo_aui.jsp?viewMode=oc'
db['refs']['9001']=[rules['label'],rules['source'],[['학부 권장','1학년 컴퓨터프로그래밍과 웹프로그래밍기초 수강 권장. 맞춤 추천에서 교육과정표를 확인하세요.']]]
db['refs']['9002']=['등록한 수강편람',url,[['개설 정보','사용자가 등록한 CSV 기준입니다. 해당 학기 학교 시간표와 대조하세요.']]]
for major,rule in rules['tracks'].items():
 for name in rules['foundation']:
  db['courses'].append([name,major,'학부 권장 기초',9001,1,'',0,'','1학년 1/2학기'])
 for when,names in rule['terms'].items():
  for n in names:assert any(c[1]==major and c[0]==n for c in db['courses']),n
for scene in data('experiences'):
 for _,major,_,_ in scene['choices']:
  assert any(t[0]==major and t[2] for t in db['tracks']),major
  assert any(c[1]==major and c[3]==252 and '교수진' not in c[2] for c in db['courses']),major
header='연도,학기,전공,과목명,과목코드,학점,필수선수과목,출처'
with (target/'data/offerings.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(header.split(','))
 for c in db['courses']:
  if c[3]==118 and c[0]=='뷰티필드스터디2(캡스톤디자인)':w.writerow([2026,2,c[1],c[0],c[7].split()[0],'','','2026-2 캡스톤 편성표 2쪽'])
html=read('src/index.html')
for key,val in dict(SYMBOLS=read('src/symbols.svg'),VISUALS=read('src/visuals.js'),PRACTICE=read('src/practice.js'),TRACKUI=read('src/tracks.html'),TRACKRULES=read('src/track-rules.js'),TRACKLAB=read('src/track-lab.js'),POLICY=js(data('track-policy')),PAIRS=js(data('pairs')),SHELL=read('src/shell.html'),CSS=read('src/shell.css')+'\n'+read('src/desktop.css')+'\n'+read('src/visuals.css')+'\n'+read('src/site.css'),SHELLJS=read('src/shell.js'),OUTREACH=read('src/outreach.html'),REACHJS=read('src/outreach.js'),MONTHS=js(data('outreach')),START=read('src/start.html'),ART=read('src/campus.svg')+read('src/desktop-campus.svg'),STARTJS=read('src/start.js'),SCENES=js(data('experiences')),PLANNER=read('src/planner.js'),ACADEMIC=read('src/academic.js'),UI=read('src/advisor.html'),PANEL=read('src/panel.html'),BOOK=read('src/book.js'),LOGIC=read('src/logic.js'),HEADER=js(header),LINKS=js(data('links')),RULES=js(rules),DB=js(db)).items():
 mark='@@'+key+'@@'
 assert html.count(mark)==1,mark
 html=html.replace(mark,val)
(target/'roadmap.html').write_text(html)
for key in ['track-policy','pairs']:
 (target/'data'/f'{key}.json').write_text(read(f'data/{key}.json'))
(target/'data/sources.json').write_text(js(db['refs']))
with (target/'data/courses.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow('과목명 전공 구분 자료번호 쪽 설명 학점 코드 학기'.split())
 for row in db['courses']:w.writerow(row[:6]+[row[6] or '']+row[7:])
bundle=root.parent/'내다부기-실행본.zip'
with zipfile.ZipFile(bundle,'w',zipfile.ZIP_DEFLATED) as z:
 for file in [target/'사용안내.txt',*target.glob('sources/*'),*target.glob('data/*')]:
  if file.is_file() and not file.name.startswith('.'):z.write(file,file.relative_to(target))
 z.writestr('roadmap.html',html.replace('추가 게시글과 이전 자료는 <a href="../HSP-Library/index.html">작업 폴더의 전체 자료실</a>에서 확인하세요.','자료 번호는 data/sources.json과 연결됩니다.'))
with zipfile.ZipFile(bundle) as z:assert not z.testzip()
