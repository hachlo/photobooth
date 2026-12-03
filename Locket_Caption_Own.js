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

var NEWS = [
  "Tin nóng: tôi vẫn ổn, đừng lo",
  "Khẩn: cần cà phê ngay lập tức",
  "Vừa xảy ra: mai lại là một ngày mới",
  "Cập nhật: vẫn sống, vẫn đi làm",
  "Nóng: có người đang nhớ bạn"
];

var LINES = [
  "Tôi vừa ổn lại sau một đêm dài",
  "Hôm nay có người nhớ bạn, đoán xem là ai",
  "Cập nhật: vẫn ổn, vẫn sống, vẫn đi làm",
  "Tin nóng: mai lại là một ngày mới",
  "Khẩn: cần cà phê ngay lập tức"
];

function pick(a) {
  return a[Math.floor(Math.random() * a.length)];
}

function shuffle(a) {
  a = a.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

function parse(s) {
  try {
    return JSON.parse(s);
  } catch (e) {
    return null;
  }
}

function num(v) {
  if (v && typeof v === "object") v = v.value;
  return Number(v) || 0;
}

function typ(s) {
  var t = s && s.type;
  return String(Array.isArray(t) ? t.filter(function(x) {
    return x !== "null";
  })[0] : t || "").toLowerCase();
}

function inspectRequest(raw) {
  var j = parse(raw);
  var schemas = [], clues = [], paths = [], count = 0;

  function walk(v, path, depth) {
    if (++count > 10000 || depth > 18 || v == null) return;

    if (/analytics|authorization|token|image|base64|inline_data|inlineData/i.test(path.split(".").pop())) return;

    if (typeof v === "string") {
      var t = v.trim();

      if (t.length < 120000 && /^[{\[]/.test(t)) {
        var parsed = parse(t);
        if (parsed && typeof parsed === "object") {
          walk(parsed, path + "(JSON)", depth + 1);
        }
      }

      if (t.length < 12000) clues.push(t);
      return;
    }

    if (typeof v !== "object") return;

    if (v.properties && typeof v.properties === "object" && !Array.isArray(v.properties)) {
      var keys = Object.keys(v.properties).join(" ");
      var score = /schema|response.?format|response.?json/i.test(path) ? 5 : 0;

      if (/quotes|headline|breaking|news|caption/i.test(keys)) {
        score += 10;
      }

      schemas.push({
        s: v,
        path: path,
        score: score
      });
    }

    Object.keys(v).forEach(function(k) {
      if (depth < 4 && !/^\d+$/.test(k) && paths.length < 45) {
        paths.push(path ? path + "." + k : k);
      }

      if (!/^\d+$/.test(k)) clues.push(k);

      walk(v[k], path ? path + "." + k : k, depth + 1);
    });
  }

  walk(j, "", 0);

  schemas.sort(function(a, b) {
    return b.score - a.score;
  });

  var chosen = schemas[0];
  var keys = chosen ? Object.keys(chosen.s.properties).join(" ") : "";
  var hint = clues.join(" ");

  var news = /breaking[\s_-]*news|\bheadlines?\b|\blnn\b|tin nóng|news[\s_-]*caption/i;
  var quote = /\bquotes?\b|quote[\s_-]*caption|trích dẫn/i;

  var mode = /\bquotes\b/i.test(keys) ? "quote"
    : news.test(keys) || /\bnews\b/i.test(keys) ? "news"
    : news.test(hint) ? "news"
    : quote.test(hint) ? "quote"
    : "unknown";

  return {
    schema: chosen ? chosen.s : null,
    schemaPath: chosen ? chosen.path : "",
    mode: mode,
    paths: paths,
    parsed: !!j,
    length: raw.length
  };
}

function quoteFallback() {
  var qs = shuffle(QUOTES);
  var cats = [
    "pop_music",
    "greek_philosophy",
    "famous_modern_figures",
    "film_and_tv",
    "athlete"
  ];

  return {
    quotes: qs.slice(0, 5).map(function(p, i) {
      return {
        category: cats[i],
        quote: p[0],
        attribution: p[1]
      };
    })
  };
}

function generate(schema, mode) {
  var qs = shuffle(QUOTES);
  var ns = shuffle(NEWS);

  function gen(s, key, i, depth) {
    if (!s || typeof s !== "object" || depth > 18) return "";

    if (s.const !== undefined) return s.const;

    if (Array.isArray(s.enum) && s.enum.length) {
      return s.enum[i % s.enum.length];
    }

    var t = typ(s);
    var k = String(key || "").toLowerCase();

    if (t === "object" || s.properties) {
      var o = {};

      Object.keys(s.properties || {}).forEach(function(p) {
        o[p] = gen(s.properties[p], p, i, depth + 1);
      });

      return o;
    }

    if (t === "array" || s.items) {
      var min = num(s.minItems);
      var max = s.maxItems === undefined ? 10 : num(s.maxItems);
      var n = Math.min(max, Math.max(min, mode === "quote" ? 5 : 3));

      var a = [];

      for (var x = 0; x < n; x++) {
        a.push(gen(s.items, key, x, depth + 1));
      }

      return a;
    }

    if (t === "integer" || t === "number") {
      return Math.max(
        s.minimum === undefined ? 1 : num(s.minimum),
        Math.min(1, s.maximum === undefined ? 1 : num(s.maximum))
      );
    }

    if (t === "boolean") return true;

    var q = qs[i % qs.length];

    var str = mode === "quote"
      ? (/attrib|author|source/.test(k) ? q[1] : q[0])
      : mode === "news"
      ? (/author|source|publisher/.test(k) ? "LNN Live" : ns[i % ns.length])
      : pick(LINES);

    if (s.maxLength !== undefined) {
      str = Array.from(str).slice(0, num(s.maxLength)).join("");
    }

    return str;
  }

  return gen(schema, "", 0, 0);
}

function editNewsResponse(original) {
  if (!original || !original.result) return null;

  var r = original.result;

  if (r.status !== undefined && num(r.status) !== 200) return null;

  var changed = 0, n = 0;

  function visit(v, key, depth) {
    if (depth > 16 || v == null) return v;

    var k = String(key || "").toLowerCase();

    if (
      typeof v === "string" &&
      /^(headline|headlines|breaking_news|breakingnews|news|title|caption|text|content|summary|description|body)$/.test(k)
    ) {
      changed++;
      return NEWS[n++ % NEWS.length];
    }

    if (Array.isArray(v)) {
      return v.map(function(x) {
        return visit(x, key, depth + 1);
      });
    }

    if (typeof v === "object") {
      Object.keys(v).forEach(function(p) {
        v[p] = visit(v[p], p, depth + 1);
      });
    }

    return v;
  }

  visit(r.data || r, "", 0);

  if (r.data) {
    Object.keys(r).forEach(function(k) {
      if (
        k !== "data" &&
        k !== "status" &&
        Object.prototype.hasOwnProperty.call(r.data, k)
      ) {
        r[k] = r.data[k];
      }
    });
  }

  return changed ? original : null;
}

function notify(title, sub, msg) {
  try {
    $notification.post(title, sub, msg);
  } catch (e) {}
}

function run() {
  var isRes = typeof $response !== "undefined";

  var raw = typeof $request !== "undefined"
    ? ($request.body || "")
    : "";

  var info = inspectRequest(raw);

  if (!isRes) {
  if (info.mode === "news") {
    var headline = "BREAKING NEWS: " + pick(NEWS);
    var data = {
        caption: headline,
        text: headline,
        headline: headline
    };

    var result = {
        result: {
            status: 200,
            data: data,
            caption: headline,
            text: headline,
            headline: headline
        }
    };

    notify("NEWS V8 LOCAL", "Tin nóng riêng", headline);

    return $done({
        response: {
            status: 200,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(result)
        }
    });
}
    try {
      $persistentStore.write("", "cap_own_req");

      $persistentStore.write(
        JSON.stringify({
          time: Date.now(),
          info: info
        }),
        "cap_own_meta_v2"
      );
    } catch (e) {}

    return $done({});
  }

  if (!raw) {
    try {
      var cached = parse(
        $persistentStore.read("cap_own_meta_v2") || ""
      );

      if (cached && Date.now() - cached.time < 60000) {
        info = cached.info;
      }
    } catch (e) {}
  }

  try {
    $persistentStore.write("", "cap_own_meta_v2");
  } catch (e) {}

  var original = parse($response.body || "");
  var r = original && original.result;
  var d = r && (r.data || r);
  var keys = d && typeof d === "object" ? Object.keys(d) : [];

if (info.mode === "news") {
    var msg = "HTTP=" + $response.status +
        "\nResult=" + (r ? r.status : "?") +
        "\nData type=" + typeof (r && r.data) +
        "\nKeys=" + keys.join(",");
    notify("NEWS V7 CHECK", "Response", msg);
    return $done({});
}
  
  if (info.mode === "unknown") {
    if (keys.indexOf("quotes") >= 0) {
      info.mode = "quote";
    } else if (keys.some(function(k) {
      return /news|headline/i.test(k);
    })) {
      info.mode = "news";
    }
  }

  var res = null, obj = null;

  if (info.mode === "quote") {
    obj = info.schema && info.schema.properties.quotes
      ? generate(info.schema, "quote")
      : quoteFallback();

  } else if (info.mode === "news") {
    if (info.schema && !info.schema.properties.quotes) {
      obj = generate(info.schema, "news");
    } else {
      res = editNewsResponse(original);
    }
  }

  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    res = {
      result: {
        status: 200,
        data: obj
      }
    };

    Object.keys(obj).forEach(function(k) {
      if (k !== "status" && k !== "data") {
        res.result[k] = obj[k];
      }
    });
  }

  var diag = "mode=" + info.mode +
    " schema=" + (info.schema ? "OK" : "KHONG") +
    " len=" + info.length +
    " resp=" + keys.join(",");

  if (res) {
    notify("Caption V2 OK", info.mode, diag);

    return $done({
      body: JSON.stringify(res)
    });
  }

  notify(
    "Caption V2 Debug",
    "Giữ response gốc",
    diag + " fields=" + info.paths.join(",").slice(0, 700)
  );

  return $done({});
}

try {
  run();
} catch (e) {
  notify(
    "Caption V2 Error",
    "Giữ response gốc",
    String(e.message || e)
  );

  $done({});
}
