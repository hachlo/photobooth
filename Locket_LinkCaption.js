try {
    var j = JSON.parse($request.body || "{}");
    var d = j.data || j;
    var overlays = d.overlays || [];

    $notification.post(
        "LINK DEBUG V2",
        "Original overlay",
        JSON.stringify(overlays)
    );

    console.log(JSON.stringify(overlays));
} catch (e) {
    console.log(e.message);
}

$done({});
