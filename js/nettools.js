/* ==========================================================================
   TOMATOES & TRANSISTORS // BROWSER NET TOOLS (DNS, WHOIS, HTTP, SUBNET, IP, VISITOR)
   ========================================================================== */
import { escapeHtml, safeUrl, copyTextToClipboard, fetchWithTimeout } from './utils.js?v=62.12';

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
    mode: 'Authoritative Domain RDAP Lookup',
    theme: 'theme-amber',
    presets: [
      { label: 'THIS SITE', val: 'tomatoesandtransistors.com' },
      { label: 'IANA.ORG', val: 'iana.org' },
      { label: 'GITHUB.IO', val: 'github.io' },
      { label: 'ABC.NET.AU', val: 'abc.net.au' },
      { label: 'CLOUDFLARE', val: 'cloudflare.com' }
    ]
  },
  http: {
    placeholder: 'tomatoesandtransistors.com',
    defaultVal: 'tomatoesandtransistors.com',
    status: 'HTTP \u00B7 READY',
    mode: 'Edge-to-Origin Timing & Security Headers (CF Worker)',
    theme: 'theme-green',
    presets: [
      { label: 'THIS SITE', val: 'tomatoesandtransistors.com' },
      { label: 'CLOUDFLARE', val: 'cloudflare.com' },
      { label: 'GITHUB', val: 'github.com' },
      { label: 'IANA.ORG', val: 'iana.org' },
      { label: 'ABC.NET.AU', val: 'abc.net.au' }
    ]
  },
  subnet: {
    placeholder: '192.168.10.2/24',
    defaultVal: '192.168.10.2/24',
    status: 'CIDR \u00B7 READY',
    mode: 'Client-Side IPv4 Subnet Calculator',
    theme: 'theme-blue',
    presets: [
      { label: 'VLAN 10', val: '192.168.10.2/24' },
      { label: 'VLAN 20', val: '192.168.20.10/24' },
      { label: 'VLAN 30', val: '192.168.30.50/24' },
      { label: 'P2P /30', val: '10.0.0.1/30' },
      { label: 'LAN /26', val: '172.16.1.1/26' }
    ]
  },
  ip: {
    placeholder: '1.1.1.1',
    defaultVal: '1.1.1.1',
    status: 'IP \u00B7 READY',
    mode: 'IP Ownership, ASN & Geolocation',
    theme: 'theme-red',
    presets: [
      { label: '1.1.1.1', val: '1.1.1.1' },
      { label: '8.8.8.8', val: '8.8.8.8' },
      { label: '9.9.9.9', val: '9.9.9.9' },
      { label: '208.67.222.222', val: '208.67.222.222' }
    ]
  },
  visitor: {
    placeholder: '',
    defaultVal: '',
    status: 'WAN \u00B7 LIVE',
    mode: 'Visitor WAN, Edge Latency & Page Vitals',
    theme: 'theme-red',
    isVisitorPanel: true
  }
};

const DNS_TYPE_NAMES = { 1: 'A', 2: 'NS', 5: 'CNAME', 15: 'MX', 16: 'TXT', 28: 'AAAA' };
const DNS_RCODE_LABELS = {
  0: 'NOERROR',
  1: 'FORMERR',
  2: 'SERVFAIL',
  3: 'NXDOMAIN (domain does not exist)',
  5: 'REFUSED'
};

// Common 2-level public suffixes so subdomains like www.abc.net.au or docs.bbc.co.uk normalize to the registrable apex
const MULTI_PART_SUFFIXES = new Set([
  'com.au', 'net.au', 'org.au', 'edu.au', 'gov.au', 'asn.au', 'id.au',
  'co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'me.uk', 'net.uk',
  'co.nz', 'org.nz', 'net.nz', 'govt.nz', 'ac.nz',
  'co.jp', 'or.jp', 'ne.jp', 'ac.jp', 'go.jp',
  'com.br', 'org.br', 'net.br', 'gov.br',
  'co.za', 'org.za', 'gov.za',
  'co.in', 'org.in', 'net.in', 'gov.in', 'ac.in',
  'com.sg', 'edu.sg', 'gov.sg',
  'com.mx', 'org.mx', 'gob.mx'
]);

// Authoritative CORS-enabled public RDAP registries that either omit IANA bootstrap entries (.io, .me, .co, .us)
// or block/rate-limit cloud datacenter IPs (.au auDA, .ai Identity Digital, .xyz CentralNic)
const DIRECT_RDAP_MAP = {
  au: { base: 'https://rdap.cctld.au/rdap', authority: '.AU \u00B7 auDA Registry Direct RDAP (HTTPS)' },
  io: { base: 'https://rdap.identitydigital.services/rdap', authority: '.IO \u00B7 Identity Digital RDAP (HTTPS)' },
  me: { base: 'https://rdap.identitydigital.services/rdap', authority: '.ME \u00B7 Identity Digital RDAP (HTTPS)' },
  ai: { base: 'https://rdap.identitydigital.services/rdap', authority: '.AI \u00B7 Identity Digital RDAP (HTTPS)' },
  sh: { base: 'https://rdap.identitydigital.services/rdap', authority: '.SH \u00B7 Identity Digital RDAP (HTTPS)' },
  ac: { base: 'https://rdap.identitydigital.services/rdap', authority: '.AC \u00B7 Identity Digital RDAP (HTTPS)' },
  co: { base: 'https://rdap.registry.co/co', authority: '.CO \u00B7 .CO Internet Registry RDAP (HTTPS)' },
  us: { base: 'https://rdap.nic.us', authority: '.US \u00B7 Registry Services RDAP (HTTPS)' },
  xyz: { base: 'https://rdap.centralnic.com/xyz', authority: '.XYZ \u00B7 CentralNic Registry RDAP (HTTPS)' },
  tech: { base: 'https://rdap.centralnic.com/tech', authority: '.TECH \u00B7 CentralNic Registry RDAP (HTTPS)' },
  online: { base: 'https://rdap.centralnic.com/online', authority: '.ONLINE \u00B7 CentralNic Registry RDAP (HTTPS)' },
  site: { base: 'https://rdap.centralnic.com/site', authority: '.SITE \u00B7 CentralNic Registry RDAP (HTTPS)' },
  store: { base: 'https://rdap.centralnic.com/store', authority: '.STORE \u00B7 CentralNic Registry RDAP (HTTPS)' }
};

