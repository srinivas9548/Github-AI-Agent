// voice input — records audio from mic (sox), transcribes via Groq Whisper

var fs = require("fs");
var path = require("path");
var os = require("os");
var childProcess = require("child_process");
var Groq = require("groq-sdk");
var CONFIG = require("../config/config");
var { colors, paint, log } = require("./helpers");

var groq = new Groq({ apiKey: CONFIG.apiKey });
var tempFile = path.join(os.tmpdir(), "agent-voice.wav");

// sox args for recording
var soxArgs = [
  "-d",                          // default mic input
  "-r", "16000",                 // 16kHz sample rate (whisper expects this)
  "-c", "1",                     // mono channel
  "-b", "16",                    // 16-bit audio depth
  tempFile,                      // output file path
  "silence", "1", "0.1", "1%",  // start recording when voice is detected
  "1", "5.0", "1%",             // stop after 5 seconds of silence
];

// records audio from mic using sox, returns path to saved .wav file
function record() {
  return new Promise(function (resolve, reject) {
    log(paint("Recording... (speak now)", colors.yellow + colors.bold));

    var sox = childProcess.spawn("sox", soxArgs, {
      stdio: ["pipe", "pipe", "pipe"],
    });

    var errorOutput = "";

    sox.stderr.on("data", function (data) {
      errorOutput += data.toString();
    });

    sox.on("close", function (code) {
      if (code !== 0 || !fs.existsSync(tempFile)) {
        reject(new Error("Recording failed: " + (errorOutput || "exit code " + code)));
        return;
      }

      var size = fs.statSync(tempFile).size;

      if (size < 1000) {
        reject(new Error("Recording too short — no voice detected."));
        return;
      }

      log(paint("Saved. (" + Math.round(size / 1024) + " KB)", colors.faded));
      resolve(tempFile);
    });

    sox.on("error", function (err) {
      reject(new Error("sox not found: " + err.message + "\nInstall: brew install sox"));
    });
  });
}

// sends audio to Groq Whisper, returns transcribed text
async function transcribe(filePath) {
  log(paint("Transcribing...", colors.faded));

  var result = await groq.audio.transcriptions.create({
    file: fs.createReadStream(filePath),
    model: "whisper-large-v3-turbo",
    language: "en",
    temperature: 0.0,
  });

  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  return result.text || "";
}

// record from mic → transcribe → return text
async function voiceInput() {
  var filePath = await record();
  var text = await transcribe(filePath);
  return text.trim();
}

module.exports = { voiceInput: voiceInput };
