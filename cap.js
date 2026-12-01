// Ghi lại request/response của generateFilteredImage (không ghi token)
var isResp = (typeof $response !== "undefined");
if (!isResp) {
  var b = ($request.body || "");
  if (typeof b !== "string") b = "[binary " + (b.byteLength || 0) + "B]";
  var s = "REQ " + b.slice(0, 1500);
  console.log(s);
  $notification.post("Locket REQ", "generateFilteredImage", b.slice(0, 900));
  $done({});
} else {
  var r = ($response.body || "");
  if (typeof r !== "string") r = "[binary]";
  var t = "RES " + $response.status + " " + r.slice(0, 1500);
  console.log(t);
  $notification.post("Locket RES " + $response.status, "generateFilteredImage", r.slice(0, 900));
  $done({});
}
