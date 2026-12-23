"""Read official capstone PDFs. Validate all tables before replacing the snapshot."""
import json, re, subprocess, sys
from pathlib import Path
import pymupdf
root=Path(__file__).resolve().parent
data=root/'data'
sources=root.parent/'Proposal/sources'
feeds=json.loads((data/'feeds.json').read_text())
catalog=json.loads((data/'catalog.json').read_text())
def norm(t):return re.sub(r'[\s·ㆍ․]','',t or '').lower()
majors={norm(t[0]):t[0] for t in catalog['tracks']}
def parse(feed,content):
    doc=pymupdf.open(stream=content,filetype='pdf')
    year,sem=feed['term'].split('-')
    if year+'학년도'+sem+'학기' not in norm(doc[0].get_text()):raise ValueError('학기 불일치')
    sections=[];rows=[];assigned={}
    for i,page in enumerate(doc,1):
        sections.append([f'{i}쪽',page.get_text(sort=True)])
        tables=page.find_tables().tables
        if len(tables)!=1 or tables[0].col_count!=5:raise ValueError('표 형식 변경')
        for row in tables[0].extract():
            _,m,code,group,name=[' '.join((x or '').split()) for x in row]
            if code=='과목코드':continue
            if m and m!='·':assigned[code]=majors.get(norm(m),m.replace(' ',''))
            if not all([code,group,name]) or len(name)>90:raise ValueError(row)
            rows.append((i,code,group,name))
    major=None;courses=[]
    for i,code,group,name in rows:
        major=assigned.get(code,major)
        if not major:raise ValueError(code)
        courses.append([name,major,'캡스톤 편성',feed['id'],i,'',0,code+' / '+group+'분반',feed['term']])
    if not courses:raise ValueError('빈 목록')
    return courses,[feed['term']+' 캡스톤디자인 교과목 편성 현황',feed['url'],sections]
files={}
for f in feeds:
    path=sources/(str(f['id'])+'.pdf')
    if not f['url'].startswith('https://www.hansung.ac.kr/'):raise ValueError('학교 주소 확인')
    raw=path.read_bytes() if '--offline' in sys.argv else subprocess.check_output(['curl','-fsS','--max-time','45',f['url']])
    if not raw.startswith(b'%PDF'):raise ValueError('PDF 응답이 아닙니다. 기존 자료 유지')
    courses,ref=parse(f,raw)
    print(f['term'],len(courses))
    files[path]=raw
    catalog['courses']=[c for c in catalog['courses'] if c[3]!=f['id']]+courses
    catalog['refs'][str(f['id'])]=ref
for path,raw in files.items():path.write_bytes(raw)
(data/'catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':')))
