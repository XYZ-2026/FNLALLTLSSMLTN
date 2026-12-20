/**
 * College Simplified — Shared Auth & UI Module
 * ───────────────────────────────────────────
 * Handles: Session, Global UI Injection (Header/Sidebar), 
 *          Notifications, Auth Guards, and Theme.
 */

'use strict';

var AUTH_CONFIG = {
  SESSION_KEY: 'cs_unified_session',
  THEME_KEY: 'cs_theme',
  AUTH_PAGE: '/auth',
  HOME_PAGE: '/'
};

/* ══════════════════════════════════════════
   GLOBAL UI INJECTION (NAVBAR & SIDEBAR)
   ══════════════════════════════════════════ */

function injectGlobalUI() {
  if (document.getElementById('global-ui-injected')) return;

  // 1. Inject Shared CSS
  var style = document.createElement('style');
  style.id = 'global-ui-style';
  style.innerHTML = `
    :root {
      --brand: #dc2626; --brand-soft: #fef2f2; --brand-ring: rgba(220, 38, 38, 0.15);
      --ink: #111827; --ink2: #374151; --muted: #6b7280; --bg: #fafafa;
      --card: #ffffff; --stroke: rgba(0, 0, 0, 0.08);
      --shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
      --shadow-lg: 0 20px 25px -5px rgba(0,0,0,0.1);
    }
    .premium-banners-section { display: none !important; }
    header { background: rgba(255,255,255,0.85); backdrop-filter: blur(12px); border-bottom: 1px solid var(--stroke); padding: 0 20px; position: fixed; width: 100%; top: 0 !important; z-index: 500; height: 64px; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
    .header-inner { max-width: 1200px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; height: 100%; gap: 12px; }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .logo { font-family: 'Lexend', sans-serif; font-weight: 800; font-size: 1.25rem; color: var(--brand); text-decoration: none; display: flex; align-items: center; gap: 4px; flex-shrink: 0; line-height: 1; }
    .logo span { color: var(--ink); font-size: 1.25rem; font-weight: 800; }
    .sidebar .logo { font-size: 1.1rem; }
    .sidebar .logo span { font-size: 1.1rem; }
    
    @media (max-width: 480px) {
      .logo { font-size: 1rem; gap: 3px; }
      .logo span { font-size: 1rem; }
      .header-left { gap: 6px; }
      .header-inner { gap: 4px; padding: 0 10px; }
    }

    .header-right { display: flex; align-items: center; gap: 12px; }
    .burger { display: grid; place-items: center; background: none; border: none; cursor: pointer; width: 40px; height: 40px; border-radius: 10px; color: var(--ink); transition: 0.2s; }
    .burger:hover { background: var(--brand-soft); color: var(--brand); }

    .sidebar-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 600; display: none; backdrop-filter: blur(4px); }
    .sidebar { position: fixed; top: 0; left: -300px; width: 280px; height: 100%; background: var(--card); z-index: 900; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); padding: 24px; display: flex; flex-direction: column; gap: 32px; box-shadow: 10px 0 40px rgba(0,0,0,0.1); }
    .sidebar.open { left: 0; }
    .sidebar-overlay.open { display: block; }

    /* Desktop Collapsible State */
    @media (min-width: 1025px) {
      body.sidebar-visible .sidebar { left: 0; box-shadow: none; border-right: 1px solid var(--stroke); }
      body.sidebar-visible { padding-left: 280px; }
      body.sidebar-visible header { width: calc(100% - 280px); left: 280px; }
      .sidebar-overlay { display: none !important; }
    }

    body { transition: padding-left 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
    header { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }

    .sidebar-profile { display: flex; align-items: center; gap: 12px; padding: 16px; background: var(--brand-soft); border-radius: 16px; overflow: hidden; }
    .sidebar-avatar { width: 40px; height: 40px; background: var(--brand); color: #fff; border-radius: 50%; display: grid; place-items: center; font-weight: 800; flex-shrink: 0; }
    .sidebar-user-info { overflow: hidden; min-width: 0; flex: 1; }
    .sidebar-user-name { font-weight: 700; font-size: 14px; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sidebar-user-email { font-size: 11px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sidebar-link { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 12px; text-decoration: none; color: var(--ink); font-weight: 600; font-size: 13px; transition: 0.2s; }
    .sidebar-link:hover { background: var(--brand-soft); color: var(--brand); }
    .sidebar-link svg { color: var(--muted); transition: 0.2s; width: 18px; height: 18px; flex-shrink: 0; }
    .sidebar-link:hover svg { color: var(--brand); }
    .cs-stream-switch { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 12px; background: #f3f4f6; flex-shrink: 0; }
    .cs-stream-switch a { padding: 8px 6px; border-radius: 9px; text-align: center; text-decoration: none; font-size: 12.5px; font-weight: 700; color: #4b5563; }
    .cs-stream-switch a:hover { color: var(--brand); }
    .cs-stream-switch a:focus-visible { outline: 2px solid var(--brand); outline-offset: 1px; }
    .cs-stream-switch a[aria-current] { background: #fff; color: var(--brand); box-shadow: 0 1px 3px rgba(0,0,0,.12); }
    .sidebar-label { font-size: 10px; font-weight: 800; text-transform: uppercase; color: var(--muted); letter-spacing: 1.5px; padding-left: 14px; margin-top: 12px; margin-bottom: 4px; }
    
    /* Dropdown Styles */
    .sidebar-dropdown { display: flex; flex-direction: column; gap: 2px; }
    .dropdown-content { display: none; flex-direction: column; gap: 2px; padding-left: 32px; border-left: 1.5px solid var(--stroke); margin-left: 22px; margin-top: 4px; margin-bottom: 8px; }
    .dropdown-content.active { display: flex; animation: slideDown 0.3s ease-out; }
    @keyframes slideDown { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
    .sidebar-sub-link { display: flex; align-items: center; padding: 8px 12px; border-radius: 10px; text-decoration: none; color: var(--muted); font-size: 12.5px; font-weight: 600; transition: 0.2s; }
    .sidebar-sub-link:hover { color: var(--brand); background: var(--brand-soft); }
    .sidebar-sub-link-2026 {
      background: #dc2626 !important;
      color: #ffffff !important;
      font-weight: 700 !important;
      border-radius: 8px !important;
      padding: 8px 10px !important;
      font-size: 12px !important;
      margin: 2px 0 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 6px !important;
      line-height: 1.3 !important;
      box-shadow: 0 2px 6px rgba(220, 38, 38, 0.2);
    }
    .sidebar-sub-link-2026:hover {
      background: #b91c1c !important;
      color: #ffffff !important;
    }
    .dropdown-toggle .chevron { margin-left: auto; transition: transform 0.3s; }
    .dropdown-toggle.active .chevron { transform: rotate(180deg); }

    .sidebar-logout { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 12px; border: 1.5px solid var(--stroke); background: none; width: 100%; cursor: pointer; font-weight: 600; color: var(--muted); font-family: inherit; transition: 0.2s; }
    .sidebar-logout:hover { border-color: var(--brand); color: var(--brand); }

    .sidebar-enquiry-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1.5px solid rgba(184, 134, 11, 0.25);
      background: #fef9e7;
      color: #b8860b;
      text-decoration: none;
      font-weight: 700;
      font-size: 13px;
      font-family: inherit;
      transition: all 0.2s ease-in-out;
      width: 100%;
      box-shadow: 0 2px 4px rgba(184, 134, 11, 0.08);
      box-sizing: border-box;
    }
    .sidebar-enquiry-btn:hover {
      background: #fff3cd;
      color: #966b04;
      border-color: rgba(184, 134, 11, 0.45);
      box-shadow: 0 4px 12px rgba(184, 134, 11, 0.15);
      transform: translateY(-1px);
    }
    .sidebar-enquiry-btn svg {
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      color: #b8860b;
      transition: 0.2s;
    }
    .sidebar-enquiry-btn:hover svg {
      color: #966b04;
    }

    .notif-dropdown-ui { position: absolute; right: 0; top: calc(100% + 12px); width: 340px; max-height: 480px; overflow-y: auto; background: var(--card); border: 1px solid var(--stroke); border-radius: 20px; box-shadow: 0 20px 40px rgba(0,0,0,0.15); z-index: 9999; display: none; padding: 8px; }
    .notif-dropdown-ui.show { display: block; animation: navPop 0.2s ease-out; }
    @keyframes navPop { from { opacity: 0; transform: scale(0.95) translateY(-10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
    @media (max-width: 1024px) {

      .desktop-only { display: none; }
      .burger { display: block; }
      .notif-dropdown-ui { position: fixed; top: 72px; right: 10px; width: calc(100vw - 20px); max-width: 380px; }
    }

    .export-btn-group {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .export-csv-btn, .export-pdf-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 16px;
      background: var(--card);
      border: 1.5px solid var(--stroke);
      border-radius: 10px;
      color: var(--ink);
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;
      box-shadow: 0 2px 4px rgba(0,0,0,0.02);
    }
    .export-csv-btn:hover, .export-pdf-btn:hover {
      background: var(--brand-soft);
      border-color: var(--brand);
      color: var(--brand);
      transform: translateY(-1px);
      box-shadow: 0 4px 12px var(--brand-ring);
    }
    .export-csv-btn svg, .export-pdf-btn svg {
      width: 14px;
      height: 14px;
      flex-shrink: 0;
    }

    /* Claim Premium Access Button Styles */
    .claim-premium-btn {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 16px 32px;
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      color: #fff !important;
      text-decoration: none;
      border-radius: 14px;
      font-weight: 800;
      border: none;
      cursor: pointer;
      box-shadow: 0 8px 20px rgba(37, 99, 235, 0.25);
      font-family: 'Lexend', sans-serif;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      margin-top: 12px;
    }
    .claim-premium-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 12px 24px rgba(37, 99, 235, 0.35);
      background: linear-gradient(135deg, #3b82f6, #2563eb);
    }
    @media (min-width: 481px) {
      .claim-premium-btn {
        margin-left: 12px;
        margin-top: 0;
      }
    }
    @media (max-width: 480px) {
      .claim-premium-btn {
        padding: 12px 24px;
        font-size: 13px;
        width: 100%;
        justify-content: center;
      }
    }

    /* Lock Button Group Layout */
    .lock-btn-group {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-top: 20px;
      width: 100%;
    }
    .lock-btn-group .claim-premium-btn {
      margin-left: 0 !important;
      margin-top: 0 !important;
    }
    @media (max-width: 480px) {
      .lock-btn-group {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
      }
      .lock-btn-group .unlock-btn,
      .lock-btn-group .cap-unlock-btn,
      .lock-btn-group .claim-premium-btn {
        width: 100% !important;
        justify-content: center;
        text-align: center;
        margin: 0 !important;
      }
    }

    /* Verification Claim Modal Styles */
    .cs-claim-modal {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.4);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      z-index: 999999;
      align-items: center;
      justify-content: center;
      opacity: 0;
      transition: opacity 0.3s ease;
      padding: 20px;
    }
    .cs-claim-modal.show {
      display: flex;
      opacity: 1;
    }
    .cs-claim-modal-content {
      background: var(--card, #ffffff);
      border: 1px solid var(--stroke, rgba(0,0,0,0.08));
      border-radius: 24px;
      width: 100%;
      max-width: 460px;
      position: relative;
      overflow: hidden;
      box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
      transform: scale(0.9) translateY(20px);
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      padding: 32px;
      box-sizing: border-box;
    }
    .cs-claim-modal.show .cs-claim-modal-content {
      transform: scale(1) translateY(0);
    }
    .cs-claim-close-btn {
      position: absolute;
      top: 20px;
      right: 20px;
      background: rgba(255, 255, 255, 0.9);
      border: 1px solid var(--stroke, rgba(0,0,0,0.08));
      color: #111827;
      border-radius: 50%;
      width: 32px;
      height: 32px;
      font-size: 18px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10;
      transition: all 0.2s;
    }
    .cs-claim-close-btn:hover {
      background: var(--brand-soft, #fef2f2);
      color: var(--brand, #dc2626);
      transform: scale(1.05);
    }
    .cs-claim-header {
      text-align: center;
      margin-bottom: 24px;
    }
    .cs-claim-icon-container {
      width: 64px;
      height: 64px;
      background: #eff6ff;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
    }
    .cs-claim-title {
      font-family: 'Lexend', sans-serif;
      font-weight: 800;
      font-size: 20px;
      color: var(--ink, #111827);
      margin-bottom: 8px;
      margin-top: 0;
    }
    .cs-claim-desc {
      color: var(--muted, #6b7280);
      font-size: 13px;
      line-height: 1.5;
      margin: 0;
    }
    .cs-claim-field {
      margin-bottom: 18px;
      text-align: left;
    }
    .cs-claim-field label {
      display: block;
      font-size: 12.5px;
      font-weight: 700;
      color: var(--ink2, #374151);
      margin-bottom: 6px;
    }
    .cs-claim-field input {
      width: 100%;
      padding: 12px 16px;
      border-radius: 12px;
      border: 1.5px solid var(--stroke, rgba(0, 0, 0, 0.08));
      background: var(--bg, #fafafa);
      color: var(--ink, #111827);
      font-family: inherit;
      font-size: 14px;
      outline: none;
      transition: all 0.2s;
      box-sizing: border-box;
    }
    .cs-claim-field input:focus {
      border-color: #2563eb;
      background: #fff;
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    }
    .cs-claim-submit-btn {
      width: 100%;
      padding: 14px;
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      color: #fff;
      border: none;
      border-radius: 12px;
      font-family: 'Lexend', sans-serif;
      font-weight: 800;
      font-size: 14px;
      cursor: pointer;
      transition: all 0.2s;
      box-shadow: 0 4px 12px rgba(29, 78, 216, 0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      margin-top: 24px;
      box-sizing: border-box;
    }
    .cs-claim-submit-btn:hover {
      background: linear-gradient(135deg, #1d4ed8, #1e40af);
      transform: translateY(-1px);
    }
    .cs-claim-submit-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .cs-claim-error {
      background: #fef2f2;
      border: 1px solid #fca5a5;
      color: #b91c1c;
      padding: 12px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 18px;
      text-align: left;
      line-height: 1.4;
    }
    .cs-claim-success {
      background: #f0fdf4;
      border: 1px solid #86efac;
      color: #15803d;
      padding: 12px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 18px;
      text-align: left;
      line-height: 1.4;
    }
    .cs-btn-spinner {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #fff;
      border-radius: 50%;
      animation: cs-spin-modal 0.8s linear infinite;
    }
    @keyframes cs-spin-modal {
      to { transform: rotate(360deg); }
    }

    /* Terms Acceptance Modal Styles */
    .cs-terms-modal {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      z-index: 9999999;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .cs-terms-modal.show {
      display: flex;
    }
    .cs-terms-modal-content {
      background: var(--card, #ffffff);
      border: 1px solid var(--stroke, rgba(0,0,0,0.08));
      border-radius: 24px;
      width: 100%;
      max-width: 520px;
      position: relative;
      overflow: hidden;
      box-shadow: var(--shadow-lg);
      padding: 32px;
      box-sizing: border-box;
      animation: cs-fade-in 0.3s ease;
    }
    @keyframes cs-fade-in {
      from { opacity: 0; transform: scale(0.95) translateY(10px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }
    .cs-terms-header {
      text-align: center;
      margin-bottom: 24px;
    }
    .cs-terms-icon-container {
      width: 64px;
      height: 64px;
      background: var(--brand-soft);
      color: var(--brand);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
    }
    .cs-terms-title {
      font-family: 'Lexend', sans-serif;
      font-weight: 800;
      font-size: 20px;
      color: var(--ink, #111827);
      margin-bottom: 8px;
      margin-top: 0;
    }
    .cs-terms-desc {
      color: var(--muted, #6b7280);
      font-size: 13.5px;
      line-height: 1.5;
      margin: 0;
    }
    .cs-terms-body {
      background: var(--bg);
      border: 1px solid var(--stroke);
      border-radius: 16px;
      padding: 16px;
      max-height: 200px;
      overflow-y: auto;
      margin-bottom: 20px;
      font-size: 12.5px;
      color: var(--ink2);
      text-align: left;
    }
    .cs-terms-body h4 {
      font-family: 'Lexend', sans-serif;
      font-weight: 700;
      margin-top: 12px;
      margin-bottom: 4px;
      color: var(--ink);
    }
    .cs-terms-body h4:first-child {
      margin-top: 0;
    }
    .cs-terms-body p {
      margin-bottom: 8px;
    }
    .cs-terms-body ul {
      margin-left: 16px;
      margin-bottom: 8px;
    }
    .cs-terms-checkbox-container {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 24px;
      cursor: pointer;
      user-select: none;
      text-align: left;
    }
    .cs-terms-checkbox-container input {
      margin-top: 4px;
      cursor: pointer;
    }
    .cs-terms-checkbox-label {
      font-size: 13px;
      font-weight: 600;
      color: var(--ink2);
      line-height: 1.4;
    }
    .cs-terms-checkbox-label a {
      color: var(--brand);
      text-decoration: underline;
    }
    .cs-terms-submit-btn {
      width: 100%;
      padding: 14px;
      background: var(--brand);
      color: #fff;
      border: none;
      border-radius: 12px;
      font-family: 'Lexend', sans-serif;
      font-weight: 800;
      font-size: 14px;
      cursor: pointer;
      transition: all 0.2s;
      box-shadow: 0 4px 12px var(--brand-ring);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      box-sizing: border-box;
    }
    .cs-terms-submit-btn:hover {
      background: var(--dark-red);
      transform: translateY(-1px);
    }
    .cs-terms-submit-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }

    /* ═══════════════════════════════════════════════════
       GLOBAL MOBILE APP-LIKE STYLES (all pages)
       ═══════════════════════════════════════════════════ */
    .cs-mobile-bottom-nav { display: none; }
    .cs-mobile-greeting { display: none; }

    @media (max-width: 768px) {
      /* --- Bottom Tab Nav (persistent on all pages) --- */
      .cs-mobile-bottom-nav {
        display: flex !important;
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        height: 64px;
        background: rgba(255,255,255,0.95);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border-top: 1px solid var(--stroke, rgba(0,0,0,0.08));
        z-index: 999;
        justify-content: space-around;
        align-items: center;
        padding: 0 8px;
        box-shadow: 0 -4px 20px rgba(0,0,0,0.06);
      }
      .cs-mobile-bottom-nav a {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        text-decoration: none;
        color: var(--muted, #6b7280);
        font-size: 10px;
        font-weight: 700;
        padding: 6px 12px;
        border-radius: 12px;
        transition: all 0.2s;
        position: relative;
        font-family: 'Inter', sans-serif;
      }
      .cs-mobile-bottom-nav a.cs-tab-active {
        color: var(--brand, #dc2626);
      }
      .cs-mobile-bottom-nav a.cs-tab-active::before {
        content: '';
        position: absolute;
        top: -1px;
        left: 50%;
        transform: translateX(-50%);
        width: 20px;
        height: 3px;
        background: var(--brand, #dc2626);
        border-radius: 0 0 3px 3px;
      }
      .cs-mobile-bottom-nav a svg {
        width: 22px;
        height: 22px;
      }

      /* Body padding for bottom nav clearance */
      body {
        padding-bottom: 72px !important;
        padding-top: 56px !important;
      }
      header {
        height: 56px !important;
      }

      /* --- Mobile Greeting (landing pages) --- */
      .cs-mobile-greeting {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 20px 4px;
      }
      .cs-mobile-greeting .csmg-left .csmg-name {
        font-family: 'Lexend', sans-serif;
        font-size: 20px;
        font-weight: 800;
        color: var(--ink, #111827);
        margin: 0;
        line-height: 1.2;
      }
      .cs-mobile-greeting .csmg-left p {
        font-size: 12px;
        color: var(--muted, #6b7280);
        margin: 2px 0 0;
        font-weight: 500;
      }
      .cs-mobile-greeting .csmg-right {
        width: 38px;
        height: 38px;
        background: var(--brand-soft, #fef2f2);
        border: 2px solid var(--brand-ring, rgba(220,38,38,0.15));
        border-radius: 50%;
        display: grid;
        place-items: center;
        flex-shrink: 0;
      }
      .cs-mobile-greeting .csmg-right svg {
        color: var(--brand, #dc2626);
      }

      /* --- Landing Page Hero -> Hidden on mobile --- */
      .hero {
        display: none !important;
      }

      /* --- Landing Page Sections Compact --- */
      .wrap {
        gap: 24px !important;
        padding: 0 14px 24px !important;
      }
      .section-header {
        flex-direction: column !important;
        gap: 10px !important;
        margin-bottom: 16px !important;
      }
      .section-icon {
        width: 44px !important;
        height: 44px !important;
        border-radius: 14px !important;
      }
      .section-icon svg {
        width: 22px !important;
        height: 22px !important;
      }
      .section-title h2 {
        font-size: 18px !important;
      }
      .section-title p {
        font-size: 13px !important;
        display: none !important;
      }
      .meta-badge {
        font-size: 10px !important;
        padding: 4px 10px !important;
        margin-top: 6px !important;
      }

      /* --- Tool Cards -> 2-Column Grid --- */
      .grid {
        grid-template-columns: repeat(2, 1fr) !important;
        gap: 10px !important;
      }
      .tool-card, .tool-card-2026 {
        padding: 16px !important;
        border-radius: 18px !important;
        gap: 10px !important;
      }
      .tool-card:hover, .tool-card-2026:hover {
        transform: none !important;
      }
      .tool-icon {
        width: 38px !important;
        height: 38px !important;
        border-radius: 12px !important;
      }
      .tool-icon svg {
        width: 18px !important;
        height: 18px !important;
      }
      .arrow {
        width: 28px !important;
        height: 28px !important;
        font-size: 12px !important;
      }
      .tool-info h3 {
        font-size: 13px !important;
        margin-bottom: 4px !important;
        line-height: 1.3 !important;
      }
      .tool-info p {
        display: none !important;
      }
      .tool-tag {
        font-size: 9px !important;
        padding: 3px 8px !important;
        border-radius: 6px !important;
        margin-top: 4px !important;
      }
      .new-2026-badge {
        font-size: 8px !important;
        padding: 2px 8px !important;
      }

      /* --- Compact Promo/Community Banners --- */
      .promotional-banners-wrapper {
        padding: 0 14px !important;
        gap: 12px !important;
        margin-bottom: 16px !important;
      }
      .community-container, .scaler-promo-container {
        padding: 20px !important;
        border-radius: 18px !important;
        grid-template-columns: 1fr !important;
        gap: 16px !important;
      }
      .community-content h2, .scaler-promo-content h2 {
        font-size: 16px !important;
      }
      .community-content p, .scaler-promo-content p {
        font-size: 12px !important;
      }
      .community-btn, .scaler-promo-btn {
        padding: 10px 18px !important;
        font-size: 12px !important;
        border-radius: 10px !important;
      }
      .community-image-wrapper, .scaler-promo-image {
        border-radius: 12px !important;
      }
    }

    @media (max-width: 380px) {
      .grid {
        gap: 8px !important;
      }
      .tool-card, .tool-card-2026 {
        padding: 12px !important;
      }
      .tool-info h3 {
        font-size: 12px !important;
      }
      .tool-icon {
        width: 34px !important;
        height: 34px !important;
      }
    }
  `;
  document.head.appendChild(style);

  // 2. Inject HTML
  var headerHtml = `
    <header id="global-header">
      <div class="header-inner">
        <div class="header-left">
          <button class="burger" onclick="toggleSidebar()">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
          <a class="logo" href="/">College <span>Simplified</span></a>
        </div>
        <div class="header-right">
          <div id="notifBellWrap"></div>
        </div>
      </div>
    </header>
  `;

  // What the menus show: one stream's pages, or both on the common home page and for visitors
  // who have not picked a stream yet.
  var stream = csStream();
  var homeHref = stream ? CS_STREAMS[stream].home : '/';

  var engineeringNav = `
${stream ? '' : `        <div class="sidebar-label">Engineering</div>
        <a href="/engineering/" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/></svg> Engineering Home</a>
`}        <a href="/engineering/ai-counsellor" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-5A8 8 0 1 1 21 12Z"/><path d="M9 12h.01M13 12h.01M17 12h.01"/></svg> AI Counsellor</a>

        <div class="sidebar-label">Explore</div>
        <a href="/engineering/exams" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Entrance Exams</a>
        <a href="/engineering/colleges/" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg> Explore Colleges</a>
        <a href="/engineering/exams/prep" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg> Entrance Prep</a>

        <div class="sidebar-label">Counselling</div>
        <div class="sidebar-dropdown">
          <button class="sidebar-link dropdown-toggle" style="background:none;border:none;width:100%;cursor:pointer" onclick="toggleDropdown('cet')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/></svg>
            MHT-CET Hub
            <svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="dropdown-content" id="drop-cet">
            <a href="/engineering/cet-landing" class="sidebar-sub-link">Hub Overview</a>
            <a href="/engineering/cet_marks" class="sidebar-sub-link">Marks vs Percentile</a>
            <a href="/engineering/cet_rank" class="sidebar-sub-link">Percentile vs Rank</a>
            <a href="/engineering/mht_cet_college_predictor" class="sidebar-sub-link">MHT CET College Predictor</a>
            <a href="/engineering/college_explorer" class="sidebar-sub-link">College Explorer & Cutoffs</a>
            <a href="/engineering/cet_colleges" class="sidebar-sub-link">Top Colleges</a>
            <a href="/engineering/compare_colleges" class="sidebar-sub-link">Compare Colleges</a>
            <a href="/engineering/branch" class="sidebar-sub-link">Branch Prediction Test</a>
            <a href="/engineering/career_library" class="sidebar-sub-link">Career Library</a>
            <a href="/engineering/cet_chatbot" class="sidebar-sub-link">MHT CET Chatbot</a>
            <a href="/engineering/preference-builder" class="sidebar-sub-link">CET Preference Builder</a>
            <a href="/engineering/percentile_vs_college_predictor" class="sidebar-sub-link">JEE ALL INDIA Predictor</a>
            <a href="/engineering/document_checklist" class="sidebar-sub-link">Document Checklist</a>
          </div>
        </div>

        <div class="sidebar-dropdown">
          <button class="sidebar-link dropdown-toggle" style="background:none;border:none;width:100%;cursor:pointer" onclick="toggleDropdown('dse')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/></svg>
            DSE Hub (Diploma)
            <svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="dropdown-content" id="drop-dse">
            <a href="/engineering/dse-landing" class="sidebar-sub-link">Hub Overview</a>
            <a href="/engineering/dse_cutoff_checker" class="sidebar-sub-link">Cutoff Checker</a>
            <a href="/engineering/dse_college_predictor" class="sidebar-sub-link">College Predictor</a>
            <a href="/engineering/dse_compare_colleges" class="sidebar-sub-link">Compare Colleges</a>
            <a href="/engineering/branch" class="sidebar-sub-link">Branch Prediction Test</a>
            <a href="/engineering/career_library" class="sidebar-sub-link">Career Library</a>
            <a href="/engineering/dse-preference-builder" class="sidebar-sub-link">DSE Preference Builder</a>
          </div>
        </div>

        <div class="sidebar-dropdown">
          <button class="sidebar-link dropdown-toggle" style="background:none;border:none;width:100%;cursor:pointer" onclick="toggleDropdown('josaa')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
            JOSAA Hub
            <svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="dropdown-content" id="drop-josaa">
            <a href="/engineering/josaa-landing" class="sidebar-sub-link">Hub Overview</a>
            <a href="/engineering/josaa_marks" class="sidebar-sub-link">JEE Marks vs Rank</a>
            <a href="/engineering/josaa_rank" class="sidebar-sub-link">JEE Percentile vs Rank</a>
            <a href="/engineering/josaa" class="sidebar-sub-link">JOSAA Predictor</a>
            <a href="/engineering/josaa_cutoff" class="sidebar-sub-link">JOSAA Cutoff Checker</a>
            <a href="/engineering/branch" class="sidebar-sub-link">Branch Prediction Test</a>
            <a href="/engineering/career_library" class="sidebar-sub-link">Career Library</a>
            <a href="/engineering/josaa-preference-builder" class="sidebar-sub-link">JOSAA Pref Builder</a>
          </div>
        </div>

        <div class="sidebar-dropdown">
          <button class="sidebar-link dropdown-toggle" style="background:none;border:none;width:100%;cursor:pointer" onclick="toggleDropdown('csab')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            CSAB Hub
            <svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="dropdown-content" id="drop-csab">
            <a href="/engineering/csab-landing" class="sidebar-sub-link">Hub Overview</a>
            <a href="/engineering/csab" class="sidebar-sub-link">CSAB Predictor</a>
            <a href="/engineering/branch" class="sidebar-sub-link">Branch Prediction Test</a>
            <a href="/engineering/career_library" class="sidebar-sub-link">Career Library</a>
          </div>
        </div>

        <div class="sidebar-dropdown">
          <button class="sidebar-link dropdown-toggle" style="background:none;border:none;width:100%;cursor:pointer" onclick="toggleDropdown('comedk')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
            COMEDK Hub
            <svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="dropdown-content" id="drop-comedk">
            <a href="/engineering/comedk-landing" class="sidebar-sub-link">Hub Overview</a>
            <a href="/engineering/comedk_predictor" class="sidebar-sub-link">COMEDK Predictor</a>
            <a href="/engineering/comedk_cutoff" class="sidebar-sub-link">Cutoff Checker & Explorer</a>
            <a href="/engineering/branch" class="sidebar-sub-link">Branch Prediction Test</a>
            <a href="/engineering/career_library" class="sidebar-sub-link">Career Library</a>
            <a href="/engineering/comedk-preference-builder" class="sidebar-sub-link">COMEDK Preference Builder</a>
          </div>
        </div>

        <a href="/engineering/manipal_cutoff" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/></svg> Manipal MET</a>
        

        <div class="sidebar-label">Engineering Tools</div>
        <a href="/engineering/branch" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg> Branch Prediction Test</a>
        <a href="/engineering/career_library" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg> Career Library</a>
        <a href="/engineering/document_checklist" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg> Document Checklist</a>
        <a href="/engineering/calendar" class="sidebar-link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg> Event Calendar</a>
        <a href="/engineering/#latest-notices" class="sidebar-link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg> Latest Updates</a>
  `;

  var commerceNav = `
        <div class="sidebar-label">Commerce</div>
${stream ? '' : `        <a href="/commerce" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/></svg> Commerce Home</a>
`}        <a href="/commerce/exams" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg> Entrance Exams</a>
        <a href="/commerce/exams/prep" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg> Exam Patterns &amp; Prep</a>
        <a href="/commerce/colleges" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M8 10h.01M16 10h.01"/></svg> Explore Colleges</a>
        <a href="/commerce/streams" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg> Courses by Stream</a>
        <a href="/commerce/professional-courses" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/></svg> CA, CS, CMA, CFA &amp; more</a>
        <a href="/commerce/calendar" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg> Admissions Calendar</a>
        <a href="/commerce/forms" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/></svg> Application Forms</a>
  `;

  var switchHtml = `
        <div class="cs-stream-switch" role="group" aria-label="Choose your stream">
          <a href="/engineering/" data-stream="engineering"${stream === 'engineering' ? ' aria-current="true"' : ''}>Engineering</a>
          <a href="/commerce" data-stream="commerce"${stream === 'commerce' ? ' aria-current="true"' : ''}>Commerce</a>
        </div>`;

  var sidebarHtml = `
    <div class="sidebar-overlay" id="sidebarOverlay" onclick="closeSidebar()"></div>
    <aside class="sidebar" id="sidebar">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <a class="logo" href="/">College <span>Simplified</span></a>
        <button onclick="closeSidebar()" style="background:none;border:none;cursor:pointer;color:var(--muted)">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="sidebar-user-area" style="display:flex;flex-direction:column;gap:12px">
        <div id="sidebarProfile"></div>
        <div id="sidebarLogout"></div>
      </div>
      ${switchHtml}
      <nav style="display:flex;flex-direction:column;gap:4px;overflow-y:auto;padding-right:4px">
        <div class="sidebar-label">Navigation</div>
        <a href="${homeHref}" class="sidebar-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> Home</a>
${stream === 'commerce' ? '' : engineeringNav}
${stream === 'engineering' ? '' : commerceNav}
        <div class="sidebar-label">Utility Tools</div>
        <div class="sidebar-dropdown">
          <button class="sidebar-link dropdown-toggle" style="background:none;border:none;width:100%;cursor:pointer" onclick="toggleDropdown('utiltools')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
            Image & PDF Tools
            <svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="dropdown-content" id="drop-utiltools">
            <a href="/tools" class="sidebar-sub-link" style="font-weight:700;color:var(--ink)">All Tools</a>
            <a href="/tools#img-compress" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','compress')">Image Compressor</a>
            <a href="/tools#img-resize" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','resize')">Image Resizer</a>
            <a href="/tools#img-crop" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','crop')">Image Cropper</a>
            <a href="/tools#img-convert" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','jpg2png')">JPG → PNG</a>
            <a href="/tools#img-convert" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','png2jpg')">PNG → JPG</a>
            <a href="/tools#img-convert" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','webp')">WebP Converter</a>
            <a href="/tools#img-pdf" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','img2pdf')">Image → PDF</a>
            <a href="/tools#img-passport" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','passport')">Passport / ID Photo</a>
            <a href="/tools#pdf-maker" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','pdfmaker')">PDF Maker</a>
            <a href="/tools#pdf-imgs" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','imgs2pdf')">Images → PDF</a>
            <a href="/tools#pdf-merge" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','mergepdf')">Merge PDF</a>
            <a href="/tools#pdf-split" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','splitpdf')">Split PDF</a>
            <a href="/tools#pdf-extract" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','extractpdf')">Extract Pages</a>
            <a href="/tools#pdf-delete" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','deletepdf')">Delete Pages</a>
            <a href="/tools#pdf-compress" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','compresspdf')">Compress PDF</a>
            <a href="/tools#pdf-reorder" class="sidebar-sub-link" onclick="localStorage.setItem('openTool','reorderpdf')">Reorder & Rotate Pages</a>
          </div>
        </div>

        <div class="sidebar-label">Legal</div>
        <a href="/terms" class="sidebar-link" target="_blank"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> Terms & Conditions</a>
        <a href="/privacy" class="sidebar-link" target="_blank"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> Privacy Policy</a>
      </nav>
    </aside>
    <div id="global-ui-injected" style="display:none"></div>
  `;

  // Inject the Claim Premium verification modal HTML
  var claimModalHtml = `
    <div id="cs-claim-premium-modal" class="cs-claim-modal">
      <div class="cs-claim-modal-content">
        <button class="cs-claim-close-btn" onclick="window.closeClaimPremiumModal()">&times;</button>
        <div class="cs-claim-header">
          <div class="cs-claim-icon-container">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              <path d="M9 11l2 2 4-4"/>
            </svg>
          </div>
          <h2 class="cs-claim-title">Link Purchase / Grant Access</h2>
          <p class="cs-claim-desc">Enter the email and phone number used during payment to link your premium benefits to this account.</p>
        </div>
        
        <div id="cs-claim-error-msg" class="cs-claim-error" style="display:none;"></div>
        <div id="cs-claim-success-msg" class="cs-claim-success" style="display:none;"></div>

        <form id="cs-claim-premium-form" onsubmit="window.submitClaimPremium(event)">
          <div class="cs-claim-field">
            <label for="cs-claim-email">Purchase Email Address</label>
            <input type="email" id="cs-claim-email" required placeholder="e.g. buyer@example.com">
          </div>
          <div class="cs-claim-field">
            <label for="cs-claim-phone">Purchase Phone Number (used as password)</label>
            <input type="text" id="cs-claim-phone" required placeholder="e.g. 9876543210">
          </div>
          <button type="submit" id="cs-claim-submit-btn" class="cs-claim-submit-btn">
            <span class="btn-text">Validate & Activate Premium</span>
            <div class="cs-btn-spinner" style="display:none;"></div>
          </button>
        </form>
      </div>
    </div>
  `;

  // Inject the Terms & Conditions acceptance modal HTML
  var termsModalHtml = `
    <div id="cs-terms-acceptance-modal" class="cs-terms-modal">
      <div class="cs-terms-modal-content">
        <div class="cs-terms-header">
          <div class="cs-terms-icon-container">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
              <polyline points="10 9 9 9 8 9"/>
            </svg>
          </div>
          <h2 class="cs-terms-title">Terms & Privacy Policy</h2>
          <p class="cs-terms-desc">We have revised our Terms & Conditions and Privacy Policy. Please review and accept them to continue using College Simplified counselling tools.</p>
        </div>
        
        <div class="cs-terms-body">
          <h4>1. Predictive Nature of Tools</h4>
          <p>All recommendations and cutoff predictions are estimates based on historical statistical cutoff data (primarily last year's official CAP data). Concept Simplified does not guarantee or assure any prediction, college admission, or branch allocation.</p>
          
          <h4>2. Accuracy Disclaimer</h4>
          <p>Actual admission distributions fluctuate depending on real-time merit ranks, current-year preferences, and authorized board decisions. Users should confirm official brochures before making decisions.</p>
          
          <h4>3. User Data Consent</h4>
          <p>We collect and store your contact information (name, email, phone, state, city) and rank details to process predictions. You consent that Concept Simplified may use your contact details for future promotions and platform updates related to Concept Simplified only. Your data is secure and will never be shared with third-party advertising networks.</p>
          
          <h4>4. Branch Predictor Test Disclaimer</h4>
          <p>The Branch Predictor Test is strictly an informational and preference-based guidance tool. It is designed to suggest potential engineering branches based on student responses to interest-based questions. This assessment is not a psychological test, clinical diagnostic tool, or professional psychometric evaluation. It does not refer to, represent, or substitute for any certified medical, psychiatric, or licensed psychological counseling or assessment.</p>
        </div>

        <div class="cs-terms-checkbox-container" onclick="window.toggleTermsCheckbox(event)">
          <input type="checkbox" id="cs-terms-checkbox" onchange="window.updateTermsButtonState()">
          <label class="cs-terms-checkbox-label" for="cs-terms-checkbox">
            I have read and agree to the <a href="/terms" target="_blank" onclick="event.stopPropagation()">Terms & Conditions</a> and <a href="/privacy" target="_blank" onclick="event.stopPropagation()">Privacy Policy</a>.
          </label>
        </div>

        <button id="cs-terms-accept-btn" class="cs-terms-submit-btn" disabled onclick="window.acceptTermsAndConditions()">
          <span class="btn-text">Accept & Continue</span>
          <div class="cs-btn-spinner" id="cs-terms-spinner" style="display:none;"></div>
        </button>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('afterbegin', headerHtml + sidebarHtml + claimModalHtml + termsModalHtml);

  // 3. Inject Mobile Bottom Nav (persistent across all pages)
  var mobileBottomNavHtml = `
    <nav class="cs-mobile-bottom-nav" id="cs-mobile-bottom-nav">
      <a href="${homeHref}" data-tab="home">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        Home
      </a>
      <a href="/tools" data-tab="tools">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
        Tools
      </a>
      ${stream === 'commerce' ? `<a href="/commerce/exams" data-tab="exams">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>
        Exams
      </a>` : `<a href="/engineering/career_library" data-tab="careers">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
        Careers
      </a>`}
      <a href="/auth" data-tab="profile" id="cs-mobile-tab-profile">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        Profile
      </a>
    </nav>
  `;
  document.body.insertAdjacentHTML('beforeend', mobileBottomNavHtml);

  // Auto-detect active tab from current URL
  try {
    var curPage = csPageSlug();
    var tabMap = {
      'index': 'home',
      'engineering': 'home',
      'commerce': 'home',
      'tools': 'tools',
      'career_library': 'careers',
      'auth': 'profile'
    };
    // Landing pages → Home tab
    if (curPage.indexOf('-landing') > -1) tabMap[curPage] = 'home';
    var activeTab = tabMap[curPage] || '';
    if (/^\/commerce\/exams(\/|$)/.test(window.location.pathname)) activeTab = 'exams';
    if (activeTab) {
      var tabLink = document.querySelector('.cs-mobile-bottom-nav a[data-tab="' + activeTab + '"]');
      if (tabLink) tabLink.classList.add('cs-tab-active');
    }
  } catch(e) {}

  // 4. Inject Mobile Greeting (for landing pages that have a .hero, only if not already present in DOM)
  try {
    if (!document.querySelector('.mobile-app-greeting') && !document.querySelector('.cs-mobile-greeting')) {
      var heroEl = document.querySelector('.hero');
      if (heroEl) {
        var greetingHtml = '<div class="cs-mobile-greeting"><div class="csmg-left"><p id="cs-mobile-greeting-name" class="csmg-name">Hi there! 👋</p><p>Find your dream college</p></div></div>';
        heroEl.insertAdjacentHTML('beforebegin', greetingHtml);
      }
    }
    // Personalize greeting name
    setTimeout(function() {
      var user = getSession();
      var el = document.getElementById('cs-mobile-greeting-name') || document.getElementById('mobile-greeting-name');
      if (el && user && user.name) {
        el.textContent = 'Hi ' + user.name.split(' ')[0] + '! 👋';
      }
    }, 300);
  } catch(e) {}

  // 5. Profile tab → open sidebar if logged in
  setTimeout(function() {
    var profileTab = document.getElementById('cs-mobile-tab-profile');
    if (profileTab && getSession()) {
      profileTab.onclick = function(e) {
        e.preventDefault();
        toggleSidebar();
      };
    }
  }, 100);

  // Inject Banner removed

  // Dynamic Sidebar Link Activation based on current page pathname
  try {
    // The menu entry whose address is the closest match lights up: /engineering/exams/jee-main
    // lights "Entrance Exams", /engineering/exams/prep its own entry. A home page matches only itself.
    var clean = function (p) { return p.split(/[?#]/)[0].replace(/\.html$/i, '').replace(/\/+$/, '').toLowerCase() || '/'; };
    var here = clean(window.location.pathname);
    var covers = function (href) {
      if (href.indexOf('#') > -1 || href.charAt(0) !== '/') return false;
      var h = clean(href);
      return here === h || (!/^\/(engineering|commerce)?$/.test(h) && here.indexOf(h + '/') === 0);
    };
    var best = 0;
    document.querySelectorAll('.sidebar-link[href], .sidebar-sub-link[href]').forEach(function (l) {
      var h = l.getAttribute('href');
      if (covers(h)) best = Math.max(best, clean(h).length);
    });
    var linkMatches = function (href) { return covers(href) && clean(href).length === best; };

    // 1. Activate and highlight dropdown sub-links
    var subLinks = document.querySelectorAll('.sidebar-sub-link');
    subLinks.forEach(function (link) {
      var href = link.getAttribute('href');
      if (href && linkMatches(href)) {
        link.style.color = 'var(--brand)';
        link.style.background = 'var(--brand-soft)';
        link.classList.add('active');

        // Find closest parent dropdown content container and open it
        var drop = link.closest('.dropdown-content');
        if (drop) {
          drop.classList.add('active');
          var btn = drop.previousElementSibling;
          if (btn) btn.classList.add('active');
        }
      }
    });

    // 2. Activate and highlight main sidebar links
    var mainLinks = document.querySelectorAll('.sidebar-link:not(.dropdown-toggle)');
    mainLinks.forEach(function (link) {
      var href = link.getAttribute('href');
      if (href && linkMatches(href)) {
        link.style.color = 'var(--brand)';
        link.style.background = 'var(--brand-soft)';
        link.classList.add('active');
        var svg = link.querySelector('svg');
        if (svg) svg.style.color = 'var(--brand)';
      }
    });
  } catch (err) {
    console.error('Sidebar link activation error:', err);
  }
}

window.toggleDropdown = function (id) {
  var content = document.getElementById('drop-' + id);
  var btn = content.previousElementSibling;
  content.classList.toggle('active');
  btn.classList.toggle('active');
};

window.toggleTermsCheckbox = function (e) {
  if (e.target.tagName === 'A' || e.target.tagName === 'INPUT') return;
  var cb = document.getElementById('cs-terms-checkbox');
  if (cb) {
    cb.checked = !cb.checked;
    window.updateTermsButtonState();
  }
};

window.updateTermsButtonState = function () {
  var cb = document.getElementById('cs-terms-checkbox');
  var btn = document.getElementById('cs-terms-accept-btn');
  if (cb && btn) {
    btn.disabled = !cb.checked;
  }
};

window.acceptTermsAndConditions = async function () {
  var user = getSession();
  if (!user || !user.id) return;

  var btn = document.getElementById('cs-terms-accept-btn');
  var spinner = document.getElementById('cs-terms-spinner');

  if (btn) btn.disabled = true;
  if (spinner) spinner.style.display = 'block';

  try {
    // 1. Update user document in Firestore with the timestamp
    if (typeof db !== 'undefined') {
      var ts = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection('users').doc(user.id).update({
        acceptedTermsAt: ts
      });
    }

    // 2. Update local storage session
    user.acceptedTermsAt = new Date().toISOString();
    setSession(user);

    // 3. Hide the modal
    var modal = document.getElementById('cs-terms-acceptance-modal');
    if (modal) modal.classList.remove('show');
  } catch (err) {
    console.error('Failed to save terms acceptance:', err);
    alert('Failed to save your acceptance. Please try again.');
    if (btn) btn.disabled = false;
    if (spinner) spinner.style.display = 'none';
  }
};

window.toggleSidebar = function () {
  if (window.innerWidth > 1024) {
    var isVis = document.body.classList.toggle('sidebar-visible');
    localStorage.setItem('cs_sidebar_pref', isVis);
  } else {
    var sb = document.getElementById('sidebar');
    var ov = document.getElementById('sidebarOverlay');
    var isOpen = sb.classList.toggle('open');
    ov.classList.toggle('open');
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }
};

window.closeSidebar = function () {
  if (window.innerWidth > 1024) {
    document.body.classList.remove('sidebar-visible');
    localStorage.setItem('cs_sidebar_pref', 'false');
  } else {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('open');
    document.body.style.overflow = '';
  }
};

function populateSidebar() {
  var user = getSession();
  var prof = document.getElementById('sidebarProfile');
  var log = document.getElementById('sidebarLogout');
  var adm = document.getElementById('adminArea');

  if (user) {
    log.style.display = '';
    var ini = (user.name || 'U').charAt(0).toUpperCase();
    var badgeHtml = '';
    var avatarStyle = '';
    if (user.role === 'admin') {
      badgeHtml = `<span style="font-size:9px; font-weight:800; color:var(--brand); background:var(--brand-soft); border:1px solid var(--brand-ring); padding:1px 6px; border-radius:100px; text-transform:uppercase; letter-spacing:0.5px; flex-shrink:0;">Admin</span>`;
    } else if (user.role === 'premium') {
      badgeHtml = `<span style="font-size:9px; font-weight:800; color:#b8860b; background:#fef9e7; border:1px solid rgba(184,134,11,0.25); padding:1px 6px; border-radius:100px; text-transform:uppercase; letter-spacing:0.5px; flex-shrink:0;">Premium</span>`;
      avatarStyle = `style="background:linear-gradient(135deg,#fbbf24,#d97706); box-shadow:0 0 8px rgba(217,119,6,0.3);"`;
    }

    prof.innerHTML = `
      <div class="sidebar-profile">
        <div class="sidebar-avatar" ${avatarStyle}>${ini}</div>
        <div class="sidebar-user-info">
          <div class="sidebar-user-name" style="display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
            ${escAuth(user.name)} ${badgeHtml}
          </div>
          <div class="sidebar-user-email">${escAuth(user.email || '')}</div>
        </div>
      </div>`;

    if (user.role === 'admin') {
      var aLink = document.createElement('a');
      aLink.href = '/admin'; aLink.className = 'sidebar-link';
      aLink.style.background = 'var(--brand-soft)'; aLink.style.color = 'var(--brand)';
      aLink.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg> Admin Panel';
      prof.after(aLink);

      if (adm) adm.innerHTML = '<button onclick="location.href=\'/admin\'" style="padding:8px 16px; border-radius:12px; font-size:13px; font-weight:700; color:#fff; background:var(--brand); border:none; cursor:pointer">Admin</button>';
    }

    log.innerHTML = '<button class="sidebar-logout" onclick="doLogout()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg> Logout</button>';
  } else {
    prof.innerHTML = '<a href="' + AUTH_CONFIG.AUTH_PAGE + '" class="sidebar-link" style="background:var(--brand);color:#fff;justify-content:center">Login / Register</a>';
    log.style.display = 'none';
  }
}

async function renderSidebarNotifs() {
  var wrap = document.getElementById('sidebarNotifBell'); if (!wrap) return;
  var user = getSession();
  if (!user) { wrap.innerHTML = '<div style="font-size:12px;color:var(--muted)">Login to see updates</div>'; return; }

  var res = await authApi('getNotifications', { email: user.email });
  var notifs = (res.ok ? res.data : []) || [];
  var del = getNotifDeleted(); notifs = notifs.filter(n => del.indexOf(n.id) < 0);
  if (!notifs.length) { wrap.innerHTML = '<div style="font-size:12px;color:var(--muted)">No new updates</div>'; return; }

  var read = getNotifRead();
  wrap.innerHTML = notifs.slice(0, 3).map(n => {
    var isRead = read.indexOf(n.id) >= 0;
    return `<div style="padding:10px 0;border-bottom:1px solid var(--stroke);font-size:12px;color:var(--ink2)">
      <div style="font-weight:700;display:flex;align-items:center;gap:6px">${isRead ? '' : '<span style="width:6px;height:6px;background:var(--brand);border-radius:50%"></span>'}${escAuth(n.title)}</div>
      <div style="color:var(--muted);margin-top:2px">${escAuth(n.message)}</div>
    </div>`;
  }).join('') + '<a href="#" onclick="toggleNotifDropdown();closeSidebar()" style="display:block;padding-top:10px;font-size:11px;font-weight:700;color:var(--brand);text-decoration:none">View All Notifications →</a>';
}

/* ══════════════════════════════════════════
   SESSION & API
   ══════════════════════════════════════════ */

/* ── Stream: 'engineering' or 'commerce' ──
   A page under /engineering or /commerce belongs to that stream. Elsewhere it is the one saved in
   the account (chosen at sign-up), or for a guest the one they last browsed in this tab. The common
   home page belongs to neither. */
var CS_STREAMS = {
  engineering: { home: '/engineering/', path: /^\/engineering(\/|$)/ },
  commerce: { home: '/commerce', path: /^\/commerce(\/|$)/ }
};
function csStreamOfPath(path) {
  for (var k in CS_STREAMS) if (CS_STREAMS[k].path.test(path || '')) return k;
  return null;
}
function csUserStream(user) {
  if (!user) return null;
  if (CS_STREAMS.hasOwnProperty(user.stream)) return user.stream;
  return user.onboardedAt ? 'engineering' : null; // signed up before commerce existed
}
function csLastStream() {
  try { var v = sessionStorage.getItem('cs_stream'); return CS_STREAMS.hasOwnProperty(v) ? v : null; } catch (e) { return null; }
}
function csStream() {
  var here = csStreamOfPath(window.location.pathname);
  if (here) { try { sessionStorage.setItem('cs_stream', here); } catch (e) {} return here; }
  var mine = csUserStream(getSession());
  if (mine) return mine;
  return /^\/(index(\.html)?)?$/.test(window.location.pathname) ? null : csLastStream();
}
function csHomeFor(user) {
  var st = csUserStream(user);
  return st ? CS_STREAMS[st].home : AUTH_CONFIG.HOME_PAGE;
}
// Switching stream in the menu also updates the account, so the next visit opens the right home page
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('.cs-stream-switch a[data-stream]');
  var user = a && getSession();
  var next = a && a.getAttribute('data-stream');
  if (!user || !user.id || csUserStream(user) === next) return;
  user.stream = next;
  setSession(user);
  if (e.ctrlKey || e.metaKey || e.shiftKey || typeof authApi !== 'function') return;
  e.preventDefault();
  var go = function () { if (go.done) return; go.done = true; window.location.href = a.getAttribute('href'); };
  setTimeout(go, 1500); // never hold the visitor up for a slow save
  Promise.resolve(authApi('updateUser', { id: user.id, stream: next })).then(go, go);
});

function getSession() { try { return JSON.parse(localStorage.getItem(AUTH_CONFIG.SESSION_KEY)); } catch (e) { return null; } }
function setSession(user) { localStorage.setItem(AUTH_CONFIG.SESSION_KEY, JSON.stringify(user)); }
function clearSession() { localStorage.removeItem(AUTH_CONFIG.SESSION_KEY); }
function isLoggedIn() { return !!getSession(); }
function doLogout() {
  clearSession();
  if (typeof firebase !== 'undefined' && typeof firebase.auth === 'function') {
    firebase.auth().signOut().catch(console.error);
  }
  try { sessionStorage.removeItem('cs_stream'); } catch (e) {}
  window.location.href = AUTH_CONFIG.HOME_PAGE;
}
function escAuth(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

async function authApi(action, payload) {
  // Proxy to Firestore-based API (firebase_config.js)
  if (typeof fireApi === 'function') {
    return await fireApi(action, payload || {});
  }
  return { ok: false, error: 'Firebase not loaded. Include firebase_config.js before shared_auth.js.' };
}

/* ══════════════════════════════════════════
   INITIALIZATION
   ══════════════════════════════════════════ */

/* ══════════════════════════════════════════
   PAGE NAME HELPERS  (/cet-landing and /cet-landing.html are the same page)
   ══════════════════════════════════════════ */
function csSlugOf(href) {
  var p = String(href).split(/[?#]/)[0].replace(/\/+$/, '').split('/').pop() || 'index';
  return p.replace(/\.html$/i, '').toLowerCase();
}
function csPageSlug() { return csSlugOf(window.location.pathname); }

/* ══════════════════════════════════════════
   SIGN-IN GATE
   The page stays readable for signed-out visitors (and search engines);
   using the tool asks them to sign in.
   ══════════════════════════════════════════ */
function csGateContent(container) {
  if (!container || container.classList.contains('cs-gated')) return;
  if (getComputedStyle(container).display === 'none') container = document.querySelector('main, .wrap') || container;
  container.classList.add('cs-gated');

  if (!document.getElementById('cs-gate-style')) {
    var st = document.createElement('style');
    st.id = 'cs-gate-style';
    st.textContent = '.cs-gate-card{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin:16px auto 24px;padding:18px 20px;border:1px solid var(--brand-ring,rgba(220,38,38,.2));border-radius:18px;background:var(--card,#fff);color:var(--ink,#111827);box-shadow:0 8px 24px rgba(17,24,39,.06);max-width:min(1100px,calc(100% - 16px));width:100%;box-sizing:border-box;text-align:left;scroll-margin-top:90px}' +
      '.cs-gate-card p{margin:0;font:600 15px/1.5 Inter,system-ui,sans-serif;flex:1 1 220px}' +
      '.cs-gate-card a{display:inline-block;padding:12px 22px;border-radius:12px;background:#dc2626;color:#fff;text-decoration:none;font:800 14px/1.2 Inter,system-ui,sans-serif;white-space:nowrap}' +
      '.cs-gate-card.cs-gate-ping{outline:3px solid #dc2626;outline-offset:2px}' +
      '.cs-gated #dataLoader,.cs-gated #loadingState,.cs-gated .loading-state,.cs-gated .loader,.cs-gated .loader-container,.cs-gated .spinner,.cs-gated #dbLoader{display:none!important}';
    document.head.appendChild(st);
  }

  var back = window.location.pathname + window.location.search;
  var card = document.createElement('div');
  card.className = 'cs-gate-card';
  card.setAttribute('role', 'note');
  var p = document.createElement('p');
  p.textContent = 'Sign in to use this tool.';
  var a = document.createElement('a');
  a.href = AUTH_CONFIG.AUTH_PAGE + '?redirect=' + encodeURIComponent(back);
  a.textContent = 'Sign in or register';
  card.appendChild(p); card.appendChild(a);

  // Directly under the page heading
  var h1 = container.querySelector('h1');
  // Some pages keep their first screen hidden until data loads, which a signed-out visit never does
  for (var n = h1; n && n !== container; n = n.parentElement) {
    if (getComputedStyle(n).display === 'none') {
      n.classList.remove('hidden');
      n.style.removeProperty('display');
      if (getComputedStyle(n).display === 'none') n.style.display = 'block';
    }
  }
  var hero = h1 && h1.closest('[class*="hero"],[class*="hdr"],[class*="header"]');
  if (/flex|grid/.test(getComputedStyle(container).display)) container.insertAdjacentElement('beforebegin', card);
  else if (hero && container.contains(hero) && hero !== container) hero.insertAdjacentElement('afterend', card);
  else container.insertBefore(card, container.firstChild);
  // Some layouts hide that spot on phones
  if (!card.offsetParent) container.insertBefore(card, container.firstChild);

  function block(e) {
    var t = e.target;
    if (!t || !t.closest || t.closest('.cs-gate-card') || t.closest('a[href]:not([href^="#"])') || t.closest('summary')) return;
    if (!t.closest('button,input,select,textarea,label,form,[onclick],[role="button"],[draggable="true"]')) return;
    if (e.type === 'keydown' && (e.key === 'Tab' || e.key === 'Shift' || e.key === 'Escape' || e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type === 'mousedown') return; // the click that follows shows the prompt
    card.classList.add('cs-gate-ping');
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(function () { card.classList.remove('cs-gate-ping'); }, 1600);
  }
  ['mousedown', 'click', 'keydown', 'input', 'change', 'submit', 'dragstart'].forEach(function (ev) {
    container.addEventListener(ev, block, true);
  });
}

function initAuth(opts) {
  opts = opts || {};

  // Handle reset redirection if params are present in URL of any page
  var params = new URLSearchParams(window.location.search);
  if (params.has('reset') && params.has('email')) {
    if (csPageSlug() !== 'auth') {
      window.location.href = '/auth' + window.location.search;
      return null;
    }
  }

  injectGlobalUI();

  // Desktop Sidebar State Restore
  if (window.innerWidth > 1024) {
    var pref = localStorage.getItem('cs_sidebar_pref');
    if (pref === 'true') {
      document.body.classList.add('sidebar-visible');
    }
  }

  populateSidebar();
  renderNotifBell();
  renderSidebarNotifs();
  initTheme();
  renderAuthUI();

  var session = getSession();

  // Immediately show Terms Acceptance Modal if logged in but not accepted
  if (session && session.id && !session.acceptedTermsAt) {
    var termsModal = document.getElementById('cs-terms-acceptance-modal');
    if (termsModal) termsModal.classList.add('show');
  }

  // Sync user status from Firestore in background to allow instant premium access without relogin
  if (session && session.id && typeof db !== 'undefined') {
    db.collection('users').doc(session.id).get().then(function (doc) {
      if (doc.exists) {
        var userData = doc.data();
        var updated = false;

        // Sync role
        if (userData.role !== session.role) {
          session.role = userData.role;
          updated = true;
        }

        // Sync premium status (role === 'premium' or role === 'admin' or premium === true)
        var livePremium = userData.premium === true || userData.role === 'premium' || userData.role === 'admin';
        var cachedPremium = session.premium === true || session.role === 'premium' || session.role === 'admin';
        if (livePremium !== cachedPremium) {
          session.premium = livePremium;
          updated = true;
        }

        // Sync other profile info
        if (userData.name && userData.name !== session.name) {
          session.name = userData.name;
          updated = true;
        }
        if (userData.email && userData.email !== session.email) {
          session.email = userData.email;
          updated = true;
        }

        // Sync the chosen stream (switched on another device)
        if (CS_STREAMS.hasOwnProperty(userData.stream) && userData.stream !== session.stream) {
          session.stream = userData.stream;
          updated = true;
        }

        // Sync accepted terms
        var dbTerms = userData.acceptedTermsAt ? (userData.acceptedTermsAt.toDate ? userData.acceptedTermsAt.toDate().toISOString() : userData.acceptedTermsAt) : null;
        if (dbTerms && dbTerms !== session.acceptedTermsAt) {
          session.acceptedTermsAt = dbTerms;
          updated = true;
        }

        // Hide or show modal based on acceptance status
        if (dbTerms || session.acceptedTermsAt) {
          var termsModal = document.getElementById('cs-terms-acceptance-modal');
          if (termsModal) termsModal.classList.remove('show');
        } else {
          var termsModal = document.getElementById('cs-terms-acceptance-modal');
          if (termsModal) termsModal.classList.add('show');
        }

        if (updated) {
          setSession(session);
          populateSidebar();
          renderAuthUI();

          // Hide or show premium banners depending on the updated status
          var isNowPremium = session.role === 'premium' || session.premium === true || session.role === 'admin';
          var banners = document.querySelectorAll('.premium-banners-section');
          banners.forEach(function (el) {
            el.style.display = isNowPremium ? 'none' : '';
          });

          // Reload the page to unlock tools/predictors with the new state
          window.location.reload();
        }
      }
    }).catch(function (err) {
      console.error('Error syncing user session with Firestore:', err);
    });
  }

  var isPremium = session && (session.role === 'premium' || session.premium === true);
  if (isPremium) {
    var hidePremiumElements = function () {
      var banners = document.querySelectorAll('.premium-banners-section');
      banners.forEach(function (el) {
        el.style.display = 'none';
      });
    };
    hidePremiumElements();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', hidePremiumElements);
    }
  }

  if (opts.requireLogin && !session) {
    var container = opts.toolContainerId ? document.getElementById(opts.toolContainerId) : null;
    csGateContent(container || document.querySelector('main, .wrap'));
    return null;
  }

  // Check if premium is required and user is not premium/admin
  if (session && opts.requirePremium) {
    var isPremium = session.role === 'premium' || session.premium === true || session.role === 'admin';
    if (!isPremium) {
      var container = opts.toolContainerId ? document.getElementById(opts.toolContainerId) : null;
      if (container) {
        var title = opts.premiumTitle || 'Premium Feature Locked';
        var desc = opts.premiumDescription || 'This advanced preference list builder is reserved for Premium members. Upgrade your account or link your purchase to unlock unlimited choices, expert templates, and custom PDF exports.';
        container.innerHTML = `
          <div style="text-align:center;padding:100px 20px;max-width:550px;margin:0 auto">
            <div style="width:80px;height:80px;background:#fef9e7;border-radius:50%;display:grid;place-items:center;margin:0 auto 24px;box-shadow:0 8px 16px rgba(184,134,11,0.15)">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#b8860b" stroke-width="2.5">
                <circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>
              </svg>
            </div>
            <h2 style="font-family:Lexend,sans-serif;font-weight:800;font-size:28px;margin-bottom:12px;color:var(--ink)">${title}</h2>
            <p style="color:var(--muted);margin-bottom:32px;line-height:1.6;font-size:15px">${desc}</p>
            <div class="lock-btn-group" style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
              <a href="https://www.conceptsimplified.in/courses" target="_blank" class="claim-premium-btn" style="margin:0 !important;background:linear-gradient(135deg,#fbbf24,#d97706);box-shadow:0 8px 20px rgba(217,119,6,0.25)">Upgrade to Premium →</a>
              <button onclick="window.openClaimPremiumModal()" class="claim-premium-btn" style="margin:0 !important">Link Purchase / Grant Access</button>
            </div>
          </div>`;
      }
      return null;
    }
  }

  startUpgradeButtonObserver();
  initAdPopup();

  // Trace page view in background
  try {
    var pSlug = csPageSlug();
    var pName = (pSlug === 'branch' ? 'Branch' : pSlug) + '.html'; // keep the names used in past analytics
    if (pSlug !== 'admin' && pSlug !== 'auth') {
      setTimeout(function () {
        if (typeof logUserPortalActivity === 'function') {
          logUserPortalActivity('page_view', pName);
        }
      }, 1000);
    }
  } catch (e) {
    console.error('Page view logging failed:', e);
  }

  return session || { guest: true };
}

function initTheme() { var t = localStorage.getItem(AUTH_CONFIG.THEME_KEY) || 'light'; document.documentElement.setAttribute('data-theme', t); }

/* ══════════════════════════════════════════
   NOTIFICATIONS BELL
   ══════════════════════════════════════════ */

var NOTIF_READ_KEY = 'cs_notif_read';
var NOTIF_DEL_KEY = 'cs_notif_deleted';
function getNotifRead() { try { return JSON.parse(localStorage.getItem(NOTIF_READ_KEY)) || []; } catch (e) { return []; } }
function getNotifDeleted() { try { return JSON.parse(localStorage.getItem(NOTIF_DEL_KEY)) || []; } catch (e) { return []; } }
function setNotifRead(arr) { localStorage.setItem(NOTIF_READ_KEY, JSON.stringify(arr)); }
function setNotifDeleted(arr) { localStorage.setItem(NOTIF_DEL_KEY, JSON.stringify(arr)); }

function markAllNotifRead() {
  var items = document.querySelectorAll('.notif-drop-item');
  var readArr = getNotifRead();
  items.forEach(function (el) { var id = el.getAttribute('data-id'); if (id && readArr.indexOf(id) < 0) readArr.push(id); });
  setNotifRead(readArr); renderNotifBell(); renderSidebarNotifs();
}

function deleteReadNotifs() {
  var readArr = getNotifRead(); var delArr = getNotifDeleted();
  readArr.forEach(function (id) { if (delArr.indexOf(id) < 0) delArr.push(id); });
  setNotifDeleted(delArr); renderNotifBell(); renderSidebarNotifs();
}

async function renderNotifBell() {
  var bellWrap = document.getElementById('notifBellWrap'); if (!bellWrap) return;
  if (!bellWrap.innerHTML) {
    bellWrap.innerHTML = `
      <div style="position:relative">
        <button onclick="toggleNotifDropdown()" style="position:relative;background:none;border:none;cursor:pointer;padding:8px;color:var(--ink)">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <span id="notifBadge"></span>
        </button>
        <div id="notifDropdown" class="notif-dropdown-ui">
          <div style="padding:16px;font-family:Lexend,sans-serif;font-weight:800;font-size:16px;border-bottom:1px solid var(--stroke);display:flex;justify-content:space-between;align-items:center">
            Notifications <span id="notifCountTag" style="font-size:10px;background:var(--brand-soft);color:var(--brand);padding:2px 8px;border-radius:100px">0 New</span>
          </div>
          <div id="notifList" style="min-height:100px"></div>
          <div id="notifActions"></div>
        </div>
      </div>`;
  }

  var user = getSession();
  var badge = document.getElementById('notifBadge');
  var list = document.getElementById('notifList');
  var actions = document.getElementById('notifActions');
  var countTag = document.getElementById('notifCountTag');
  if (!user) { list.innerHTML = '<div style="padding:32px;text-align:center;color:var(--muted);font-size:13px">Sign in to view notifications</div>'; return; }

  try {
    var res = await authApi('getNotifications', { email: user.email });
    var notifs = (res.ok ? res.data : []) || [];
    var deleted = getNotifDeleted(); notifs = notifs.filter(n => deleted.indexOf(n.id) < 0);
    var readArr = getNotifRead();
    var unread = notifs.filter(n => readArr.indexOf(n.id) < 0).length;

    if (badge) badge.innerHTML = unread > 0 ? `<span style="position:absolute;top:2px;right:2px;width:10px;height:10px;background:var(--brand);border:2px solid var(--white);border-radius:50%"></span>` : '';
    if (countTag) countTag.innerText = unread + ' New';

    if (!notifs.length) { list.innerHTML = '<div style="padding:40px 20px;text-align:center;color:var(--muted);font-size:13px">All caught up!</div>'; }
    else {
      list.innerHTML = notifs.map(n => {
        var isRead = readArr.indexOf(n.id) >= 0;
        return `<div class="notif-drop-item" data-id="${escAuth(n.id)}" style="padding:16px;border-bottom:1px solid var(--stroke);background:${isRead ? 'transparent' : 'var(--brand-soft)'}">
          <div style="font-weight:700;font-size:14px;display:flex;align-items:center;gap:8px;color:var(--ink)">
            ${isRead ? '' : '<span style="width:7px;height:7px;background:var(--brand);border-radius:50%"></span>'}${escAuth(n.title)}
          </div>
          <div style="font-size:13px;color:var(--muted);margin-top:4px;line-height:1.4">${escAuth(n.message)}</div>
          ${n.link ? `<a href="${escAuth(/^(https?:|\/|#|mailto:|tel:)/i.test(n.link) ? n.link : '/' + n.link)}" style="display:inline-block;margin-top:10px;font-size:12px;font-weight:800;color:var(--brand);text-decoration:none">Explore Now →</a>` : ''}
        </div>`;
      }).join('');
    }
    if (actions) {
      actions.innerHTML = notifs.length ? `<div style="display:flex;gap:12px;padding:16px"><button onclick="markAllNotifRead()" style="flex:1;padding:10px;border-radius:12px;font-size:12px;font-weight:700;border:1.5px solid var(--stroke);background:var(--card);cursor:pointer;font-family:inherit">Mark Read</button><button onclick="deleteReadNotifs()" style="flex:1;padding:10px;border-radius:12px;font-size:12px;font-weight:700;border:none;background:var(--brand-soft);color:var(--brand);cursor:pointer;font-family:inherit">Clear History</button></div>` : '';
    }
  } catch (e) { list.innerHTML = '<div style="padding:20px;text-align:center;color:var(--muted)">Failed to load.</div>'; }
}

function toggleNotifDropdown() { var dd = document.getElementById('notifDropdown'); if (dd) dd.classList.toggle('show'); }
document.addEventListener('click', function (e) {
  var dd = document.getElementById('notifDropdown'); var bell = document.getElementById('notifBellWrap');
  if (dd && bell && !bell.contains(e.target)) dd.classList.remove('show');
});

function renderAuthUI() {
  var user = getSession(); var authArea = document.getElementById('authArea'); if (!authArea) return;
  if (user) {
    var ini = (user.name || 'U').charAt(0).toUpperCase();
    authArea.innerHTML = `<div style="display:flex;align-items:center;gap:12px">
      <div style="width:36px;height:36px;border-radius:50%;background:var(--brand-soft);color:var(--brand);display:grid;place-items:center;font-weight:800;font-size:14px">${ini}</div>
      <button onclick="doLogout()" style="padding:8px 16px;border-radius:12px;font-size:13px;font-weight:700;color:var(--muted);background:none;border:1.5px solid var(--stroke);cursor:pointer;font-family:inherit">Logout</button>
    </div>`;
  } else {
    authArea.innerHTML = `<a href="${AUTH_CONFIG.AUTH_PAGE}" style="padding:10px 20px;border-radius:14px;font-size:14px;font-weight:800;color:#fff;background:var(--brand);text-decoration:none;box-shadow:0 4px 14px var(--brand-ring)">Login</a>`;
  }
}

/* ══════════════════════════════════════════
   ADMIN EXPORT UTILITIES (CSV & PDF)
   ══════════════════════════════════════════ */

function loadDynamicScript(src) {
  return new Promise(function (resolve, reject) {
    if (document.querySelector('script[src="' + src + '"]')) {
      resolve();
      return;
    }
    var s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

function cleanTableForExport(tableOrId) {
  var table = typeof tableOrId === 'string' ? document.getElementById(tableOrId) : tableOrId;
  if (!table) return null;

  var clone = table.cloneNode(true);
  var rows = clone.querySelectorAll("tr");
  for (var i = 0; i < rows.length; i++) {
    var cells = rows[i].querySelectorAll("td, th");
    for (var j = cells.length - 1; j >= 0; j--) {
      var cellText = cells[j].innerText.trim().toLowerCase();
      var isAction = cellText === 'action' || cellText.includes('visit portal');
      if (isAction) {
        cells[j].parentNode.removeChild(cells[j]);
      }
    }
  }
  return clone;
}

window.exportTableToCSV = function (tableOrId, filename) {
  var cleanedTable = cleanTableForExport(tableOrId);
  if (!cleanedTable) return;

  var csv = [];
  var rows = cleanedTable.querySelectorAll("tr");
  for (var i = 0; i < rows.length; i++) {
    var row = [], cols = rows[i].querySelectorAll("td, th");
    var hasContent = false;
    for (var j = 0; j < cols.length; j++) {
      var data = cols[j].innerText.replace(/(\r\n|\n|\r)/gm, " ").replace(/\s+/g, ' ').trim();
      if (data === '—' || data === '–' || data === '-') {
        data = '';
      }
      data = data.replace(/"/g, '""');
      row.push('"' + data + '"');
      hasContent = true;
    }
    if (hasContent) {
      csv.push(row.join(","));
    }
  }

  if (csv.length === 0) return;

  var csvString = "\uFEFF" + csv.join("\n");
  var blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  var link = document.createElement("a");
  if (link.download !== undefined) {
    var url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename || 'export.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

window.exportTableToPDF = async function (tableOrId, filename) {
  var cleanedTable = cleanTableForExport(tableOrId);
  if (!cleanedTable) return;

  try {
    if (!window.jspdf) {
      await loadDynamicScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    }
    if (!window.jspdf.plugin || !window.jspdf.plugin.autotable) {
      await loadDynamicScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
    }

    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF('l', 'pt', 'a4'); // Landscape A4 size in points

    // Add title
    var title = filename.replace(/\.[^/.]+$/, "").replace(/_/g, " ").toUpperCase();
    doc.setFontSize(14);
    doc.text(title, 40, 30);

    doc.autoTable({
      html: cleanedTable,
      startY: 45,
      styles: { fontSize: 8, cellPadding: 5 },
      headStyles: { fillColor: [220, 38, 38] }, // Brand primary red color
      margin: { top: 40, left: 40, right: 40, bottom: 40 }
    });

    doc.save(filename || 'export.pdf');
  } catch (err) {
    console.error("Failed to export PDF using jsPDF:", err);
    // Fallback: print the cleaned table in a simple print preview window
    var printWindow = window.open('', '', 'height=600,width=800');
    printWindow.document.write('<html><head><title>' + filename + '</title>');
    printWindow.document.write('<style>table { width: 100%; border-collapse: collapse; font-family: sans-serif; } th, td { border: 1px solid #ddd; padding: 10px; text-align: left; } th { background: #dc2626; color: #fff; }</style>');
    printWindow.document.write('</head><body>');
    printWindow.document.write('<h2 style="font-family:sans-serif;margin-bottom:20px;">' + filename.replace(/\.[^/.]+$/, "").replace(/_/g, " ").toUpperCase() + '</h2>');
    printWindow.document.write(cleanedTable.outerHTML);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.print();
  }
};

/* ══════════════════════════════════════════
   ADVERTISEMENT POPUP FOR TOOL PAGES
   ══════════════════════════════════════════ */

function initAdPopup() {
  // Direct counselling popup disabled for 2027
  return;
}

/* ══════════════════════════════════════════
   CLAIM PREMIUM / LINK PURCHASE LOGIC
   ══════════════════════════════════════════ */

function injectClaimPremiumButton() {
  var upgradeLinks = Array.from(document.querySelectorAll('a')).filter(function (a) {
    var href = a.getAttribute('href') || '';
    var text = a.innerText || '';

    // Exclude banners and ads
    if (a.classList.contains('premium-banner-card') ||
      a.closest('.banners-grid') ||
      a.closest('.premium-banners-section') ||
      a.closest('.cs-ad-card') ||
      a.closest('.cs-ad-modal-content') ||
      a.closest('.csai-root') ||
      a.closest('[data-no-claim]')) { // e.g. course links on the entrance exam pages
      return false;
    }

    return href.includes('conceptsimplified.in/courses') || text.includes('Upgrade to Premium');
  });

  upgradeLinks.forEach(function (link) {
    // Check if we already wrapped this link in lock-btn-group
    if (link.parentNode && link.parentNode.classList.contains('lock-btn-group')) {
      return;
    }
    // Check if we already injected a claim button next to this link
    if (link.nextElementSibling && link.nextElementSibling.classList.contains('claim-premium-btn')) {
      return;
    }

    var claimBtn = document.createElement('button');
    claimBtn.className = 'claim-premium-btn';
    claimBtn.type = 'button';
    claimBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        <path d="M9 11l2 2 4-4"/>
      </svg>
      Link Purchase / Grant Access
    `;
    claimBtn.onclick = function () {
      window.openClaimPremiumModal();
    };

    // Create wrapper div
    var wrapper = document.createElement('div');
    wrapper.className = 'lock-btn-group';

    // Insert wrapper in the DOM right before the link
    link.parentNode.insertBefore(wrapper, link);

    // Move the link and newly created button inside the wrapper
    wrapper.appendChild(link);
    wrapper.appendChild(claimBtn);
  });
}

