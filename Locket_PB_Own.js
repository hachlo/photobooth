// Khung photobooth riêng: nhận request (my_*) -> ghi nhớ; khi máy chủ báo lỗi -> đổi thành kết quả thành công.
var KEY = "pb_own_last";
// ---- AI riêng (Vercel locket-ai-filter + Cloudflare Workers AI) cho filter có sẵn của Locket ----
// "fallback": chỉ dùng AI riêng khi server Locket báo lỗi (vd. Not eligible); "always": luôn dùng; "off": tắt
var AI_MODE = "fallback";
var AI_LIMIT_DAY = 0;              // số lượt AI riêng tối đa mỗi ngày cho MỖI tài khoản Locket (trên máy này); 0 = không giới hạn
// Tài khoản KHÔNG giới hạn: điền uid (hoặc phần đầu của uid). Muốn biết uid của bạn: bật DEBUG = true, áp 1 filter có sẵn, xem dòng "uid" trong thông báo FILTER REQ.
var UNLIMITED = ["mrMHzT7C27bdAF9XOExm51ED1L72"];
var AI_SECRET = "W5ZE86HZY4ibMgfSe6OoStvdsx2UDr0W7e4t716OBnc";   // phải trùng biến FILTER_SECRET trên Vercel (locket-ai-filter)
var DEBUG = false;                // true: hiện thông báo FILTER REQ của filter có sẵn (để bắt prompt)
var MULTI = {
  my_molang_01: 4,
  my_dog_bakery: 4,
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
  if (AI_MODE !== "off" && id.indexOf("my_") !== 0 && d.image_url && d.prompt) {
    aiVal = JSON.stringify({ t: Date.now(), u: d.image_url, p: String(d.prompt), f: id, i: uidOf($request.headers) });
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
      if (!aiDone && !overLimit && (AI_MODE === "always" || failed)) {
        try { $persistentStore.write(String(cnt + 1), cntKey); } catch (e) {}
        try { $persistentStore.write("", "pb_ai_last"); } catch (e) {}
        var ak = b64url(JSON.stringify({ u: ai.u, p: ai.p, f: ai.f, i: ai.i, s: AI_SECRET }));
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
    var k = b64url(JSON.stringify({ u: p.u, f: p.f }));
    var name = "pb_" + String(Math.floor(Date.now() / 1000)) + "_" + hex(16) + ".jpg";
    var url = "https://api.locketcamera.com/media/" + name + "?k=" + k;
    var o = { outputUrl: url, output_url: url, url: url };
    var res = { result: { status: 200, data: o, outputUrl: url, output_url: url, url: url } };
    if (DEBUG) { try { $notification.post("Photobooth & Frame (beta)", p.f, url); } catch (e) {} }
    $done({ body: JSON.stringify(res) });
  }
}
