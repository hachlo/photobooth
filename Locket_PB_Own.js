// Khung photobooth riêng: nhận request (my_*) -> ghi nhớ; khi máy chủ báo lỗi -> đổi thành kết quả thành công.
var KEY = "pb_own_last";
// ---- AI riêng (Vercel locket-ai-filter + Cloudflare Workers AI) cho filter có sẵn của Locket ----
// "fallback": chỉ dùng AI riêng khi server Locket báo lỗi (vd. Not eligible); "always": luôn dùng; "off": tắt
var AI_MODE = "fallback";
var AI_LIMIT_DAY = 10;              // số lượt AI riêng tối đa mỗi ngày cho MỖI tài khoản Locket (trên máy này); 0 = không giới hạn
// Tài khoản KHÔNG giới hạn: điền uid (hoặc phần đầu của uid). Muốn biết uid của bạn: bật DEBUG = true, áp 1 filter có sẵn, xem dòng "uid" trong thông báo FILTER REQ.
var UNLIMITED = ["mrMHzT7C27bdAF9XOExm51ED1L72"];
var AI_SECRET = "";   // KHÔNG ghi khóa vào file: nạp 1 lần bằng Locket_Setup_Secrets.js (lưu trong máy)
try { AI_SECRET = $persistentStore.read("lk_ai_secret") || ""; } catch (e) {}
var DEBUG = false;                // true: hiện thông báo FILTER REQ của filter có sẵn (để bắt prompt)
var MULTI = {
  my_molang_01: 4,
  my_molang_pool_01: 4,
  my_yichae_01: 4,
  my_sena_01: 4,
  my_momoland_01: 4,
  my_renjun_01: 4,
  my_harufilm_01: 4,
  my_molang_summer_01: 4,
  my_asahi_01: 4,
  my_tolo_01: 4,
  my_bap_13: 4,
  my_hwiyoung_01: 4,
  my_haoday_01: 4,
  my_harufilm_02: 4,
  my_shinchan_01: 4,
  my_haesun_02: 4,
  my_bunbun_01: 4,
  my_lidi_01: 4,
  my_218boys_01: 4,
  my_berry_01: 4,
  my_oermore_01: 4,
  my_pinkstars_01: 4,
  my_quack_01: 4,
  my_dog_bakery: 4,
  my_apple_01: 2,
  my_4o_01: 4,
  my_campha_02: 4,
  my_hk_02: 4
};      // khung nhiều ô: số ảnh cần chụp
var RESET_MS = 120000;           // quá thời gian này giữa 2 lần chụp thì bắt đầu vòng mới
function b64url(raw) {
  var C = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  var bytes = unescape(encodeURIComponent(raw)), out = "", i = 0;
  for (; i < bytes.length; i += 3) {
    var n = (bytes.charCodeAt(i) << 16) | ((bytes.charCodeAt(i + 1) || 0) << 8) | (bytes.charCodeAt(i + 2) || 0);
    out += C[(n >> 18) & 63] + C[(n >> 12) & 63] + (i + 1 < bytes.length ? C[(n >> 6) & 63] : "") + (i + 2 < bytes.length ? C[n & 63] : "");
  }
  return out;
}
var PB_KEY = "";   // nạp bằng Locket_Setup_Secrets.js
try { PB_KEY = $persistentStore.read("lk_pb_key") || ""; } catch (e) {}
var PB_TTL = 600000;                      // link hết hạn sau 10 phút
function u8(s) { var b = unescape(encodeURIComponent(s)), a = [], i = 0; for (; i < b.length; i++) a.push(b.charCodeAt(i)); return a; }
function sha256(m) {
  var K = [], H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], i, j, p = 2, n = 0;
  while (n < 64) { var pr = true; for (i = 2; i * i <= p; i++) if (p % i === 0) { pr = false; break; } if (pr) { K[n++] = Math.floor((Math.pow(p, 1 / 3) % 1) * 4294967296) | 0; } p++; }
  var l = m.length, w = m.slice(); w.push(0x80); while (w.length % 64 !== 56) w.push(0);
  var hi = Math.floor(l * 8 / 4294967296), lo = (l * 8) >>> 0;
  w.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
  function rr(x, n) { return (x >>> n) | (x << (32 - n)); }
  for (var o = 0; o < w.length; o += 64) {
    var W = [];
    for (i = 0; i < 16; i++) W[i] = (w[o + 4 * i] << 24) | (w[o + 4 * i + 1] << 16) | (w[o + 4 * i + 2] << 8) | w[o + 4 * i + 3];
    for (i = 16; i < 64; i++) { var s0 = rr(W[i - 15], 7) ^ rr(W[i - 15], 18) ^ (W[i - 15] >>> 3), s1 = rr(W[i - 2], 17) ^ rr(W[i - 2], 19) ^ (W[i - 2] >>> 10); W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0; }
    var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (i = 0; i < 64; i++) {
      var S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[i] + W[i]) | 0;
      var S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  var out = []; for (i = 0; i < 8; i++) out.push((H[i] >>> 24) & 255, (H[i] >>> 16) & 255, (H[i] >>> 8) & 255, H[i] & 255); return out;
}
function hmac(key, msg) {
  if (key.length > 64) key = sha256(key);
  var ip = [], op = [], i; for (i = 0; i < 64; i++) { var kb = key[i] || 0; ip.push(kb ^ 0x36); op.push(kb ^ 0x5c); }
  return sha256(op.concat(sha256(ip.concat(msg))));
}
function hexb(a) { var o = "", i = 0; for (; i < a.length; i++) o += (a[i] < 16 ? "0" : "") + a[i].toString(16); return o; }
function b64bytes(a) {
  var C = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", o = "", i = 0;
  for (; i < a.length; i += 3) { var n = (a[i] << 16) | ((a[i + 1] || 0) << 8) | (a[i + 2] || 0); o += C[(n >> 18) & 63] + C[(n >> 12) & 63] + (i + 1 < a.length ? C[(n >> 6) & 63] : "") + (i + 2 < a.length ? C[n & 63] : ""); }
  return o;
}
function pbEncrypt(obj) {
  var kE = hmac(u8(PB_KEY), u8("enc")), kM = hmac(u8(PB_KEY), u8("mac"));
  var pt = u8(JSON.stringify({ d: obj, e: Date.now() + PB_TTL })), nonce = [], i, j;
  for (i = 0; i < 12; i++) nonce.push(Math.floor(Math.random() * 256));
  var ct = [];
  for (i = 0; i < pt.length; i += 32) { var ks = hmac(kE, nonce.concat([(i / 32) >>> 8 & 255, (i / 32) & 255])); for (j = 0; j < 32 && i + j < pt.length; j++) ct.push(pt[i + j] ^ ks[j]); }
  var tag = hmac(kM, nonce.concat(ct)).slice(0, 16);
  return b64bytes(nonce.concat(ct, tag));
}
function b64dec(str) {
  var C = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  str = String(str).replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
  var out = "", buf = 0, bits = 0;
  for (var i = 0; i < str.length; i++) {
    var v = C.indexOf(str.charAt(i));
    if (v < 0) continue;
    buf = (buf << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out += String.fromCharCode((buf >> bits) & 255); }
  }
  try { return decodeURIComponent(escape(out)); } catch (e) { return out; }
}
// Lấy uid tài khoản Locket từ token Firebase trong header Authorization
function uidOf(h) {
  var a = "";
  try { for (var k in h) { if (String(k).toLowerCase() === "authorization") a = String(h[k]); } } catch (e) {}
  var t = a.replace(/^Bearer\s+/i, "").split(".");
  if (t.length < 2) return "unknown";
  try { var j = JSON.parse(b64dec(t[1])); return String(j.user_id || j.sub || "unknown").slice(0, 64); } catch (e) { return "unknown"; }
}
function dayVN() { return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10); }
function hex(n) { var s = ""; while (s.length < n) s += Math.floor(Math.random() * 16).toString(16); return s; }

