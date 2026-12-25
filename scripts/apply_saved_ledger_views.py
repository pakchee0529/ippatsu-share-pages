"""Common normal shared-card / instruction / new-ledger / daily generation.

Called by generate_portal.py after the existing quantity/map guards, for the
requested date only. No network access, business state changes or trial inputs.
"""
from pathlib import Path
from html import escape,unescape
import re,json

from portal_appearance import LOOK_VERSION, VIEW_VERSION, appearance_head
from search_noindex import noindex_html

CODES=['E10','E20','E30','E40','E50','E60','N10','N20','N30','N40','N50','N60','SB','TK','TR']
ASSET_VERSION='20261216-photo-basis-r1'
# The input guard was released separately from the daily views. Keep each
# asset pinned, including the version in transitive imports and the offline shell.
INPUT_VERSION = '20261216-input-look-r1'
BUSH_VIEW_VERSION = '20261222-bush-r1'
REPORT_VERSION = '20261222-report-r1'
INPUT_MODULES = frozenset({'input-bootstrap.mjs', 'input.mjs', 'guard-actual.mjs', 'construction-fields.mjs', 'construction-fields.css'})


def _check_asset_version(ref):
    path, separator, query = ref.partition('?')
    name = path.removeprefix('./')
    version = INPUT_VERSION if name in INPUT_MODULES else ASSET_VERSION
    if name in {'ledger-view-model.mjs', 'ledger-view-render.mjs', 'read-model.mjs'}:
        version = BUSH_VIEW_VERSION
    if name == 'day-completion.mjs':
        version = REPORT_VERSION
    if name == 'views.mjs':
        version = VIEW_VERSION
    if '/' in name or '\\' in name or not separator or query != 'v=' + version:
        raise ValueError('Mixed ledger asset generation: ' + ref)
    return name


SCREEN_STYLESHEET='daily-hallmark-r2.css'
FIELD_LAYOUT_START='261120'
FIELD_LAYOUT_STYLESHEET='daily-field-layout-r1.css'

def screen_style_link(prefix: str) -> str:
    return f'<link rel="stylesheet" href="{prefix}{SCREEN_STYLESHEET}?v={ASSET_VERSION}">'


def field_layout_link(prefix: str, date: str) -> str:
    if date < FIELD_LAYOUT_START:
        return ''
    return f'<link rel="stylesheet" href="{prefix}{FIELD_LAYOUT_STYLESHEET}?v={ASSET_VERSION}">'
