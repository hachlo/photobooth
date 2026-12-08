// "Tạo diện mạo" (bộ lọc tự tạo từ mô tả): giả lập /createFilter và /getFilters.
// - createFilter: nhận mô tả của bạn, lưu thành 1 bộ lọc, trả về thành công (thay vì 403 "Feature not enabled").
// - getFilters: trả thêm các bộ lọc đã tạo vào danh sách.
// Khi dùng bộ lọc, app gọi generateFilteredImage -> Locket_PB_Own.js chuyển sang AI riêng của bạn.
var DEBUG = false;   // true: hiện thông báo mỗi lần xoá/sửa để biết app gọi gì (tắt khi xong: false)
var MAX_KEEP = 30;
// Mỗi tài khoản Locket 1 danh sách riêng: lấy uid từ JWT trong header Authorization.
function b64d(s) {
  s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "=";
  var c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", o = "", b = 0, n = 0;
  for (var i = 0; i < s.length; i++) {
    var v = c.indexOf(s[i]); if (v < 0) continue;
    b = (b << 6) | v; n += 6;
    if (n >= 8) { n -= 8; o += String.fromCharCode((b >> n) & 255); }
  }
  try { return decodeURIComponent(escape(o)); } catch (e) { return o; }
}
function acc() {
  try {
    var h = $request.headers || {}, a = "";
    for (var k in h) if (k.toLowerCase() === "authorization") a = String(h[k]);
    var t = a.replace(/^Bearer\s+/i, "").split(".");
    if (t.length >= 2) {
      var p = JSON.parse(b64d(t[1]));
      var u = p.user_id || p.uid || p.sub || p.localId || "";
      if (u) return String(u).slice(0, 40);
    }
  } catch (e) {}
  return "default";
}
var ACC = acc();
var KEY = "cf_list_" + ACC;
function load() { try { return JSON.parse($persistentStore.read(KEY) || "[]"); } catch (e) { return []; } }
function save(a) { try { $persistentStore.write(JSON.stringify(a.slice(-MAX_KEEP)), KEY); } catch (e) {} }
function hex(n) { var s = ""; while (s.length < n) s += Math.floor(Math.random() * 16).toString(16); return s; }
function shortName(t) { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > 24 ? t.slice(0, 24) + "…" : (t || "Diện mạo của tôi"); }
function mk(input, style) {
  var id = "usr_" + Math.floor(Date.now() / 1000) + "_" + hex(6);
  var nm = shortName(input), st = style || "cutout";
  var colors = ["#F7B731", "#FF6FA5"];
  return {
    uid: id, id: id, name: nm, title: { en: nm, vi: nm },
    prompt: String(input || ""), user_input: String(input || ""), userInput: String(input || ""),
    style: st, filterType: st, filter_type: st, type: "normal",
    overlay: false, is_ai: true, isAI: true, user_created: true, userCreated: true, is_custom: true, isCustom: true,
    tintColor: colors[0], colors: colors, captureButtonColors: colors, textColor: "#FFFFFF",
    icon: { url: "", iconUrl: "", sfSymbol: "sparkles", symbol: "sparkles", emoji: "✨" },
    productUrl: null, referenceImages: [], created_at: Date.now(), createdAt: Date.now()
  };
}
var url = "";
try { url = String($request.url || ""); } catch (e) {}
var isCreate = /\/createFilter(\?|$)/.test(url), isGet = /\/getFilters(\?|$)/.test(url);
var isDel = /\/(delete|remove)\w*(filter|look)\w*(\?|$)/i.test(url);
var isUpd = /\/(update|rename|edit|patch)\w*(filter|look)\w*(\?|$)/i.test(url);

