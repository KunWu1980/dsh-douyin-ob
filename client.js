window.__ModuleLoader__.load({
  id: '@local/dsh-douyin-ob',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'douyin-ob';
    const PANEL_ID = 'douyin-ob';

    const zh = {
      title: '抖音转OB（初学者适用）',
      panel: '抖音转OB',
      tabSingle: '单条抓取',
      tabBatch: '批量捕捉',
      placeholder: '粘贴抖音分享链接或整段分享文案（会自动提取链接），例如 https://v.douyin.com/xxxxxx/',
      batchHome: '博主主页链接（粘贴整段分享文案也可以，自动提取链接）',
      batchHomePlaceholder: 'https://www.douyin.com/user/MS4wLjABAAAA…',
      batchKeywords: '关键词（可多个，空格分隔；留空=全部作品）',
      batchKeywordsPlaceholder: '例如：AI 工具 教程',
      batchLimit: '扫描作品数上限',
      searchBtn: '搜索候选',
      searching: '正在打开主页并筛选候选，约 20–60 秒…',
      candidatesTitle: '候选清单　清单号：',
      candidatesEmpty: '没有候选，先点「搜索候选」。',
      homeEmpty: '请先填写博主主页链接（粘贴整段分享文案也可以）。',
      searchEmpty: '没有命中候选，请调整关键词或条数。',
      pickEmpty: '请先勾选要收录的候选。',
      pickAll: '全选',
      pickNone: '全不选',
      columnHeader: '候选视频',
      noteModeLabel: '入库方式',
      noteModeSingle: '每条一篇笔记',
      noteModeCollection: '汇成一篇合辑',
      collectBtn: '收录所选',
      collecting: '正在收录，下载+转写较慢，请耐心等待…',
      stop: '停止',
      stopping: '正在停止…',
      running: '正在抓取，请稍候（下载视频 + 离线语音转写，大约 1–3 分钟）…',
      start: '开始抓取',
      starting: '正在抓取…',
      empty: '请先粘贴一条抖音链接。',
      popupDone: '操作完成',
      popupFailed: '操作失败',
      notesTitle: '注意事项',
      note1: '首次使用需扫码登录一次抖音：会弹出浏览器窗口，用手机抖音扫码确认即可，之后再使用无需重复登录。',
      note2: '受限于本地语音模型，转写结果会偶有错字，导入完成后需人工校对修正。',
      note3: '使用前需准备前置软件：Node.js、Git、Python，建议在安装本插件之前先自行安装好。',
    };

    const en = {
      title: 'Douyin to Obsidian (for beginners)',
      panel: 'Douyin to OB',
      tabSingle: 'Single video',
      tabBatch: 'Batch capture',
      placeholder: 'Paste a Douyin share link or share text (the link is extracted automatically), e.g. https://v.douyin.com/xxxxxx/',
      batchHome: 'Creator homepage URL (paste the whole share text; the link is extracted)',
      batchHomePlaceholder: 'https://www.douyin.com/user/MS4wLjABAAAA…',
      batchKeywords: 'Keywords (space separated; empty = all posts)',
      batchKeywordsPlaceholder: 'e.g. AI tools tutorial',
      batchLimit: 'Max posts to scan',
      searchBtn: 'Search candidates',
      searching: 'Opening the profile and filtering, about 20–60s…',
      candidatesTitle: 'Candidates　token: ',
      candidatesEmpty: 'No candidates yet. Click "Search candidates" first.',
      homeEmpty: 'Paste the creator homepage URL (or the whole share text) first.',
      searchEmpty: 'No candidates matched. Adjust keywords or the scan limit.',
      pickEmpty: 'Select at least one candidate first.',
      pickAll: 'All',
      pickNone: 'None',
      columnHeader: 'Candidate videos',
      noteModeLabel: 'Import as',
      noteModeSingle: 'One note per video',
      noteModeCollection: 'One merged collection',
      collectBtn: 'Import selected',
      collecting: 'Importing. Download + transcribe takes a while…',
      stop: 'Stop',
      stopping: 'Stopping…',
      running: 'Importing now. Downloading and transcribing offline takes about 1–3 minutes…',
      start: 'Start importing',
      starting: 'Importing…',
      empty: 'Paste a Douyin link first.',
      popupDone: 'Finished',
      popupFailed: 'Failed',
      notesTitle: 'Before you start',
      note1: 'The first run needs a Douyin QR sign-in: a browser window opens, scan it with the Douyin app once, and later runs reuse that session.',
      note2: 'The local speech model is not perfect, so the transcript may contain typos that need a manual review after importing.',
      note3: 'Prerequisites are Node.js, Git and Python. Install them before installing this plugin.',
    };

    const colors = {
      text: 'var(--dsw-alias-label-primary)',
      muted: 'var(--dsw-alias-label-secondary)',
      faint: 'var(--dsw-alias-label-tertiary)',
      border: 'var(--dsw-alias-border-l2)',
      error: 'var(--dsw-alias-state-error-primary)',
      ok: 'var(--dsw-alias-state-business-primary)',
      warn: 'var(--dsw-alias-state-warn-label)',
    };

    /** 从整段分享文案里提取第一条链接（与 Python pick_url 同一套字符规则）。 */
    function extractUrl(text) {
      const m = String(text || '').match(/https?:\/\/[^\s"'<>）)】\u4e00-\u9fff]+/i);
      if (!m) return '';
      return m[0].replace(/[，。,.；;）)】]+$/, '');
    }

    /** 面板 → 宿主的直连 API（/api/douyin/*，由宿主 connection.fetch 路由提供）。 */
    async function api(path, payload) {
      let response;
      try {
        response = await fetch('/api/douyin/' + path, {
          method: payload === undefined ? 'GET' : 'POST',
          headers: payload === undefined ? undefined : { 'Content-Type': 'application/json' },
          body: payload === undefined ? undefined : JSON.stringify(payload),
        });
      } catch (error) {
        throw new Error('插件接口不可达：' + String((error && error.message) || error));
      }
      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      if (response.status === 404 && data && data.error === 'Unknown route') {
        throw new Error('插件接口未注册，请重启 DeepSeek Harness 后重试。');
      }
      if (!response.ok || !data || data.ok !== true) {
        const message = data && data.error ? data.error : 'HTTP ' + response.status;
        throw new Error(message);
      }
      return data;
    }

    function DouyinIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 18;
      const active = Boolean(props && props.active);
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        'aria-hidden': true,
        style: { display: 'block', color: active ? colors.text : colors.faint },
      },
        h('path', {
          d: 'M13.5 3v9.2a3.2 3.2 0 1 1-2.6-3.14V6.6a5.6 5.6 0 1 0 5.2 5.58V8.9c1.05.62 2.2.98 3.4.99V7.3a3.9 3.9 0 0 1-3.6-2.2l-.3-.6z',
          fill: 'currentColor',
        }),
      );
    }

    const inputStyle = {
      width: '100%',
      boxSizing: 'border-box',
      padding: '10px 12px',
      fontSize: 14,
      lineHeight: 1.5,
      color: colors.text,
      background: 'var(--dsw-alias-bg-layer-1)',
      border: '1px solid ' + colors.border,
      borderRadius: 8,
      outline: 'none',
      fontFamily: 'inherit',
    };

    const btnStyle = {
      padding: '8px 18px',
      fontSize: 14,
      fontWeight: 500,
      borderRadius: 8,
      border: '1px solid transparent',
      background: 'var(--dsw-alias-label-primary)',
      color: 'var(--dsw-alias-label-primary-foreground)',
      cursor: 'pointer',
    };

    const btnGhostStyle = {
      padding: '6px 12px',
      fontSize: 12,
      borderRadius: 6,
      border: '1px solid ' + colors.border,
      background: 'transparent',
      color: colors.muted,
      cursor: 'pointer',
    };

    function fmtDur(seconds) {
      const total = Math.max(0, Number(seconds) || 0);
      return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    }

    /** 停止/取消类消息不算失败。 */
    function isStopText(text) {
      return /^已停止|^正在停止/.test(String(text || ''));
    }

    function SingleTab(props) {
      const t = props.t;
      const [value, setValue] = React.useState('');
      const [status, setStatus] = React.useState(null);
      const busy = status !== null && status.kind === 'busy';

      const submit = async () => {
        if (busy) return;
        const url = extractUrl(value);
        if (url.length === 0) {
          setStatus({ kind: 'error', text: t('empty') });
          return;
        }
        setValue(url);
        setStatus({ kind: 'busy', text: t('running') });
        try {
          const data = await props.run(url);
          setStatus({ kind: data.ok ? 'ok' : 'error', text: data.text });
          showPopup(data.ok ? t('popupDone') : t('popupFailed'), data.text, data.ok);
          notifyDesktop(data.ok ? t('popupDone') : t('popupFailed'), data.text);
        } catch (error) {
          const text = String((error && error.message) || error);
          setStatus({ kind: isStopText(text) ? 'ok' : 'error', text });
          if (!isStopText(text)) showPopup(t('popupFailed'), text, false);
        }
      };

      const stop = async () => {
        if (!busy) return;
        setStatus({ kind: 'busy', text: t('stopping') });
        try {
          const data = await props.stop();
          setStatus({ kind: 'busy', text: String(data.message || t('stopping')) });
        } catch (error) {
          setStatus({ kind: 'error', text: String((error && error.message) || error) });
        }
      };

      const statusColor = status === null ? colors.muted : status.kind === 'error' ? colors.error : status.kind === 'ok' ? colors.ok : colors.muted;

      return h('div', null,
        h('textarea', {
          value: value,
          onChange: (event) => setValue(event.target.value),
          rows: 3,
          spellCheck: false,
          placeholder: 'https://v.douyin.com/…',
          style: Object.assign({}, inputStyle, { resize: 'vertical' }),
        }),
        h('div', { style: { margin: '14px 0 0', display: 'flex', gap: 10, alignItems: 'center' } },
          h('button', {
            type: 'button',
            onClick: submit,
            disabled: busy,
            style: Object.assign({}, btnStyle, busy ? {
              border: '1px solid ' + colors.border,
              background: 'var(--dsw-alias-interactive-bg-hover)',
              color: colors.muted,
              cursor: 'progress',
            } : null),
          }, busy ? t('starting') : t('start')),
          busy ? h('button', {
            type: 'button',
            onClick: stop,
            style: Object.assign({}, btnStyle, {
              border: '1px solid ' + colors.error,
              background: 'transparent',
              color: colors.error,
            }),
          }, t('stop')) : null,
        ),
        status === null ? null : h('div', { style: { margin: '12px 0 0', color: statusColor, fontSize: 13, whiteSpace: 'pre-wrap' } }, status.text),
      );
    }

    function BatchTab(props) {
      const t = props.t;
      const [home, setHome] = React.useState('');
      const [keywords, setKeywords] = React.useState('');
      const [limit, setLimit] = React.useState('40');
      const [items, setItems] = React.useState([]);
      const [token, setToken] = React.useState('');
      const [picked, setPicked] = React.useState(() => new Set());
      const [noteMode, setNoteMode] = React.useState('collection');
      const [status, setStatus] = React.useState(null);
      const busy = status !== null && status.kind === 'busy';

      const runSearch = async () => {
        if (busy) return;
        const url = extractUrl(home);
        if (url.length === 0) {
          setStatus({ kind: 'error', text: t('homeEmpty') });
          return;
        }
        setHome(url);
        setStatus({ kind: 'busy', text: t('searching') });
        try {
          const data = await props.search(url, keywords.trim(), Number(limit) || 40);
          const list = Array.isArray(data.items) ? data.items : [];
          setItems(list);
          setToken(String(data.token || ''));
          setPicked(new Set(list.map((_, index) => index)));
          const summary = list.length > 0
            ? `命中 ${list.length} 条候选${data.token ? `，清单号 ${data.token}` : ''}。已全选，可直接收录或取消勾选。`
            : t('searchEmpty');
          setStatus({ kind: list.length > 0 ? 'ok' : 'error', text: summary });
        } catch (error) {
          const text = String((error && error.message) || error);
          setStatus({ kind: isStopText(text) ? 'ok' : 'error', text });
        }
      };

      const runCollect = async () => {
        if (busy) return;
        if (picked.size === 0 || token.length === 0) {
          setStatus({ kind: 'error', text: t('pickEmpty') });
          return;
        }
        setStatus({ kind: 'busy', text: t('collecting') });
        try {
          const picks = Array.from(picked).sort((a, b) => a - b).map((n) => n + 1).join(',');
          const data = await props.collect(token, picks, noteMode);
          setStatus({ kind: data.ok ? 'ok' : 'error', text: data.text });
          showPopup(data.ok ? t('popupDone') : t('popupFailed'), data.text, data.ok);
          notifyDesktop(data.ok ? t('popupDone') : t('popupFailed'), data.text);
        } catch (error) {
          const text = String((error && error.message) || error);
          setStatus({ kind: isStopText(text) ? 'ok' : 'error', text });
          if (!isStopText(text)) showPopup(t('popupFailed'), text, false);
        }
      };

      const stop = async () => {
        if (!busy) return;
        setStatus({ kind: 'busy', text: t('stopping') });
        try {
          await props.stop();
          setStatus({ kind: 'busy', text: '正在停止，请稍候…' });
        } catch (error) {
          setStatus({ kind: 'error', text: String((error && error.message) || error) });
        }
      };

      const toggle = (index) => {
        setPicked((prev) => {
          const next = new Set(prev);
          if (next.has(index)) next.delete(index);
          else next.add(index);
          return next;
        });
      };

      const statusColor = status === null ? colors.muted : status.kind === 'error' ? colors.error : status.kind === 'ok' ? colors.ok : colors.muted;

      return h('div', null,
        h('div', { style: { margin: '0 0 10px' } },
          h('label', { style: { display: 'block', fontSize: 12, color: colors.muted, margin: '0 0 4px' } }, t('batchHome')),
          h('input', { value: home, onChange: (e) => setHome(e.target.value), placeholder: t('batchHomePlaceholder'), spellCheck: false, style: inputStyle }),
        ),
        h('div', { style: { margin: '0 0 10px' } },
          h('label', { style: { display: 'block', fontSize: 12, color: colors.muted, margin: '0 0 4px' } }, t('batchKeywords')),
          h('input', { value: keywords, onChange: (e) => setKeywords(e.target.value), placeholder: t('batchKeywordsPlaceholder'), spellCheck: false, style: inputStyle }),
        ),
        h('div', { style: { margin: '0 0 14px', display: 'flex', gap: 10, alignItems: 'center' } },
          h('label', { style: { fontSize: 12, color: colors.muted } }, t('batchLimit')),
          h('input', {
            type: 'number', min: 1, max: 200,
            value: limit,
            onChange: (e) => setLimit(e.target.value),
            style: Object.assign({}, inputStyle, { width: 90 }),
          }),
          h('button', { type: 'button', onClick: runSearch, disabled: busy, style: Object.assign({}, btnStyle, busy ? { background: 'var(--dsw-alias-interactive-bg-hover)', color: colors.muted, cursor: 'progress' } : null) },
            busy ? '…' : t('searchBtn')),
          busy ? h('button', {
            type: 'button', onClick: stop,
            style: Object.assign({}, btnStyle, { border: '1px solid ' + colors.error, background: 'transparent', color: colors.error }),
          }, t('stop')) : null,
        ),
        status === null ? null : h('div', { style: { margin: '0 0 12px', color: statusColor, fontSize: 13, whiteSpace: 'pre-wrap' } }, status.text),
        token.length > 0 ? h('div', { style: { margin: '0 0 10px', fontSize: 12, color: colors.muted } }, t('candidatesTitle') + token) : null,
        items.length > 0 ? h('div', { style: { border: '1px solid ' + colors.border, borderRadius: 8, overflow: 'hidden' } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--dsw-alias-bg-layer-1)', borderBottom: '1px solid ' + colors.border } },
            h('span', { style: { fontSize: 12, color: colors.muted, flex: 1 } }, t('columnHeader') + '：' + items.length),
            h('button', { type: 'button', onClick: () => setPicked(new Set(items.map((_, index) => index))), style: btnGhostStyle }, t('pickAll')),
            h('button', { type: 'button', onClick: () => setPicked(new Set()), style: btnGhostStyle }, t('pickNone')),
          ),
          h('div', { style: { maxHeight: 300, overflowY: 'auto' } },
            items.map((item, index) => h('label', {
              key: item.video_id || index,
              style: {
                display: 'flex', alignItems: 'flex-start', gap: 8,
                padding: '8px 12px', fontSize: 13, cursor: 'pointer',
                borderBottom: index < items.length - 1 ? '1px solid ' + colors.border : 'none',
              },
            },
              h('input', {
                type: 'checkbox',
                checked: picked.has(index),
                onChange: () => toggle(index),
                style: { margin: '3px 0 0' },
              }),
              h('span', { style: { flex: 1, color: colors.text } },
                h('span', null, `${index + 1}. ${item.title || item.video_id}`),
                h('span', { style: { display: 'block', fontSize: 12, color: colors.muted, margin: '2px 0 0' } },
                  `${fmtDur(item.duration)} · ${item.published || '未知日期'} · ${item.matched_by || ''} · 👍 ${item.like_count ?? 0}`),
              ),
            )),
          ),
        ) : h('div', { style: { fontSize: 13, color: colors.muted, padding: '8px 0' } }, t('candidatesEmpty')),
        items.length > 0 ? h('div', { style: { margin: '14px 0 0' } },
          h('div', { style: { fontSize: 12, color: colors.muted, margin: '0 0 6px' } }, t('noteModeLabel')),
          h('div', { style: { display: 'flex', gap: 8 } },
            h('button', {
              type: 'button', onClick: () => setNoteMode('single'),
              style: Object.assign({}, btnGhostStyle, noteMode === 'single' ? { borderColor: colors.ok, color: colors.ok } : null),
            }, t('noteModeSingle')),
            h('button', {
              type: 'button', onClick: () => setNoteMode('collection'),
              style: Object.assign({}, btnGhostStyle, noteMode === 'collection' ? { borderColor: colors.ok, color: colors.ok } : null),
            }, t('noteModeCollection')),
          ),
        ) : null,
        items.length > 0 ? h('div', { style: { margin: '14px 0 0' } },
          h('button', {
            type: 'button', onClick: runCollect, disabled: busy,
            style: Object.assign({}, btnStyle, busy ? { background: 'var(--dsw-alias-interactive-bg-hover)', color: colors.muted, cursor: 'progress' } : null),
          }, busy ? t('collecting') : t('collectBtn') + `（${picked.size}/${items.length}）`),
        ) : null,
      );
    }

    function DouyinPanel(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => key;
      const [tab, setTab] = React.useState('single');

      return h('div', { style: { maxWidth: 720, padding: '28px 32px', color: colors.text, fontSize: 14, lineHeight: 1.6 } },
        h('h1', { style: { margin: '0 0 6px', fontSize: 20, fontWeight: 600 } }, t('title')),
        h('p', { style: { margin: '0 0 16px', color: colors.muted, fontSize: 13 } }, t('placeholder')),
        h('div', { style: { display: 'flex', gap: 8, margin: '0 0 18px' } },
          h('button', {
            type: 'button', onClick: () => setTab('single'),
            style: Object.assign({}, btnGhostStyle, tab === 'single' ? { borderColor: colors.text, color: colors.text } : null),
          }, t('tabSingle')),
          h('button', {
            type: 'button', onClick: () => setTab('batch'),
            style: Object.assign({}, btnGhostStyle, tab === 'batch' ? { borderColor: colors.text, color: colors.text } : null),
          }, t('tabBatch')),
        ),
        tab === 'single'
          ? h(SingleTab, { t, run: props.run, stop: props.stop })
          : h(BatchTab, { t, search: props.search, collect: props.collect, stop: props.stop }),
        h('div', {
          style: {
            margin: '26px 0 0',
            padding: '14px 16px',
            borderRadius: 8,
            background: 'var(--dsw-alias-bg-layer-1)',
            border: '1px solid ' + colors.border,
          },
        },
          h('div', { style: { margin: '0 0 8px', fontWeight: 600, fontSize: 13, color: colors.warn } }, t('notesTitle')),
          h('p', { style: { margin: '0 0 6px', fontSize: 13, color: colors.muted } }, '1. ' + t('note1')),
          h('p', { style: { margin: '0 0 6px', fontSize: 13, color: colors.muted } }, '2. ' + t('note2')),
          h('p', { style: { margin: 0, fontSize: 13, color: colors.muted } }, '3. ' + t('note3')),
        ),
      );
    }

    /** 系统通知：Electron 渲染层里 Web Notification 会映射为系统弹窗；不可用则静默跳过。 */
    function notifyDesktop(title, body) {
      try {
        const N = typeof Notification === 'function' ? Notification : undefined;
        if (!N) return;
        if (N.permission === 'granted') {
          new N(title, { body: body.length > 180 ? body.slice(0, 177) + '…' : body });
        } else if (N.permission === 'default' && typeof N.requestPermission === 'function') {
          N.requestPermission().then((granted) => {
            if (granted === 'granted') new N(title, { body: body.length > 180 ? body.slice(0, 177) + '…' : body });
          }).catch(() => {});
        }
      } catch {
        // 通知不可用时静默跳过
      }
    }

    /** 应用内浮动弹窗：右下角浮出，12 秒后自动消失，可手动关闭。 */
    let activePopup = null;

    function dismissPopup() {
      if (!activePopup) return;
      if (activePopup.timer) clearTimeout(activePopup.timer);
      if (activePopup.parentNode) activePopup.parentNode.removeChild(activePopup);
      activePopup = null;
    }

    function showPopup(title, body, ok) {
      try {
        if (typeof document === 'undefined' || !document || !document.body) return;
        dismissPopup();
        const card = document.createElement('div');
        card.style.cssText = [
          'position:fixed', 'right:24px', 'bottom:24px', 'z-index:2147483000',
          'max-width:380px', 'padding:14px 18px', 'border-radius:12px',
          'background:var(--dsw-alias-bg-layer-1,#1e1f24)',
          'color:var(--dsw-alias-label-primary,#f2f3f5)',
          'border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.12))',
          'box-shadow:0 8px 30px rgba(0,0,0,.35)',
          'font-size:13px', 'line-height:1.6', 'font-family:inherit',
        ].join(';');
        const head = document.createElement('div');
        head.textContent = title;
        head.style.cssText = 'font-weight:600;font-size:14px;margin:0 26px 6px 0;color:' +
          (ok ? 'var(--dsw-alias-state-business-primary,#37b26c)' : 'var(--dsw-alias-state-error-primary,#e5544b)');
        const text = document.createElement('div');
        text.textContent = body;
        text.style.cssText = 'white-space:pre-wrap;word-break:break-all;';
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.textContent = '×';
        closeBtn.setAttribute('aria-label', 'close');
        closeBtn.style.cssText = [
          'position:absolute', 'top:8px', 'right:10px', 'width:22px', 'height:22px',
          'border:none', 'border-radius:6px', 'background:transparent',
          'color:var(--dsw-alias-label-secondary,#9aa0a6)', 'font-size:16px', 'line-height:1',
          'cursor:pointer', 'padding:0',
        ].join(';');
        card.appendChild(head);
        card.appendChild(text);
        card.appendChild(closeBtn);
        const dismiss = () => {
          if (card.timer) clearTimeout(card.timer);
          if (card.parentNode) card.parentNode.removeChild(card);
          if (activePopup === card) activePopup = null;
        };
        closeBtn.addEventListener('click', dismiss);
        card.timer = setTimeout(dismiss, 12000);
        document.body.appendChild(card);
        activePopup = card;
      } catch {
        // 无法弹出时静默跳过（面板状态行仍会显示结果）
      }
    }

    return {
      // 面板操作全部直连宿主 /api/douyin/*，不依赖会话与斜杠命令。
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'douyin-ob: dictionaries');
        const t = ctx.locale.bind(NS);

        const run = async (url) => api('ingest', { target: url, force: false });
        const search = async (url, keywords, limit) => api('search', { target: url, keyword: keywords, limit: Number(limit) || 40 });
        const collect = async (token, picks, noteMode) => api('collect', { token, picks, noteMode: noteMode === 'single' ? 'single' : 'collection' });
        const stop = async () => api('stop');

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({ t, run, search, collect, stop }),
        }, DouyinPanel));

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          locale: NS,
          label: () => t('panel'),
        }, DouyinIcon));
      },
    };
  },
});
