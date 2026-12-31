"""terms.json(용어 표)을 화면이 읽는 terms.js로 바꾼다. 용어 표를 고친 뒤 python3 build_data.py 를 실행한다."""
import json, pathlib
d = pathlib.Path(__file__).parent / 'data'
terms = json.loads((d / 'terms.json').read_text(encoding='utf-8'))
body = ',\n'.join(json.dumps(t, ensure_ascii=False) for t in terms)
(d / 'terms.js').write_text('// build_data.py가 만든 파일. 직접 고치지 말고 terms.json을 고친다.\nwindow.TERMS = [\n' + body + '\n];\n', encoding='utf-8')
print(len(terms), '개 용어')
