/**
 * Good Influence AI - embeddable chat widget
 *
 * Drop into any client site with one line:
 *   <script src="https://your-app.com/widget.js?client=northline-electric"></script>
 *
 * No build step, no dependencies. Styles live in a Shadow DOM so the host
 * site's CSS cannot break the widget and the widget cannot leak into the site.
 */
(function () {
  'use strict';

  if (window.__giWidgetLoaded) return;
  window.__giWidgetLoaded = true;

  var script = document.currentScript;
  if (!script || !script.src) {
    console.error('[Good Influence AI] widget.js must be loaded with a src attribute');
    return;
  }

  var params = new URLSearchParams(script.src.split('?')[1] || '');
  var CLIENT_ID = params.get('client');
  var WIDGET_KEY = params.get('key') || undefined;
  var API_BASE = new URL(script.src).origin;
  var AUTO_OPEN = params.get('auto') === '1';

  if (!CLIENT_ID) {
    console.error('[Good Influence AI] missing ?client=<slug> on the widget script src');
    return;
  }

  // Bump this whenever the widget changes, so you can tell which build a
  // client is actually running.
  var WIDGET_VERSION = '2026-09-26.2';
  var REQUEST_TIMEOUT_MS = 15000;

  var state = {
    messages: [],
    open: false,
    busy: false,
    leadCaptured: false,
    clientName: 'the team',
  };

  var GREETING =
    "Hi there. Ask me anything about the job, the area we cover, or our hours. " +
    'If you would like a quote, I can take your details and have someone call you back.';

  var SUGGESTIONS = [
    'Do you cover my area?',
    'How much does a quote cost?',
    'I need help with my panel',
  ];

  var host = document.createElement('div');
  host.setAttribute('data-good-influence-widget', '');
  host.setAttribute('data-gi-version', WIDGET_VERSION);
  host.style.position = 'fixed';
  host.style.zIndex = '2147483000';
  host.style.right = '20px';
  host.style.bottom = '20px';
  document.body.appendChild(host);

  var shadow = host.attachShadow({ mode: 'open' });

  shadow.innerHTML = [
    '<style>' + css() + '</style>',
    '<button class="gi-launcher" type="button" aria-expanded="false" aria-controls="gi-panel">',
    '  <span class="gi-launcher-pulse" aria-hidden="true"></span>',
    '  <svg class="gi-launcher-icon gi-icon-chat" viewBox="0 0 24 24" aria-hidden="true">',
    '    <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.9 9.9 0 0 1-3.6-.7L3 21l1.9-5A8.2 8.2 0 0 1 4 11.5a8.4 8.4 0 0 1 9-8.4 8.4 8.4 0 0 1 8 8.4Z"/>',
    '  </svg>',
    '  <svg class="gi-launcher-icon gi-icon-close" viewBox="0 0 24 24" aria-hidden="true">',
    '    <path d="m6 6 12 12M18 6 6 18"/>',
    '  </svg>',
    '  <span class="gi-sr">Open chat</span>',
    '</button>',
    '<section class="gi-panel" id="gi-panel" role="dialog" aria-label="Chat with us" aria-hidden="true">',
    '  <header class="gi-header">',
    '    <div class="gi-header-text">',
    '      <p class="gi-header-name" data-name>Good Influence AI</p>',
    '      <p class="gi-header-status"><span class="gi-status-dot" aria-hidden="true"></span><span data-status>Online now</span></p>',
    '    </div>',
    '    <button class="gi-close" type="button" aria-label="Close chat">',
    '      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    '    </button>',
    '  </header>',
    '  <div class="gi-log" data-log role="log" aria-live="polite" aria-atomic="false"></div>',
    '  <div class="gi-suggestions" data-suggestions></div>',
    '  <form class="gi-composer" data-form>',
    '    <label class="gi-sr" for="gi-input">Type your message</label>',
    '    <textarea id="gi-input" data-input rows="1" placeholder="Type your message..." autocomplete="off"></textarea>',
    '    <button class="gi-send" type="submit" aria-label="Send message">',
    '      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
    '    </button>',
    '  </form>',
    '  <p class="gi-foot">Powered by Good Influence AI</p>',
    '</section>',
  ].join('');

  // Surface the build on the host page so you can confirm which version a
  // client is actually running: document.querySelector('[data-good-influence-widget]')
  window.__giWidgetVersion = WIDGET_VERSION;

  var launcher = shadow.querySelector('.gi-launcher');
  var panel = shadow.querySelector('.gi-panel');
  var log = shadow.querySelector('[data-log]');
  var form = shadow.querySelector('[data-form]');
  var input = shadow.querySelector('[data-input]');
  var sendBtn = shadow.querySelector('.gi-send');
  var suggestionWrap = shadow.querySelector('[data-suggestions]');
  var statusEl = shadow.querySelector('[data-status]');
  var nameEl = shadow.querySelector('[data-name]');

  // ---------------------------------------------------------------- rendering

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function addMessage(role, text) {
    var wrap = el('div', 'gi-msg gi-msg-' + role);
    var bubble = el('div', 'gi-bubble', text);
    wrap.appendChild(bubble);
    log.appendChild(wrap);
    log.scrollTop = log.scrollHeight;
  }

  function showTyping() {
    var wrap = el('div', 'gi-msg gi-msg-agent gi-typing-wrap');
    var bubble = el('div', 'gi-bubble gi-typing');
    bubble.innerHTML = '<i></i><i></i><i></i>';
    bubble.setAttribute('aria-label', 'Typing');
    wrap.appendChild(bubble);
    log.appendChild(wrap);
    log.scrollTop = log.scrollHeight;
    return wrap;
  }

  function renderSuggestions() {
    suggestionWrap.innerHTML = '';
    if (state.messages.length > 1) {
      suggestionWrap.hidden = true;
      return;
    }
    SUGGESTIONS.forEach(function (text) {
      var chip = el('button', 'gi-chip', text);
      chip.type = 'button';
      chip.addEventListener('click', function () {
        input.value = text;
        autoGrow();
        form.dispatchEvent(new Event('submit', { cancelable: true }));
      });
      suggestionWrap.appendChild(chip);
    });
    suggestionWrap.hidden = false;
  }

  function autoGrow() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
  }

  // After an error, offer a clean slate. A visitor who already typed their
  // phone number into a dead conversation should not have to fight the widget.
  var recovery = null;

  function showRecovery() {
    if (recovery) return;
    recovery = el('button', 'gi-recovery', 'Start a new conversation');
    recovery.type = 'button';
    recovery.addEventListener('click', function () {
      state.messages = [];
      state.leadCaptured = false;
      log.innerHTML = '';
      addMessage('agent', GREETING);
      renderSuggestions();
      if (recovery) {
        recovery.remove();
        recovery = null;
      }
      input.focus();
    });
    panel.insertBefore(recovery, shadow.querySelector('.gi-foot'));
  }

  // ------------------------------------------------------------------- open/close

  function setOpen(next) {
    state.open = next;
    panel.classList.toggle('is-open', next);
    panel.setAttribute('aria-hidden', String(!next));
    launcher.setAttribute('aria-expanded', String(next));
    launcher.querySelector('.gi-sr').textContent = next ? 'Close chat' : 'Open chat';

    if (next) {
      if (log.childElementCount === 0) {
        addMessage('agent', GREETING);
        renderSuggestions();
      }
      window.setTimeout(function () {
        input.focus();
      }, 220);
    } else {
      launcher.focus();
    }
  }

  launcher.addEventListener('click', function () {
    setOpen(!state.open);
  });

  shadow.querySelector('.gi-close').addEventListener('click', function () {
    setOpen(false);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && state.open) setOpen(false);
  });

  // ------------------------------------------------------------------- send

  // A customer must never be left staring at a typing indicator. If the
  // request stalls, we abort and hand control back rather than waiting forever.
  // See REQUEST_TIMEOUT_MS near the top of this file.

  function postWithTimeout(payload) {
    var controller = new AbortController();
    var timer = window.setTimeout(function () {
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    return fetch(API_BASE + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    }).then(
      function (response) {
        window.clearTimeout(timer);
        // Read as text first: a proxy or a 500 HTML page would make .json()
        // throw and lose the status code we need for a useful message.
        return response.text().then(function (raw) {
          var data = null;
          try {
            data = raw ? JSON.parse(raw) : null;
          } catch (e) {
            data = null;
          }
          return { ok: response.ok, status: response.status, data: data };
        });
      },
      function (err) {
        window.clearTimeout(timer);
        var timedOut = err && err.name === 'AbortError';
        return { ok: false, status: 0, data: null, network: true, timedOut: timedOut };
      },
    );
  }

  function friendlyError(result) {
    if (result.status === 429) {
      return 'You have sent a few messages in quick succession. Give it a moment, then ask again.';
    }
    if (result.status === 503) {
      return 'This assistant is offline right now. Please call us instead and we will help straight away.';
    }
    if (result.status >= 500) {
      return 'Something went wrong on our side. Please try once more in a few seconds.';
    }
    if (result.timedOut) {
      return 'That took too long to answer. Please try again, or call us and we will pick it up.';
    }
    if (result.network) {
      return 'I could not reach the server. Check your connection and try again.';
    }
    if (result.status && result.status < 500 && result.data && result.data.error) {
      return result.data.error;
    }
    if (result.status) {
      // 200 with a body we could not read, or any other unexpected answer.
      return 'I got an unexpected reply from the server. Please try again.';
    }
    return 'Sorry, something went wrong. Please try again.';
  }

  function setBusy(busy) {
    state.busy = busy;
    sendBtn.disabled = busy;
    input.disabled = busy;
    if (busy) {
      setStatus('Replying...');
    } else {
      setStatus(state.leadCaptured ? 'Request received' : 'Online now');
    }
  }

  function setStatus(text) {
    statusEl.textContent = text;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (state.busy) return;

    var text = input.value.trim();
    if (!text) return;

    input.value = '';
    autoGrow();
    addMessage('user', text);
    state.messages.push({ role: 'user', content: text });
    suggestionWrap.hidden = true;
    setBusy(true);

    var typing = showTyping();
    var payload = {
      clientId: CLIENT_ID,
      messages: state.messages,
      key: WIDGET_KEY,
      sessionId: sessionId(),
    };

    var settled = false;
    var retries = 0;
    var watchdog = null;

    /*
     * Watchdog. The abort above handles a stalled request, but if some
     * browser or proxy path leaves the promise unsettled entirely, this forces
     * the UI back to life. Cheap insurance: a frozen chat widget on a paying
     * client's site is worse than an error message.
     */
    function startWatchdog() {
      stopWatchdog();
      watchdog = window.setTimeout(function () {
        if (settled) return;
        finish({
          ok: false,
          status: 0,
          data: null,
          timedOut: true,
        });
      }, REQUEST_TIMEOUT_MS + 3000);
    }

    function stopWatchdog() {
      if (watchdog) {
        window.clearTimeout(watchdog);
        watchdog = null;
      }
    }

    function finish(result) {
      if (settled) return;
      settled = true;
      stopWatchdog();
      typing.remove();
      setBusy(false);
      input.focus();

      // Guard every field: a proxy or misconfigured server can return 200 with
      // a non-JSON body, and result.data will be null.
      var reply = result.ok && result.data ? result.data.reply : null;
      if (typeof reply === 'string' && reply.length) {
        if (result.data.leadCaptured) state.leadCaptured = true;
        state.messages.push({ role: 'assistant', content: reply });
        addMessage('agent', reply);
      } else {
        addMessage('agent', friendlyError(result));
        showRecovery();
      }
    }

    function attempt() {
      var startedAt = Date.now();
      postWithTimeout(payload).then(function (result) {
        // Retry only fast, transient failures. A timeout means the server is
        // slow or down, and waiting a second full period helps nobody.
        var slow = Date.now() - startedAt > REQUEST_TIMEOUT_MS - 2000;
        var retryable = !slow && !result.timedOut && !result.ok &&
          (result.network || result.status === 0 || result.status >= 500);
        if (retryable && retries < 1) {
          retries += 1;
          setStatus('Reconnecting...');
          attempt();
          return;
        }
        finish(result);
      });
    }

    startWatchdog();
    attempt();
  });

  input.addEventListener('input', autoGrow);
  input.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      form.dispatchEvent(new Event('submit', { cancelable: true }));
    }
  });

  // -------------------------------------------------------------------- helpers

  var sessionKey = null;
  function sessionId() {
    if (sessionKey) return sessionKey;
    try {
      sessionKey = window.sessionStorage.getItem('gi_session_' + CLIENT_ID);
      if (!sessionKey) {
        sessionKey = 'sess_' + Math.random().toString(36).slice(2, 11);
        window.sessionStorage.setItem('gi_session_' + CLIENT_ID, sessionKey);
      }
    } catch (e) {
      sessionKey = 'sess_' + Math.random().toString(36).slice(2, 11);
    }
    return sessionKey;
  }

  // Pull the business name so the panel header is not generic.
  fetch(API_BASE + '/api/clients')
    .then(function (r) {
      return r.json();
    })
    .then(function (data) {
      if (!data || !data.clients) return;
      var match = data.clients.filter(function (c) {
        return c.id === CLIENT_ID;
      })[0];
      if (match) {
        state.clientName = match.name;
        nameEl.textContent = match.name;
        if (!match.active) {
          setStatus('Offline');
        }
      }
    })
    .catch(function () {
      /* header name is cosmetic, fail quietly */
    });

  // ----------------------------------------------------------------------- css

  function css() {
    return [
      ':host{all:initial;font-family:Manrope,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}',
      '*,*::before,*::after{box-sizing:border-box}',
      '.gi-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}',
      'svg{width:1em;height:1em;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}',

      // launcher
      '.gi-launcher{position:relative;display:grid;place-items:center;width:60px;height:60px;border:0;border-radius:50%;background:#1d2924;color:#d7f25a;cursor:pointer;box-shadow:0 10px 30px rgba(20,35,30,.28);transition:transform .2s cubic-bezier(.22,1,.36,1),background-color .2s ease}',
      '.gi-launcher:hover{transform:translateY(-2px) scale(1.03)}',
      '.gi-launcher:focus-visible{outline:3px solid #c4552a;outline-offset:4px}',
      '.gi-launcher-icon{width:26px;height:26px}',
      '.gi-icon-close{display:none}',
      '.gi-launcher[aria-expanded="true"] .gi-icon-chat{display:none}',
      '.gi-launcher[aria-expanded="true"] .gi-icon-close{display:block}',
      '.gi-launcher-pulse{position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 0 rgba(215,242,90,.55);animation:gi-pulse 2.6s ease-out infinite}',
      '@keyframes gi-pulse{0%{box-shadow:0 0 0 0 rgba(215,242,90,.5)}70%{box-shadow:0 0 0 16px rgba(215,242,90,0)}100%{box-shadow:0 0 0 0 rgba(215,242,90,0)}}',

      // panel
      '.gi-panel{position:absolute;right:0;bottom:74px;display:flex;width:min(384px,calc(100vw - 32px));height:min(620px,calc(100vh - 120px));flex-direction:column;overflow:hidden;border-radius:18px;background:#f7f3ea;color:#1d2924;box-shadow:0 24px 60px rgba(20,35,30,.26);opacity:0;visibility:hidden;transform:translateY(12px) scale(.98);transform-origin:bottom right;transition:opacity .22s cubic-bezier(.22,1,.36,1),transform .22s cubic-bezier(.22,1,.36,1),visibility .22s}',
      '.gi-panel.is-open{opacity:1;visibility:visible;transform:translateY(0) scale(1)}',

      // header
      '.gi-header{display:flex;align-items:center;justify-content:space-between;gap:.75rem;padding:1rem 1.1rem;background:#1d2924;color:#f7f3ea}',
      '.gi-header-name{margin:0;font-size:.98rem;font-weight:800;letter-spacing:-.02em;line-height:1.2}',
      '.gi-header-status{display:flex;align-items:center;gap:.4rem;margin:.2rem 0 0;font-size:.7rem;opacity:.75}',
      '.gi-status-dot{width:7px;height:7px;border-radius:50%;background:#d7f25a;flex:0 0 auto}',
      '.gi-close{display:grid;place-items:center;width:34px;height:34px;border:0;border-radius:8px;background:rgba(247,243,234,.12);color:#f7f3ea;cursor:pointer;transition:background-color .18s ease}',
      '.gi-close:hover{background:rgba(247,243,234,.24)}',
      '.gi-close svg{width:16px;height:16px}',
      '.gi-close:focus-visible{outline:2px solid #d7f25a;outline-offset:2px}',

      // log
      '.gi-log{flex:1;overflow-y:auto;padding:1.1rem;display:flex;flex-direction:column;gap:.6rem;scrollbar-width:thin}',
      '.gi-msg{display:flex;max-width:88%}',
      '.gi-msg-agent{align-self:flex-start}',
      '.gi-msg-user{align-self:flex-end}',
      '.gi-bubble{padding:.7rem .85rem;border-radius:14px;font-size:.875rem;line-height:1.55;white-space:pre-wrap;word-break:break-word}',
      '.gi-msg-agent .gi-bubble{background:#eae4d7;border-bottom-left-radius:5px}',
      '.gi-msg-user .gi-bubble{background:#1d2924;color:#f7f3ea;border-bottom-right-radius:5px}',
      '.gi-typing{display:flex;gap:4px;align-items:center;padding:.85rem}',
      '.gi-typing i{width:6px;height:6px;border-radius:50%;background:#6c7d76;animation:gi-bounce 1.1s infinite}',
      '.gi-typing i:nth-child(2){animation-delay:.16s}',
      '.gi-typing i:nth-child(3){animation-delay:.32s}',
      '@keyframes gi-bounce{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-4px);opacity:1}}',

      // suggestions
      '.gi-suggestions{display:flex;flex-wrap:wrap;gap:.4rem;padding:0 1.1rem .8rem}',
      '.gi-suggestions[hidden]{display:none}',
      '.gi-chip{padding:.45rem .7rem;border:1px solid #d9d2c4;border-radius:99px;background:#fff;font-size:.76rem;font-weight:600;color:#3c4d46;cursor:pointer;transition:border-color .18s ease,background-color .18s ease}',
      '.gi-chip:hover{border-color:#1d2924;background:#d7f25a}',

      // composer
      '.gi-composer{display:flex;align-items:flex-end;gap:.5rem;padding:.75rem 1.1rem;border-top:1px solid #e0dacd;background:#fff}',
      '.gi-composer textarea{flex:1;max-height:120px;min-height:44px;padding:.6rem .75rem;border:1px solid #d9d2c4;border-radius:12px;background:#f7f3ea;color:#1d2924;font-family:inherit;font-size:.875rem;line-height:1.4;resize:none;overflow-y:auto}',
      '.gi-composer textarea:focus{outline:2px solid #1d2924;outline-offset:1px;border-color:#1d2924}',
      '.gi-composer textarea:disabled{opacity:.6}',
      '.gi-send{display:grid;place-items:center;width:44px;height:44px;flex:0 0 auto;border:0;border-radius:12px;background:#d7f25a;color:#1d2924;cursor:pointer;transition:transform .18s cubic-bezier(.22,1,.36,1),opacity .18s ease}',
      '.gi-send:hover:not(:disabled){transform:translateY(-1px)}',
      '.gi-send:disabled{opacity:.45;cursor:not-allowed}',
      '.gi-send svg{width:19px;height:19px}',

      '.gi-foot{margin:0;padding:.5rem 1.1rem .7rem;background:#fff;color:#8b9993;font-size:.62rem;letter-spacing:.06em;text-align:center;text-transform:uppercase}',

      '.gi-recovery{display:block;width:calc(100% - 2.2rem);margin:.5rem 1.1rem .2rem;padding:.55rem;border:1px solid #d9d2c4;border-radius:10px;background:#fff;color:#3c4d46;font-family:inherit;font-size:.74rem;font-weight:700;cursor:pointer;transition:border-color .18s ease,background-color .18s ease}',
      '.gi-recovery:hover{border-color:#1d2924;background:#d7f25a}',

      // mobile
      '@media (max-width:480px){:host{--mobile:1}.gi-panel{position:fixed;inset:auto 0 0 0;width:100%;height:min(78vh,560px);border-radius:18px 18px 0 0;transform-origin:bottom center;bottom:0}.gi-launcher{position:fixed;right:16px;bottom:16px}}',

      '@media (prefers-reduced-motion:reduce){.gi-launcher-pulse{animation:none}.gi-typing i{animation:none}.gi-panel,.gi-launcher,.gi-send,.gi-chip{transition:none}}',
    ].join('');
  }

  if (AUTO_OPEN) {
    window.setTimeout(function () {
      setOpen(true);
    }, 4000);
  }
})();
