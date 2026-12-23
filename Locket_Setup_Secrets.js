// Nạp khóa bí mật vào máy (không để trong GitHub). Dùng 1 lần, hoặc khi đổi khóa:
// mở Safari: http://lksetup.invalid/set?ai=<FILTER_SECRET>&pb=<PB_KEY>
// Module: [Script]  lk_setup = type=http-request,pattern=^http:\/\/lksetup\.invalid\/,requires-body=0,script-path=<link file này>
var q = {};
String(($request.url.split("?")[1]) || "").split("&").forEach(function (kv) {
  var i = kv.indexOf("="); if (i > 0) q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1));
});
var msg = [];
if (q.ai) { $persistentStore.write(q.ai, "lk_ai_secret"); msg.push("ai"); }
if (q.pb) { $persistentStore.write(q.pb, "lk_pb_key"); msg.push("pb"); }
$done({ response: { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }, body: msg.length ? "Đã lưu: " + msg.join(", ") : "Thiếu ?ai= hoặc ?pb=" } });
