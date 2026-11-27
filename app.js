(() => {
  const $ = (id) => document.getElementById(id);
  const recordButton = $("recordButton");
  const retryButton = $("retryButton");
  const sendButton = $("sendButton");
  const audioPreview = $("audioPreview");
  const timer = $("timer");
  const status = $("recordStatus");
  const feedback = $("feedback");
  const MAX_SECONDS = 180;

  let recorder = null;
  let stream = null;
  let chunks = [];
  let audioBlob = null;
  let startedAt = 0;
  let elapsed = 0;
  let timerInterval = null;
  let supabase = null;

  const configured = window.SUPABASE_URL &&
    window.SUPABASE_ANON_KEY &&
    !window.SUPABASE_URL.includes("COLLER_ICI") &&
    !window.SUPABASE_ANON_KEY.includes("COLLER_ICI");

  if (configured && window.supabase?.createClient) {
    supabase = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
  }

  function formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    return `${String(Math.floor(s / 60)).padStart(2,"0")}:${String(s % 60).padStart(2,"0")}`;
  }
  function updateTimer() {
    timer.textContent = `${formatTime(elapsed)} / 03:00`;
  }
  function stopTracks() {
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
  }
  function resetRecording() {
    if (recorder && recorder.state !== "inactive") recorder.stop();
    clearInterval(timerInterval);
    stopTracks();
    chunks = [];
    audioBlob = null;
    elapsed = 0;
    audioPreview.pause();
    audioPreview.removeAttribute("src");
    audioPreview.hidden = true;
    recordButton.classList.remove("recording");
    recordButton.setAttribute("aria-label", "Commencer l’enregistrement");
    retryButton.disabled = true;
    sendButton.disabled = true;
    status.textContent = "Appuyez sur le bouton pour enregistrer votre message.";
    updateTimer();
  }

  async function startRecording() {
    feedback.textContent = "";
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      status.textContent = "L’enregistrement audio n’est pas pris en charge par ce navigateur. Essayez Safari récent.";
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find(t => MediaRecorder.isTypeSupported(t));
      recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunks = [];
      recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      recorder.onstop = () => {
        audioBlob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        audioPreview.src = URL.createObjectURL(audioBlob);
        audioPreview.hidden = false;
        retryButton.disabled = false;
        sendButton.disabled = false;
        status.textContent = "Écoutez votre message. Vous pouvez le recommencer ou l’envoyer.";
        stopTracks();
      };
      recorder.start();
      startedAt = Date.now();
      elapsed = 0;
      recordButton.classList.add("recording");
      recordButton.setAttribute("aria-label", "Arrêter l’enregistrement");
      status.textContent = "Enregistrement en cours… Appuyez de nouveau pour terminer.";
      timerInterval = setInterval(() => {
        elapsed = Math.min(MAX_SECONDS, (Date.now() - startedAt) / 1000);
        updateTimer();
        if (elapsed >= MAX_SECONDS) stopRecording();
      }, 250);
    } catch (err) {
      status.textContent = "Accès au microphone refusé ou indisponible. Autorisez le microphone dans les réglages du navigateur.";
    }
  }
  function stopRecording() {
    if (recorder && recorder.state === "recording") {
      clearInterval(timerInterval);
      elapsed = Math.min(MAX_SECONDS, (Date.now() - startedAt) / 1000);
      updateTimer();
      recorder.stop();
      recordButton.classList.remove("recording");
      recordButton.setAttribute("aria-label", "Commencer l’enregistrement");
    }
  }

  recordButton.addEventListener("click", () => {
    if (recorder && recorder.state === "recording") stopRecording();
    else if (!audioBlob) startRecording();
    else status.textContent = "Appuyez sur « Recommencer » pour réaliser un nouvel enregistrement.";
  });
  retryButton.addEventListener("click", () => {
    resetRecording();
    feedback.textContent = "";
  });

  sendButton.addEventListener("click", async () => {
    if (!audioBlob) return;
    if (!supabase) {
      feedback.textContent = "Le site n’est pas encore connecté à Supabase. La configuration sera nécessaire avant l’envoi.";
      return;
    }
    if (elapsed < 1) {
      feedback.textContent = "Enregistrez au moins une seconde de message avant l’envoi.";
      return;
    }
    sendButton.disabled = true;
    retryButton.disabled = true;
    recordButton.disabled = true;
    feedback.textContent = "Envoi de votre message…";
    const rawName = $("guestName").value.trim();
    const safeName = rawName || "Invité";
    const ext = audioBlob.type.includes("mp4") ? "m4a" : "webm";
    const path = `${new Date().toISOString().slice(0,10)}/${crypto.randomUUID()}.${ext}`;
    try {
      const { error: uploadError } = await supabase.storage.from("voice-messages").upload(path, audioBlob, {
        contentType: audioBlob.type || "audio/webm",
        upsert: false
      });
      if (uploadError) throw new Error(`Échec du dépôt audio : ${uploadError.message}`);
      const { error: insertError } = await supabase.from("voice_messages").insert({
        guest_name: safeName,
        audio_path: path,
        duration_seconds: Math.max(1, Math.round(elapsed))
      });
      if (insertError) throw new Error(`Le fichier audio a été déposé, mais son enregistrement dans la liste a échoué : ${insertError.message}`);
      feedback.textContent = "Merci ! Votre message a bien été envoyé.";
      resetRecording();
      $("guestName").value = "";
      status.textContent = "Votre message a été transmis aux mariés.";
    } catch (err) {
      feedback.textContent = err.message || "Une erreur est survenue pendant l’envoi. Réessayez.";
      sendButton.disabled = false;
      retryButton.disabled = false;
    } finally {
      recordButton.disabled = false;
    }
  });

  updateTimer();
})();
