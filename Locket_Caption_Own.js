// Đặt DEBUG = true nếu muốn hiện thông báo chẩn đoán (Caption own OK / Caption REQ)
var DEBUG = false;

// Thay phản hồi generateCaption (chip trích dẫn, tin nóng...) bằng nội dung của riêng bạn.
// Script đọc schema trong request rồi tự tạo dữ liệu đúng cấu trúc.

// Chip trích dẫn: ["câu", "tác giả"]
var QUOTES = [
  ["Tôi ổn, chỉ là hơi mệt thôi 🙂", "tson"],
  ["Chúng mày điếc ko sợ súng à", "Sếp Thu - A1-K17 Trường THPT Hùng Vương"],
  ["Muốn ngồi ở một vị trí không ai ngồi được, thì phải chịu một cảm giác không ai chịu được.", "Sơn Tùng M-TP"],
  ["Cứ sống chậm lại một chút 🌿", "tson"],
  ["Nhớ ai đó nhiều lắm 💭", "tson"],
  ["Hôm nay vậy là đủ rồi ✨", "tson"],
  ["Không sao đâu, mai lại là một ngày mới ☀️", "tson"],
  ["Ổn là được, không cần hoàn hảo", "tson"],
  ["Đi chậm thôi, đường còn dài", "tson"]
];
// Chip Tin nóng (LNN Live): sửa dòng tin tuỳ ý
var NEWS = [
  "Tin nóng: tôi vẫn ổn, đừng lo",
  "Khẩn: cần cà phê ngay lập tức",
  "Vừa xảy ra: mai lại là một ngày mới",
  "Cập nhật: vẫn sống, vẫn đi làm",
  "Nóng: có người đang nhớ bạn"
];
// Các chip còn lại (không phải trích dẫn, không phải tin nóng)
var LINES = [
  "Tôi vừa ổn lại sau một đêm dài",
  "Hôm nay có người nhớ bạn, đoán xem là ai",
  "Cập nhật: vẫn ổn, vẫn sống, vẫn đi làm",
  "Tin nóng: mai lại là một ngày mới",
  "Khẩn: cần cà phê ngay lập tức"
];

