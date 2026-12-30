/* ==========================================================================
   TOMATOES & TRANSISTORS // BROWSER NET TOOLS (DNS, WHOIS, HTTP, SUBNET, IP)
   ========================================================================== */
import { escapeHtml, safeUrl, copyTextToClipboard, fetchWithTimeout } from './utils.js';

const RDAP_WORKER_URL = 'https://patch-agent.ashtreyhead.workers.dev/api/rdap';
const HEADERS_WORKER_URL = 'https://patch-agent.ashtreyhead.workers.dev/api/headers';

const TOOL_META = {
  dns: {
    placeholder: 'tomatoesandtransistors.com',
    defaultVal: 'tomatoesandtransistors.com',
    status: 'DoH \u00B7 READY',
    mode: 'Cloudflare DoH (DNS-over-HTTPS)',
    theme: 'theme-blue'
  },
  whois: {
    placeholder: 'tomatoesandtransistors.com',
    defaultVal: 'tomatoesandtransistors.com',
    status: 'RDAP \u00B7 READY',
    mode: 'Domain WHOIS via Cloudflare RDAP',
    theme: 'theme-amber'
  },
  http: {
    placeholder: 'tomatoesandtransistors.com',
    defaultVal: 'tomatoesandtransistors.com',
    status: 'HTTP \u00B7 READY',
    mode: 'Edge TTFB Timing & Security Headers',
    theme: 'theme-green'
  },
  subnet: {
    placeholder: '192.168.10.2/24',
    defaultVal: '192.168.10.2/24',
    status: 'CIDR \u00B7 READY',
    mode: 'Client-Side IPv4 Subnet Calculator',
    theme: 'theme-blue'
  },
  ip: {
    placeholder: '1.1.1.1',
    defaultVal: '1.1.1.1',
    status: 'IP \u00B7 READY',
    mode: 'IP Ownership, ASN & Geolocation',
    theme: 'theme-red'
  }
};

const DNS_TYPE_NAMES = { 1: 'A', 2: 'NS', 5: 'CNAME', 15: 'MX', 16: 'TXT', 28: 'AAAA' };

