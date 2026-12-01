// Trả lời generateFilteredImage cho khung riêng (filter_id bắt đầu bằng my_)
var body = {};
try { body = JSON.parse($request.body || "{}"); } catch (e) { body = {}; }
var d = body.data || {};
var id = String(d.filter_id || "");
if (id.indexOf("my_") !== 0 || !d.image_url) {
  $done({});
} else {
  var raw = JSON.stringify({ u: d.image_url, f: id });
  var C = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  var bytes = unescape(encodeURIComponent(raw)), b64 = "", i = 0;
  for (; i < bytes.length; i += 3) {
    var n = (bytes.charCodeAt(i) << 16) | ((bytes.charCodeAt(i + 1) || 0) << 8) | (bytes.charCodeAt(i + 2) || 0);
    b64 += C[(n >> 18) & 63] + C[(n >> 12) & 63] + (i + 1 < bytes.length ? C[(n >> 6) & 63] : "") + (i + 2 < bytes.length ? C[n & 63] : "");
  }
  var url = "https://api.locketcamera.com/media/pb_my_" + b64 + ".jpg";
  var o = { outputUrl: url, output_url: url, url: url };
  var res = { result: { status: 200, data: o, outputUrl: url, output_url: url, url: url } };
  try { $notification.post("PB own OK", id, url); } catch (e) {}
  $done({ response: { status: 200, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, body: JSON.stringify(res) } });
}
