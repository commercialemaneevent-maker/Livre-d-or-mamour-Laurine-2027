(() => {
  const $ = (id) => document.getElementById(id);
  const recordBtn = $("record-button"), stopBtn = $("stop-button");
  const retryBtn = $("retry-button"), sendBtn = $("send-button");
  const status = $("record-status"), timer = $("timer"), feedback = $("feedback");
  const previewPanel = $("preview-panel"), audioPreview = $("audio-preview");
  let supabaseClient, recorder, chunks = [], audioBlob = null, audioUrl = null;
  let stream = null, startedAt = 0, ticker = null, elapsedSeconds = 0;

  function setFeedback(message, isError=false) {
    feedback.textContent = message;
    feedback.classList.toggle("error", isError);
  }
  function setTimer(seconds) {
    const m = String(Math.floor(seconds / 60)).padStart(2,"0");
    const s = String(seconds % 60).padStart(2,"0");
    timer.textContent = `${m}:${s}`;
  }
  function cleanPreview() {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = null; audioBlob = null; chunks = [];
    audioPreview.removeAttribute("src");
    previewPanel.hidden = true;
  }
  function stopTracks() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
  function client() {
    if (supabaseClient) return supabaseClient;
    if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_ANON_KEY ||
        window.SUPABASE_URL.startsWith("COLLER_") || window.SUPABASE_ANON_KEY.startsWith("COLLER_")) {
      throw new Error("La connexion Supabase n’est pas encore configurée dans config.js.");
    }
    supabaseClient = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    return supabaseClient;
  }
  function supportedMime() {
    const choices = ["audio/webm;codecs=opus","audio/webm","audio/mp4"];
    return choices.find(type => window.MediaRecorder && MediaRecorder.isTypeSupported(type)) || "";
  }

  recordBtn.addEventListener("click", async () => {
    setFeedback("");
    cleanPreview();
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setFeedback("L’enregistrement audio n’est pas pris en charge par ce navigateur. Essayez avec Safari ou Chrome à jour.", true);
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:true});
      const mimeType = supportedMime();
      recorder = new MediaRecorder(stream, mimeType ? {mimeType} : undefined);
      chunks = [];
      recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      recorder.onerror = () => setFeedback("Une erreur est survenue pendant l’enregistrement. Réessayez.", true);
      recorder.onstop = () => {
        clearInterval(ticker); stopTracks();
        const type = recorder.mimeType || "audio/webm";
        audioBlob = new Blob(chunks, {type});
        if (audioBlob.size === 0) {
          setFeedback("Aucun son n’a été capturé. Vérifiez l’autorisation du micro et recommencez.", true);
          return;
        }
        audioUrl = URL.createObjectURL(audioBlob);
        audioPreview.src = audioUrl;
        previewPanel.hidden = false;
        status.textContent = "Votre message est prêt à être écouté.";
        recordBtn.disabled = false; stopBtn.disabled = true;
      };
      recorder.start(500);
      startedAt = Date.now(); elapsedSeconds = 0;
      recordBtn.disabled = true; stopBtn.disabled = false;
      status.textContent = "Nous vous écoutons…";
      ticker = setInterval(() => {
        elapsedSeconds = Math.min(window.MAX_RECORDING_SECONDS || 180, Math.floor((Date.now()-startedAt)/1000));
        setTimer(elapsedSeconds);
        if (elapsedSeconds >= (window.MAX_RECORDING_SECONDS || 180)) stopRecording();
      }, 250);
    } catch (err) {
      stopTracks();
      setFeedback(err.name === "NotAllowedError" ? "L’accès au micro a été refusé. Autorisez le micro dans les réglages du navigateur." : `Impossible de démarrer le micro : ${err.message || "erreur inconnue"}`, true);
    }
  });

  function stopRecording() {
    if (recorder && recorder.state !== "inactive") {
      elapsedSeconds = Math.max(1, Math.floor((Date.now()-startedAt)/1000));
      clearInterval(ticker); setTimer(elapsedSeconds);
      recorder.stop();
    }
  }
  stopBtn.addEventListener("click", stopRecording);
  retryBtn.addEventListener("click", () => {
    cleanPreview(); setTimer(0); status.textContent = "Quand vous êtes prêt(e), appuyez sur le bouton pour commencer.";
    setFeedback(""); recordBtn.disabled = false; stopBtn.disabled = true;
  });

  sendBtn.addEventListener("click", async () => {
    if (!audioBlob) { setFeedback("Aucun enregistrement à envoyer.", true); return; }
    sendBtn.disabled = true; retryBtn.disabled = true; setFeedback("Envoi de votre message en cours…");
    try {
      const db = client();
      const duration = Math.max(1, Math.min(window.MAX_RECORDING_SECONDS || 180, elapsedSeconds));
      const extension = audioBlob.type.includes("mp4") ? "m4a" : "webm";
      const path = `${new Date().toISOString().slice(0,10)}/${crypto.randomUUID()}.${extension}`;
      const {error: uploadError} = await db.storage.from(window.AUDIO_BUCKET || "voice-messages")
        .upload(path, audioBlob, {contentType: audioBlob.type, upsert:false});
      if (uploadError) throw new Error(`Échec du dépôt audio : ${uploadError.message}`);
      const guestName = $("guest-name").value.trim() || null;
      const {error: insertError} = await db.from("voice_messages").insert({
        guest_name: guestName,
        audio_path: path,
        duration_seconds: duration
      });
      if (insertError) {
        // Le fichier est déjà déposé : signaler séparément l'échec de l'enregistrement de la ligne.
        throw new Error(`Le fichier audio a été envoyé, mais son enregistrement dans la liste a échoué : ${insertError.message}`);
      }
      setFeedback("Votre message a bien été envoyé. Merci pour ce souvenir !");
      previewPanel.hidden = true; $("guest-name").value = ""; cleanPreview();
      status.textContent = "Votre message a été transmis aux mariés.";
      recordBtn.disabled = false; setTimer(0);
    } catch (err) {
      setFeedback(err.message || "L’envoi a échoué. Vérifiez votre connexion puis réessayez.", true);
      sendBtn.disabled = false; retryBtn.disabled = false;
    }
  });
})();