// Registries that factually do not expose unauthenticated public HTTPS RDAP
const NON_RDAP_TLD_NOTES = {
  edu: 'Educause (.EDU) serves records via port-43 WHOIS (whois.educause.edu) rather than public HTTPS RDAP.',
  de: 'DENIC (.DE) restricts unauthenticated public RDAP lookups under EU GDPR policy.',
  eu: 'EURid (.EU) restricts unauthenticated public RDAP lookups under EU GDPR policy.',
  it: 'Registro .IT serves domain records via port-43 WHOIS rather than public HTTPS RDAP.',
  jp: 'JPRS (.JP) serves domain records via port-43 WHOIS (whois.jprs.jp) rather than public HTTPS RDAP.',
  cn: 'CNNIC (.CN) serves domain records via port-43 WHOIS rather than public HTTPS RDAP.',
  ru: 'TCINET (.RU) serves domain records via port-43 WHOIS rather than public HTTPS RDAP.'
};

function sanitizeHostname(raw = '') {
  return String(raw || '')
    .trim()
    .replace(/^[a-z]+:\/\//i, '')
    .replace(/[/?#].*$/, '')
    .replace(/:\d+$/, '')
    .replace(/\.+$/, '')
    .trim()
    .toLowerCase();
}

function normalizeRegistrableDomain(raw = '') {
  const host = sanitizeHostname(raw);
  if (!host || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) {
    return { apex: host, original: host, wasSubdomain: false };
  }
  const labels = host.split('.').filter(Boolean);
  if (labels.length <= 2) {
    return { apex: host, original: host, wasSubdomain: false };
  }
  const lastTwo = `${labels[labels.length - 2]}.${labels[labels.length - 1]}`;
  const keepCount = MULTI_PART_SUFFIXES.has(lastTwo) ? 3 : 2;
  if (labels.length <= keepCount) {
    return { apex: host, original: host, wasSubdomain: false };
  }
  const apex = labels.slice(-keepCount).join('.');
  return { apex, original: host, wasSubdomain: apex !== host };
}

function parseRawRdapJson(raw, fallbackDomain) {
  let registrar = 'Registry Direct / Not Listed';
  const entities = Array.isArray(raw?.entities) ? raw.entities : [];
  const regEntity = entities.find((e) => Array.isArray(e?.roles) && e.roles.includes('registrar'));
  const extractFn = (ent) => {
    const vcard = ent?.vcardArray?.[1];
    if (!Array.isArray(vcard)) return '';
    const fn = vcard.find((v) => v && v[0] === 'fn');
    return fn && fn[3] ? String(fn[3]).trim() : '';
  };
  if (regEntity) {
    registrar = extractFn(regEntity) || regEntity.handle || registrar;
  } else if (entities.length > 0) {
    const registrantOrAdmin = entities.map(extractFn).find(Boolean);
    if (registrantOrAdmin) registrar = registrantOrAdmin;
  }

  const events = Array.isArray(raw?.events) ? raw.events : [];
  const getEventDate = (action) => {
    const ev = events.find((e) => e && e.eventAction === action);
    return ev?.eventDate ? String(ev.eventDate).slice(0, 10) : 'N/A';
  };

  const nameservers = (Array.isArray(raw?.nameservers) ? raw.nameservers : [])
    .map((ns) => String(ns?.ldhName || '').replace(/\.+$/, ''))
    .filter(Boolean)
    .slice(0, 4);

  const statuses = Array.isArray(raw?.status) ? raw.status.map((s) => String(s).toLowerCase()) : [];

  return {
    domain: String(raw?.ldhName || fallbackDomain).replace(/\.+$/, ''),
    registrar,
    created: getEventDate('registration'),
    expires: getEventDate('expiration'),
    updated: getEventDate('last changed'),
    nameservers,
    statuses
  };
}

function formatLifecycleSummary(createdStr, expiresStr, updatedStr, tld) {
  const parts = [];
  const hasCreated = createdStr && createdStr !== 'N/A';
  const hasExpires = expiresStr && /^\d{4}-\d{2}-\d{2}$/.test(expiresStr);
  const hasUpdated = updatedStr && updatedStr !== 'N/A';

  if (hasCreated) parts.push(`Created ${createdStr}`);

  let daysLeft = null;
  if (hasExpires) {
    const expMs = Date.parse(`${expiresStr}T00:00:00Z`);
    if (Number.isFinite(expMs)) {
      daysLeft = Math.round((expMs - Date.now()) / 86400000);
    }
    if (daysLeft !== null && daysLeft >= 0) {
      parts.push(`Expires ${expiresStr} (${daysLeft.toLocaleString()}d left)`);
    } else if (daysLeft !== null && daysLeft < 0) {
      parts.push(`Expired ${expiresStr} (${Math.abs(daysLeft).toLocaleString()}d ago)`);
    } else {
      parts.push(`Expires ${expiresStr}`);
    }
  } else if (hasUpdated) {
    const policyNote = tld === 'au' ? 'auDA omits create/expiry' : 'registry omits expiry';
    parts.push(`Updated ${updatedStr} (${policyNote})`);
  } else if (hasCreated) {
    parts.push('No public expiry date published by registry');
  }

  return {
    text: parts.join(' \u00B7 ') || 'Dates omitted by registry policy',
    daysLeft
  };
}

function classifyIpv4Scope(octets) {
  const [a, b] = octets;
  if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) {
    return { badge: 'meta', label: 'RFC 1918', desc: 'Private LAN address space (not routed on public BGP)' };
  }
  if (a === 127) {
    return { badge: 'info', label: 'LOOPBACK', desc: 'Localhost loopback range (RFC 1122 127.0.0.0/8)' };
  }
  if (a === 169 && b === 254) {
    return { badge: 'info', label: 'LINK-LOCAL', desc: 'APIPA link-local range (RFC 3927 169.254.0.0/16)' };
  }
  if (a === 100 && b >= 64 && b <= 127) {
    return { badge: 'meta', label: 'CGNAT', desc: 'Carrier-Grade NAT shared space (RFC 6598 100.64.0.0/10)' };
  }
  if (a >= 224 && a <= 239) {
    return { badge: 'info', label: 'MULTICAST', desc: 'IPv4 multicast group space (RFC 5771 224.0.0.0/4)' };
  }
  if (a === 0 || a >= 240) {
    return { badge: 'warn', label: 'RESERVED', desc: 'IANA reserved / special-purpose IPv4 block' };
  }
  return { badge: 'pass', label: 'PUBLIC', desc: 'Globally routable public IPv4 space' };
}

function classifyNonPublicIpInput(ip) {
  const v4 = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const octs = v4.slice(1, 5).map(Number);
    if (octs.some((o) => o > 255)) {
      return { invalid: true, message: 'IPv4 octets must each be between 0 and 255.' };
    }
    const scope = classifyIpv4Scope(octs);
    if (scope.label !== 'PUBLIC') {
      return { reserved: true, ip, version: 'IPv4', ...scope };
    }
    return null;
  }
  const lower = ip.toLowerCase();
  if (lower === '::1') {
    return { reserved: true, ip: '::1', version: 'IPv6', badge: 'info', label: 'LOOPBACK', desc: 'IPv6 localhost loopback address (RFC 4291)' };
  }
  if (/^fe80:/i.test(lower)) {
    return { reserved: true, ip, version: 'IPv6', badge: 'info', label: 'LINK-LOCAL', desc: 'IPv6 link-local unicast address (fe80::/10)' };
  }
  if (/^f[cd][0-9a-f]{2}:/i.test(lower)) {
    return { reserved: true, ip, version: 'IPv6', badge: 'meta', label: 'ULA', desc: 'IPv6 Unique Local Address private range (fc00::/7)' };
  }
  return null;
}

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
  const quickPresetsWrap = document.getElementById('nt-quick-presets');
  const dnsTypePills = Array.from(card.querySelectorAll('.nt-type-pill[data-dns-type]'));
  const readout = document.getElementById('nt-readout');
  const statusEl = document.getElementById('nt-status');
  const toolFooter = document.getElementById('nt-tool-footer');
  const visitorPanel = document.getElementById('nt-visitor-panel');
  const netStatusBadge = document.getElementById('net-status-badge');

  let activeTool = 'dns';
  let activeDnsType = 'A';
  let lastPlainText = '';
  let copyTimer = null;
  let runSeq = 0;
  const tabSnapshots = new Map();

  const setStatus = (text) => {
    if (statusEl) statusEl.textContent = text;
  };

  const syncPresetSelection = (tool, currentVal) => {
    if (!quickPresetsWrap || tool === 'dns') return;
    const raw = String(currentVal || '').trim().toLowerCase();
    const norm = tool === 'subnet'
      ? raw
      : tool === 'whois'
        ? normalizeRegistrableDomain(raw).apex
        : sanitizeHostname(raw);
    Array.from(quickPresetsWrap.querySelectorAll('.nt-type-pill[data-preset-val]')).forEach((btn) => {
      const pVal = String(btn.getAttribute('data-preset-val') || '').trim().toLowerCase();
      const match = Boolean(norm) && pVal === norm;
      btn.classList.toggle('is-active', match);
      btn.setAttribute('aria-pressed', String(match));
    });
  };

  const renderQuickPresets = (tool) => {
    if (!quickPresetsWrap) return;
    const presets = TOOL_META[tool] && TOOL_META[tool].presets;
    if (!Array.isArray(presets) || presets.length === 0) {
      quickPresetsWrap.hidden = true;
      quickPresetsWrap.innerHTML = '';
      return;
    }
    quickPresetsWrap.hidden = false;
    quickPresetsWrap.innerHTML = presets
      .map(
        (p) =>
          `<button type="button" class="nt-type-pill" data-preset-val="${escapeHtml(p.val)}" aria-pressed="false">${escapeHtml(p.label)}</button>`
      )
      .join('');

    Array.from(quickPresetsWrap.querySelectorAll('.nt-type-pill[data-preset-val]')).forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-preset-val') || '';
        input.value = val;
        syncPresetSelection(activeTool, val);
        executeTool(activeTool, val);
      });
    });

    syncPresetSelection(tool, input.value);
  };

  const renderLines = (rows, headerText = '', cacheForTool = null, statusText = null, summaryBlock = null) => {
    const htmlParts = [];
    const plainParts = [];

    if (headerText) {
      htmlParts.push(`<div class="nt-line nt-line--muted">${escapeHtml(headerText)}</div>`);
      plainParts.push(headerText);
    }

    if (summaryBlock && summaryBlock.html) {
      htmlParts.push(summaryBlock.html);
      if (Array.isArray(summaryBlock.plainLines) && summaryBlock.plainLines.length) {
        plainParts.push(...summaryBlock.plainLines);
      }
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
        const fullVal = row.fullVal ? String(row.fullVal) : '';
        const isExpandable = Boolean(fullVal && fullVal.length > String(row.val || '').length);

        let valHtml;
        if (safeHref) {
          valHtml = `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;text-underline-offset:3px;">${escapeHtml(row.val)}</a>`;
        } else if (isExpandable) {
          valHtml =
            `<span class="nt-expand-preview">${escapeHtml(row.val)}</span>` +
            `<span class="nt-expand-full" hidden>${escapeHtml(fullVal)}</span> ` +
            `<button type="button" class="nt-expand-btn" aria-expanded="false" title="Toggle full ${escapeHtml(row.key)} policy">FULL \u25BE</button>`;
        } else {
          valHtml = escapeHtml(row.val);
        }

        const lineClass = isExpandable ? 'nt-line nt-line--expandable' : 'nt-line';
        htmlParts.push(
          `<div class="${lineClass}"><span class="nt-key">${escapeHtml(row.key)}</span><span class="nt-val">${badgeHtml}${valHtml}</span></div>`
        );
        plainParts.push(`${row.key}: ${plainPrefix}${safeHref || fullVal || row.val}`);
      }
    });

    const finalHtml = htmlParts.join('');
    const finalPlain = plainParts.join('\n');

    if (statusText !== null) setStatus(statusText);

    if (cacheForTool && TOOL_META[cacheForTool]) {
      tabSnapshots.set(cacheForTool, {
        inputVal: input.value.trim() || TOOL_META[cacheForTool].defaultVal,
        dnsType: activeDnsType,
        statusText: statusEl ? statusEl.textContent : TOOL_META[cacheForTool].status,
        html: finalHtml,
        plainText: finalPlain
      });
    }

    readout.innerHTML = finalHtml;
    readout.scrollTop = 0;
    lastPlainText = finalPlain;
  };

  const renderReadyState = (tool) => {
    const meta = TOOL_META[tool];
    renderLines(
      [
        { key: 'MODE', val: meta.mode },
        { key: 'TARGET', val: input.value.trim() || meta.defaultVal },
        'Press RUN or pick a preset above to execute.'
      ],
      `> ${tool.toUpperCase()} // READY`,
      null,
      meta.status
    );
  };

  /* ---- 1. Cloudflare DoH DNS Lookup ---- */
  const runDnsLookup = async (rawDomain, seq = ++runSeq) => {
    const domain = sanitizeHostname(rawDomain);
    if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) {
      return renderLines(['Enter a valid domain or hostname (e.g. cloudflare.com).'], '> DNS // INPUT REQUIRED');
    }

    const queriedType = activeDnsType;
    setStatus(`DoH ${queriedType} \u00B7 QUERYING...`);
    const t0 = performance.now();
    try {
      const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(queriedType)}`;
      const res = await fetchWithTimeout(url, { headers: { Accept: 'application/dns-json' } }, 7000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const ms = Math.max(1, Math.round(performance.now() - t0));
      if (seq !== runSeq || activeTool !== 'dns') return;

      const rcode = Number(data.Status ?? 0);
      const rcodeLabel = DNS_RCODE_LABELS[rcode] || `RCODE ${rcode}`;
      const dnssecLabel = data.AD ? 'DNSSEC Validated (AD=1)' : 'Unsigned (AD=0)';
      const answers = Array.isArray(data.Answer) ? data.Answer : [];

      if (answers.length === 0) {
        return renderLines(
          [
            {
              key: 'STATUS',
              val: rcode === 0 ? `No ${queriedType} records present (${rcodeLabel})` : rcodeLabel,
              badge: rcode === 0 ? 'info' : 'warn',
              badgeText: rcode === 0 ? 'NO DATA' : `RCODE ${rcode}`
            },
            { key: 'DNSSEC', val: dnssecLabel },
            { key: 'RESOLVER', val: `Cloudflare 1.1.1.1 DoH (${ms} ms)` }
          ],
          `> DNS ${queriedType} // ${domain}`,
          'dns',
          `DoH ${queriedType} \u00B7 ${ms} ms`
        );
      }

      const rows = answers.map((ans) => ({
        key: `${DNS_TYPE_NAMES[ans.type] || queriedType} ${ans.TTL}s`,
        val: String(ans.data || '').replace(/^"|"$/g, '')
      }));
      rows.push({
        key: 'RESOLVER',
        val: `Cloudflare 1.1.1.1 DoH \u00B7 ${dnssecLabel} (${ms} ms)`
      });
      renderLines(rows, `> DNS ${queriedType} // ${domain}`, 'dns', `DoH ${queriedType} \u00B7 ${ms} ms`);
    } catch (err) {
      if (seq !== runSeq || activeTool !== 'dns') return;
      renderLines([{ key: 'ERROR', val: err.message || 'DNS query failed' }], '> DNS // FAILED', null, 'DoH \u00B7 ERROR');
    }
  };

  /* ---- 2. Client-Side IPv4 CIDR Subnet Calculator ---- */
  const runSubnetCalc = (rawCidr) => {
    const trimmed = rawCidr.trim();
    const match = trimmed.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
    if (!match) {
      return renderLines(['Use IPv4/CIDR format, e.g. 192.168.10.2/24'], '> SUBNET // FORMAT ERROR', null, 'CIDR \u00B7 INVALID');
    }

    const octets = match.slice(1, 5).map(Number);
    const prefix = Number(match[5]);
    if (octets.some((o) => o > 255) || prefix < 0 || prefix > 32) {
      return renderLines(['Octets must be 0-255 and prefix /0 to /32.'], '> SUBNET // RANGE ERROR', null, 'CIDR \u00B7 OUT OF RANGE');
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
    const scope = classifyIpv4Scope([(netInt >>> 24) & 255, (netInt >>> 16) & 255, (netInt >>> 8) & 255, netInt & 255]);
    const bcastDisplay = prefix === 32
      ? 'None (/32 host route)'
      : prefix === 31
        ? 'None (RFC 3021 point-to-point)'
        : toIp(bcastInt);
    const rangeDisplay = prefix === 32 ? `${firstUsable} (single host)` : `${firstUsable} - ${lastUsable}`;

    syncPresetSelection('subnet', trimmed);
    renderLines(
      [
        { key: 'NETWORK', val: `${toIp(netInt)}/${prefix}`, badge: scope.badge, badgeText: scope.label },
        { key: 'MASK', val: toIp(maskInt) },
        { key: 'WILDCARD', val: toIp(wildInt) },
        { key: 'RANGE', val: rangeDisplay },
        { key: 'BCAST', val: bcastDisplay },
        { key: 'HOSTS', val: `${usableHosts.toLocaleString()} usable (${totalHosts.toLocaleString()} total)` }
      ],
      `> SUBNET // ${trimmed}`,
      'subnet',
      `CIDR /${prefix} \u00B7 LOCAL`
    );
  };

  /* ---- 3. WHOIS Lookup (Worker IANA RDAP + Direct CORS Registry RDAP for .au/.io/.ai/.co/.us/.xyz) ---- */
  const renderParsedWhois = (parsed, apexDomain, originalHost, wasSubdomain, authorityText, ms) => {
    const resolvedDomain = String(parsed.domain || apexDomain).toUpperCase();
    const tld = apexDomain.split('.').pop() || 'tld';
    const lifecycle = formatLifecycleSummary(parsed.created, parsed.expires, parsed.updated, tld);
    const nsList = Array.isArray(parsed.nameservers)
      ? parsed.nameservers.map((n) => String(n).replace(/\.+$/, '')).filter(Boolean)
      : [];

    const isExpired = lifecycle.daysLeft !== null && lifecycle.daysLeft < 0;
    const isExpiringSoon = lifecycle.daysLeft !== null && lifecycle.daysLeft >= 0 && lifecycle.daysLeft <= 30;
    const badge = isExpired || isExpiringSoon ? 'warn' : 'pass';
    const badgeText = isExpired ? 'EXPIRED' : isExpiringSoon ? 'RENEW SOON' : 'ACTIVE';

    const rows = [
      { key: 'DOMAIN', val: resolvedDomain, badge, badgeText },
      { key: 'REGISTRAR', val: parsed.registrar || 'Unavailable' },
      { key: 'LIFECYCLE', val: lifecycle.text },
      { key: 'AUTHORITY', val: authorityText }
    ];

    if (nsList.length > 2) {
      rows.push({ key: 'NS (1-2)', val: nsList.slice(0, 2).join(', ') });
      rows.push({ key: `NS (3-${nsList.length})`, val: nsList.slice(2).join(', ') });
    } else {
      rows.push({ key: 'NS', val: nsList.length ? nsList.join(', ') : 'None listed' });
    }

    const headerLabel = wasSubdomain
      ? `> WHOIS // ${apexDomain} (apex of ${originalHost})`
      : `> WHOIS // ${apexDomain}`;

    renderLines(rows, headerLabel, 'whois', `RDAP \u00B7 ${ms} ms`);
  };

  const queryDirectRegistryRdap = async (apexDomain, tld) => {
    const entry = DIRECT_RDAP_MAP[tld];
    if (!entry) return null;
    const res = await fetchWithTimeout(`${entry.base}/domain/${encodeURIComponent(apexDomain)}`, {
      headers: { Accept: 'application/rdap+json, application/json' }
    }, 8000);
    if (res.status === 404) {
      return { notFound: true };
    }
    if (!res.ok) {
      throw new Error(`Registry HTTP ${res.status}`);
    }
    const raw = await res.json();
    return {
      parsed: parseRawRdapJson(raw, apexDomain),
      authority: entry.authority
    };
  };

  const runWhoisLookup = async (rawDomain, seq = ++runSeq) => {
    const { apex, original, wasSubdomain } = normalizeRegistrableDomain(rawDomain);
    if (!apex || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(apex) || /^\d+\.\d+\.\d+\.\d+$/.test(apex)) {
      return renderLines(
        ['Enter a valid domain name (e.g. cloudflare.com, github.io, abc.net.au).'],
        '> WHOIS // INPUT REQUIRED'
      );
    }

    const tld = apex.split('.').pop() || '';
    syncPresetSelection('whois', apex);

    if (NON_RDAP_TLD_NOTES[tld]) {
      return renderLines(
        [
          { key: 'REGISTRY', val: `.${tld.toUpperCase()} Top-Level Domain`, badge: 'info', badgeText: 'PORT-43 ONLY' },
          { key: 'POLICY', val: NON_RDAP_TLD_NOTES[tld] },
          { key: 'TIP', val: `Use the DNS or HTTP tabs above to inspect ${original}'s live records and headers.` }
        ],
        `> WHOIS // ${apex}`,
        null,
        `RDAP \u00B7 .${tld.toUpperCase()} NO PUBLIC RDAP`
      );
    }

    setStatus('RDAP \u00B7 QUERYING...');
    const t0 = performance.now();

    try {
      // 1. Direct browser CORS RDAP for registries not in IANA dns.json (.io, .me, .co, .us)
      //    or registries that block/rate-limit cloud datacenter IPs (.au, .ai, .xyz)
      if (DIRECT_RDAP_MAP[tld]) {
        const direct = await queryDirectRegistryRdap(apex, tld);
        const ms = Math.max(1, Math.round(performance.now() - t0));
        if (seq !== runSeq || activeTool !== 'whois') return;

        if (direct && direct.notFound) {
          return renderLines(
            [{ key: 'STATUS', val: `${apex} is not registered (no RDAP record found).`, badge: 'info', badgeText: 'AVAILABLE / NONE' }],
            `> WHOIS // ${apex}`,
            null,
            'RDAP \u00B7 UNREGISTERED'
          );
        }
        if (direct && direct.parsed) {
          return renderParsedWhois(direct.parsed, apex, original, wasSubdomain, direct.authority, ms);
        }
      }

      // 2. Cloudflare Worker IANA-bootstrapped RDAP gateway (.com, .org, .net, .uk, .ca, .dev, .app, .gov, etc.)
      const res = await fetchWithTimeout(`${RDAP_WORKER_URL}?type=domain&q=${encodeURIComponent(apex)}`, {}, 8000);
      const data = await res.json().catch(() => ({}));
      const ms = Math.max(1, Math.round(performance.now() - t0));
      if (seq !== runSeq || activeTool !== 'whois') return;

      if (!res.ok) {
        const statusLabels = {
          NOT_FOUND: 'UNREGISTERED',
          UNSUPPORTED_TLD: 'NO PUBLIC RDAP',
          EDGE_RESTRICTED: 'EDGE RESTRICTED',
          RATE_LIMITED: 'RATE LIMITED'
        };
        const label = statusLabels[data.code] || `HTTP ${res.status}`;
        const errRows = [
          {
            key: 'STATUS',
            val: data.error || `Lookup failed (HTTP ${res.status})`,
            badge: data.code === 'NOT_FOUND' ? 'info' : 'warn',
            badgeText: label
          }
        ];
        if (data.directUrl) {
          errRows.push({
            key: 'DIRECT',
            val: 'Open authoritative RDAP JSON \u2197',
            href: data.directUrl
          });
        }
        return renderLines(errRows, `> WHOIS // ${apex}`, null, `RDAP \u00B7 ${label}`);
      }

      const authority = `.${tld.toUpperCase()} Registry \u00B7 IANA RDAP Bootstrap (HTTPS)`;
      renderParsedWhois(
        {
          domain: data.domain || apex,
          registrar: data.registrar,
          created: data.created,
          expires: data.expires,
          updated: data.updated || 'N/A',
          nameservers: data.nameservers
        },
        apex,
        original,
        wasSubdomain,
        authority,
        ms
      );
    } catch (err) {
      if (seq !== runSeq || activeTool !== 'whois') return;
      renderLines([{ key: 'ERROR', val: err.message || 'RDAP lookup failed' }], '> WHOIS // FAILED', null, 'RDAP \u00B7 ERROR');
    }
  };

  /* ---- 3b. HTTP Edge-to-Origin Timing & Security Header Probe (via Cloudflare Worker /api/headers) ---- */
  const formatProbeSize = (bytes, truncated = false) => {
    if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '\u2014';
    const suffix = truncated ? '+' : '';
    if (bytes < 1024) return `${bytes} B${suffix}`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB${suffix}`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB${suffix}`;
  };

  const runHttpProbe = async (rawTarget, seq = ++runSeq) => {
    const target = rawTarget.trim();
    if (!target) return renderLines(['Enter a public domain or HTTPS URL.'], '> HTTP // INPUT REQUIRED');

    syncPresetSelection('http', target);
    setStatus('HTTP \u00B7 PROBING EDGE...');
    try {
      const res = await fetchWithTimeout(`${HEADERS_WORKER_URL}?q=${encodeURIComponent(target)}`, {}, 10000);
      const data = await res.json().catch(() => ({}));
      if (seq !== runSeq || activeTool !== 'http') return;

      if (!res.ok || !data.ok) {
        const statusMap = {
          INVALID_TARGET: 'BLOCKED / INVALID',
          REDIRECT_BLOCKED: 'SSRF BLOCKED',
          TOO_MANY_REDIRECTS: 'REDIRECT LOOP',
          PROBE_TIMEOUT: 'TIMEOUT'
        };
        const errStatus = `HTTP \u00B7 ${statusMap[data.code] || `HTTP ${res.status}`}`;
        return renderLines(
          [{ key: 'STATUS', val: data.error || `Probe failed (HTTP ${res.status})`, badge: 'warn', badgeText: 'ERR' }],
          `> HTTP PROBE // ${target}`,
          null,
          errStatus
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
        const val = cleanHeaderText(item?.value || 'N/A');
        const fullVal = item?.fullValue ? cleanHeaderText(item.fullValue) : '';
        return { key, val, ...(fullVal && fullVal.length > val.length ? { fullVal } : {}), badge, badgeText };
      };

      const statusNum = Number(data.status) || 0;
      const statusTextClean = String(data.statusText || '').trim();
      const statusDisplay = statusTextClean ? `${statusNum} ${statusTextClean}` : String(statusNum);
      const statusTier = statusNum >= 200 && statusNum < 300 ? 'is-good' : statusNum >= 300 && statusNum < 500 ? 'is-mid' : 'is-low';

      const ttfbMs = typeof data.ttfbMs === 'number' && Number.isFinite(data.ttfbMs) ? Math.max(0, Math.round(data.ttfbMs)) : null;
      const totalMs = typeof data.totalMs === 'number' && Number.isFinite(data.totalMs) ? Math.max(ttfbMs || 0, Math.round(data.totalMs)) : null;
      const ttfbTier = ttfbMs === null ? '' : ttfbMs <= 400 ? 'is-good' : ttfbMs <= 1000 ? 'is-mid' : 'is-low';
      const totalTier = totalMs === null ? '' : totalMs <= 1000 ? 'is-good' : totalMs <= 2500 ? 'is-mid' : 'is-low';

      const sizeDisplay = formatProbeSize(data.sizeBytes, Boolean(data.sizeTruncated));
      const edgePop = String(data.edgePop || data.colo || 'EDGE').toUpperCase();
      const edgePopDisplay = edgePop.startsWith('CF ') ? edgePop : `CF ${edgePop}`;

      const summaryHtml = `
        <div class="nt-http-timing-card" aria-label="Edge-to-Origin timing measured from Cloudflare Worker">
          <div class="nt-http-timing-head">
            <span class="nt-http-timing-title">EDGE-TO-ORIGIN TIMING</span>
            <span class="nt-http-timing-note">CF WORKER &middot; NOT BROWSER CWV</span>
          </div>
          <div class="nt-http-timing-grid">
            <div class="nt-http-metric" title="HTTP response status${data.redirected ? ' (after redirects)' : ''}">
              <span class="nt-http-metric-k">STATUS</span>
              <span class="nt-http-metric-v ${statusTier}">${escapeHtml(statusDisplay)}</span>
            </div>
            <div class="nt-http-metric" title="Time to First Byte from Cloudflare Edge to Origin">
              <span class="nt-http-metric-k">TTFB</span>
              <span class="nt-http-metric-v ${ttfbTier}">${ttfbMs !== null ? `${ttfbMs}ms` : '\u2014'}</span>
            </div>
            <div class="nt-http-metric" title="Total fetch + bounded body read time (up to 2 MB)">
              <span class="nt-http-metric-k">TOTAL LOAD</span>
              <span class="nt-http-metric-v ${totalTier}">${totalMs !== null ? `${totalMs}ms` : '\u2014'}</span>
            </div>
            <div class="nt-http-metric" title="${data.sizeTruncated ? 'Body read capped at 2 MB' : 'Response payload size read by Worker'}">
              <span class="nt-http-metric-k">SIZE</span>
              <span class="nt-http-metric-v">${escapeHtml(sizeDisplay)}</span>
            </div>
            <div class="nt-http-metric" title="Cloudflare Edge POP executing this probe">
              <span class="nt-http-metric-k">EDGE POP</span>
              <span class="nt-http-metric-v nt-http-metric-v--pop">${escapeHtml(edgePopDisplay)}</span>
            </div>
          </div>
        </div>
      `;

      const summaryPlain = [
        `EDGE-TO-ORIGIN TIMING (CF Worker, not browser CWV): STATUS ${statusDisplay} | TTFB ${ttfbMs !== null ? `${ttfbMs}ms` : 'N/A'} | TOTAL LOAD ${totalMs !== null ? `${totalMs}ms` : 'N/A'} | SIZE ${sizeDisplay} | EDGE POP ${edgePopDisplay}`
      ];

      const hopCount = Array.isArray(data.hops) ? data.hops.length : 0;
      const hopText = hopCount > 0
        ? `${data.hops.map((h) => `${h.status} (${h.ms}ms)`).join(' \u2192 ')} \u2192 ${statusNum}`
        : 'Direct (0 redirects)';

      const hdr = data.headers || {};
      const serverVal = cleanHeaderText(hdr.server || data.server || 'Hidden / Unlisted');
      const contentTypeVal = cleanHeaderText(hdr.contentType || data.contentType || 'Unknown');
      const cfCacheVal = cleanHeaderText(hdr.cfCacheStatus || data.cacheStatus || '');
      const cacheCtrlVal = cleanHeaderText(hdr.cacheControl || '');
      const poweredByVal = cleanHeaderText(hdr.xPoweredBy || '');

      const cacheParts = [];
      if (cfCacheVal && cfCacheVal !== 'Not set' && cfCacheVal !== 'N/A') cacheParts.push(`CF: ${cfCacheVal}`);
      if (cacheCtrlVal && cacheCtrlVal !== 'Not set' && cacheCtrlVal !== 'N/A') cacheParts.push(cacheCtrlVal);

      const rows = [
        ...(hopCount > 0 || data.redirected ? [{ key: 'REDIRECT', val: hopText, badge: 'info', badgeText: `${hopCount} HOP${hopCount === 1 ? '' : 'S'}` }] : []),
        {
          key: 'SERVER',
          val: `${data.https ? 'HTTPS' : 'HTTP'} \u00B7 ${serverVal}`,
          badge: data.https ? 'pass' : 'warn',
          badgeText: data.https ? 'TLS' : 'HTTP'
        },
        { key: 'CONTENT', val: contentTypeVal },
        ...(cacheParts.length ? [{ key: 'CACHE', val: cacheParts.join(' \u00B7 ') }] : []),
        ...(poweredByVal && poweredByVal !== 'N/A' ? [{ key: 'POWERED', val: poweredByVal }] : []),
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

      const footerStatus = totalMs !== null
        ? `HTTP ${statusNum} \u00B7 ${ttfbMs}ms TTFB \u00B7 ${totalMs}ms LOAD`
        : `HTTP ${statusNum} \u00B7 ${ttfbMs}ms TTFB`;

      renderLines(
        rows,
        `> HTTP PROBE // ${data.finalUrl || target}`,
        'http',
        footerStatus,
        { html: summaryHtml, plainLines: summaryPlain }
      );
    } catch (err) {
      if (seq !== runSeq || activeTool !== 'http') return;
      renderLines([{ key: 'ERROR', val: err.message || 'HTTP probe failed', badge: 'warn', badgeText: 'ERR' }], '> HTTP // FAILED', null, 'HTTP \u00B7 OFFLINE');
    }
  };

  /* ---- 4. IP Lookup (Local Bogon/RFC1918 Classifier + ipwho.is / ipapi.co Failover) ---- */
  const runIpLookup = async (rawIp, seq = ++runSeq) => {
    const cleaned = rawIp.trim().replace(/\/\d{1,3}$/, '');
    if (!cleaned) return renderLines(['Enter an IPv4 or IPv6 address.'], '> IP // INPUT REQUIRED');

    if (/[a-z]/i.test(cleaned) && !cleaned.includes(':')) {
      return renderLines(
        ['Enter an IPv4 or IPv6 address (use DNS or WHOIS for domain names).'],
        '> IP // FORMAT HINT',
        null,
        'IP \u00B7 DOMAIN DETECTED'
      );
    }

    const special = classifyNonPublicIpInput(cleaned);
    if (special && special.invalid) {
      return renderLines([special.message], '> IP // RANGE ERROR', null, 'IP \u00B7 INVALID');
    }
    if (special && special.reserved) {
      syncPresetSelection('ip', cleaned);
      return renderLines(
        [
          { key: 'IP', val: special.ip, badge: special.badge, badgeText: special.label },
          { key: 'SCOPE', val: special.desc },
          { key: 'ROUTING', val: 'Not advertised on public Internet BGP tables' },
          { key: 'VERSION', val: special.version }
        ],
        `> IP // ${cleaned}`,
        'ip',
        `IP \u00B7 ${special.label}`
      );
    }

    syncPresetSelection('ip', cleaned);
    setStatus('IP \u00B7 QUERYING...');
    const t0 = performance.now();
    let result = null;

    // Primary: ipwho.is
    try {
      const res = await fetchWithTimeout(`https://ipwho.is/${encodeURIComponent(cleaned)}`, {}, 7000);
      if (res.ok) {
        const d = await res.json();
        if (d && d.success !== false) {
          result = {
            ip: d.ip || cleaned,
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
        const res2 = await fetchWithTimeout(`https://ipapi.co/${encodeURIComponent(cleaned)}/json/`, {}, 7000);
        if (res2.ok) {
          const d2 = await res2.json();
          if (d2 && !d2.error) {
            result = {
              ip: d2.ip || cleaned,
              isp: d2.org || 'Unknown',
              asn: d2.asn || 'N/A',
              loc: [d2.city, d2.region_code || d2.region, d2.country_code].filter(Boolean).join(', ') || 'Unknown',
              type: d2.version || 'IPv4'
            };
          }
        }
      } catch (e2) {}
    }

    if (seq !== runSeq || activeTool !== 'ip') return;
    const ms = Math.max(1, Math.round(performance.now() - t0));
    if (result) {
      renderLines(
        [
          { key: 'IP', val: result.ip, badge: 'pass', badgeText: result.type },
          { key: 'ISP / ORG', val: result.isp },
          { key: 'BGP ASN', val: result.asn },
          { key: 'LOCATION', val: result.loc },
          { key: 'SOURCE', val: `GeoIP + BGP ASN Directory (${ms} ms)` }
        ],
        `> IP // ${cleaned}`,
        'ip',
        `IP \u00B7 ${ms} ms`
      );
    } else {
      renderLines([{ key: 'ERROR', val: 'Invalid IP or upstream GeoIP APIs rate-limited.' }], '> IP // FAILED', null, 'IP \u00B7 UNAVAILABLE');
    }
  };

  const executeTool = async (tool, rawQuery) => {
    const query = String(rawQuery || '').trim();
    const seq = ++runSeq;
    if (runBtn) runBtn.disabled = true;
    try {
      if (tool === 'dns') await runDnsLookup(query, seq);
      else if (tool === 'whois') await runWhoisLookup(query, seq);
      else if (tool === 'http') await runHttpProbe(query, seq);
      else if (tool === 'subnet') runSubnetCalc(query);
      else if (tool === 'ip') await runIpLookup(query, seq);
    } finally {
      if (runBtn && seq === runSeq) runBtn.disabled = false;
    }
  };

  const setActiveTool = (tool, autoRunIfEmpty = true) => {
    if (!TOOL_META[tool]) return;
    activeTool = tool;
    runSeq++;
    if (runBtn) runBtn.disabled = false;
    const meta = TOOL_META[tool];

    card.setAttribute('data-active-tool', tool);
    card.classList.remove('theme-blue', 'theme-amber', 'theme-green', 'theme-red');
    card.classList.add(meta.theme);

    tabs.forEach((tab) => {
      const match = tab.getAttribute('data-nt-tab') === tool;
      tab.classList.toggle('is-active', match);
      tab.setAttribute('aria-selected', String(match));
    });

    const isVisitor = Boolean(meta.isVisitorPanel);
    if (form) form.hidden = isVisitor;
    if (resetBtn) resetBtn.hidden = isVisitor;
    if (readout) readout.hidden = isVisitor;
    if (toolFooter) toolFooter.hidden = isVisitor;
    if (visitorPanel) visitorPanel.hidden = !isVisitor;
    if (netStatusBadge) netStatusBadge.hidden = !isVisitor;

    if (isVisitor) {
      if (dnsTypesWrap) dnsTypesWrap.hidden = true;
      if (quickPresetsWrap) quickPresetsWrap.hidden = true;
      return;
    }

    if (readout) readout.setAttribute('aria-labelledby', `nt-tab-${tool}`);
    if (dnsTypesWrap) dnsTypesWrap.hidden = tool !== 'dns';
    input.placeholder = meta.placeholder;

    const cached = tabSnapshots.get(tool);
    if (cached) {
      input.value = cached.inputVal;
      if (tool === 'dns' && cached.dnsType) {
        activeDnsType = cached.dnsType;
        dnsTypePills.forEach((p) => {
          const match = p.getAttribute('data-dns-type') === activeDnsType;
          p.classList.toggle('is-active', match);
          p.setAttribute('aria-pressed', String(match));
        });
      }
      renderQuickPresets(tool);
      setStatus(cached.statusText);
      readout.innerHTML = cached.html;
      readout.scrollTop = 0;
      lastPlainText = cached.plainText;
      return;
    }

    input.value = meta.defaultVal;
    renderQuickPresets(tool);
    if (autoRunIfEmpty) {
      executeTool(tool, meta.defaultVal);
    } else {
      renderReadyState(tool);
    }
  };

  /* ---- Event Listeners ---- */
  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => setActiveTool(tab.getAttribute('data-nt-tab')));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        let nextIdx = idx;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;
        const nextTab = tabs[nextIdx];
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
        executeTool('dns', input.value);
      }
    });
  });

  input.addEventListener('input', () => {
    if (activeTool !== 'dns') {
      syncPresetSelection(activeTool, input.value);
    }
  });

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await executeTool(activeTool, input.value);
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      runSeq++;
      if (runBtn) runBtn.disabled = false;
      tabSnapshots.delete(activeTool);
      input.value = TOOL_META[activeTool].defaultVal;
      syncPresetSelection(activeTool, input.value);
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

  window.addEventListener('tt:nettools-load', async (e) => {
    const detail = (e && e.detail) || {};
    const tool = detail.tool || 'subnet';
    const query = String(detail.query || '').trim();
    const autoRun = Boolean(detail.autoRun);
    const focusInput = Boolean(detail.focusInput);
    if (!TOOL_META[tool]) return;
    setActiveTool(tool, autoRun && !query);
    if (query && !TOOL_META[tool].isVisitorPanel) {
      input.value = query;
      syncPresetSelection(tool, query);
      await executeTool(tool, query);
    }
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
    if (focusInput && input && !TOOL_META[tool].isVisitorPanel) {
      try {
        input.focus({ preventScroll: true });
      } catch (err) {}
    }
  });

  readout.addEventListener('click', (e) => {
    const btn = e.target.closest('.nt-expand-btn');
    const row = btn ? btn.closest('.nt-line--expandable') : e.target.closest('.nt-line--expandable');
    if (!row) return;
    if (!btn && e.target.closest('a')) return;
    const toggleBtn = btn || row.querySelector('.nt-expand-btn');
    const preview = row.querySelector('.nt-expand-preview');
    const full = row.querySelector('.nt-expand-full');
    if (!toggleBtn || !preview || !full) return;
    const expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    const next = !expanded;
    toggleBtn.setAttribute('aria-expanded', String(next));
    toggleBtn.textContent = next ? 'LESS \u25B4' : 'FULL \u25BE';
    preview.hidden = next;
    full.hidden = !next;
    row.classList.toggle('is-expanded', next);
  });

  setActiveTool('whois', true);
}
