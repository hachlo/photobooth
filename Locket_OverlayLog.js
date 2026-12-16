// Chỉ để lấy dữ liệu caption (Dune / Seasonal...). Gắn cho đúng 1 endpoint: getMomentOverlayData.
// Hiện thông báo chứa nội dung trả về (chia nhiều thông báo nếu dài), không sửa gì, không gửi đi đâu.
// Lấy xong thì tắt/xoá dòng module này.
var body = $response.body || "";
console.log("OVERLAYDATA len=" + body.length + " status=" + $response.status);
console.log("OVERLAYDATA " + body.slice(0, 20000));
try {
  var s = body.length > 6000 ? body.slice(0, 6000) : body;
  $persistentStore.write(s, "overlay_dump");
  var n = Math.ceil(s.length / 900), i;
  if (!s) { $notification.post("OverlayData", "rỗng", ""); }
  for (i = 0; i < n && i < 7; i++) {
    $notification.post("OverlayData " + (i + 1) + "/" + n, "", s.slice(i * 900, (i + 1) * 900));
  }
} catch (e) {
  $notification.post("OverlayData lỗi", "", String(e));
}
$done({});
