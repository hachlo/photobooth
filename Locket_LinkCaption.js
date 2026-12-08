// Caption liên kết: máy chủ trả "Malformed request" khi overlay có kiểu "link".
// Script đổi overlay "link" thành caption thường (chữ + địa chỉ) để gửi được.
var APPEND_URL = true;   // true: nối địa chỉ vào chữ caption (người nhận thấy được địa chỉ); false: chỉ giữ chữ
var DEBUG = true;   // true: hiện thông báo overlay trước/sau khi đổi (tắt khi xong: false)
var body = $request.body || "";
var out = null;
try {
  var j = JSON.parse(body);
  var d = j.data || j;
  var before = JSON.stringify(d.overlays || null);
  // ===== DEBUG LINK ORIGINAL =====
try {
    console.log("LINK ORIGINAL: " + before);
    $notification.post(
        "DEBUG LINK ORIGINAL",
        "postMomentV2",
        before
    );
} catch (e) {}
  var changed = false;
  function pick(o, keys) { for (var i = 0; i < keys.length; i++) { var v = o[keys[i]]; if (typeof v === "string" && v) return v; } return ""; }
  function fix(o) {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) fix(o[i]); return; }
    for (var k in o) { if (o[k] && typeof o[k] === "object") fix(o[k]); }
    if (o.overlay_id === "caption:link") { o.overlay_id = "caption:standard"; changed = true; }
    if (typeof o.type === "string" && o.type.toLowerCase() === "link") {
      var url = pick(o, ["url", "link", "href", "link_url", "destination"]) || (o.payload && typeof o.payload.url === "string" ? o.payload.url : "");
      var title = pick(o, ["text", "title", "name", "label", "display_text"]);
      var txt = APPEND_URL && title && url ? title + " " + url : (title || url);
      o.type = "standard";
      ["url", "link", "href", "link_url", "destination", "payload", "title", "name", "label", "display_text"].forEach(function (k) { delete o[k]; });
      if (txt) o.text = txt;
      changed = true;
    }
  }
 // if (d.overlays) fix(d.overlays);
  if (changed) {
    out = JSON.stringify(j);
    if (DEBUG) { try { $notification.post("Link→caption", "đã đổi overlay", "TRƯỚC " + before.slice(0, 450) + " | SAU " + JSON.stringify(d.overlays).slice(0, 450)); } catch (e) {} }
  } else if (DEBUG && d.overlays) {
    try { $notification.post("Link caption", "overlay giữ nguyên", before.slice(0, 700)); } catch (e) {}
  }
} catch (e) {}
if (out) $done({ body: out }); else $done({});