function startUpgradeButtonObserver() {
  // Run once immediately
  injectClaimPremiumButton();

  // Watch for dynamic DOM updates (since calculators swap page views dynamically)
  var observer = new MutationObserver(function () {
    injectClaimPremiumButton();
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

window.openClaimPremiumModal = function () {
  var modal = document.getElementById('cs-claim-premium-modal');
  if (modal) {
    modal.style.display = 'flex';
    modal.offsetHeight; // force reflow
    modal.classList.add('show');
    document.getElementById('cs-claim-email').value = '';
    document.getElementById('cs-claim-phone').value = '';
    document.getElementById('cs-claim-error-msg').style.display = 'none';
    document.getElementById('cs-claim-success-msg').style.display = 'none';
  }
};

window.closeClaimPremiumModal = function () {
  var modal = document.getElementById('cs-claim-premium-modal');
  if (modal) {
    modal.classList.remove('show');
    setTimeout(function () {
      modal.style.display = 'none';
    }, 300);
  }
};

// Add listener to close when clicking outside the modal content wrapper
document.addEventListener('DOMContentLoaded', function () {
  var modal = document.getElementById('cs-claim-premium-modal');
  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === this) {
        window.closeClaimPremiumModal();
      }
    });
  }
});

window.submitClaimPremium = async function (event) {
  event.preventDefault();

  var emailInput = document.getElementById('cs-claim-email');
  var phoneInput = document.getElementById('cs-claim-phone');
  var errorDiv = document.getElementById('cs-claim-error-msg');
  var successDiv = document.getElementById('cs-claim-success-msg');
  var submitBtn = document.getElementById('cs-claim-submit-btn');

  errorDiv.style.display = 'none';
  successDiv.style.display = 'none';

  var email = emailInput.value.trim().toLowerCase();
  var rawPhone = phoneInput.value.trim();

  // Normalize phone number (digits only, last 10 digits)
  var numericPhone = rawPhone.replace(/\D/g, '');
  var normalizedPhone = numericPhone.slice(-10);

  if (normalizedPhone.length < 10) {
    errorDiv.innerText = 'Please enter a valid 10-digit phone number.';
    errorDiv.style.display = 'block';
    return;
  }

  // Disable button and show spinner
  submitBtn.disabled = true;
  submitBtn.querySelector('.btn-text').innerText = 'Validating Purchase...';
  submitBtn.querySelector('.cs-btn-spinner').style.display = 'inline-block';

  try {
    // 1. Fetch current session
    var currentUser = getSession();
    if (!currentUser || !currentUser.id) {
      throw new Error('You must be logged in to claim premium access.');
    }

    if (currentUser.email.toLowerCase() === email) {
      throw new Error('This account already matches the purchase email. It should already have access or will migrate automatically.');
    }

    // 2. Query Firestore for purchase account
    if (typeof db === 'undefined') {
      throw new Error('Database connection is not initialized yet. Please refresh.');
    }

    var snap = await db.collection('users').where('email', '==', email).limit(1).get();
    if (snap.empty) {
      throw new Error('No purchase record found for this email address. Please make sure the email matches your payment receipt.');
    }

    var purchaseUser = snap.docs[0].data();

    // 3. Verify phone number / password hash
    var enteredHashed = await hashPassword(normalizedPhone);
    var matchesPassword = purchaseUser.password === enteredHashed;

    var purchasePhoneDigits = String(purchaseUser.phone || '').replace(/\D/g, '').slice(-10);
    var matchesPhone = purchasePhoneDigits && purchasePhoneDigits === normalizedPhone;

    if (!matchesPassword && !matchesPhone) {
      throw new Error('Incorrect phone number for this purchase account. Please enter the phone number you registered during payment.');
    }

    // 4. Verify account premium status
    if (purchaseUser.role !== 'premium' && purchaseUser.premium !== true) {
      throw new Error('This purchase account does not have Premium status. Please check your payment status.');
    }

    // 5. Grant premium status to the current user's document
    await db.collection('users').doc(currentUser.id).update({
      role: 'premium',
      premium: true,
      claimedFromEmail: email,
      claimedAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    // 6. Update local session state
    currentUser.role = 'premium';
    currentUser.premium = true;
    setSession(currentUser);

    // 7. Show success feedback and reload the page
    successDiv.innerText = 'Premium benefits linked successfully! Reloading page to activate...';
    successDiv.style.display = 'block';

    setTimeout(function () {
      window.location.reload();
    }, 2000);

  } catch (err) {
    console.error('Claim premium error:', err);
    errorDiv.innerText = err.message || 'An error occurred during verification. Please try again.';
    errorDiv.style.display = 'block';

    // Reset button state
    submitBtn.disabled = false;
    submitBtn.querySelector('.btn-text').innerText = 'Validate & Activate Premium';
    submitBtn.querySelector('.cs-btn-spinner').style.display = 'none';
  }
};

window.getOrCreateSessionId = function (session) {
  if (session && session.id) return session.id;
  var gId = sessionStorage.getItem('cs_guest_session_id');
  if (!gId) {
    gId = 'guest_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    sessionStorage.setItem('cs_guest_session_id', gId);
  }
  return gId;
};

window.logUserPortalActivity = async function (action, details) {
  var session = getSession();
  var sessId = getOrCreateSessionId(session);
  var uId = session ? session.id : 'guest';
  var email = session ? session.email : 'guest';
  var name = session ? session.name : 'Guest';
  var role = session ? (session.role || 'user') : 'guest';
  var device = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop';

  authApi('logUserActivity', {
    userId: uId,
    email: email,
    name: name,
    role: role,
    device: device,
    sessionId: sessId,
    action: action,
    details: details
  }).catch(function (err) {
    console.error('Activity logging API failed:', err);
  });
};

/* ══════════════════════════════════════════
   AI COUNSELLOR WIDGET (lazy)
   Injected after the page has fully loaded and the browser is idle, so it
   never touches the HTML, metadata, critical rendering path or layout (SEO-safe).
   ══════════════════════════════════════════ */
(function loadCsAssistantWidget() {
  if (window.__csAssistantLoader) return;
  window.__csAssistantLoader = true;
  function inject() {
    if (document.getElementById('cs-assistant-widget')) return;
    if (csStream() === 'commerce') return; // it only answers from engineering data
    var s = document.createElement('script');
    s.id = 'cs-assistant-widget';
    s.src = '/cs-assistant-widget.js?v=6';
    s.async = true;
    document.body.appendChild(s);
  }
  function whenIdle() {
    if ('requestIdleCallback' in window) window.requestIdleCallback(inject, { timeout: 3000 });
    else setTimeout(inject, 1200);
  }
  if (document.readyState === 'complete') whenIdle();
  else window.addEventListener('load', whenIdle);
})();
