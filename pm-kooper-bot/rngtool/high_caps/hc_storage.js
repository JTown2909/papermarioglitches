const HC_PAGE = true;     // the High Caps page (high_caps/build_hc.py); the Time Out Timer has no HC_PAGE
const HC_VERSION = 'v22.1'; if (typeof window !== 'undefined') window.__hcVersion = HC_VERSION;     // High Caps' own version (header, and the session log's "page": 'HighCaps v21' - since v17: tool name first, no space; 'High Caps vNN' before; hc16 = v16: the runner wants 'v', not 'hc'); bump it with each High Caps release (high_caps/README.md "Version"). ChargeTime keeps its own VERSION
/* High Caps keeps its own storage: every key it writes gets 'hc-' (so it never changes the timer's saved step, settings or learned data
 * when both pages are opened from disk, one origin). Learned data about the runner and the capture is read from the timer's keys until
 * High Caps has its own copy (HC_SHARED_READ); every write goes to the 'hc-' key. */
const HC_SHARED_READ = /^(tot-pspread|tot-capgain|pm-calibration|tot-boxes|tot-ref|tot-crate|tot-camauto)|press/;
const localStorage = (() => { const L = window.localStorage, P = 'hc-', k = x => P + String(x);
  return {
    getItem: x => { const v = L.getItem(k(x)); return v != null ? v : (HC_SHARED_READ.test(String(x)) ? L.getItem(String(x)) : null); },
    setItem: (x, v) => L.setItem(k(x), v), removeItem: x => L.removeItem(k(x)),
    clear: () => { for (let i = L.length - 1; i >= 0; i--) { const n = L.key(i); if (n && n.startsWith(P)) L.removeItem(n); } },
    key: i => { const a = []; for (let j = 0; j < L.length; j++) { const n = L.key(j); if (n && n.startsWith(P)) a.push(n.slice(P.length)); } return a[i] != null ? a[i] : null; },
    get length() { let c = 0; for (let j = 0; j < L.length; j++) { const n = L.key(j); if (n && n.startsWith(P)) c++; } return c; } }; })();
