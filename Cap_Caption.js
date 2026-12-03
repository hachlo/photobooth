var out = "";
try {
  if (typeof $response === "undefined") {
    out = "REQ " + ($request.body || "").slice(0, 600);
  } else {
    out = "RES " + ($response.status || "") + " " + ($response.body || "").slice(0, 900);
  }
} catch (e) { out = "ERR " + e; }
console.log("[CAPTION] " + out);
try { $notification.post("generateCaption", "", out); } catch (e) {}
$done({});
