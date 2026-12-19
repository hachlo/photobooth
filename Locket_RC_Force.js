// Ép Firebase Remote Config trả cấu hình đầy đủ (không trả 304 NO_CHANGE).
// Xoá header If-None-Match / ETag của yêu cầu :fetch, máy chủ sẽ gửi lại toàn bộ config
// để script chính (Locket_Unlocked_Clean.js) sửa được dữ liệu mới.
// Lưu ý: app vẫn tự quyết định lúc nào gọi fetch (mặc định cách nhau ~12 giờ).
var h = $request.headers || {};
var removed = false;
Object.keys(h).forEach(function (k) {
  var l = k.toLowerCase();
  if (l === "if-none-match" || l === "etag") { delete h[k]; removed = true; }
});
console.log("RC_FORCE " + (removed ? "đã xoá If-None-Match" : "không có If-None-Match"));
$done({ headers: h });
