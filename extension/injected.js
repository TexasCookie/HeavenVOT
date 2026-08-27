(function () {
  function grab() {
    try {
      var player = document.getElementById("movie_player") || document.querySelector(".html5-video-player");
      if (player && typeof player.getPlayerResponse === "function") {
        return player.getPlayerResponse();
      }
    } catch (err) {}
    if (window.ytInitialPlayerResponse) return window.ytInitialPlayerResponse;
    return null;
  }

  function reply() {
    window.postMessage({ type: "LVT_PLAYER_RESPONSE", payload: grab() }, "*");
  }

  function sessionPack() {
    if (window.__lvtSession && typeof window.__lvtSession.snapshot === "function") {
      return window.__lvtSession.snapshot();
    }
    var pr = grab();
    var audioUrl = "";
    try {
      var sd = pr && pr.streamingData;
      var list = sd ? (sd.adaptiveFormats || []).concat(sd.formats || []) : [];
      for (var i = 0; i < list.length; i++) {
        var item = list[i] || {};
        if (item.url && String(item.mimeType || "").indexOf("audio/") !== -1) {
          audioUrl = item.url;
          break;
        }
      }
    } catch (err) {}
    return { poToken: "", visitorData: "", audioUrl: audioUrl, audioUrls: audioUrl ? [audioUrl] : [], clientName: "web" };
  }

  window.addEventListener("message", function (event) {
    if (event.source !== window) return;
    if (!event.data || !event.data.type) return;
    if (event.data.type === "LVT_REQUEST_PLAYER") reply();
    if (event.data.type === "LVT_REQUEST_SESSION") {
      window.postMessage({ type: "LVT_SESSION_PACK", payload: sessionPack() }, "*");
    }
  });
  reply();
})();
