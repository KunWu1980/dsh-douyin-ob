window.__ModuleLoader__.load({
  id: 'dsh-douyin-ob',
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
      singleLinkLabel: '抖音分享链接',
      placeholder: '粘贴抖音分享链接或整段分享文案（会自动提取链接），例如 https://v.douyin.com/xxxxxx/',
      batchHome: '博主主页链接（粘贴整段分享文案也可以，自动提取链接）',
      batchHomePlaceholder: 'https://www.douyin.com/user/MS4wLjABAAAA…',
      batchKeywords: '关键词（可多个，空格分隔；留空=全部作品）',
      batchKeywordsPlaceholder: '例如：AI 工具 教程',
      batchLimit: '扫描作品数上限',
      searchBtn: '搜索候选',
      searching: '正在打开主页并筛选候选，约 20–60 秒…',
      searchingShort: '搜索中…',
      candidatesTitle: '候选清单　清单号：',
      candidatesEmpty: '没有候选，先点「搜索候选」。',
      homeEmpty: '请先填写博主主页链接（粘贴整段分享文案也可以）。',
      searchEmpty: '没有命中候选，请调整关键词或条数。',
      pickEmpty: '请先勾选要收录的候选。',
      pickAll: '全选',
      pickNone: '全不选',
      columnHeader: '候选视频',
      unknownDate: '未知日期',
      noteModeLabel: '入库方式',
      noteModeSingle: '每条一篇笔记',
      noteModeCollection: '汇成一篇合辑',
      collectBtn: '收录所选',
      collecting: '正在收录，下载+转写较慢，请耐心等待…',
      collectingShort: '收录中…',
      confirmTitle: '确认收录所选视频？',
      confirmScope: '本次将收录：',
      confirmNote: '下载与离线转写较慢；已存在的视频会自动跳过，不会覆盖已有笔记。',
      confirmOk: '确认收录',
      confirmCancel: '取消',
      hitBefore: '命中 ',
      hitMid: ' 条候选',
      hitToken: '，清单号 ',
      hitTail: '。已全选，可直接收录或取消勾选。',
      stop: '停止',
      stopping: '正在停止…',
      running: '正在抓取，请稍候（下载视频 + 离线语音转写，大约 1–3 分钟）…',
      start: '开始抓取',
      starting: '正在抓取…',
      empty: '请先粘贴一条抖音链接。',
      busyBanner: '已有任务进行中',
      busyBannerHint: '同一时间只能执行一个任务，可先停止当前任务再开始新的。',
      actIngest: '抓取',
      actSearch: '搜索',
      actCollect: '收录',
      actScan: '扫描主页',
      actTask: '任务',
      apiUnreachable: '插件接口不可达',
      apiRoute: '插件接口未注册，请重启 DeepSeek Harness 后重试。',
      apiHttp: 'HTTP ',
      timeoutRead: '请求超时，请稍后重试。',
      timeoutWrite: '等待结果超时：任务可能仍在后台执行。请先在 Obsidian「抖音收藏」目录确认是否已写入，再决定是否重试，避免重复导入。',
      popupDone: '操作完成',
      popupFailed: '操作失败',
      close: '关闭',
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
      singleLinkLabel: 'Douyin share link',
      placeholder: 'Paste a Douyin share link or share text (the link is extracted automatically), e.g. https://v.douyin.com/xxxxxx/',
      batchHome: 'Creator homepage URL (paste the whole share text; the link is extracted)',
      batchHomePlaceholder: 'https://www.douyin.com/user/MS4wLjABAAAA…',
      batchKeywords: 'Keywords (space separated; empty = all posts)',
      batchKeywordsPlaceholder: 'e.g. AI tools tutorial',
      batchLimit: 'Max posts to scan',
      searchBtn: 'Search candidates',
      searching: 'Opening the profile and filtering, about 20–60s…',
      searchingShort: 'Searching…',
      candidatesTitle: 'Candidates · token: ',
      candidatesEmpty: 'No candidates yet. Click "Search candidates" first.',
      homeEmpty: 'Paste the creator homepage URL (or the whole share text) first.',
      searchEmpty: 'No candidates matched. Adjust keywords or the scan limit.',
      pickEmpty: 'Select at least one candidate first.',
      pickAll: 'All',
      pickNone: 'None',
      columnHeader: 'Candidate videos',
      unknownDate: 'unknown date',
      noteModeLabel: 'Import as',
      noteModeSingle: 'One note per video',
      noteModeCollection: 'One merged collection',
      collectBtn: 'Import selected',
      collecting: 'Importing. Download + transcribe takes a while…',
      collectingShort: 'Importing…',
      confirmTitle: 'Import the selected videos?',
      confirmScope: 'Videos to import: ',
      confirmNote: 'Download and offline transcription take a while. Existing videos are skipped; existing notes are never overwritten.',
      confirmOk: 'Import now',
      confirmCancel: 'Cancel',
      hitBefore: 'Matched ',
      hitMid: ' candidates',
      hitToken: ', token ',
      hitTail: '. All selected — import directly or uncheck first.',
      stop: 'Stop',
      stopping: 'Stopping…',
      running: 'Importing now. Downloading and transcribing offline takes about 1–3 minutes…',
      start: 'Start importing',
      starting: 'Importing…',
      empty: 'Paste a Douyin link first.',
      busyBanner: 'A task is already running',
      busyBannerHint: 'Only one task can run at a time. Stop it before starting another.',
      actIngest: 'importing',
      actSearch: 'searching',
      actCollect: 'importing',
      actScan: 'scanning a profile',
      actTask: 'running a task',
      apiUnreachable: 'Plugin API unreachable',
      apiRoute: 'The plugin API is not registered. Restart DeepSeek Harness and try again.',
      apiHttp: 'HTTP ',
      timeoutRead: 'The request timed out. Try again.',
      timeoutWrite: 'Timed out waiting for the result: the task may still be running in the background. Check the Douyin collection folder in Obsidian before retrying, to avoid duplicate imports.',
      popupDone: 'Finished',
      popupFailed: 'Failed',
      close: 'Close',
      notesTitle: 'Before you start',
      note1: 'The first run needs a Douyin QR sign-in: a browser window opens, scan it with the Douyin app once, and later runs reuse that session.',
      note2: 'The local speech model is not perfect, so the transcript may contain typos that need a manual review after importing.',
      note3: 'Prerequisites are Node.js, Git and Python. Install them before installing this plugin.',
    };

    // 仅使用宿主 Theme.listTokens 公开的 14 个 token（设计基线 §二）。
    const colors = {
      text: 'var(--dsw-alias-label-primary)',
      muted: 'var(--dsw-alias-label-secondary)',
      border: 'var(--dsw-alias-border-l2)',
      brand: 'var(--dsw-alias-brand-primary)',
      error: 'var(--dsw-alias-state-error-primary)',
      ok: 'var(--dsw-alias-state-success-primary)',
      warn: 'var(--dsw-alias-state-warn-primary)',
    };

    /** 状态点颜色：busy 用边框色（中性），unknown 用警示色。 */
    const STATUS_DOT = {
      busy: 'var(--dsw-alias-border-l2)',
      ok: colors.ok,
      error: colors.error,
      unknown: colors.warn,
    };

    /** 从整段分享文案里提取第一条链接（与 Python pick_url 同一套字符规则）。 */
    function extractUrl(text) {
      const m = String(text || '').match(/https?:\/\/[^\s"'<>）)】\u4e00-\u9fff]+/i);
      if (!m) return '';
      return m[0].replace(/[，。,.；;）)】]+$/, '');
    }

    /** 各路由的客户端超时（宿主 timeoutSeconds 默认 900s，写操作对齐）。 */
    const API_TIMEOUTS = { status: 15000, stop: 20000, search: 180000, ingest: 900000, collect: 900000 };

    /** 面板 → 宿主的直连 API（/api/douyin/*）。带超时、外部取消信号与本地化错误。 */
    function makeApi(t) {
      return async function api(path, payload, externalSignal) {
        const controller = new AbortController();
        let timedOut = false;
        const onExternalAbort = () => controller.abort();
        if (externalSignal) {
          if (externalSignal.aborted) controller.abort();
          else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
        }
        const timer = setTimeout(() => { timedOut = true; controller.abort(); }, API_TIMEOUTS[path] ?? 120000);
        let response;
        try {
          response = await fetch('/api/douyin/' + path, {
            method: payload === undefined ? 'GET' : 'POST',
            headers: payload === undefined ? undefined : { 'Content-Type': 'application/json' },
            body: payload === undefined ? undefined : JSON.stringify(payload),
            signal: controller.signal,
          });
        } catch (error) {
          if (timedOut) {
            const timeoutError = new Error(t('timeoutRead'));
            timeoutError.timeout = true;
            throw timeoutError;
          }
          if (externalSignal && externalSignal.aborted) {
            const abortedError = new Error('aborted');
            abortedError.aborted = true;
            throw abortedError;
          }
          throw new Error(`${t('apiUnreachable')}: ${String((error && error.message) || error)}`);
        } finally {
          clearTimeout(timer);
          if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
        }
        let data = null;
        try {
          data = await response.json();
        } catch {
          data = null;
        }
        if (response.status === 404 && data && data.error === 'Unknown route') {
          throw new Error(t('apiRoute'));
        }
        if (!response.ok || !data || data.ok !== true) {
          const message = data && data.error ? data.error : `${t('apiHttp')}${response.status}`;
          throw new Error(message);
        }
        return data;
      };
    }

    function DouyinIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 18;
      const active = Boolean(props && props.active);
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        'aria-hidden': true,
        focusable: 'false',
        style: { display: 'block', color: active ? colors.text : colors.muted },
      },
        h('path', {
          d: 'M13.5 3v9.2a3.2 3.2 0 1 1-2.6-3.14V6.6a5.6 5.6 0 1 0 5.2 5.58V8.9c1.05.62 2.2.98 3.4.99V7.3a3.9 3.9 0 0 1-3.6-2.2l-.3-.6z',
          fill: 'currentColor',
        }),
      );
    }

    // 辅助文字统一走 max(12px, x em)：跟随宿主缩放且有 12px 地板（设计基线 §三）。
    const FS_AUX = 'max(12px, 0.8571em)';
    const FS_SECONDARY = 'max(12px, 0.9286em)';

    const inputStyle = {
      width: '100%',
      boxSizing: 'border-box',
      padding: '10px 12px',
      fontSize: '1em',
      lineHeight: 1.5,
      color: colors.text,
      background: 'var(--dsw-alias-bg-layer-1)',
      border: '1px solid ' + colors.border,
      borderRadius: 8,
      fontFamily: 'inherit',
    };

    const btnPrimaryStyle = {
      padding: '8px 18px',
      fontSize: '1em',
      fontWeight: 500,
      borderRadius: 8,
      border: '1px solid transparent',
      background: 'var(--dsw-alias-label-primary)',
      color: 'var(--dsw-alias-bg-base)',
      cursor: 'pointer',
    };

    const btnGhostStyle = {
      padding: '6px 12px',
      fontSize: FS_AUX,
      borderRadius: 6,
      border: '1px solid ' + colors.border,
      background: 'transparent',
      color: colors.muted,
      cursor: 'pointer',
    };

    const btnDangerStyle = {
      padding: '8px 18px',
      fontSize: '1em',
      fontWeight: 500,
      borderRadius: 8,
      border: '1px solid ' + colors.error,
      background: 'transparent',
      color: colors.error,
      cursor: 'pointer',
    };

    // 按钮六态与输入焦点态：不覆盖宿主 outline，只补充可见焦点（设计基线 §二/§四）。
    const CONTROL_CSS = [
      '.dyx-btn { transition: background-color .12s ease, border-color .12s ease, color .12s ease, opacity .12s ease, filter .12s ease; }',
      '.dyx-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }',
      '.dyx-btn:disabled { opacity: .6; cursor: not-allowed; }',
      '.dyx-btn[data-busy="true"] { cursor: progress; }',
      '.dyx-btn-primary:hover:not(:disabled):not([data-busy="true"]) { filter: brightness(.92); }',
      '.dyx-btn-primary:active:not(:disabled):not([data-busy="true"]) { filter: brightness(.85); }',
      '.dyx-btn-ghost:hover:not(:disabled):not([data-busy="true"]) { background: var(--dsw-alias-bg-layer-1); }',
      '.dyx-btn-ghost:active:not(:disabled):not([data-busy="true"]) { background: var(--dsw-alias-bg-layer-2); }',
      `.dyx-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }`,
      `.dyx-btn-danger:active:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 20%, transparent); }`,
      '.dyx-input:focus-visible { border-color: var(--dsw-alias-brand-primary); }',
    ].join('\n');

    function fmtDur(seconds) {
      const total = Math.max(0, Number(seconds) || 0);
      return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    }

    /** 停止/取消类消息不算失败。 */
    function isStopText(text) {
      return /^已停止|^正在停止/.test(String(text || ''));
    }

    /** 状态行：颜色只放在圆点上，文字用正文色；错误 alert、其余 status。 */
    function StatusLine(props) {
      const status = props.status;
      if (status === null) return null;
      const textColor = status.kind === 'busy' ? colors.muted : colors.text;
      return h('div', {
        role: status.kind === 'error' ? 'alert' : 'status',
        'aria-busy': status.kind === 'busy' ? 'true' : undefined,
        style: { margin: '12px 0 0', display: 'flex', gap: 8, alignItems: 'flex-start' },
      },
        h('span', {
          'aria-hidden': true,
          style: { flexShrink: 0, width: 8, height: 8, borderRadius: 8, marginTop: 7, background: STATUS_DOT[status.kind] || STATUS_DOT.busy },
        }),
        h('span', { style: { color: textColor, fontSize: FS_SECONDARY, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }, status.text),
      );
    }

    /** 宿主风格的确认对话框：alertdialog + 焦点圈定 + Esc + 焦点归还（设计基线 §四）。 */
    function ConfirmDialog(props) {
      const cancelRef = React.useRef(null);
      const dialogRef = React.useRef(null);
      React.useEffect(() => {
        // Capture the trigger BEFORE moving focus to Cancel, otherwise cleanup would
        // "restore" focus to the button inside the dialog that is about to unmount.
        const previous = typeof document !== 'undefined' && document.activeElement ? document.activeElement : null;
        const node = cancelRef.current;
        if (node && typeof node.focus === 'function') node.focus();
        return () => {
          if (previous && typeof previous.focus === 'function') {
            try { previous.focus(); } catch { /* 元素已移除时忽略 */ }
          }
        };
      }, []);
      const onKeyDown = (event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          props.onCancel();
          return;
        }
        if (event.key !== 'Tab') return;
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusables = dialog.querySelectorAll('button');
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      };
      return h('div', {
        onClick: props.onCancel,
        onKeyDown,
        style: {
          position: 'fixed', inset: 0, zIndex: 2147483000,
          background: 'rgba(0,0,0,.45)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        },
      },
        h('div', {
          ref: dialogRef,
          role: 'alertdialog',
          'aria-modal': 'true',
          'aria-labelledby': props.titleId,
          'aria-describedby': props.bodyId,
          onClick: (event) => event.stopPropagation(),
          style: {
            background: 'var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1))',
            color: colors.text,
            border: '1px solid ' + colors.border,
            borderRadius: 12,
            padding: '18px 20px',
            maxWidth: 420,
            width: '100%',
            boxShadow: '0 12px 40px rgba(0,0,0,.35)',
          },
        },
          h('div', { id: props.titleId, style: { fontWeight: 600, fontSize: '1em', margin: '0 0 8px' } }, props.title),
          h('div', { id: props.bodyId, style: { color: colors.muted, fontSize: FS_SECONDARY, lineHeight: 1.6, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }, props.body),
          h('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 } },
            h('button', { ref: cancelRef, type: 'button', className: 'dyx-btn dyx-btn-ghost', onClick: props.onCancel, style: btnGhostStyle }, props.cancelText),
            h('button', { type: 'button', className: 'dyx-btn dyx-btn-primary', onClick: props.onConfirm, style: btnPrimaryStyle }, props.confirmText),
          ),
        ),
      );
    }

    const CONFIRM_TITLE_ID = 'dyx-confirm-title';
    const CONFIRM_BODY_ID = 'dyx-confirm-body';

    function SingleTab(props) {
      const t = props.t;
      const [value, setValue] = React.useState('');
      const [status, setStatus] = React.useState(null);
      const mountedRef = React.useRef(true);
      const seqRef = React.useRef(0);
      const abortRef = React.useRef(null);
      const busyRef = React.useRef(false);
      React.useEffect(() => {
        // React StrictMode re-runs effects on the same instance: reset on mount.
        mountedRef.current = true;
        return () => {
          mountedRef.current = false;
          if (abortRef.current) abortRef.current.abort();
        };
      }, []);
      const busy = status !== null && status.kind === 'busy';
      React.useEffect(() => {
        if (props.onBusy) props.onBusy(busy);
        return () => { if (props.onBusy) props.onBusy(false); };
      }, [busy]);

      const settled = (seq) => seq === seqRef.current && mountedRef.current;

      const submit = async () => {
        if (busyRef.current || busy) return;
        const url = extractUrl(value);
        if (url.length === 0) {
          setStatus({ kind: 'error', text: t('empty') });
          return;
        }
        busyRef.current = true;
        const seq = ++seqRef.current;
        setValue(url);
        setStatus({ kind: 'busy', text: t('running') });
        const controller = new AbortController();
        abortRef.current = controller;
        try {
          const data = await props.run(url, controller.signal);
          if (!settled(seq)) return;
          setStatus({ kind: data.ok ? 'ok' : 'error', text: data.text });
          showPopup(data.ok ? t('popupDone') : t('popupFailed'), data.text, data.ok, t('close'));
          notifyDesktop(data.ok ? t('popupDone') : t('popupFailed'), data.text);
        } catch (error) {
          if (!settled(seq)) return;
          if (error && error.timeout) {
            // 写操作超时 ≠ 失败：结果未知，先核对再决定是否重试。
            setStatus({ kind: 'unknown', text: t('timeoutWrite') });
            return;
          }
          const text = String((error && error.message) || error);
          setStatus({ kind: isStopText(text) ? 'ok' : 'error', text });
          if (!isStopText(text)) showPopup(t('popupFailed'), text, false, t('close'));
        } finally {
          if (abortRef.current === controller) abortRef.current = null;
          busyRef.current = false;
        }
      };

      const stop = async () => {
        if (!busy) return;
        setStatus({ kind: 'busy', text: t('stopping') });
        try {
          const data = await props.stop();
          if (!mountedRef.current) return;
          setStatus((prev) => (prev && prev.kind === 'busy' ? { kind: 'busy', text: String(data.message || t('stopping')) } : prev));
        } catch (error) {
          if (!mountedRef.current) return;
          setStatus((prev) => (prev && prev.kind === 'busy' ? { kind: 'error', text: String((error && error.message) || error) } : prev));
        }
      };

      return h('div', null,
        h('textarea', {
          value: value,
          onChange: (event) => setValue(event.target.value),
          rows: 3,
          spellCheck: false,
          'aria-label': t('singleLinkLabel'),
          placeholder: 'https://v.douyin.com/…',
          className: 'dyx-input',
          style: Object.assign({}, inputStyle, { resize: 'vertical', overflowWrap: 'anywhere' }),
        }),
        h('div', { style: { margin: '14px 0 0', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' } },
          h('button', {
            type: 'button',
            className: 'dyx-btn dyx-btn-primary',
            onClick: submit,
            disabled: busy,
            'data-busy': busy ? 'true' : undefined,
            style: btnPrimaryStyle,
          }, busy ? t('starting') : t('start')),
          busy ? h('button', {
            type: 'button',
            className: 'dyx-btn dyx-btn-danger',
            onClick: stop,
            style: btnDangerStyle,
          }, t('stop')) : null,
        ),
        h(StatusLine, { status }),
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
      const [confirming, setConfirming] = React.useState(null);
      const mountedRef = React.useRef(true);
      const seqRef = React.useRef(0);
      const abortRef = React.useRef(null);
      const busyRef = React.useRef(false);
      React.useEffect(() => {
        mountedRef.current = true;
        return () => {
          mountedRef.current = false;
          if (abortRef.current) abortRef.current.abort();
        };
      }, []);
      const busy = status !== null && status.kind === 'busy';
      React.useEffect(() => {
        if (props.onBusy) props.onBusy(busy);
        return () => { if (props.onBusy) props.onBusy(false); };
      }, [busy]);

      const settled = (seq) => seq === seqRef.current && mountedRef.current;

      const runSearch = async () => {
        if (busyRef.current || busy) return;
        const url = extractUrl(home);
        if (url.length === 0) {
          setStatus({ kind: 'error', text: t('homeEmpty') });
          return;
        }
        busyRef.current = true;
        const seq = ++seqRef.current;
        setHome(url);
        setStatus({ kind: 'busy', text: t('searching') });
        const controller = new AbortController();
        abortRef.current = controller;
        try {
          const data = await props.search(url, keywords.trim(), Number(limit) || 40, controller.signal);
          if (!settled(seq)) return;
          const list = Array.isArray(data.items) ? data.items : [];
          setItems(list);
          setToken(String(data.token || ''));
          setPicked(new Set(list.map((_, index) => index)));
          const summary = list.length > 0
            ? `${t('hitBefore')}${list.length}${t('hitMid')}${data.token ? `${t('hitToken')}${data.token}` : ''}${t('hitTail')}`
            : t('searchEmpty');
          setStatus({ kind: list.length > 0 ? 'ok' : 'error', text: summary });
        } catch (error) {
          if (!settled(seq)) return;
          if (error && error.timeout) {
            setStatus({ kind: 'error', text: error.message });
            return;
          }
          const text = String((error && error.message) || error);
          setStatus({ kind: isStopText(text) ? 'ok' : 'error', text });
        } finally {
          if (abortRef.current === controller) abortRef.current = null;
          busyRef.current = false;
        }
      };

      /** 收录两段式：先确认（alertdialog），确认后才发写请求。 */
      const requestCollect = () => {
        if (busy) return;
        if (picked.size === 0 || token.length === 0) {
          setStatus({ kind: 'error', text: t('pickEmpty') });
          return;
        }
        const picks = Array.from(picked).sort((a, b) => a - b).map((n) => n + 1).join(',');
        setConfirming({ picks, count: picked.size, mode: noteMode });
      };

      const runCollect = async (info) => {
        setConfirming(null);
        if (busyRef.current || busy || !info) return;
        busyRef.current = true;
        const seq = ++seqRef.current;
        setStatus({ kind: 'busy', text: t('collecting') });
        const controller = new AbortController();
        abortRef.current = controller;
        try {
          const data = await props.collect(token, info.picks, info.mode, controller.signal);
          if (!settled(seq)) return;
          setStatus({ kind: data.ok ? 'ok' : 'error', text: data.text });
          showPopup(data.ok ? t('popupDone') : t('popupFailed'), data.text, data.ok, t('close'));
          notifyDesktop(data.ok ? t('popupDone') : t('popupFailed'), data.text);
        } catch (error) {
          if (!settled(seq)) return;
          if (error && error.timeout) {
            setStatus({ kind: 'unknown', text: t('timeoutWrite') });
            return;
          }
          const text = String((error && error.message) || error);
          setStatus({ kind: isStopText(text) ? 'ok' : 'error', text });
          if (!isStopText(text)) showPopup(t('popupFailed'), text, false, t('close'));
        } finally {
          if (abortRef.current === controller) abortRef.current = null;
          busyRef.current = false;
        }
      };

      const stop = async () => {
        if (!busy) return;
        setStatus({ kind: 'busy', text: t('stopping') });
        try {
          await props.stop();
          if (!mountedRef.current) return;
          setStatus((prev) => (prev && prev.kind === 'busy' ? { kind: 'busy', text: t('stopping') } : prev));
        } catch (error) {
          if (!mountedRef.current) return;
          setStatus((prev) => (prev && prev.kind === 'busy' ? { kind: 'error', text: String((error && error.message) || error) } : prev));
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

      const fieldLabel = (htmlFor, text) => h('label', { htmlFor, style: { display: 'block', fontSize: FS_AUX, color: colors.muted, margin: '0 0 4px' } }, text);

      return h('div', null,
        h('div', { style: { margin: '0 0 10px' } },
          fieldLabel('dyx-home', t('batchHome')),
          h('input', { id: 'dyx-home', value: home, onChange: (e) => setHome(e.target.value), placeholder: t('batchHomePlaceholder'), spellCheck: false, className: 'dyx-input', style: inputStyle }),
        ),
        h('div', { style: { margin: '0 0 10px' } },
          fieldLabel('dyx-keywords', t('batchKeywords')),
          h('input', { id: 'dyx-keywords', value: keywords, onChange: (e) => setKeywords(e.target.value), placeholder: t('batchKeywordsPlaceholder'), spellCheck: false, className: 'dyx-input', style: inputStyle }),
        ),
        h('div', { style: { margin: '0 0 14px', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' } },
          h('label', { htmlFor: 'dyx-limit', style: { fontSize: FS_AUX, color: colors.muted } }, t('batchLimit')),
          h('input', {
            id: 'dyx-limit',
            type: 'number', min: 1, max: 200,
            value: limit,
            onChange: (e) => setLimit(e.target.value),
            className: 'dyx-input',
            style: Object.assign({}, inputStyle, { width: 90 }),
          }),
          h('button', {
            type: 'button', className: 'dyx-btn dyx-btn-primary', onClick: runSearch,
            disabled: busy, 'data-busy': busy ? 'true' : undefined, style: btnPrimaryStyle,
          }, busy ? t('searchingShort') : t('searchBtn')),
          busy ? h('button', {
            type: 'button', className: 'dyx-btn dyx-btn-danger', onClick: stop, style: btnDangerStyle,
          }, t('stop')) : null,
        ),
        h(StatusLine, { status }),
        token.length > 0 ? h('div', { style: { margin: '0 0 10px', fontSize: FS_AUX, color: colors.muted, overflowWrap: 'anywhere' } }, t('candidatesTitle') + token) : null,
        items.length > 0 ? h('div', { style: { border: '1px solid ' + colors.border, borderRadius: 8, overflow: 'hidden' } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--dsw-alias-bg-layer-1)', borderBottom: '1px solid ' + colors.border, flexWrap: 'wrap' } },
            h('span', { style: { fontSize: FS_AUX, color: colors.muted, flex: '1 1 auto' } }, t('columnHeader') + '：' + items.length),
            h('button', { type: 'button', className: 'dyx-btn dyx-btn-ghost', onClick: () => setPicked(new Set(items.map((_, index) => index))), disabled: busy, style: btnGhostStyle }, t('pickAll')),
            h('button', { type: 'button', className: 'dyx-btn dyx-btn-ghost', onClick: () => setPicked(new Set()), disabled: busy, style: btnGhostStyle }, t('pickNone')),
          ),
          h('ol', {
            'aria-label': t('columnHeader'),
            style: { listStyle: 'none', margin: 0, padding: 0, maxHeight: 300, overflowY: 'auto' },
          },
            items.map((item, index) => h('li', {
              key: item.video_id || index,
              style: { borderBottom: index < items.length - 1 ? '1px solid ' + colors.border : 'none' },
            },
              h('label', {
                style: { display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 12px', cursor: 'pointer' },
              },
                h('input', {
                  type: 'checkbox',
                  checked: picked.has(index),
                  onChange: () => toggle(index),
                  style: { margin: '3px 0 0' },
                }),
                h('span', { style: { flex: 1, minWidth: 0, color: colors.text } },
                  h('span', { style: { display: 'block', overflowWrap: 'anywhere' } }, `${index + 1}. ${item.title || item.video_id}`),
                  h('span', { style: { display: 'block', overflowWrap: 'anywhere', fontSize: FS_AUX, color: colors.muted, margin: '2px 0 0' } },
                    `${fmtDur(item.duration)} · ${item.published || t('unknownDate')} · ${item.matched_by || ''} · 👍 ${item.like_count ?? 0}`),
                ),
              ),
            )),
          ),
        ) : h('div', { style: { fontSize: FS_SECONDARY, color: colors.muted, padding: '8px 0' } }, t('candidatesEmpty')),
        items.length > 0 ? h('div', { style: { margin: '14px 0 0' } },
          h('div', { style: { fontSize: FS_AUX, color: colors.muted, margin: '0 0 6px' } }, t('noteModeLabel')),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            h('button', {
              type: 'button', className: 'dyx-btn dyx-btn-ghost', 'aria-pressed': noteMode === 'single' ? 'true' : 'false',
              onClick: () => setNoteMode('single'),
              style: Object.assign({}, btnGhostStyle, noteMode === 'single' ? { borderColor: colors.brand, color: colors.text } : null),
            }, t('noteModeSingle')),
            h('button', {
              type: 'button', className: 'dyx-btn dyx-btn-ghost', 'aria-pressed': noteMode === 'collection' ? 'true' : 'false',
              onClick: () => setNoteMode('collection'),
              style: Object.assign({}, btnGhostStyle, noteMode === 'collection' ? { borderColor: colors.brand, color: colors.text } : null),
            }, t('noteModeCollection')),
          ),
        ) : null,
        items.length > 0 ? h('div', { style: { margin: '14px 0 0' } },
          h('button', {
            type: 'button', className: 'dyx-btn dyx-btn-primary', onClick: requestCollect,
            disabled: busy, 'data-busy': busy ? 'true' : undefined, style: btnPrimaryStyle,
          }, busy ? t('collectingShort') : `${t('collectBtn')} · ${picked.size}/${items.length}`),
        ) : null,
        confirming ? h(ConfirmDialog, {
          titleId: CONFIRM_TITLE_ID,
          bodyId: CONFIRM_BODY_ID,
          title: t('confirmTitle'),
          body: `${t('confirmScope')}${confirming.count} · ${confirming.mode === 'single' ? t('noteModeSingle') : t('noteModeCollection')}\n${t('confirmNote')}`,
          confirmText: t('confirmOk'),
          cancelText: t('confirmCancel'),
          onConfirm: () => runCollect(confirming),
          onCancel: () => setConfirming(null),
        }) : null,
      );
    }

    const TAB_DEFS = [
      { id: 'single', label: 'tabSingle', tabId: 'dyx-tab-single', panelId: 'dyx-panel-single' },
      { id: 'batch', label: 'tabBatch', tabId: 'dyx-tab-batch', panelId: 'dyx-panel-batch' },
    ];

    const ACTION_KEYS = { ingest: 'actIngest', search: 'actSearch', collect: 'actCollect', batch: 'actScan' };

    function DouyinPanel(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => key;
      const [tab, setTab] = React.useState('single');
      const [ownBusy, setOwnBusy] = React.useState(false);
      const [job, setJob] = React.useState(null);
      const tabRefs = React.useRef({});

      // 面板级轮询 /status：跨页签保留“同一时刻单任务”的可见反馈（R-03/R-04 同类）。
      React.useEffect(() => {
        let alive = true;
        let timer = null;
        const poll = async () => {
          try {
            const data = await props.api('status');
            if (alive) setJob(data && data.busy ? { action: String(data.action || '') } : null);
          } catch {
            if (alive) setJob(null);
          }
          if (alive) timer = setTimeout(poll, 4000);
        };
        poll();
        return () => { alive = false; if (timer) clearTimeout(timer); };
      }, []);

      const onTabKeyDown = (event) => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const index = TAB_DEFS.findIndex((item) => item.id === tab);
        let next = index;
        if (event.key === 'ArrowRight') next = (index + 1) % TAB_DEFS.length;
        if (event.key === 'ArrowLeft') next = (index - 1 + TAB_DEFS.length) % TAB_DEFS.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = TAB_DEFS.length - 1;
        const id = TAB_DEFS[next].id;
        setTab(id);
        const node = tabRefs.current[id];
        if (node && typeof node.focus === 'function') node.focus();
      };

      const active = job && !ownBusy ? String(job.action || '') : '';
      const actionLabel = active ? t(ACTION_KEYS[active] || 'actTask') : '';

      return h('div', { style: { maxWidth: 720, width: '100%', boxSizing: 'border-box', padding: 'min(28px, 4vw) min(32px, 5vw)', color: colors.text, lineHeight: 1.6 } },
        h('style', null, CONTROL_CSS),
        h('h1', { style: { margin: '0 0 6px', fontSize: '1.4em', fontWeight: 600, overflowWrap: 'anywhere' } }, t('title')),
        h('p', { style: { margin: '0 0 16px', color: colors.muted, fontSize: FS_SECONDARY, overflowWrap: 'anywhere' } }, t('placeholder')),
        job ? h('div', {
          role: 'status',
          'aria-busy': 'true',
          style: { margin: '0 0 14px', padding: '10px 12px', borderRadius: 8, background: 'var(--dsw-alias-bg-layer-1)', border: '1px solid ' + colors.border, fontSize: FS_AUX, color: colors.muted, overflowWrap: 'anywhere' },
        },
          `${t('busyBanner')} (${actionLabel}) — ${t('busyBannerHint')}`,
        ) : null,
        h('div', { role: 'tablist', 'aria-label': t('panel'), onKeyDown: onTabKeyDown, style: { display: 'flex', gap: 8, margin: '0 0 18px', flexWrap: 'wrap' } },
          TAB_DEFS.map((def) => h('button', {
            key: def.id,
            ref: (node) => { tabRefs.current[def.id] = node; },
            type: 'button',
            role: 'tab',
            id: def.tabId,
            'aria-selected': tab === def.id ? 'true' : 'false',
            'aria-controls': def.panelId,
            tabIndex: tab === def.id ? 0 : -1,
            onClick: () => setTab(def.id),
            className: 'dyx-btn dyx-btn-ghost',
            style: Object.assign({}, btnGhostStyle, tab === def.id ? { borderColor: colors.brand, color: colors.text } : null),
          }, t(def.label))),
        ),
        h('div', { role: 'tabpanel', id: TAB_DEFS[0].panelId, 'aria-labelledby': TAB_DEFS[0].tabId, tabIndex: 0, hidden: tab !== 'single' ? true : undefined },
          tab === 'single' ? h(SingleTab, { t, run: props.run, stop: props.stop, onBusy: setOwnBusy }) : null,
        ),
        h('div', { role: 'tabpanel', id: TAB_DEFS[1].panelId, 'aria-labelledby': TAB_DEFS[1].tabId, tabIndex: 0, hidden: tab !== 'batch' ? true : undefined },
          tab === 'batch' ? h(BatchTab, { t, search: props.search, collect: props.collect, stop: props.stop, onBusy: setOwnBusy }) : null,
        ),
        h('div', {
          style: {
            margin: '26px 0 0',
            padding: '14px 16px',
            borderRadius: 8,
            background: 'var(--dsw-alias-bg-layer-1)',
            border: '1px solid ' + colors.border,
          },
        },
          h('div', { style: { margin: '0 0 8px', fontWeight: 600, fontSize: FS_SECONDARY, color: colors.text, display: 'flex', alignItems: 'center', gap: 6 } },
            h('span', { 'aria-hidden': true, style: { color: colors.warn } }, '⚠'),
            t('notesTitle'),
          ),
          h('p', { style: { margin: '0 0 6px', fontSize: FS_SECONDARY, color: colors.muted, overflowWrap: 'anywhere' } }, '1. ' + t('note1')),
          h('p', { style: { margin: '0 0 6px', fontSize: FS_SECONDARY, color: colors.muted, overflowWrap: 'anywhere' } }, '2. ' + t('note2')),
          h('p', { style: { margin: 0, fontSize: FS_SECONDARY, color: colors.muted, overflowWrap: 'anywhere' } }, '3. ' + t('note3')),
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

    function showPopup(title, body, ok, closeLabel) {
      try {
        if (typeof document === 'undefined' || !document || !document.body) return;
        dismissPopup();
        const card = document.createElement('div');
        card.setAttribute('role', ok ? 'status' : 'alert');
        card.setAttribute('aria-live', ok ? 'polite' : 'assertive');
        card.style.cssText = [
          'position:fixed', 'right:24px', 'bottom:24px', 'z-index:2147483000',
          'max-width:380px', 'padding:14px 18px', 'border-radius:12px',
          'background:var(--dsw-alias-bg-overlay,#1e1f24)',
          'color:var(--dsw-alias-label-primary,#f2f3f5)',
          'border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.12))',
          'box-shadow:0 8px 30px rgba(0,0,0,.35)',
          'font-size:13px', 'line-height:1.6', 'font-family:inherit',
        ].join(';');
        const head = document.createElement('div');
        head.style.cssText = 'font-weight:600;font-size:14px;margin:0 26px 6px 0;color:var(--dsw-alias-label-primary,#f2f3f5);';
        const dot = document.createElement('span');
        dot.setAttribute('aria-hidden', 'true');
        dot.style.cssText = 'display:inline-block;width:8px;height:8px;border-radius:8px;margin-right:8px;vertical-align:middle;background:' +
          (ok ? 'var(--dsw-alias-state-success-primary,#37b26c)' : 'var(--dsw-alias-state-error-primary,#e5544b)');
        head.appendChild(dot);
        head.appendChild(document.createTextNode(title));
        const text = document.createElement('div');
        text.textContent = body;
        text.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;';
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.textContent = '×';
        closeBtn.setAttribute('aria-label', closeLabel || 'Close');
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
        const api = makeApi(t);

        const run = (url, signal) => api('ingest', { target: url, force: false }, signal);
        const search = (url, keywords, limit, signal) => api('search', { target: url, keyword: keywords, limit: Number(limit) || 40 }, signal);
        const collect = (token, picks, noteMode, signal) => api('collect', { token, picks, noteMode: noteMode === 'single' ? 'single' : 'collection' }, signal);
        const stop = () => api('stop', {});

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({ t, run, search, collect, stop, api }),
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