FIELDS=['branch_cut_under_10','branch_cut_10_20','branch_cut_20_30','branch_cut_30_40','branch_cut_40_50','branch_cut_over_50','root_cut_under_10','root_cut_10_20','root_cut_20_30','root_cut_30_40','root_cut_40_50','root_cut_over_50','brush_area_m2','bamboo_count','vine_locations']
def validate_asset_generation(root):
    assets = root / 'portal' / 'shared-ledger'
    # The authenticated day action must be present, but outside the offline input cache.
    for entry, target in [('views.mjs', 'day-completion.mjs'), ('day-completion.mjs', 'day-completion.css')]:
        link = f'./{target}?v={REPORT_VERSION}'
        if not (assets / target).is_file() or not re.search(
                r'''["']''' + re.escape(link) + r'''["']''', (assets / entry).read_text(encoding='utf-8')):
            raise ValueError('Missing day report asset or wrong version: ' + target)
    html = (assets / 'input.html').read_text(encoding='utf-8')
    worker = (assets / 'sw.js').read_text(encoding='utf-8')
    cache = re.search(r"""const\s+CACHE\s*=\s*['"]([^'"]+)['"]""", worker)
    if not cache or cache[1] != 'ippatsu-shared-ledger-' + INPUT_VERSION:
        raise ValueError('Offline cache generation mismatch')
    match = re.search(r'const ASSETS=(\[.*?\]);', worker, re.S)
    if not match:
        raise ValueError('Missing ledger asset list')
    names = json.loads(match[1])
    shell = set()
    for ref in names:
        name = 'input.html' if ref == './input.html' else _check_asset_version(ref)
        if name in shell or not (assets / name).is_file():
            raise ValueError('Missing or duplicate offline shell asset: ' + name)
        shell.add(name)
    if not (INPUT_MODULES | {'input.html'}) <= shell:
        raise ValueError('Incomplete ledger input shell')
    def refs(text):
        return re.findall(r"""(?:src|href)=["']([^"']+\.(?:mjs|css)(?:\?[^"']*)?)["']""", text)
    # The only non-ledger references allowed in this shell are the exact
    # versioned appearance entries, cached separately from mandatory inputs.
    if appearance_head(html, '../') != html:
        raise ValueError('Missing or outdated appearance head')
    looks = [f'../assets/appearance/{name}?v={LOOK_VERSION}'
             for name in ('first-paint.js', 'portal.css', 'portal.mjs')]
    look_cache = re.search(r'const LOOKS=(\[.*?\]);', worker)
    if not look_cache or json.loads(look_cache[1]) != looks:
        raise ValueError('Offline appearance cache mismatch')
    entry = {_check_asset_version(ref) for ref in refs(html) if ref != looks[1]}
    if 'input-bootstrap.mjs' not in entry or not entry <= shell:
        raise ValueError('Ledger input generation mismatch')
    for path in assets.glob('*.mjs'):
        text = path.read_text(encoding='utf-8')
        if re.search(r'[?&]ui=\d', text):
            raise ValueError('Hardcoded input-link generation: ' + path.name)
        for target in re.findall(r"""['"](\./[^'"]+\.mjs(?:\?[^'"]*)?)['"]""", text):
            _check_asset_version(target)


def _with_assistant_link(text, date):
    """The company generator supplies the same navigation with only the TOP link."""
    def complete(match):
        nav = match[0]
        if 'href="../../portal/"' not in nav or 'href="../../portal/assistant/' in nav:
            return nav
        link = f'  <a href="../../portal/assistant/?date={date}">この日の予定を相談</a>'
        return nav[:-len('</nav>')].rstrip() + '\n' + link + '\n</nav>'
    return re.sub(r'<nav class="share-quick-nav"[^>]*>.*?</nav>', complete, text,
                  count=1, flags=re.S)


def _retain_case_bindings(text, date, entries):
    """Keep existing case checks on a regenerated day. Never infer one from position."""
    configs = re.findall(r'<script id="shared-ledger-config" type="application/json">(.*?)</script>', text, re.S)
    if not configs:
        return
    if len(configs) != 1:
        raise ValueError('Ambiguous shared ledger config')
    previous = json.loads(configs[0])
    if previous.get('date') != date:
        return
    by_number = {}
    for row in previous.get('cases', []):
        number = row['cs']
        if number in by_number:
            raise ValueError('Duplicate published management number')
        by_number[number] = row.get('binding')
    for entry in entries:
        binding = by_number.get(entry['cs'])
        if binding is not None:
            if not isinstance(binding, str) or not re.fullmatch('[0-9a-f]{64}', binding):
                raise ValueError('Invalid published case binding')
            entry['binding'] = binding