if (typeof $response === "undefined") {
  if (isCreate) {
    var rb = {};
    try { rb = JSON.parse($request.body || "{}"); } catch (e) {}
    var d = rb.data || {};
    try { $persistentStore.write(JSON.stringify({ t: Date.now(), i: d.user_input || d.prompt || "", s: d.style || "cutout" }), "cf_last_"+ACC); } catch (e) {}
  }
  if (isDel || isUpd || !(isCreate || isGet)) {
    var qb = {};
    try { qb = JSON.parse($request.body || "{}"); } catch (e) {}
    var qd = qb.data || {};
    try { $persistentStore.write(JSON.stringify(qd), "cf_op_"+ACC); } catch (e) {}
  }
  $done({});
} else if (isDel) {
  var od = {};
  try { od = JSON.parse($persistentStore.read("cf_op_"+ACC) || "{}"); } catch (e) {}
  var tid = String(od.filter_id || od.filterId || od.id || od.uid || "");
  var left = load().filter(function (x) { return String(x.id) !== tid && String(x.uid) !== tid; });
  save(left);
  if (DEBUG) { try { $notification.post("CF xoá", url.replace(/^https:\/\/api\.locketcamera\.com/, ""), "REQ " + JSON.stringify(od).slice(0, 300) + " | id=" + tid + " | còn " + left.length); } catch (e) {} }
  $done({ body: JSON.stringify({ result: { status: 200, data: { success: true, deleted: true, filter_id: tid } } }) });
} else if (isUpd) {
  var ud = {};
  try { ud = JSON.parse($persistentStore.read("cf_op_"+ACC) || "{}"); } catch (e) {}
  var uid2 = String(ud.filter_id || ud.filterId || ud.id || ud.uid || "");
  var lst = load(), hit = null;
  lst.forEach(function (x) { if (String(x.id) === uid2) hit = x; });
  if (hit) {
    var nn = ud.name || ud.title || ud.user_input || ud.prompt;
    if (nn) { hit.name = shortName(nn); hit.title = { en: hit.name, vi: hit.name }; if (ud.user_input || ud.prompt) hit.prompt = String(ud.user_input || ud.prompt); }
    save(lst);
  }
  if (DEBUG) { try { $notification.post("CF sửa", url.replace(/^https:\/\/api\.locketcamera\.com/, ""), "REQ " + JSON.stringify(ud).slice(0, 300)); } catch (e) {} }
  var rd = { success: true }; if (hit) { rd.filter = hit; for (var kk in hit) rd[kk] = hit[kk]; }
  $done({ body: JSON.stringify({ result: { status: 200, data: rd } }) });
} else if (isCreate) {
  var last = {};
  try { last = JSON.parse($persistentStore.read("cf_last_"+ACC) || "{}"); } catch (e) {}
  var f = mk(last.i, last.s), list = load();
  list.push(f); save(list);
  try { $persistentStore.write(String(f.prompt), "cf_prompt_" + f.id); } catch (e) {}
  var data = { filter: f, filter_id: f.id, id: f.id, uid: f.id };
  for (var k in f) data[k] = f[k];
  $done({ body: JSON.stringify({ result: { status: 200, data: data, filter: f } }) });
} else if (isGet) {
  var j = {};
  try { j = JSON.parse($response.body || "{}"); } catch (e) { j = {}; }
  j.result = j.result || { status: 200 }; j.result.data = j.result.data || {};
  var cur = Array.isArray(j.result.data.filters) ? j.result.data.filters : [];
  var mine = load().slice().reverse();
  var have = {}; cur.forEach(function (x) { have[x && x.id] = 1; });
  j.result.data.filters = mine.filter(function (x) { return !have[x.id]; }).concat(cur);
  if (!Array.isArray(j.result.data.friend_filters)) j.result.data.friend_filters = [];
  if (!j.result.status) j.result.status = 200;
  $done({ body: JSON.stringify(j) });
} else {
  if (DEBUG) { try { $notification.post("CF lạ", url.replace(/^https:\/\/api\.locketcamera\.com/, ""), "Chưa có xử lý cho đường dẫn này"); } catch (e) {} }
  $done({});
}
