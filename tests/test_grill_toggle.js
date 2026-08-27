const assert = require("assert");
const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(path.join(__dirname, "..", "extension", "content.js"), "utf8");
const start = src.indexOf("async function runToggle()");
assert.ok(start >= 0, "runToggle missing");
const next = src.indexOf("\n  function ", start + 10);
const body = src.slice(start, next);
assert.ok(!/startAsrCapture\(/.test(src), "content must not keep a live tap starter");
assert.ok(!/LVT_ASR_START/.test(src), "content must not post live ASR start");
assert.ok(!/LVT_ASR_CHUNK/.test(src), "content must not listen for live ASR chunks");
assert.ok(!/lvt-transcribe/.test(src), "content must not post tap audio to transcribe");
assert.ok(/asr_mode:\s*true/.test(body), "enable is always the file pipeline");
assert.ok(!/skip_download\s*:/.test(body), "enable must not skip yt-dlp because an intercept URL exists");
assert.ok(/expect_upload:/.test(body), "intercept URL keeps upload method open");
assert.ok(/po_token:/.test(body), "player PO token goes to the host");
assert.ok(/visitor_data:/.test(body), "player visitorData goes to the host");
assert.ok(/audio_url:/.test(body), "player googlevideo URL goes to the host");
assert.ok(/need-file/.test(body), "intercept fetch fail must ask the host for the file job");
assert.ok(/askNeedFile/.test(body), "hung googlevideo fetch must stop waiting");
assert.ok(/else \{\s*askNeedFile\(\);/.test(body), "no intercept URL must still post need-file");
assert.ok(/isLiveBroadcast/.test(body), "enable must refuse a live broadcast");
assert.ok(!/setButtonState\("Выкл"\)/.test(body), "captions alone must not mark success");

const injected = fs.readFileSync(path.join(__dirname, "..", "extension", "injected.js"), "utf8");
assert.ok(!/MediaRecorder/.test(injected), "page hook must not construct MediaRecorder");
assert.ok(!/captureStream/.test(injected), "page hook must not tap captureStream");
assert.ok(!/createScriptProcessor/.test(injected), "page hook must not PCM-tap the player");
assert.ok(!/LVT_ASR_START/.test(injected), "page hook must not start live ASR");
assert.ok(/LVT_REQUEST_PLAYER/.test(injected), "page hook still answers player response");

const background = fs.readFileSync(path.join(__dirname, "..", "extension", "background.js"), "utf8");
assert.ok(!/lvt-transcribe/.test(background), "service worker must not accept tap transcribe");
assert.ok(!/asr-audio\.js/.test(background), "service worker must not inject live-tap helpers");

const extManifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "extension", "manifest.json"), "utf8"));
const rootManifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
function combatScripts(manifest) {
  return manifest.content_scripts.flatMap(function (block) {
    return block.js || [];
  });
}
assert.ok(
  combatScripts(extManifest).every(function (item) {
    return item.indexOf("asr-audio") === -1;
  }),
  "extension manifest must not load asr-audio on the watch page"
);
assert.ok(
  combatScripts(rootManifest).every(function (item) {
    return item.indexOf("asr-audio") === -1;
  }),
  "root manifest must not load asr-audio on the watch page"
);
assert.ok(!/tabCapture/.test(JSON.stringify(extManifest.permissions || [])), "no tabCapture");

const popup = fs.readFileSync(path.join(__dirname, "..", "extension", "popup.html"), "utf8");
assert.ok(popup.indexOf("waitFull") !== -1);
assert.ok(popup.indexOf('value="ru"') !== -1);
assert.ok(popup.indexOf('value="en"') !== -1);

console.log("grill toggle ok");
