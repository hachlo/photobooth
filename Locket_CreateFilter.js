// "Tạo diện mạo" (bộ lọc tự tạo từ mô tả): giả lập /createFilter và /getFilters.
// - createFilter: nhận mô tả của bạn, lưu thành 1 bộ lọc, trả về thành công (thay vì 403 "Feature not enabled").
// - getFilters: trả thêm các bộ lọc đã tạo vào danh sách.
// Khi dùng bộ lọc, app gọi generateFilteredImage -> Locket_PB_Own.js chuyển sang AI riêng của bạn.
var KEY = "cf_list";
var MAX_KEEP = 30;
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

if (typeof $response === "undefined") {
  if (isCreate) {
    var rb = {};
    try { rb = JSON.parse($request.body || "{}"); } catch (e) {}
    var d = rb.data || {};
    try { $persistentStore.write(JSON.stringify({ t: Date.now(), i: d.user_input || d.prompt || "", s: d.style || "cutout" }), "cf_last"); } catch (e) {}
  }
  $done({});
} else if (isCreate) {
  var last = {};
  try { last = JSON.parse($persistentStore.read("cf_last") || "{}"); } catch (e) {}
  var f = mk(last.i, last.s), list = load();
  list.push(f); save(list);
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
  $done({});
}