export function initNetTools() {
  const card = document.getElementById('net-tools-card');
  if (!card) return;

  const tabs = Array.from(card.querySelectorAll('[data-nt-tab]'));
  const form = document.getElementById('nt-form');
  const input = document.getElementById('nt-input');
  const runBtn = document.getElementById('nt-run-btn');
  const resetBtn = document.getElementById('nt-reset-btn');
  const copyBtn = document.getElementById('nt-copy-btn');
  const dnsTypesWrap = document.getElementById('nt-dns-types');
  const dnsTypePills = Array.from(card.querySelectorAll('.nt-type-pill[data-dns-type]'));
  const readout = document.getElementById('nt-readout');
  const statusEl = document.getElementById('nt-status');

  let activeTool = 'dns';
  let activeDnsType = 'A';
  let lastPlainText = '';
  let copyTimer = null;

  const setStatus = (text) => {
    if (statusEl) statusEl.textContent = text;
  };

  const renderLines = (rows, headerText = '') => {
    const htmlParts = [];
    const plainParts = [];

    if (headerText) {
      htmlParts.push(`<div class="nt-line nt-line--muted">${escapeHtml(headerText)}</div>`);
      plainParts.push(headerText);
    }

    rows.forEach((row) => {
      if (typeof row === 'string') {
        htmlParts.push(`<div class="nt-line nt-line--muted">${escapeHtml(row)}</div>`);
        plainParts.push(row);
      } else {
        const badgeType = row.badge ? String(row.badge) : '';
        const badgeLabel = row.badgeText ? String(row.badgeText) : '';
        const badgeHtml = badgeType && badgeLabel
          ? `<span class="nt-status-pill nt-status-pill--${escapeHtml(badgeType)}">${escapeHtml(badgeLabel)}</span> `
          : '';
        const plainPrefix = badgeLabel ? `[${badgeLabel}] ` : '';
        const safeHref = row.href ? safeUrl(row.href, '') : '';
        const valHtml = safeHref
          ? `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;text-underline-offset:3px;">${escapeHtml(row.val)}</a>`
          : escapeHtml(row.val);
        htmlParts.push(
          `<div class="nt-line"><span class="nt-key">${escapeHtml(row.key)}</span><span class="nt-val">${badgeHtml}${valHtml}</span></div>`
        );
        plainParts.push(`${row.key}: ${plainPrefix}${safeHref || row.val}`);
      }
    });

    readout.innerHTML = htmlParts.join('');
    readout.scrollTop = 0;
    lastPlainText = plainParts.join('\n');
  };

  const renderReadyState = (tool) => {
    const meta = TOOL_META[tool];
    setStatus(meta.status);
    renderLines(
      [
        { key: 'MODE', val: meta.mode },
        { key: 'TARGET', val: input.value.trim() || meta.defaultVal },
        'Press RUN to execute.'
      ],
      `> ${tool.toUpperCase()} // READY`
    );
  };

  const setActiveTool = (tool) => {
    if (!TOOL_META[tool]) return;
    activeTool = tool;
    const meta = TOOL_META[tool];

    card.setAttribute('data-active-tool', tool);
    card.classList.remove('theme-blue', 'theme-amber', 'theme-green', 'theme-red');
    card.classList.add(meta.theme);

    tabs.forEach((tab) => {
      const match = tab.getAttribute('data-nt-tab') === tool;
      tab.classList.toggle('is-active', match);
      tab.setAttribute('aria-selected', String(match));
    });

    if (readout) readout.setAttribute('aria-labelledby', `nt-tab-${tool}`);
    if (dnsTypesWrap) dnsTypesWrap.hidden = tool !== 'dns';
    input.placeholder = meta.placeholder;
    input.value = meta.defaultVal;
    renderReadyState(tool);
  };

  /* ---- 1. Cloudflare DoH DNS Lookup ---- */
  const runDnsLookup = async (rawDomain) => {
    const domain = rawDomain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim();
    if (!domain) return renderLines(['Enter a valid domain name.'], '> DNS // INPUT REQUIRED');

    setStatus(`DoH ${activeDnsType} \u00B7 QUERYING...`);
    const t0 = performance.now();
    try {
      const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(activeDnsType)}`;
      const res = await fetchWithTimeout(url, { headers: { Accept: 'application/dns-json' } }, 7000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const ms = Math.max(1, Math.round(performance.now() - t0));

      const answers = Array.isArray(data.Answer) ? data.Answer : [];
      if (answers.length === 0) {
        setStatus(`DoH ${activeDnsType} \u00B7 ${ms} ms`);
        return renderLines(
          [{ key: 'STATUS', val: `No ${activeDnsType} records found (RCODE ${data.Status ?? 0})` }],
          `> DNS ${activeDnsType} // ${domain}`
        );
      }

      const rows = answers.map((ans) => ({
        key: `${DNS_TYPE_NAMES[ans.type] || activeDnsType} ${ans.TTL}s`,
        val: String(ans.data || '').replace(/^"|"$/g, '')
      }));
      setStatus(`DoH ${activeDnsType} \u00B7 ${ms} ms`);
      renderLines(rows, `> DNS ${activeDnsType} // ${domain}`);
    } catch (err) {
      setStatus('DoH \u00B7 ERROR');
      renderLines([{ key: 'ERROR', val: err.message || 'DNS query failed' }], `> DNS // FAILED`);
    }
  };

  /* ---- 2. Client-Side IPv4 CIDR Subnet Calculator ---- */
  const runSubnetCalc = (rawCidr) => {
    const match = rawCidr.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
    if (!match) {
      setStatus('CIDR \u00B7 INVALID');
      return renderLines(['Use IPv4/CIDR format, e.g. 192.168.10.2/24'], '> SUBNET // FORMAT ERROR');
    }

    const octets = match.slice(1, 5).map(Number);
    const prefix = Number(match[5]);
    if (octets.some((o) => o > 255) || prefix < 0 || prefix > 32) {
      setStatus('CIDR \u00B7 OUT OF RANGE');
      return renderLines(['Octets must be 0-255 and prefix /0 to /32.'], '> SUBNET // RANGE ERROR');
    }

    const ipInt = ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
    const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const wildInt = (~maskInt) >>> 0;
    const netInt = (ipInt & maskInt) >>> 0;
    const bcastInt = (netInt | wildInt) >>> 0;
    const toIp = (n) => `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;

    const totalHosts = Math.pow(2, 32 - prefix);
    const usableHosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : Math.max(0, totalHosts - 2);
    const firstUsable = prefix >= 31 ? toIp(netInt) : toIp((netInt + 1) >>> 0);
    const lastUsable = prefix >= 31 ? toIp(bcastInt) : toIp((bcastInt - 1) >>> 0);

    setStatus(`CIDR /${prefix} \u00B7 LOCAL`);
    renderLines(
      [
        { key: 'NETWORK', val: `${toIp(netInt)}/${prefix}` },
        { key: 'MASK', val: toIp(maskInt) },
        { key: 'WILDCARD', val: toIp(wildInt) },
        { key: 'RANGE', val: `${firstUsable} - ${lastUsable}` },
        { key: 'BCAST', val: toIp(bcastInt) },
        { key: 'HOSTS', val: `${usableHosts.toLocaleString()} usable (${totalHosts.toLocaleString()} total)` }
      ],
      `> SUBNET // ${rawCidr.trim()}`
    );
  };

  /* ---- 3. WHOIS Lookup (via Cloudflare Worker /api/rdap) ---- */
  const runWhoisLookup = async (rawDomain) => {
    const domain = rawDomain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim();
    if (!domain) return renderLines(['Enter a domain name.'], '> WHOIS // INPUT REQUIRED');

    setStatus('RDAP \u00B7 QUERYING...');
    const t0 = performance.now();
    try {
      const res = await fetchWithTimeout(`${RDAP_WORKER_URL}?type=domain&q=${encodeURIComponent(domain)}`, {}, 8000);
      const data = await res.json().catch(() => ({}));
      const ms = Math.max(1, Math.round(performance.now() - t0));

      if (!res.ok) {
        const statusLabels = {
          NOT_FOUND: 'UNREGISTERED',
          UNSUPPORTED_TLD: 'TLD UNSUPPORTED',
          EDGE_RESTRICTED: 'EDGE RESTRICTED',
          RATE_LIMITED: 'RATE LIMITED'
        };
        const label = statusLabels[data.code] || `HTTP ${res.status}`;
        setStatus(`RDAP \u00B7 ${label}`);
        const errRows = [
          { key: 'STATUS', val: data.error || `Lookup failed (HTTP ${res.status})` }
        ];
        if (data.directUrl) {
          errRows.push({
            key: 'DIRECT',
            val: 'Open record at rdap.cctld.au \u2197',
            href: data.directUrl
          });
        }
        return renderLines(errRows, `> WHOIS // ${domain}`);
      }

      const rows = [
        { key: 'DOMAIN', val: data.domain || domain },
        { key: 'REGISTRAR', val: data.registrar || 'Unavailable' },
        { key: 'CREATED', val: data.created || 'N/A' },
        { key: 'EXPIRES', val: data.expires || 'N/A' },
        { key: 'NS', val: Array.isArray(data.nameservers) && data.nameservers.length ? data.nameservers.join(', ') : 'N/A' }
      ];
      setStatus(`RDAP \u00B7 ${ms} ms`);
      renderLines(rows, `> WHOIS // ${domain}`);
    } catch (err) {
      setStatus('RDAP \u00B7 ERROR');
      renderLines([{ key: 'ERROR', val: err.message || 'RDAP lookup failed' }], '> WHOIS // FAILED');
    }
  };

  /* ---- 3b. HTTP Timing & Security Header Probe (via Cloudflare Worker /api/headers) ---- */
  const runHttpProbe = async (rawTarget) => {
    const target = rawTarget.trim();
    if (!target) return renderLines(['Enter a public domain or HTTPS URL.'], '> HTTP // INPUT REQUIRED');

    setStatus('HTTP \u00B7 PROBING EDGE...');
    try {
      const res = await fetchWithTimeout(`${HEADERS_WORKER_URL}?q=${encodeURIComponent(target)}`, {}, 9000);
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        const statusMap = {
          INVALID_TARGET: 'BLOCKED / INVALID',
          REDIRECT_BLOCKED: 'SSRF BLOCKED',
          TOO_MANY_REDIRECTS: 'REDIRECT LOOP',
          PROBE_TIMEOUT: 'TIMEOUT'
        };
        setStatus(`HTTP \u00B7 ${statusMap[data.code] || `HTTP ${res.status}`}`);
        return renderLines(
          [{ key: 'STATUS', val: data.error || `Probe failed (HTTP ${res.status})`, badge: 'warn', badgeText: 'ERR' }],
          `> HTTP PROBE // ${target}`
        );
      }

      const cleanHeaderText = (raw = '') => String(raw || 'N/A')
        .replace(/\u00e2\u20ac\u00a6/g, '...')
        .replace(/Ã¢â‚¬Â¦/g, '...');

      const c = data.checks || {};
      const mapCheck = (key, item) => {
        const st = item?.state || 'info';
        const badge = st === 'pass' ? 'pass' : st === 'meta' ? 'meta' : st === 'warn' ? 'warn' : 'info';
        const badgeText = st === 'pass' ? 'PASS' : st === 'meta' ? 'META' : st === 'warn' ? 'MISS' : 'INFO';
        return { key, val: cleanHeaderText(item?.value || 'N/A'), badge, badgeText };
      };

      const httpOk = data.status >= 200 && data.status < 400;
      const hopCount = Array.isArray(data.hops) ? data.hops.length : 0;
      const hopText = hopCount > 0
        ? `${data.hops.map((h) => `${h.status} (${h.ms}ms)`).join(' \u2192 ')} \u2192 ${data.status}`
        : 'Direct (0 redirects)';

      const rows = [
        {
          key: 'STATUS',
          val: `${data.https ? 'HTTPS' : 'HTTP'} \u00B7 ${data.server || 'Server'}`,
          badge: httpOk && data.https ? 'pass' : 'warn',
          badgeText: String(data.status)
        },
        {
          key: 'TIMING',
          val: `${data.ttfbMs} ms TTFB \u00B7 ${data.totalMs} ms total (CF ${data.colo || 'EDGE'})`
        },
        ...(hopCount > 0 ? [{ key: 'HOPS', val: hopText }] : []),
        {
          key: 'SCORE',
          val: `${data.score?.passed ?? 0}/${data.score?.total ?? 5} core security controls`,
          badge: (data.score?.passed ?? 0) >= 4 ? 'pass' : (data.score?.passed ?? 0) >= 2 ? 'meta' : 'warn',
          badgeText: `${data.score?.passed ?? 0}/${data.score?.total ?? 5}`
        },
        mapCheck('HSTS', c.hsts),
        mapCheck('CSP', c.csp),
        mapCheck('REFERRER', c.referrerPolicy),
        mapCheck('NOSNIFF', c.xContentTypeOptions),
        mapCheck('FRAME', c.frameProtection)
      ];

      setStatus(`HTTP ${data.status} \u00B7 ${data.ttfbMs} ms TTFB`);
      renderLines(rows, `> HTTP PROBE // ${data.finalUrl || target}`);
    } catch (err) {
      setStatus('HTTP \u00B7 OFFLINE');
      renderLines([{ key: 'ERROR', val: err.message || 'HTTP probe failed', badge: 'warn', badgeText: 'ERR' }], '> HTTP // FAILED');
    }
  };

  /* ---- 4. IP Lookup (ipwho.is with automatic ipapi.co fallback) ---- */
  const runIpLookup = async (rawIp) => {
    const ip = rawIp.trim();
    if (!ip) return renderLines(['Enter an IPv4 or IPv6 address.'], '> IP // INPUT REQUIRED');

    setStatus('IP \u00B7 QUERYING...');
    const t0 = performance.now();
    let result = null;

    // Primary: ipwho.is
    try {
      const res = await fetchWithTimeout(`https://ipwho.is/${encodeURIComponent(ip)}`, {}, 7000);
      if (res.ok) {
        const d = await res.json();
        if (d && d.success !== false) {
          result = {
            ip: d.ip || ip,
            isp: (d.connection && (d.connection.isp || d.connection.org)) || 'Unknown',
            asn: d.connection && d.connection.asn ? `AS${d.connection.asn}` : 'N/A',
            loc: [d.city, d.region_code || d.region, d.country_code].filter(Boolean).join(', ') || 'Unknown',
            type: d.type || 'IPv4'
          };
        }
      }
    } catch (e) {}

    // Fallback: ipapi.co (triggers on HTTP 429 or network error)
    if (!result) {
      try {
        const res2 = await fetchWithTimeout(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {}, 7000);
        if (res2.ok) {
          const d2 = await res2.json();
          if (d2 && !d2.error) {
            result = {
              ip: d2.ip || ip,
              isp: d2.org || 'Unknown',
              asn: d2.asn || 'N/A',
              loc: [d2.city, d2.region_code || d2.region, d2.country_code].filter(Boolean).join(', ') || 'Unknown',
              type: d2.version || 'IPv4'
            };
          }
        }
      } catch (e2) {}
    }

    const ms = Math.max(1, Math.round(performance.now() - t0));
    if (result) {
      setStatus(`IP \u00B7 ${ms} ms`);
      renderLines(
        [
          { key: 'IP', val: result.ip },
          { key: 'ISP / ORG', val: result.isp },
          { key: 'ASN', val: result.asn },
          { key: 'LOCATION', val: result.loc },
          { key: 'TYPE', val: result.type }
        ],
        `> IP // ${ip}`
      );
    } else {
      setStatus('IP \u00B7 RATE LIMITED');
      renderLines([{ key: 'ERROR', val: 'Upstream IP APIs rate-limited. Try again shortly.' }], '> IP // FAILED');
    }
  };

  /* ---- Event Listeners ---- */
  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => setActiveTool(tab.getAttribute('data-nt-tab')));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const nextTab = tabs[(idx + delta + tabs.length) % tabs.length];
        if (nextTab) {
          setActiveTool(nextTab.getAttribute('data-nt-tab'));
          nextTab.focus();
        }
      }
    });
  });

  dnsTypePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeDnsType = pill.getAttribute('data-dns-type') || 'A';
      dnsTypePills.forEach((p) => {
        const match = p === pill;
        p.classList.toggle('is-active', match);
        p.setAttribute('aria-pressed', String(match));
      });
      if (activeTool === 'dns' && input.value.trim()) {
        runDnsLookup(input.value);
      }
    });
  });

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (runBtn) runBtn.disabled = true;
      const query = input.value.trim();
      if (activeTool === 'dns') await runDnsLookup(query);
      else if (activeTool === 'whois') await runWhoisLookup(query);
      else if (activeTool === 'http') await runHttpProbe(query);
      else if (activeTool === 'subnet') runSubnetCalc(query);
      else if (activeTool === 'ip') await runIpLookup(query);
      if (runBtn) runBtn.disabled = false;
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      input.value = TOOL_META[activeTool].defaultVal;
      renderReadyState(activeTool);
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      if (!lastPlainText) return;
      try {
        await copyTextToClipboard(lastPlainText);
        copyBtn.textContent = 'COPIED \u2713';
      } catch (e) {
        copyBtn.textContent = 'FAILED';
      }
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyBtn.textContent = 'COPY';
      }, 1800);
    });
  }

  setActiveTool('dns');
}