def transform(root:Path,date:str,text:str,*,asset_root=None)->str:
    validate_asset_generation(asset_root or root)
    if not re.fullmatch(r'\d{6}',date):raise ValueError('Invalid shared date')
    entries=[]
    def card_replace(m):
        card=m.group();number=re.search(r'<p class="item-mgmt">([^<]+)</p>',card)
        if not number:return card
        cs=re.sub(r'\D','',unescape(number[1]));assert len(cs)==8,'ambiguous management number'
        title=re.search(r'<h2 class="card-title">(.*?)</h2>',card,re.S);assert title
        base={}
        for code,field in zip(CODES,FIELDS):
            value=re.search(r'<td[^>]*data-quantity-field="'+field+r'"[^>]*data-quantity-state="([^"]+)"[^>]*>([^<]+)</td>',card)
            assert value,cs+' '+field
            if value[1] not in {'confirmed','unknown'}:raise ValueError(cs+' '+field+': invalid quantity state')
            base[code]=float(re.sub(r'(㎡|本|箇所)$','',value[2])) if value[1]=='confirmed' else None
            if base[code] is not None and base[code].is_integer():base[code]=int(base[code])
        entries.append({'cs':cs,'label':unescape(re.sub('<[^>]+>','',title[1])),'base':base})
        target='../../portal/shared-ledger/input.html?date='+date+'&amp;management_no='+cs+'&amp;ui='+ASSET_VERSION
        footer=f'<div class="photo-ledger-input-footer"><a class="btn btn-photo-ledger-input" href="instructions/?management_no={cs}">指示書</a><a class="btn btn-photo-ledger-input" href="{target}" style="margin-top:6px">台帳入力</a></div>'
        card,n=re.subn(r'<div class="photo-ledger-input-footer">.*?</div>(?:<div class="detail-edit-footer">.*?</div>)?',lambda _:footer,card,count=1,flags=re.S)
        if not n:card=card.replace('</article>',footer+'</article>')
        card=re.sub(r'^<article\b[^>]*>',lambda t:re.sub(r'\s+id="case-\d{8}"','',t[0]),card,count=1)
        card=re.sub(r'(<article\b[^>]*)(>)',r'\1 id="case-'+cs+r'"\2',card,count=1)
        return card
    text=re.sub(r'<article\b[^>]*>.*?</article>',card_replace,text,flags=re.S)
    if len({e['cs'] for e in entries})!=len(entries):raise ValueError('Duplicate current CS; cannot bind ledger automatically')
    if not entries:return text
    _retain_case_bindings(text, date, entries)
    text = _with_assistant_link(text, date)
    config={'date':date,'api':'https://evmgsqdrojxppxknrzfk.supabase.co/functions/v1/photo-ledger-v2','cases':entries}
    text=re.sub(r'<script id="shared-ledger-config" type="application/json">.*?</script>\s*','',text,flags=re.S)
    text=re.sub(r'<script type="module" src="(?:assets/views.mjs|../../portal/shared-ledger/views.mjs)(?:\?[^"]*)?"></script>\s*','',text)
    encoded=json.dumps(config,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    version=VIEW_VERSION
    text=text.replace('</body>','<script id="shared-ledger-config" type="application/json">'+encoded+'</script>\n<script type="module" src="../../portal/shared-ledger/views.mjs?v='+version+'"></script>\n</body>')
    if 'data-daily-clearance' not in text:text=text.replace('<main>','<main>\n<p data-daily-clearance><a class="btn" href="daily/">日次離隔表</a></p>',1)
    style_link=screen_style_link('../../portal/shared-ledger/')
    text=re.sub(r'<link rel="stylesheet" href="../../portal/shared-ledger/daily-hallmark-r[12]\.css\?v='+re.escape(ASSET_VERSION)+r'">\n?', '', text, count=1)
    text=re.sub(r'(<!-- share-page-readability:end -->)\s*(</head>)',r'\1\n\n\2',text)
    layout_link=field_layout_link('../../portal/shared-ledger/',date)
    if layout_link:
        text=text.replace(layout_link+'\n','',1)
    styles=style_link+'\n'+(layout_link+'\n' if layout_link else '')
    text=text.replace('</head>',styles+'</head>',1)
    templates(root,date,encoded)
    return appearance_head(text, '../../portal/')

INSTRUCTION_NOTE_ENTRY = """
<section aria-labelledby="permanent-note-heading">
  <h2 id="permanent-note-heading">恒久メモ <button type="button" id="permanent-note-edit" aria-label="恒久メモを編集" hidden>✎</button></h2>
  <p id="permanent-note-text" style="white-space:pre-wrap"></p>
  <div id="permanent-note-draft" hidden>
    <label for="permanent-note-value">恒久メモ</label>
    <textarea id="permanent-note-value" rows="4" maxlength="10000"></textarea>
    <button id="permanent-note-save" type="button">保存</button>
    <button id="permanent-note-cancel" type="button">キャンセル</button>
  </div>
  <p id="permanent-note-status" role="status"></p>
</section>
"""
NEXT_NOTE_ENTRY = INSTRUCTION_NOTE_ENTRY.replace("permanent-note", "next-note").replace("恒久メモ", "次回メモ")
NOTE_EDITOR_SCRIPT = '<script type="module" src="../../../portal/case-note-editor/permanent-preview.js?v=2"></script>'



def templates(root,date,encoded,permanent_notes=None):
    style='body{font-family:system-ui,sans-serif;margin:0;background:#f1f5f9;color:#172534}main,header{max-width:1050px;margin:auto;padding:16px}a{color:#0755a1}table{border-collapse:collapse;width:100%;background:white}th,td{border:1px solid #cbd5e1;padding:9px;text-align:left;overflow-wrap:anywhere}.scroll{overflow-x:auto}.saved-ledger-status{font-size:.85rem;color:#475569}.card{width:auto!important}h1{font-size:1.3rem}.view-help{font-size:.9rem}.view-nav{display:flex;gap:8px;flex-wrap:wrap}.view-nav>a{display:inline-flex;padding:10px 14px;border:1px solid #93c5fd;border-radius:8px;background:white;color:#0755a1;text-decoration:none}'
    for folder,mode,title,content in [('instructions','instructions','指示書','<div id="content"></div>'),('daily','daily','日次離隔表','<div id="content"></div>')]:
        note_style = ''
        if mode == 'instructions':
            note_style = '<link rel="stylesheet" href="../../../portal/case-note-editor/instruction-memos-r1.css">'
            content += INSTRUCTION_NOTE_ENTRY + NEXT_NOTE_ENTRY + NOTE_EDITOR_SCRIPT
            target = root/'share'/date/folder/'index.html'
            if permanent_notes is None and target.is_file():
                previous = re.search(r'<script id="permanent-note-data" type="application/json">(.*?)</script>',
                                     target.read_text('utf8'), re.S)
                if previous:
                    permanent_notes = json.loads(previous[1])
            note_data = json.dumps(permanent_notes or {}, ensure_ascii=False).replace('<', r'\u003c')
            content += '<script id="permanent-note-data" type="application/json">' + note_data + '</script>'
        out=root/'share'/date/folder;out.mkdir(exist_ok=True)
        nav='<nav class="view-nav"><a href="../">共有ページに戻る</a><a id="ledger-input-top" href="#">台帳入力</a></nav>' if mode=='instructions' else '<a href="../">当日の共有ページへ戻る</a>'
        html=f'<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{date} {title}</title><style>{style}</style>{screen_style_link('../../../portal/shared-ledger/')}{field_layout_link('../../../portal/shared-ledger/',date)}{note_style}</head><body data-share-view="{mode}"><header>{nav}<h1>{title}</h1><p>閲覧用。変更・追加は新版台帳で入力し、ポータル保存後に反映します。</p></header><main><div id="error" role="alert"></div>{content}</main><script id="shared-ledger-config" type="application/json">{encoded}</script><script type="module" src="../../../portal/shared-ledger/views.mjs?v={VIEW_VERSION}"></script></body></html>'
        html=noindex_html(f'share/{date}/{folder}/index.html', appearance_head(html, '../../../portal/'))
        target=out/'index.html'
        if target.exists() and target.read_bytes().endswith(b'\n'):html+='\n'
        if not target.exists() or target.read_text(encoding='utf-8')!=html:target.write_text(html,encoding='utf-8',newline='\n')
