/* ============================================================
   OpenDIY — Independent account system (Supabase Auth + DB)
   ------------------------------------------------------------
   Replaces the old ChatGPT-tied sign-in (/signin-with-chatgpt,
   /api/*) which cannot work on GitHub Pages. This module is
   self-contained: it intercepts the existing header account
   buttons in the capture phase and never edits workshop.js.

   Features:
     - Continue with Google (OAuth)
     - Sign up / sign in with email + password
     - Forgot password + password-recovery landing
     - Profile (display name, avatar, sign out)
     - Cloud sync of saved projects, favorites/wishlist, cart
       and DIY progress (user_state JSON + normalized tables)

   Configuration lives in supabase-config.js (public anon /
   publishable key only — never the service_role key).
   ============================================================ */
(function () {
  "use strict";

  /* ---------- constants ---------- */

  var PROJECT_SLUGS = [
    "rc-buggy", "robot-arm", "kinetic-sand-table", "desktop-cnc",
    "gear-clock", "folding-light", "slingshot-r3", "fpv-drone",
    "cinema-projector", "vinyl-turntable"
  ];

  // Existing localStorage keys used by workshop.js
  var KEYS = {
    saved: "openDIYKinetic",        // [projectIndex, ...]
    favorites: "openDIYWishlist",   // [projectIndex, ...]
    progress: "diyProgressKinetic", // { ... }
    guides: "opendiy-guides6",      // { ... }
    cart: "opendiy-cart6"           // { "index-variant": qty } variant 1=kit 2=ready-made
  };
  var ALL_KEYS = [KEYS.saved, KEYS.favorites, KEYS.progress, KEYS.guides, KEYS.cart];

  /* ---------- i18n ---------- */

  var STR = {
    ar: {
      signinTitle: "تسجيل الدخول",
      signinSub: "سجّل دخولك عشان مشاريعك المحفوظة والمفضلة والسلة يفضلوا معاك على أي جهاز.",
      signupTitle: "إنشاء حساب",
      signupSub: "احفظ مشاريعك وتابع صنّاع المجتمع.",
      forgotTitle: "نسيت كلمة المرور؟",
      forgotSub: "اكتب إيميلك وهنبعتلك رابط تعيين كلمة مرور جديدة.",
      recoveryTitle: "تعيين كلمة مرور جديدة",
      recoverySub: "اكتب كلمة المرور الجديدة لحسابك.",
      profileTitle: "الملف الشخصي",
      google: "المتابعة بحساب Google",
      or: "أو",
      name: "الاسم",
      namePh: "اسمك",
      email: "البريد الإلكتروني",
      emailPh: "you@example.com",
      password: "كلمة المرور",
      passwordPh: "••••••••",
      newPassword: "كلمة المرور الجديدة",
      signin: "تسجيل الدخول",
      signup: "إنشاء الحساب",
      sendReset: "إرسال رابط الاستعادة",
      savePassword: "حفظ كلمة المرور",
      saveName: "حفظ الاسم",
      signout: "تسجيل الخروج",
      noAccount: "معندكش حساب؟ أنشئ حساب",
      haveAccount: "عندك حساب بالفعل؟ سجّل دخولك",
      forgot: "نسيت كلمة المرور؟",
      backSignin: "رجوع لتسجيل الدخول",
      myAccount: "حسابي",
      setupTitle: "الحسابات لسه بتتجهز",
      setupBody: "نظام حسابات OpenDIY لسه ما اكتملش إعداده على Supabase، فتسجيل الدخول مش متاح دلوقتي. جرّب تاني قريبًا — مشاريعك المحفوظة على جهازك زي ما هي.",
      checkEmail: "تم إنشاء الحساب. افتح إيميلك واضغط رابط التأكيد عشان تفعّل الحساب، وبعدين سجّل دخولك.",
      resetSent: "لو الإيميل ده مسجل عندنا، هيوصلك رابط تعيين كلمة مرور جديدة. بص على الـInbox والـSpam.",
      passwordUpdated: "تم تحديث كلمة المرور بنجاح.",
      nameSaved: "تم حفظ الاسم.",
      welcome: "أهلًا بيك في OpenDIY!",
      syncOn: "المزامنة مفعّلة: مشاريعك المحفوظة والمفضلة والسلة بيتحفظوا في حسابك.",
      syncError: "حصلت مشكلة في مزامنة بياناتك. بياناتك على الجهاز محفوظة، وهنحاول تاني تلقائيًا.",
      genericError: "حصل خطأ. جرّب تاني.",
      invalidLogin: "الإيميل أو كلمة المرور غير صحيحة.",
      emailTaken: "الإيميل ده مسجل بالفعل. سجّل دخولك أو استعيد كلمة المرور.",
      weakPassword: "كلمة المرور قصيرة. اختار 6 حروف على الأقل.",
      confirmFirst: "لسه ما أكدتش إيميلك. افتح رابط التأكيد اللي وصلّك وبعدين سجّل دخولك.",
      close: "إغلاق"
    },
    en: {
      signinTitle: "Sign in",
      signinSub: "Sign in so your saved projects, favorites and cart follow you on any device.",
      signupTitle: "Create account",
      signupSub: "Save projects and follow other makers.",
      forgotTitle: "Forgot your password?",
      forgotSub: "Enter your email and we'll send you a link to set a new password.",
      recoveryTitle: "Set a new password",
      recoverySub: "Enter a new password for your account.",
      profileTitle: "My profile",
      google: "Continue with Google",
      or: "or",
      name: "Display name",
      namePh: "Your name",
      email: "Email",
      emailPh: "you@example.com",
      password: "Password",
      passwordPh: "••••••••",
      newPassword: "New password",
      signin: "Sign in",
      signup: "Create account",
      sendReset: "Send reset link",
      savePassword: "Save password",
      saveName: "Save name",
      signout: "Sign out",
      noAccount: "No account yet? Create one",
      haveAccount: "Already have an account? Sign in",
      forgot: "Forgot password?",
      backSignin: "Back to sign in",
      myAccount: "My account",
      setupTitle: "Accounts are being set up",
      setupBody: "The OpenDIY account system is not finished being configured on Supabase yet, so sign-in is unavailable right now. Please check back soon — your saved projects on this device are untouched.",
      checkEmail: "Account created. Open your email and click the confirmation link to activate it, then sign in.",
      resetSent: "If that email is registered, a password-reset link is on its way. Check your inbox and spam folder.",
      passwordUpdated: "Your password has been updated.",
      nameSaved: "Name saved.",
      welcome: "Welcome to OpenDIY!",
      syncOn: "Sync is on: your saved projects, favorites and cart are stored in your account.",
      syncError: "Something went wrong syncing your data. Your on-device data is safe and we'll retry automatically.",
      genericError: "Something went wrong. Please try again.",
      invalidLogin: "Incorrect email or password.",
      emailTaken: "That email is already registered. Sign in or reset your password.",
      weakPassword: "Password is too short. Use at least 6 characters.",
      confirmFirst: "Your email isn't confirmed yet. Open the confirmation link we sent, then sign in.",
      close: "Close"
    }
  };

  function lang() {
    return (document.documentElement.lang || "ar").toLowerCase().indexOf("ar") === 0 ? "ar" : "en";
  }
  function t(key) { return STR[lang()][key] || STR.en[key] || key; }

  /* ---------- Supabase client ---------- */

  var cfg = window.OPENDIY_SUPABASE || {};
  var configured = Boolean(cfg.url && cfg.anonKey);
  var sb = null;
  if (configured && window.supabase && window.supabase.createClient) {
    sb = window.OpenDIYClient;
  }

  var currentUser = null;
  var currentProfile = null;
  var recoveryMode = /type=recovery/.test(window.location.hash) ||
    /[?&]auth=recovery/.test(window.location.search);

  function redirectUrl() {
    return window.location.origin + window.location.pathname;
  }

  /* ---------- local state read / write / merge ---------- */

  function readJSON(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw === null || raw === undefined) return fallback;
      var parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }

  function cleanIndexArray(value) {
    if (!Array.isArray(value)) return [];
    var seen = {}, out = [];
    value.forEach(function (v) {
      var n = Number(v);
      if (Number.isInteger(n) && n >= 0 && n < PROJECT_SLUGS.length && !seen[n]) {
        seen[n] = true;
        out.push(n);
      }
    });
    return out.sort(function (a, b) { return a - b; });
  }

  function cleanCart(value) {
    var out = {};
    if (!value || typeof value !== "object" || Array.isArray(value)) return out;
    Object.keys(value).forEach(function (k) {
      var m = /^(\d+)-([12])$/.exec(k);
      var qty = Number(value[k]);
      if (m && Number(m[1]) < PROJECT_SLUGS.length && qty > 0) {
        out[k] = Math.floor(qty);
      }
    });
    return out;
  }

  function asObject(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }

  function readLocalState() {
    return {
      saved: cleanIndexArray(readJSON(KEYS.saved, [])),
      favorites: cleanIndexArray(readJSON(KEYS.favorites, [])),
      progress: asObject(readJSON(KEYS.progress, {})),
      guides: asObject(readJSON(KEYS.guides, {})),
      cart: cleanCart(readJSON(KEYS.cart, {}))
    };
  }

  function snapshotLocal() {
    return ALL_KEYS.map(function (k) {
      try { return window.localStorage.getItem(k) || ""; } catch (e) { return ""; }
    }).join("\u0001");
  }

  var lastSnapshot = snapshotLocal();

  function writeLocalState(state) {
    try {
      window.localStorage.setItem(KEYS.saved, JSON.stringify(state.saved));
      window.localStorage.setItem(KEYS.favorites, JSON.stringify(state.favorites));
      window.localStorage.setItem(KEYS.progress, JSON.stringify(state.progress));
      window.localStorage.setItem(KEYS.guides, JSON.stringify(state.guides));
      window.localStorage.setItem(KEYS.cart, JSON.stringify(state.cart));
    } catch (e) { /* storage full / private mode — cloud copy still saved */ }
    lastSnapshot = snapshotLocal();
  }

  // Deep-merge two progress/guide objects: numbers keep the max,
  // booleans OR together, arrays union, objects merge recursively.
  function deepMerge(a, b) {
    if (a === undefined) return b;
    if (b === undefined) return a;
    if (typeof a === "number" && typeof b === "number") return Math.max(a, b);
    if (typeof a === "boolean" && typeof b === "boolean") return a || b;
    if (Array.isArray(a) && Array.isArray(b)) {
      var seen = {}, out = [];
      a.concat(b).forEach(function (v) {
        var k = JSON.stringify(v);
        if (!seen[k]) { seen[k] = true; out.push(v); }
      });
      return out;
    }
    if (a && b && typeof a === "object" && typeof b === "object") {
      var merged = {};
      Object.keys(a).forEach(function (k) { merged[k] = a[k]; });
      Object.keys(b).forEach(function (k) {
        merged[k] = Object.prototype.hasOwnProperty.call(merged, k)
          ? deepMerge(merged[k], b[k])
          : b[k];
      });
      return merged;
    }
    return b;
  }

  // Merge cloud + local so nothing is lost on first sign-in.
  function mergeStates(local, cloud) {
    cloud = cloud || {};
    var cart = {};
    [cleanCart(local.cart), cleanCart(cloud.cart)].forEach(function (c) {
      Object.keys(c).forEach(function (k) {
        cart[k] = Math.max(cart[k] || 0, c[k]);
      });
    });
    return {
      saved: cleanIndexArray([].concat(local.saved || [], cloud.saved || [])),
      favorites: cleanIndexArray([].concat(local.favorites || [], cloud.favorites || [])),
      progress: deepMerge(asObject(local.progress), asObject(cloud.progress)),
      guides: deepMerge(asObject(local.guides), asObject(cloud.guides)),
      cart: cart
    };
  }

  /* ---------- cloud sync ---------- */

  var syncTimer = null;
  var syncing = false;
  var activePush = Promise.resolve();

  function scheduleSync() {
    if (!sb || !currentUser) return;
    window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(pushState, 1200);
  }

  function flushPending() {
    if (syncTimer || lastSnapshot !== snapshotLocal()) return pushState();
    return activePush;
  }

  function pushState() {
    if (!sb || !currentUser) return Promise.resolve();
    if (syncing) return activePush.then(pushState);
    clearTimeout(syncTimer);
    syncTimer = null;
    syncing = true;
    var uid = currentUser.id;
    var state = readLocalState();

    var jobs = [
      sb.from("user_state").upsert(
        { user_id: uid, state: state, updated_at: new Date().toISOString() },
        { onConflict: "user_id" }
      )
    ];

    // Normalized, queryable rows: replace this user's rows wholesale.
    function replaceRows(table, rows) {
      return sb.from(table).delete().eq("user_id", uid).then(function (res) {
        if (res.error) throw res.error;
        if (!rows.length) return null;
        return sb.from(table).insert(rows).then(function (r2) {
          if (r2.error) throw r2.error;
          return null;
        });
      });
    }

    jobs.push(replaceRows("saved_projects", state.saved.map(function (i) {
      return { user_id: uid, project_slug: PROJECT_SLUGS[i] };
    })));
    jobs.push(replaceRows("favorites", state.favorites.map(function (i) {
      return { user_id: uid, project_slug: PROJECT_SLUGS[i] };
    })));
    jobs.push(replaceRows("cart_items", Object.keys(state.cart).map(function (k) {
      var parts = k.split("-");
      return {
        user_id: uid,
        project_slug: PROJECT_SLUGS[Number(parts[0])],
        variant: Number(parts[1]),
        quantity: state.cart[k]
      };
    })));

    return activePush = Promise.all(jobs).then(function (results) {
      var failed = results.some(function (r) { return r && r.error; });
      if (failed) throw new Error("sync failed");
      setSyncStatus(t("syncOn"));
    }).catch(function (err) {
      if (window.console) console.warn("[OpenDIY auth] sync error", err);
      setSyncStatus(t("syncError"));
    }).then(function () {
      syncing = false;
      
    });
  }

  function loadCloudAndMerge() {
    if (!sb || !currentUser) return Promise.resolve();
    var before = readLocalState();
    return sb.from("user_state")
      .select("state")
      .eq("user_id", currentUser.id)
      .maybeSingle()
      .then(function (res) {
        if (res.error) throw res.error;
        var cloud = res.data ? res.data.state : null;
        var merged = mergeStates(before, cloud);
        var changed = JSON.stringify(merged) !== JSON.stringify(before);
        writeLocalState(merged);
        return pushState().then(function () { return changed; });
      })
      .catch(function (err) {
        if (window.console) console.warn("[OpenDIY auth] load error", err);
        setSyncStatus(t("syncError"));
        return false;
      });
  }

  // Watch for changes made by workshop.js (same tab: poll; other tabs: storage event)
  window.setInterval(function () {
    var snap = snapshotLocal();
    if (snap !== lastSnapshot) {
      lastSnapshot = snap;
      scheduleSync();
    }
  }, 2000);
  window.addEventListener("storage", function (e) {
    if (ALL_KEYS.indexOf(e.key) !== -1) {
      lastSnapshot = snapshotLocal();
      scheduleSync();
    }
  });

  /* ---------- profile ---------- */

  function displayName() {
    if (currentProfile && currentProfile.display_name) return currentProfile.display_name;
    if (currentUser) {
      var meta = currentUser.user_metadata || {};
      return meta.full_name || meta.name || meta.display_name ||
        (currentUser.email ? currentUser.email.split("@")[0] : "");
    }
    return "";
  }

  function avatarUrl() {
    if (currentProfile && currentProfile.avatar_url) return currentProfile.avatar_url;
    if (currentUser) {
      var meta = currentUser.user_metadata || {};
      return meta.avatar_url || meta.picture || "";
    }
    return "";
  }

  function loadProfile() {
    if (!sb || !currentUser) return Promise.resolve();
    return sb.from("profiles")
      .select("display_name, avatar_url")
      .eq("id", currentUser.id)
      .maybeSingle()
      .then(function (res) {
        if (!res.error && res.data) currentProfile = res.data;
        updateHeader();
      })
      .catch(function () { /* profile is best-effort */ });
  }

  /* ---------- header ---------- */

  function updateHeader() {
    document.documentElement.classList.toggle('od-member',!!currentUser);
    var label = document.getElementById("acctName65");
    if (!label) return;
    if (currentUser) {
      var name = displayName();
      var wanted = name || t("myAccount");
      if (label.textContent !== wanted) label.textContent = wanted;
    }
    // When signed out, workshop.js owns the label ("Sign in" / "تسجيل الدخول").
  }

  // workshop.js rewrites the header label on language switch; re-apply ours.
  function watchHeader() {
    var label = document.getElementById("acctName65");
    if (!label || !window.MutationObserver) return;
    new MutationObserver(function () {
      if (currentUser) updateHeader();
    }).observe(label, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- modal UI ---------- */

  var overlay = null;
  var card = null;
  var currentView = "signin";

  var GOOGLE_SVG =
    '<svg viewBox="0 0 48 48" aria-hidden="true">' +
    '<path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>' +
    '<path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>' +
    '<path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16 44 24 44z"/>' +
    '<path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>' +
    "</svg>";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function ensureModal() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.className = "od-auth-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    card = document.createElement("div");
    card.className = "od-auth-card";
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    overlay.addEventListener("mousedown", function (e) {
      if (e.target === overlay) closeModal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && overlay.classList.contains("open")) closeModal();
    });
  }

  function setSyncStatus(text) {
    if (!card) return;
    var el = card.querySelector(".od-auth-sync");
    if (el) el.textContent = text;
  }

  function showMsg(kind, text) {
    var el = card.querySelector(".od-auth-msg");
    if (!el) return;
    el.className = "od-auth-msg show " + kind;
    el.textContent = text;
  }

  function friendlyError(err) {
    var msg = (err && err.message) || "";
    if (/invalid login credentials/i.test(msg)) return t("invalidLogin");
    if (/already registered|already exists/i.test(msg)) return t("emailTaken");
    if (/password.*(short|at least|weak)/i.test(msg)) return t("weakPassword");
    if (/email not confirmed/i.test(msg)) return t("confirmFirst");
    return msg || t("genericError");
  }

function cutoff(now = new Date()) {
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo'}).format(now);
  const year = Number(today.slice(0,4)) - 13;
  const day = today.slice(5);
  return year + '-' + (day==='02-29' ? '02-28' : day);
}
function yearsAtEntry(value,now=new Date()){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'1900-01-01'||value>cutoff(now)) return null;
  const date=new Date(value+'T00:00:00Z');
  if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)return null;
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo'}).format(now);
  return Number(today.slice(0,4))-Number(value.slice(0,4))-Number(today.slice(5)<value.slice(5));
}

  function birthday(isAr) {
    return '<div class="od-auth-field"><label for="od-dob">'+(isAr?'تاريخ الميلاد · ١٣ سنة فأكثر':'Date of birth · 13+')+'</label>'+
    '<input id="od-dob" dir="ltr" type="date" autocomplete="bday" min="1900-01-01" max="'+cutoff()+'" required>'+
    '<small>'+(isAr?'بنحفظ عمرك وقت التسجيل بس، ومش بيظهر للأعضاء.':'We save only your age at registration. Other members can’t see it.')+'</small></div>';
  }
  function field(id, label, type, placeholder, autocomplete, value) {
    return '<div class="od-auth-field"><label for="' + id + '">' + esc(label) + "</label>" +
      '<input id="' + id + '" type="' + type + '" placeholder="' + esc(placeholder) + '"' +
      (autocomplete ? ' autocomplete="' + autocomplete + '"' : "") +
      (value ? ' value="' + esc(value) + '"' : "") + " required>" + (type==="password"?'<button type="button" data-od="eye" aria-pressed="false" aria-label="'+(lang()==='ar'?'إظهار كلمة السر':'Show password')+'"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="eyeOff" d="M3 3L21 21"/></svg></button>':'')+"</div>";
  }

  function render(view) {
    ensureModal();
    currentView = view;
    var isAr = lang() === "ar";
    card.setAttribute("dir", isAr ? "rtl" : "ltr");
    card.setAttribute("lang", isAr ? "ar" : "en");

    var head =
      '<button type="button" class="od-auth-close" data-od="close" aria-label="' + esc(t("close")) + '">×</button>' +
      '<div class="od-auth-logo" dir="ltr">Open<b>DIY</b></div>' +
      '<div class="od-auth-msg" role="alert"></div>';

    var html = head;
    if (view === "signin") {
      html += '<div style="margin-bottom:14px"><span style="display:flex;align-items:center;gap:7px;width:fit-content;max-width:100%;border:1px solid #ef43535c;border-radius:24px;background:#ef435314;color:inherit;padding:5px 11px;font:600 13px/1.5 system-ui"><span aria-hidden="true" style="background:#ee3346;width:7px;height:7px;border-radius:50%"></span>' +
        (isAr ? "تسجيل دخول تجريبي · قبل الإطلاق" : "Beta login · Pre-launch") + '</span></div>';
    }

    if (!sb) {
      html += '<div class="od-auth-title">' + esc(t("setupTitle")) + "</div>" +
        '<p class="od-auth-sub">' + esc(t("setupBody")) + "</p>";
    } else if (view === "profile" && currentUser) {
      var name = displayName();
      var avatar = avatarUrl();
      html += '<div class="od-auth-title">' + esc(t("profileTitle")) + "</div>" +
        '<div class="od-auth-profile-head">' +
        (avatar
          ? '<img class="od-auth-avatar" src="' + esc(avatar) + '" alt="">'
          : '<div class="od-auth-avatar-fallback">' + esc((name || "?").charAt(0).toUpperCase()) + "</div>") +
        '<div><div class="od-auth-profile-name">' + esc(name) + "</div>" +
        '<div class="od-auth-profile-email">' + esc(currentUser.email || "") + "</div></div></div>" +
        '<form data-od-form="profile">' +
        field("od-name", t("name"), "text", t("namePh"), "name", name) +
        '<button type="submit" class="od-auth-primary">' + esc(t("saveName")) + "</button></form>" +
        '<button type="button" class="od-auth-ghost" data-od="signout">' + esc(t("signout")) + "</button>" +
        '<div class="od-auth-sync">' + esc(t("syncOn")) + "</div>";
    } else if (view === "recovery") {
      html += '<div class="od-auth-title">' + esc(t("recoveryTitle")) + "</div>" +
        '<p class="od-auth-sub">' + esc(t("recoverySub")) + "</p>" +
        '<form data-od-form="recovery">' +
        field("od-password", t("newPassword"), "password", t("passwordPh"), "new-password") +
        '<button type="submit" class="od-auth-primary">' + esc(t("savePassword")) + "</button></form>";
    } else if (view === "forgot") {
      html += '<div class="od-auth-title">' + esc(t("forgotTitle")) + "</div>" +
        '<p class="od-auth-sub">' + esc(t("forgotSub")) + "</p>" +
        '<form data-od-form="forgot">' +
        field("od-email", t("email"), "email", t("emailPh"), "email") +
        '<button type="submit" class="od-auth-primary">' + esc(t("sendReset")) + "</button></form>" +
        '<div class="od-auth-links"><button type="button" data-od="goto-signin">' +
        esc(t("backSignin")) + "</button></div>";
    } else if (view === "age" && currentUser) {
      html+='<div class="od-auth-title">'+(isAr?'كمّل بيانات حسابك':'Complete your account')+'</div><form data-od-form="age">'+birthday(isAr)+'<button class="od-auth-primary" type="submit">'+(isAr?'حفظ':'Save')+'</button></form>';
    } else if (view === "signup") {
      html += '<div class="od-auth-title">' + esc(t("signupTitle")) + "</div>" +
        '<p class="od-auth-sub">' + esc(t("signupSub")) + "</p>" +
        '<button type="button" class="od-auth-google" data-od="google">' + GOOGLE_SVG +
        "<span>" + esc(t("google")) + "</span></button>" +
        '<div class="od-auth-or">' + esc(t("or")) + "</div>" +
        '<form data-od-form="signup">' +
        field("od-name", t("name"), "text", t("namePh"), "name") +
        field("od-email", t("email"), "email", t("emailPh"), "email") +
        field("od-password", t("password"), "password", t("passwordPh"), "new-password") +
        birthday(isAr) +
        '<button type="submit" class="od-auth-primary">' + esc(t("signup")) + "</button></form>" +
        '<div class="od-auth-links"><button type="button" data-od="goto-signin">' +
        esc(t("haveAccount")) + "</button></div>";
    } else {
      html += '<div class="od-auth-title">' + esc(t("signinTitle")) + "</div>" +
        '<p class="od-auth-sub">' + esc(t("signinSub")) + "</p>" +
        '<button type="button" class="od-auth-google" data-od="google">' + GOOGLE_SVG +
        "<span>" + esc(t("google")) + "</span></button>" +
        '<div class="od-auth-or">' + esc(t("or")) + "</div>" +
        '<form data-od-form="signin">' +
        field("od-email", t("email"), "email", t("emailPh"), "email") +
        field("od-password", t("password"), "password", t("passwordPh"), "current-password") +
        '<button type="submit" class="od-auth-primary">' + esc(t("signin")) + "</button></form>" +
        '<div class="od-auth-links">' +
        '<button type="button" data-od="goto-forgot">' + esc(t("forgot")) + "</button>" +
        '<button type="button" data-od="goto-signup">' + esc(t("noAccount")) + "</button></div>";
    }

    card.innerHTML = html;
    if (sb && (view==='signin'||view==='signup')){
      var form=card.querySelector('form'), google=card.querySelector('.od-auth-google'), divider=card.querySelector('.od-auth-or');
      var notice=document.createElement('p');notice.className='od-directory-note';
      notice.textContent=isAr?'في الحسابات الجديدة، أعضاء OpenDIY يقدروا يبحثوا باسمك واسم المستخدم.':'On new accounts, signed-in OpenDIY members can find you by name and username.';
      if(view==='signup')form.querySelector('button[type=submit]').before(notice);
      form.after(divider,google);
      if(view==='signin'){
        form.querySelector('button[type=submit]').before(card.querySelector('[data-od=goto-forgot]'));
        google.before(notice);
      }
    }
    card.scrollTop=0;
    bindCard();
    var first = card.querySelector("input");
    if (first) first.focus();
  }

  function openModal(view) {
    if(currentUser && (!view || view === "profile")) {
      flushPending().then(function(){ location.assign("profile.html?lang="+lang()); });
      return;
    }
    ensureModal();
    render(view || (currentUser ? "profile" : "signin"));
    overlay.classList.add("open");
  }

  function closeModal() {
    if (overlay) overlay.classList.remove("open");
  }

  function setBusy(busy) {
    if (!card) return;
    card.querySelectorAll("button").forEach(function (b) { b.disabled = busy; });
  }

  function bindCard() {
    card.querySelectorAll("[data-od]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var action = btn.getAttribute("data-od");
        if (action === "eye") {
          var pass=card.querySelector('#od-password');
          pass.type=pass.type==="password"?"text":"password";
          btn.setAttribute("aria-pressed",String(pass.type==="text"));
        } else if (action === "close") closeModal();
        else if (action === "goto-signin") render("signin");
        else if (action === "goto-signup") render("signup");
        else if (action === "goto-forgot") render("forgot");
        else if (action === "google") signInWithGoogle();
        else if (action === "signout") signOut();
      });
    });
    card.querySelectorAll("[data-od-form]").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var kind = form.getAttribute("data-od-form");
        var val = function (id) {
          var el = form.querySelector("#" + id);
          return el ? el.value.trim() : "";
        };
        if (kind === "signin") signIn(val("od-email"), val("od-password"));
        else if(kind==="signup"||kind==="age"){
          var date=val("od-dob"),years=yearsAtEntry(date);
          if(years===null)return showMsg("error",lang()==="ar"?"راجع تاريخ الميلاد. الحد الأدنى ١٣ سنة.":"Check your birth date. Minimum age is 13.");
          if(kind==="signup"){
            if(!val("od-name"))return form.querySelector('#od-name').focus();
            signUp(val("od-name"),val("od-email"),val("od-password"),years);
          }else{
            setBusy(true);
            sb.rpc("record_member_age",{birthdate:date}).then(function(r){if(r.error)throw r.error;closeModal();card.innerHTML=""}).catch(function(){showMsg("error",lang()==="ar"?"تعذر الحفظ، حاول مرة تانية.":"Could not save. Try again.")}).finally(function(){setBusy(false)});
          }
        }
        else if (kind === "forgot") forgotPassword(val("od-email"));
        else if (kind === "recovery") updatePassword(val("od-password"));
        else if (kind === "profile") saveName(val("od-name"));
      });
    });
  }

  /* ---------- auth actions ---------- */

  function signInWithGoogle() {
    if (!sb) return;
    setBusy(true);
    sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectUrl() }
    }).then(function (res) {
      if (res.error) { setBusy(false); showMsg("error", friendlyError(res.error)); }
      // On success the browser redirects to Google, then back here.
    }).catch(function (err) {
      setBusy(false);
      showMsg("error", friendlyError(err));
    });
  }

  function signUp(name, email, password, years) {
    if (!sb) return;
    setBusy(true);
    sb.auth.signUp({
      email: email,
      password: password,
      options: {
        data: { full_name: name, display_name: name, opendiy_age: years },
        emailRedirectTo: redirectUrl()
      }
    }).then(function (res) {
      setBusy(false);
      if (res.error) { showMsg("error", friendlyError(res.error)); return; }
      if (res.data && res.data.session) {
        // Email confirmation disabled in Supabase: already signed in.
        showMsg("ok", t("welcome"));
        window.setTimeout(function () { render("profile"); }, 600);
      } else {
        showMsg("ok", t("checkEmail"));
      }
    }).catch(function (err) {
      setBusy(false);
      showMsg("error", friendlyError(err));
    });
  }

  function signIn(email, password) {
    if (!sb) return;
    setBusy(true);
    sb.auth.signInWithPassword({ email: email, password: password })
      .then(function (res) {
        setBusy(false);
        if (res.error) { showMsg("error", friendlyError(res.error)); return; }
        showMsg("ok", t("welcome"));
        // onAuthStateChange loads profile + merges cloud state.
        window.setTimeout(function () { render("profile"); }, 600);
      })
      .catch(function (err) {
        setBusy(false);
        showMsg("error", friendlyError(err));
      });
  }

  function forgotPassword(email) {
    if (!sb) return;
    setBusy(true);
    sb.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl() + "?auth=recovery"
    }).then(function (res) {
      setBusy(false);
      if (res.error) { showMsg("error", friendlyError(res.error)); return; }
      showMsg("ok", t("resetSent"));
    }).catch(function (err) {
      setBusy(false);
      showMsg("error", friendlyError(err));
    });
  }

  function updatePassword(password) {
    if (!sb) return;
    setBusy(true);
    sb.auth.updateUser({ password: password }).then(function (res) {
      setBusy(false);
      if (res.error) { showMsg("error", friendlyError(res.error)); return; }
      recoveryMode = false;
      // Clean the recovery tokens out of the URL.
      try {
        window.history.replaceState(null, "", window.location.pathname);
      } catch (e) { /* ignore */ }
      showMsg("ok", t("passwordUpdated"));
      window.setTimeout(function () { render(currentUser ? "profile" : "signin"); }, 900);
    }).catch(function (err) {
      setBusy(false);
      showMsg("error", friendlyError(err));
    });
  }

  function saveName(name) {
    if (!sb || !currentUser || !name) return;
    setBusy(true);
    var uid = currentUser.id;
    sb.from("profiles")
      .upsert({ id: uid, display_name: name, updated_at: new Date().toISOString() },
        { onConflict: "id" })
      .then(function (res) {
        if (res.error) throw res.error;
        return sb.auth.updateUser({ data: { full_name: name, display_name: name } });
      })
      .then(function () {
        setBusy(false);
        currentProfile = currentProfile || {};
        currentProfile.display_name = name;
        updateHeader();
        render("profile");
        showMsg("ok", t("nameSaved"));
      })
      .catch(function (err) {
        setBusy(false);
        showMsg("error", friendlyError(err));
      });
  }

  function signOut() {
    if (!sb) return;
    setBusy(true);
    // Flush any pending sync before the session goes away.
    pushState().then(function () {
      return sb.auth.signOut();
    }).then(function () {
      currentUser = null;
      currentProfile = null;
      closeModal();
      // Reload so workshop.js restores the signed-out header/UI cleanly.
      window.location.reload();
    }).catch(function (err) {
      setBusy(false);
      showMsg("error", friendlyError(err));
    });
  }

  /* ---------- session handling ---------- */

  var handledUserId = null;

  function onSession(session, event) {
    var user = session ? session.user : null;
    currentUser = user;

    if (event === "PASSWORD_RECOVERY" || (recoveryMode && user)) {
      openModal("recovery");
    }

    if (!user) {
      handledUserId = null;
      currentProfile = null;
      updateHeader();
      return;
    }
    updateHeader();
    if (handledUserId === user.id) return; // token refresh etc.
    handledUserId = user.id;
    if(!recoveryMode&&event!=='PASSWORD_RECOVERY'&&user.app_metadata?.provider==='google'){
      setTimeout(async function(){
        try{
          const {data}=await sb.from('member_directory').select('age_at_entry').eq('owner',user.id).maybeSingle();
          if(currentUser?.id===user.id&&data&&data.age_at_entry===null&&!recoveryMode)openModal('age');
        }catch{}
      },0);
    }

    loadProfile();
    loadCloudAndMerge().then(function (changed) {
      updateHeader();
      // If cloud data added anything locally, reload once so the
      // workshop UI (saved badges, cart, progress) reflects it.
      var flagKey = "opendiy-auth-merged-" + user.id;
      var already = false;
      try { already = window.sessionStorage.getItem(flagKey) === "1"; } catch (e) {}
      if (changed && !already && !recoveryMode) {
        try { window.sessionStorage.setItem(flagKey, "1"); } catch (e) {}
        window.location.reload();
      }
    });
  }

  /* ---------- intercept existing header buttons ---------- */

  function interceptClicks() {
    document.addEventListener("click", function (e) {
      var el = e.target.closest
        ? e.target.closest("#acct65, #signup65, [data-view65='signin'], [data-view65='signup']")
        : null;
      if (!el) return;
      // Waitlist buttons (#join65 / #joinMobile65, data-view65="wait")
      // are intentionally untouched.
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (currentUser) openModal("profile");
      else if (el.id === "signup65" || el.getAttribute("data-view65") === "signup") openModal("signup");
      else openModal("signin");
    }, true); // capture phase: run before workshop.js handlers
  }

  /* ---------- init ---------- */

  function init() {
    interceptClicks();
    watchHeader();

    // Re-render an open modal when the site language flips.
    if (window.MutationObserver) {
      new MutationObserver(function () {
        updateHeader();
        if (overlay && overlay.classList.contains("open")) render(currentView);
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    }

    if (!sb) return; // modal will explain setup is not finished

    // onAuthStateChange fires INITIAL_SESSION right away with any
    // persisted / OAuth-redirect session, so no separate getSession
    // call is needed (and none can race a fresh sign-in).
    sb.auth.onAuthStateChange(function (event, session) {
      onSession(session, event);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Small public handle for debugging / future integration.
  window.OpenDIYAuth = {
    open: openModal,
    close: closeModal,
    user: function () { return currentUser; },
    syncNow: flushPending,
    configured: configured
  };
})();