function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function num(v) {
  if (v && typeof v === "object" && v.value !== undefined) v = v.value;
  v = Number(v); return isFinite(v) ? v : 0;
}
function findSchema(o, d) {
  if (!o || typeof o !== "object" || d > 8) return null;
  if (o.properties && typeof o.properties === "object" && o.type === "object") return o;
  for (var k in o) { var r = findSchema(o[k], d + 1); if (r) return r; }
  return null;
}
var ctx = { quoteMode: false, qi: 0, qs: [] };
function gen(s, key) {
  if (!s || typeof s !== "object") return "";
  if (s.enum && s.enum.length) return s.enum[ctx.qi % s.enum.length];
  var t = s.type;
  if (t === "object" || s.properties) {
    var o = {}, p = s.properties || {};
    for (var k in p) o[k] = gen(p[k], k);
    return o;
  }
  if (t === "array") {
    var n = Math.max(1, Math.min(num(s.maxItems) || 3, num(s.minItems) > 0 ? Math.max(num(s.minItems), num(s.maxItems) || 0) : 10));
    var a = [];
    for (var i = 0; i < n; i++) {
      ctx.qi = i;
      a.push(gen(s.items, key));
    }
    return a;
  }
  if (t === "integer" || t === "number") return 1;
  if (t === "boolean") return true;
  // chuỗi
  var kk = String(key || "").toLowerCase();
  if (ctx.quoteMode) {
    var q = ctx.qs[ctx.qi % ctx.qs.length];
    if (kk.indexOf("attrib") >= 0 || kk.indexOf("author") >= 0 || kk.indexOf("source") >= 0) return q[1];
    return q[0];
  }
  return pick(ctx.news ? NEWS : LINES);
}
// Nhận ra chip Tin nóng: chỉ tìm "breaking" ngoài phần analytics và ngoài chuỗi dài (ảnh)
function isNews(body) {
  try {
    var j = JSON.parse(body);
    if (j && j.data) delete j.data.analytics;
    var s = JSON.stringify(j, function (k, v) {
      return (typeof v === "string" && v.length > 300) ? "" : v;
    });
    return /breaking/i.test(s);
  } catch (e) {
    return /breaking/i.test(body.slice(-3000));
  }
}
function shuffle(a) {
  a = a.slice();
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

if (typeof $response === "undefined") {
  try { $persistentStore.write($request.body || "", "cap_own_req"); } catch (e) {}
  $done({});
} else {
  var reqBody = "";
  try { reqBody = $persistentStore.read("cap_own_req") || ""; } catch (e) {}
  var schema = null, desc = "";
  try {
    var rj = JSON.parse(reqBody);
    schema = findSchema(rj, 0);
    desc = JSON.stringify(rj.data && rj.data.description || "") ;
  } catch (e) {}
  var obj;
  if (schema) {
    ctx.quoteMode = !!(schema.properties && schema.properties.quotes);
    ctx.news = isNews(reqBody);
    ctx.qs = shuffle(ctx.news ? NEWS.map(function (n) { return [n, "LNN Live"]; }) : QUOTES);
    obj = gen(schema, "");
  } else {
    if (isNews(reqBody)) {
      // chip Tin nóng: request không có schema, chỉ xin 1 dòng chữ -> trả nhiều khóa chữ phổ biến
      var h = pick(NEWS);
      ctx.news = true;
      obj = { headline: h, caption: h, text: h, title: h, output: h, output_text: h, content: h, message: h, response: h };
    } else {
      // không đọc được schema: dự phòng theo kiểu trích dẫn
      var qs = shuffle(QUOTES), cats = ["pop_music", "greek_philosophy", "famous_modern_figures", "film_and_tv", "athlete"];
      obj = { quotes: qs.slice(0, 5).map(function (p, i) { return { category: cats[i], quote: p[0], attribution: p[1] }; }) };
    }
  }
  var res = { result: { status: 200, data: obj } };
  for (var k in obj) res.result[k] = obj[k];
  if (DEBUG) {
  var dm = reqBody.match(/"description":"([^"]*)"/g) || [];
  var md = reqBody.match(/"model":"([^"]*)"/);
  var diag = (schema ? "schema=OK" : "schema=KHONG") + " news=" + (ctx.news ? "Y" : "N") + " model=" + (md ? md[1] : "?") +
    " desc=" + dm.slice(-2).join(" | ").slice(0, 160) + " len=" + reqBody.length;
  try { $notification.post("Caption own OK", Object.keys(obj).join(","), diag); } catch (e) {}
  // thông báo thứ hai: cấu trúc request (chuỗi dài bị cắt) để biết chip này gửi gì
  function summ(v, d) {
    if (typeof v === "string") return v.length > 40 ? v.slice(0, 40) + "…(" + v.length + ")" : v;
    if (v === null || typeof v !== "object") return v;
    if (Array.isArray(v)) return v.length ? [summ(v[0], d + 1), "+" + (v.length - 1)] : [];
    if (d > 9) return "{…}";
    var o = {};
    for (var k in v) o[k] = (k === "analytics") ? "…" : summ(v[k], d + 1);
    return o;
  }
  var sm = "";
  try { sm = JSON.stringify(summ(JSON.parse(reqBody), 0)); }
  catch (e) { sm = "PARSE_ERR " + e + " HEAD=" + reqBody.slice(0, 200) + " TAIL=" + reqBody.slice(-300); }
  try { $notification.post("Caption REQ", "len=" + reqBody.length, sm.slice(0, 1500)); } catch (e) {}
  }
  $done({ body: JSON.stringify(res) });
}
