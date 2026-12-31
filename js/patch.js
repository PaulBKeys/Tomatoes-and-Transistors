/* ==========================================================================
   TOMATOES & TRANSISTORS // PATCH GROW BENCH (LOCAL ROM + EDGE AI)
   ========================================================================== */
import { SITE_CONFIG } from './config.js?v=62.11';
import { escapeHtml, safeUrl, htmlToPlainText, copyTextToClipboard, fetchWithTimeout } from './utils.js?v=62.11';

export function initPatch(ui) {
  const { openModal, bindModalCloseEvents } = ui;

  /* ------------------------------------------------------------------------
     14. PATCH // GROW BENCH (SCROLLING CHAT THREAD + EDGE AI + SESSION LOG)
     ------------------------------------------------------------------------ */
  const growAgentForm = document.getElementById('grow-agent-form');
  const growAgentInput = document.getElementById('grow-agent-input');
  const growAgentSend = document.getElementById('grow-agent-send');
  const growAgentScreen = document.getElementById('grow-agent-screen');
  const gbClearBtn = document.getElementById('gb-clear-btn');
  const gbChipBtns = Array.from(document.querySelectorAll('.gb-chip-btn'));

  const growLogModal = document.getElementById('grow-log-modal');
  const gbModalLogList = document.getElementById('gb-modal-log-list');
  const gbLogCount = document.getElementById('gb-log-count');
  const gbLogCopyBtn = document.getElementById('gb-log-copy-btn');
  const gbLogExportBtn = document.getElementById('gb-log-export-btn');

  if (growAgentForm && growAgentInput && growAgentScreen) {
    const patchOpeners = SITE_CONFIG.patch.openers;
    const patchReplies = SITE_CONFIG.patch.replies;
    const patchEndpoint = SITE_CONFIG.patch.endpoint;
    const patchTimeoutMs = SITE_CONFIG.patch.timeoutMs || 15000;

    let lastOpenerIdx = -1;
    let lastReplyIdx = -1;
    let logCopyResetTimer = null;
    let patchBusy = false;

    const buildChipPayload = (chipKey) => {
      const todayLabel = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
      const tone = 'Keep it clean, family-friendly, short (2-3 sentences), and voiced with dry Douglas Adams / Robert Asprin (Myth-Adventures) humor.';
      const map = {
        paul: {
          label: 'About Paul',
          query: 'Tell me about Paul Keys, his background, and why a team should hire him.'
        },
        netlab: {
          label: 'Home Net Lab',
          query: 'What is in Pauls home networking lab?'
        },
        joke: {
          label: 'Tell a Joke',
          query: `Tell me a clever, clean joke or pun about anything. ${tone}`
        },
        fact: {
          label: 'Random Fact',
          query: `Tell me a genuinely surprising random fact about anything. ${tone}`
        },
        history: {
          label: 'Today in History',
          query: `Share one interesting thing that happened on ${todayLabel} in history, told like an entry from the Hitchhiker's Guide or Aahz explaining it to Skeeve. ${tone}`
        },
        shower: {
          label: 'Shower Thought',
          query: `Give me a weirdly true everyday shower thought with slightly absurd logic. ${tone}`
        }
      };
      return map[chipKey] || null;
    };

    const pickRandomOpener = () => {
      let idx;
      do {
        idx = Math.floor(Math.random() * patchOpeners.length);
      } while (idx === lastOpenerIdx && patchOpeners.length > 1);
      lastOpenerIdx = idx;
      return {
        isOpener: true,
        prompt: patchOpeners[idx].prompt,
        html: patchOpeners[idx].html,
        time: null
      };
    };

    const pickFallbackQuip = () => {
      let idx;
      do {
        idx = Math.floor(Math.random() * patchReplies.length);
      } while (idx === lastReplyIdx && patchReplies.length > 1);
      lastReplyIdx = idx;
      return patchReplies[idx];
    };

    const formatEdgeProseToHtml = (rawText = '') => {
      const cleaned = String(rawText || '')
        .trim()
        .replace(/\s+\.(com|org|net|dev|io)\b/gi, '.$1');
      if (!cleaned) return '<p>No response returned from PATCH Edge.</p>';

      return cleaned
        .split(/\n{2,}/)
        .map(block => {
          const safe = escapeHtml(block.trim())
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            .replace(/\s*\n\s*/g, ' ');
          return `<p>${safe}</p>`;
        })
        .join('');
    };

    const resolveLocalPatchReply = (rawQuestion) => {
      const q = rawQuestion.toLowerCase();

      if (/net\s*lab|home\s*(?:net(?:working)?\s*)?lab|managed\s*switch|vlan|topology/.test(q)) {
        return '<p><strong>HOME NET LAB (IN PROGRESS):</strong> Paul is building a physical Gigabit managed-switch lab alongside DSCC Networking coursework (Hero <strong>NET LAB</strong> tab), planning CAT6 access and 802.1Q trunking across VLAN 10 (Management <code>192.168.10.0/24</code>), VLAN 20 (Workstations <code>192.168.20.0/24</code>), and VLAN 30 (Isolated Sandbox <code>192.168.30.0/24</code>) out to a 1 Gbps fiber WAN router.</p><p>Select any node on the <strong>NET LAB</strong> tab to load its CIDR block straight into <strong>Net Tools &rarr; SUBNET</strong> or ping the Cloudflare Edge.</p><div class="gb-sources-row"><span class="gb-sources-label">LAB:</span><button type="button" class="gb-source-link open-netlab-modal" aria-haspopup="dialog">VLAN Topology &amp; Specs &#8599;</button></div>';
      }

      if (/net\s*tools|\bdoh\b|\brdap\b|\bwhois\b|dns\s*lookup|security\s*headers|\bhsts\b|\bttfb\b|http\s*probe|cloudflare\s*pages|hosting|architecture/.test(q)) {
        return '<p><strong>CLOUDFLARE PAGES &amp; NET TOOLS:</strong> This site runs on Cloudflare Pages (auto-deployed from GitHub) with Full (strict) TLS, a www-to-apex 301 redirect, and 5/5 HTTP security headers (<code>HSTS</code>, <code>CSP</code>, <code>Referrer-Policy</code>, <code>nosniff</code>, <code>X-Frame-Options: DENY</code>, <code>Permissions-Policy</code>). The 6-tab <strong>Net Tools</strong> bench in Section 01 opens on <strong>WHOIS</strong> by default (multi-TLD RDAP) and also runs Cloudflare DoH DNS, an SSRF-hardened HTTP header inspector, an IPv4 CIDR calculator, IP/ASN lookups, and live <strong>VISITOR</strong> WAN/Vitals telemetry via a 5-route Cloudflare Worker.</p>';
      }

      if (/\bpaul\b|\bhire\b|\bresume\b|\bcv\b|\bbackground\b|\bqualifications\b|\bwho built\b/.test(q)) {
        return '<p><strong>PAUL KEYS // OVERVIEW:</strong> U.S. Air Force avionics veteran (F-15/F-16 LANTIRN systems) and former Zebra Technologies enterprise Technical Support Technician, currently pursuing an A.A.S. in Computer Information Technology (Networking Concentration) at Dyersburg State Community College.</p><p><strong>STRENGTHS:</strong> Calm root-cause troubleshooting, WAN/LAN &amp; DNS diagnostics, SOP documentation, 23 Microsoft Learn modules (5 trophies), zero-framework web dev, and remote AI workflow QA. Open to IT, Networking, Hardware Support, and Technical QA roles. Click <strong>RESUME &#8599;</strong> or <strong>GET IN TOUCH</strong> to connect.</p>';
      }

      if (/zebra|avionics|air\s*force|lantirn|workada|microsoft\s*learn|diesel/.test(q)) {
        return '<p><strong>FIELD &amp; TECH EXPERIENCE:</strong> Trained on F-15/F-16 LANTIRN avionics &amp; photosensor systems in the U.S. Air Force, diagnosed complex enterprise hardware/software remotely at Zebra Technologies (SLAs, log analysis, engineering bug escalations), supervised OSHA/FDA operations at Knotts Foods, and evaluates multimodal AI datasets remotely at Workada, backed by 23 Microsoft Learn modules (5 trophies).</p>';
      }

      if (/\bcontact\b|\bemail\b|\blinkedin\b|\bgithub\b|\breach\b/.test(q)) {
        return '<p><strong>DIRECT CONTACT:</strong> Email <strong>paul@tomatoesandtransistors.com</strong>, view the printable web resume at <strong>resume.html</strong>, or connect on LinkedIn and GitHub via the <strong>GET IN TOUCH</strong> button in the top bar.</p>';
      }

      if (/\bph\b/.test(q)) {
        return '<strong>TOMATO SOIL pH:</strong> Aim for <strong>6.2 to 6.8</strong> in garden beds or potting mix (around 6.5 keeps calcium and potassium available for healthy fruiting).';
      }

      if (/blossom\s*end\s*rot|\bber\b/.test(q)) {
        return '<strong>BLOSSOM END ROT:</strong> Usually caused by inconsistent watering blocking calcium uptake, not a lack of calcium in the soil. Keep soil moisture steady, mulch the base, and keep pH near 6.5.';
      }

      if (/\bcidr\b|\bsubnet\b/.test(q)) {
        return '<strong>QUICK CIDR CHEAT SHEET:</strong> <strong>/24</strong> = 254 hosts (255.255.255.0), <strong>/25</strong> = 126 hosts (.128), <strong>/26</strong> = 62 hosts (.192), <strong>/30</strong> = 2 usable hosts (.252, point-to-point links).';
      }

      return null;
    };

    let patchHistory = [pickRandomOpener()];

    const getLoggedEntries = () => patchHistory.filter(entry => !entry.isOpener);

    const buildEdgeHistoryPayload = () => {
      const recent = getLoggedEntries().slice(-4);
      const turns = [];
      recent.forEach(entry => {
        turns.push({ role: 'user', text: entry.question });
        turns.push({ role: 'model', text: htmlToPlainText(entry.html) });
      });
      return turns;
    };

    const setPatchBusy = (busy) => {
      patchBusy = busy;
      growAgentInput.disabled = busy;
      gbChipBtns.forEach(btn => { btn.disabled = busy; });
      if (growAgentSend) {
        growAgentSend.disabled = busy;
        growAgentSend.textContent = busy ? '...' : 'ASK \u21B5';
      }
    };

    const buildPlainTextLog = (entries) => {
      const today = new Date().toISOString().slice(0, 10);
      const header = `PATCH // GROW BENCH SESSION LOG (${today})\n${'='.repeat(48)}`;
      const body = entries.map((entry, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        const answerText = htmlToPlainText(entry.html);
        return `[${num}] ${entry.time}\nQ: ${entry.question}\nA: ${answerText}`;
      }).join('\n\n');
      return `${header}\n\n${body}\n`;
    };

    const renderPatchLogModal = () => {
      const entries = getLoggedEntries();
      const count = entries.length;

      if (gbLogCount) {
        gbLogCount.textContent = count === 1 ? '1 ENTRY' : `${count} ENTRIES`;
      }
      if (gbLogCopyBtn) gbLogCopyBtn.disabled = count === 0;
      if (gbLogExportBtn) gbLogExportBtn.disabled = count === 0;

      if (!gbModalLogList) return;

      if (count === 0) {
        gbModalLogList.innerHTML = '<div class="gb-log-empty">No questions logged this session yet. Ask PATCH something on the Grow Bench to start recording.</div>';
        return;
      }

      gbModalLogList.innerHTML = entries.map((entry, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        return `
          <article class="gb-log-entry">
            <div class="gb-log-meta">
              <span class="gb-log-index">ENTRY #${num}</span>
              <span class="gb-log-time">${escapeHtml(entry.time)}</span>
            </div>
            <div class="gb-log-prompt">&gt; ${escapeHtml(entry.question)}</div>
            <div class="gb-log-answer">${entry.html}</div>
          </article>
        `;
      }).join('');
    };

    const renderPatchThread = (pendingQuestion = null) => {
      const turnsHtml = patchHistory.map(entry => `
        <div class="gb-turn">
          <div class="gb-prompt-echo">${escapeHtml(entry.prompt)}</div>
          <div class="gb-response-body">${entry.html}</div>
        </div>
      `).join('');

      const pendingHtml = pendingQuestion
        ? `
          <div class="gb-turn gb-turn--pending">
            <div class="gb-prompt-echo">&gt; ${escapeHtml(pendingQuestion)}</div>
            <div class="gb-response-body"><p class="gb-loading-line">Querying PATCH Edge...</p></div>
          </div>
        `
        : '';

      growAgentScreen.innerHTML = turnsHtml + pendingHtml;
      requestAnimationFrame(() => {
        growAgentScreen.scrollTop = growAgentScreen.scrollHeight;
      });
      renderPatchLogModal();
    };

    const submitPatchQuestion = async (rawQuestion, displayLabel = null) => {
      if (patchBusy) return;
      const question = String(rawQuestion || '').trim();
      if (!question) return;
      const shownQuestion = displayLabel ? String(displayLabel).trim() : question;

      const timestamp = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });

      const localReplyHtml = resolveLocalPatchReply(question);
      if (localReplyHtml) {
        patchHistory.push({
          isOpener: false,
          question: shownQuestion,
          prompt: `> ${shownQuestion}`,
          html: /^<p\b/i.test(localReplyHtml) ? localReplyHtml : `<p>${localReplyHtml}</p>`,
          time: timestamp
        });
        growAgentInput.value = '';
        renderPatchThread();
        return;
      }

      const historyPayload = buildEdgeHistoryPayload();
      growAgentInput.value = '';
      setPatchBusy(true);
      renderPatchThread(shownQuestion);

      let finalHtml = '';
      try {
        const res = await fetchWithTimeout(
          patchEndpoint,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: question, history: historyPayload })
          },
          patchTimeoutMs
        );
        const data = await res.json();
        if (!res.ok || !data || !data.answer) {
          throw new Error(data?.error || 'Edge proxy error');
        }
        finalHtml = formatEdgeProseToHtml(data.answer);
        if (Array.isArray(data.sources) && data.sources.length > 0) {
          const formatSourceLabel = (rawTitle, href) => {
            const clean = String(rawTitle || '').replace(/\s+/g, ' ').trim();
            if (!clean) {
              try { return new URL(href).hostname.replace(/^www\./i, ''); } catch (e) { return 'Source'; }
            }
            if (clean.length <= 34) return clean;
            const slice = clean.slice(0, 34);
            const sep = Math.max(slice.lastIndexOf(' - '), slice.lastIndexOf(' | '), slice.lastIndexOf(': '));
            if (sep >= 14) return slice.slice(0, sep).trim();
            const lastSpace = slice.lastIndexOf(' ');
            return (lastSpace >= 14 ? slice.slice(0, lastSpace) : slice).replace(/[,;:\-\u2014|]+$/, '').trim();
          };
          const linksHtml = data.sources
            .slice(0, 4)
            .map(src => {
              const href = safeUrl(src && src.uri, '');
              if (!href) return '';
              const fullTitle = String(src.title || 'Source').trim();
              const label = escapeHtml(formatSourceLabel(fullTitle, href));
              return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="gb-source-link" title="${escapeHtml(fullTitle)}">${label} &#8599;</a>`;
            })
            .filter(Boolean)
            .join('');
          if (linksHtml) {
            finalHtml += `<div class="gb-sources-row" aria-label="Web search sources"><span class="gb-sources-label">WEB:</span>${linksHtml}</div>`;
          }
        }
      } catch (err) {
        finalHtml = `<p>${pickFallbackQuip()}</p>`;
      } finally {
        setPatchBusy(false);
      }

      patchHistory.push({
        isOpener: false,
        question: shownQuestion,
        prompt: `> ${shownQuestion}`,
        html: finalHtml,
        time: timestamp
      });
      renderPatchThread();
      growAgentInput.focus();
    };

    growAgentForm.addEventListener('click', (e) => {
      if (e.target !== growAgentSend && !growAgentSend?.contains(e.target)) {
        growAgentInput.focus();
      }
    });

    growAgentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      submitPatchQuestion(growAgentInput.value);
    });

    gbChipBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const chipKey = btn.getAttribute('data-patch-chip');
        const payload = buildChipPayload(chipKey);
        if (payload) {
          submitPatchQuestion(payload.query, payload.label);
        }
      });
    });

    if (gbClearBtn) {
      gbClearBtn.addEventListener('click', () => {
        if (patchBusy) return;
        patchHistory = [pickRandomOpener()];
        growAgentInput.value = '';
        renderPatchThread();
      });
    }

    document.querySelectorAll('.open-grow-log-modal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        renderPatchLogModal();
        openModal(growLogModal);
      });
    });
    bindModalCloseEvents(growLogModal);

    if (gbLogCopyBtn) {
      gbLogCopyBtn.addEventListener('click', async () => {
        const entries = getLoggedEntries();
        if (entries.length === 0) return;
        try {
          await copyTextToClipboard(buildPlainTextLog(entries));
          gbLogCopyBtn.textContent = 'COPIED \u2713';
          gbLogCopyBtn.classList.add('is-copied');
        } catch (err) {
          gbLogCopyBtn.textContent = 'COPY FAILED';
        }
        if (logCopyResetTimer) clearTimeout(logCopyResetTimer);
        logCopyResetTimer = setTimeout(() => {
          gbLogCopyBtn.textContent = 'COPY LOG';
          gbLogCopyBtn.classList.remove('is-copied');
        }, 2000);
      });
    }

    if (gbLogExportBtn) {
      gbLogExportBtn.addEventListener('click', () => {
        const entries = getLoggedEntries();
        if (entries.length === 0) return;
        const text = buildPlainTextLog(entries);
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `patch-session-log-${new Date().toISOString().slice(0, 10)}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }

    renderPatchThread();
  }
}