// Ép Firebase Remote Config fetch lại ngay (bỏ qua hạn ~12 giờ) khi bạn bật VPN lại.
// Cách làm: app Locket nghe kênh realtime của Firebase. Khi kênh báo "có phiên bản cấu hình mới"
// thì app fetch ngay, không xét hạn 12 giờ. Script trả thông báo giả cho kênh này.
// Ép tối đa 1 lần mỗi COOL_MIN phút, và chỉ khi script chính chưa sửa cấu hình trong STALE_MIN phút gần đây (tránh lặp).
// THỬ NGHIỆM: chưa kiểm chứng trên máy thật.
var STALE_MIN = 2;    // chỉ ép nếu script chính chưa sửa cấu hình trong ngần này phút (tránh lặp ngay sau lần ép)
var COOL_MIN = 10;    // tối thiểu cách nhau ngần này phút giữa hai lần ép
var NOTIFY = false;        // true: hiện thông báo trên màn hình khi script chạy (để kiểm tra, xong thì đặt false)
var FORCE_TEST = true;   // true: ép mỗi lần mở app (chỉ để thử, nhớ tắt lại)
var now = Date.now();
function num(k) { try { return parseInt($persistentStore.read(k), 10) || 0; } catch (e) { return 0; } }
var lastMod = num("rc_last_modified");   // lần cuối script chính sửa cấu hình (ghi trong Locket_Unlocked_Clean.js)
var lastForce = num("rc_last_force");
var stale = now - lastMod > STALE_MIN * 60000;
var cool = now - lastForce > COOL_MIN * 60000;
if (FORCE_TEST || (stale && cool)) {
  try { $persistentStore.write(String(now), "rc_last_force"); } catch (e) {}
  if (NOTIFY) { try { $notification.post("RC ép fetch", "đã gửi thông báo giả", "lần sửa cuối: " + (lastMod ? Math.round((now - lastMod) / 60000) + " phút trước" : "chưa có")); } catch (e) {} }
  console.log("RC_REALTIME ép fetch (lastMod " + (lastMod ? Math.round((now - lastMod) / 60000) + " phút trước" : "chưa có") + ")");
  $done({ response: { status: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ latestTemplateVersionNumber: "999999" }) } });
} else {
  if (NOTIFY) { try { $notification.post("RC bỏ qua", "chưa ép fetch", "sửa " + (lastMod ? Math.round((now - lastMod) / 60000) + " phút trước" : "chưa có") + ", ép " + (lastForce ? Math.round((now - lastForce) / 60000) + " phút trước" : "chưa có")); } catch (e) {} }
  console.log("RC_REALTIME bỏ qua: cấu hình sửa " + (lastMod ? Math.round((now - lastMod) / 60000) + " phút trước" : "chưa có") + ", ép lần cuối " + (lastForce ? Math.round((now - lastForce) / 60000) + " phút trước" : "chưa có") + " (cần > " + STALE_MIN + " / " + COOL_MIN + " phút)");
  $done({});
}
