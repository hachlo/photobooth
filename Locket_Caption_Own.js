// Thay phản hồi generateCaption bằng câu trích dẫn của riêng bạn.
// SỬA DANH SÁCH NÀY: thêm/bớt câu tuỳ ý (mỗi câu một dòng, nhớ dấu phẩy cuối dòng).
var QUOTES = [
  "Tôi ổn, chỉ là hơi mệt thôi 🙂",
  "Cứ sống chậm lại một chút 🌿",
  "Nhớ ai đó nhiều lắm 💭",
  "Hôm nay vậy là đủ rồi ✨",
  "Không sao đâu, mai lại là một ngày mới ☀️"
];

if (typeof $response === "undefined") {
  // ---- request: lưu lại phần cuối body để xem tham số ----
  var tail = "";
  try { var b = $request.body || ""; tail = b.slice(-500); } catch (e) {}
  try { $persistentStore.write(tail, "cap_own_req_tail"); } catch (e) {}
  $done({});
} else {
  var q = QUOTES[Math.floor(Math.random() * QUOTES.length)];
  var tail2 = "";
  try { tail2 = $persistentStore.read("cap_own_req_tail") || ""; } catch (e) {}
  var data = {
    caption: q, text: q, quote: q, content: q, message: q,
    caption_text: q, captionText: q, generated_caption: q,
    captions: [q], quotes: [q], suggestions: [q], results: [q]
  };
  var res = {
    result: {
      status: 200, data: data,
      caption: q, text: q, quote: q, captions: [q], suggestions: [q]
    }
  };
  try { $notification.post("Caption own", q, "REQ tail: " + tail2); } catch (e) {}
  console.log("[CAPTION_OWN] " + q + " | tail=" + tail2);
  $done({ body: JSON.stringify(res) });
}
