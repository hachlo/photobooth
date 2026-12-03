// Thay phản hồi generateCaption (chip trích dẫn) bằng câu của riêng bạn.
// Mỗi dòng: ["câu trích dẫn", "tên tác giả / nguồn"]. Thêm bớt tuỳ ý, nhớ dấu phẩy cuối dòng.
var QUOTES = [
  ["Tôi ổn, chỉ là hơi mệt thôi 🙂", "tson"],
  ["Cứ sống chậm lại một chút 🌿", "tson"],
  ["Chúng mày điếc ko sợ súng à", "Sếp Thu - A1-K17 Trường THPT Hùng Vương"],
  ["Muốn ngồi ở một vị trí không ai ngồi được, thì phải chịu một cảm giác không ai chịu được.", "Sơn Tùng M-TP"],
  ["Nhớ ai đó nhiều lắm 💭", "tson"],
  ["Hôm nay vậy là đủ rồi ✨", "tson"],
  ["Không sao đâu, mai lại là một ngày mới ☀️", "tson"],
  ["Ổn là được, không cần hoàn hảo", "tson"],
  ["Đi chậm thôi, đường còn dài", "tson"]
];
var CATS = ["pop_music", "greek_philosophy", "famous_modern_figures", "film_and_tv", "athlete"];

if (typeof $response === "undefined") {
  $done({});
} else {
  var pool = QUOTES.slice();
  for (var i = pool.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
  }
  var quotes = [];
  for (var k = 0; k < 5; k++) {
    var p = pool[k % pool.length];
    quotes.push({ category: CATS[k], quote: p[0], attribution: p[1] });
  }
  var data = { quotes: quotes };
  var res = { result: { status: 200, data: data, quotes: quotes } };
  try { $notification.post("Caption own OK", quotes[0].quote, ""); } catch (e) {}
  $done({ body: JSON.stringify(res) });
}