if (typeof $response === "undefined") {
  // ---- request ----
  var body = {};
  try { body = JSON.parse($request.body || "{}"); } catch (e) { body = {}; }
  var d = body.data || {};
  var id = String(d.filter_id || "");
  var val = "";
  if (id.indexOf("my_") === 0 && d.image_url) {
    var list = [d.image_url];
    var n = MULTI[id] || 0;
    if (n > 1) {
      var prev = null;
      try { prev = JSON.parse($persistentStore.read("pb_multi_" + id) || "null"); } catch (e) { prev = null; }
      list = (prev && prev.u && prev.u.length < n && Date.now() - prev.t < RESET_MS) ? prev.u.concat([d.image_url]) : [d.image_url];
      try { $persistentStore.write(JSON.stringify({ t: Date.now(), u: list }), "pb_multi_" + id); } catch (e) {}
    }
    val = JSON.stringify({ t: Date.now(), u: list, f: id });
  }
  try { $persistentStore.write(val, KEY); } catch (e) {}
  var aiVal = "";
  var aiPrompt = d.prompt ? String(d.prompt) : "";
  if (!aiPrompt && id.indexOf("usr_") === 0) {
    // look tự tạo ("Tạo diện mạo"): lấy mô tả đã lưu bởi Locket_CreateFilter.js
    var up = "";
    try { up = $persistentStore.read("cf_prompt_" + id) || ""; } catch (e) {}
    if (up) aiPrompt = "Edit this photo: " + up + ". Keep the person's face, identity, pose and the background unchanged; only apply the requested change, photorealistic.";
  }
  if (AI_MODE !== "off" && id.indexOf("my_") !== 0 && d.image_url && aiPrompt) {
    aiVal = JSON.stringify({ t: Date.now(), u: d.image_url, p: aiPrompt, f: id, i: uidOf($request.headers) });
  }
  try { $persistentStore.write(aiVal, "pb_ai_last"); } catch (e) {}
  if (DEBUG && id.indexOf("my_") !== 0) {
    var sm = {};
    for (var kk in d) {
      if (kk === "analytics") continue;
      var vv = d[kk];
      var lim = (kk === "prompt") ? 400 : 60;
      sm[kk] = (typeof vv === "string" && vv.length > lim) ? vv.slice(0, lim) + "…(" + vv.length + ")" : vv;
    }
    sm.uid = uidOf($request.headers);
    try { $persistentStore.write(JSON.stringify(sm), "pb_dbg"); } catch (e) {}
  }
  $done({});
} else {
  // ---- response ----
  var saved = "";
  try { saved = $persistentStore.read(KEY) || ""; } catch (e) {}
  var p = null;
  try { p = saved ? JSON.parse(saved) : null; } catch (e) { p = null; }
  if (!p || Date.now() - p.t > 120000) {
    var ai = null, aiDone = false;
    try { var asv = $persistentStore.read("pb_ai_last") || ""; ai = asv ? JSON.parse(asv) : null; } catch (e) { ai = null; }
    if (ai && Date.now() - ai.t < 120000) {
      var failed = true;
      try {
        var rj = JSON.parse($response.body || "{}");
        var rr = rj.result || rj;
        failed = !!(rr.errors || (rr.status && rr.status >= 400) || !(rr.outputUrl || rr.output_url || rr.url || (rr.data && (rr.data.outputUrl || rr.data.url))));
      } catch (e) { failed = true; }
      var cntKey = "pb_ai_cnt_" + (ai.i || "unknown") + "_" + dayVN();
      var cnt = 0;
      try { cnt = parseInt($persistentStore.read(cntKey) || "0", 10) || 0; } catch (e) { cnt = 0; }
      var isOwner = false;
      for (var ui = 0; ui < UNLIMITED.length; ui++) { if (UNLIMITED[ui] && String(ai.i || "").indexOf(UNLIMITED[ui]) === 0) isOwner = true; }
      var overLimit = !isOwner && AI_LIMIT_DAY > 0 && cnt >= AI_LIMIT_DAY;
      if (overLimit && (AI_MODE === "always" || failed)) {
        // Hết lượt: trả lỗi 430 giống server Locket -> app tự hiện hộp thoại "Đã đạt giới hạn ảnh"
        try { $persistentStore.write("", "pb_ai_last"); } catch (e) {}
        $done({ body: JSON.stringify({ result: { errors: ["Generation limit reached"], status: 430 } }) });
        aiDone = true;
      }
      if (!aiDone && !overLimit && AI_SECRET && (AI_MODE === "always" || failed)) {
        try { $persistentStore.write(String(cnt + 1), cntKey); } catch (e) {}
        try { $persistentStore.write("", "pb_ai_last"); } catch (e) {}
        var akp = b64url(JSON.stringify({ u: ai.u, p: ai.p, f: ai.f, i: ai.i, t: Date.now() }));
        var ak = akp + "." + hexb(hmac(u8(AI_SECRET), u8(akp)));
        var aname = "ai_" + String(Math.floor(Date.now() / 1000)) + "_" + hex(16) + ".jpg";
        var aurl = "https://api.locketcamera.com/media/" + aname + "?k=" + ak;
        var ao = { outputUrl: aurl, output_url: aurl, url: aurl };
        var ares = { result: { status: 200, data: ao, outputUrl: aurl, output_url: aurl, url: aurl } };
        if (DEBUG) { try { $notification.post("AI Filter", ai.f, (DEBUG ? aurl + "  " : "") + "Dang tao anh... " + (isOwner ? "(khong gioi han)" : "(" + (cnt + 1) + "/" + (AI_LIMIT_DAY || "∞") + " hom nay)")); } catch (e) {} }
        $done({ body: JSON.stringify(ares) });
        aiDone = true;
      }
    }
    if (!aiDone) {
      if (DEBUG) {
        var dbg = "";
        try { dbg = $persistentStore.read("pb_dbg") || ""; } catch (e) {}
        try { $notification.post("FILTER REQ", "RES " + String($response.body || "").slice(0, 160), dbg.slice(0, 1200)); } catch (e) {}
      }
      $done({});
    }
  } else {
    try { $persistentStore.write("", KEY); } catch (e) {}
    if (!PB_KEY) { try { $notification.post("Photobooth", "Chưa nạp khóa", "Chạy Locket_Setup_Secrets.js trước"); } catch (e) {} $done({}); }
    else {
    var k = pbEncrypt({ u: p.u, f: p.f });
    var name = "pb_" + String(Math.floor(Date.now() / 1000)) + "_" + hex(16) + ".jpg";
    var url = "https://api.locketcamera.com/media/" + name + "?k=" + k;
    var o = { outputUrl: url, output_url: url, url: url };
    var res = { result: { status: 200, data: o, outputUrl: url, output_url: url, url: url } };
    if (DEBUG) { try { $notification.post("Photobooth & Frame (beta)", p.f, url); } catch (e) {} }
    $done({ body: JSON.stringify(res) });
    }
  }
}
