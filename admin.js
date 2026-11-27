(() => {
 const $ = id => document.getElementById(id);
 const configured = window.SUPABASE_URL && window.SUPABASE_ANON_KEY &&
   !window.SUPABASE_URL.includes("COLLER_ICI") && !window.SUPABASE_ANON_KEY.includes("COLLER_ICI");
 const client = configured && window.supabase?.createClient
   ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY) : null;
 const loginPanel = $("loginPanel"), messagesPanel = $("messagesPanel");
 if (!client) $("loginFeedback").textContent = "Configurez d’abord config.js avec l’URL et la clé publique Supabase.";
 async function loadMessages() {
   $("messages").textContent = "Chargement…";
   const { data, error } = await client.from("voice_messages").select("id,guest_name,audio_path,duration_seconds,created_at").order("created_at",{ascending:false});
   if (error) { $("messages").textContent = `Erreur de lecture : ${error.message}`; return; }
   $("messages").innerHTML = "";
   if (!data.length) { $("messages").textContent = "Aucun message pour le moment."; return; }
   for (const item of data) {
     const { data: signed, error: signError } = await client.storage.from("voice-messages").createSignedUrl(item.audio_path, 86400);
     const article = document.createElement("article"); article.className = "message-item";
     const title = document.createElement("p");
     title.textContent = `${item.guest_name || "Invité"} · ${item.duration_seconds || 0} s · ${new Date(item.created_at).toLocaleString("fr-FR")}`;
     article.appendChild(title);
     if (signError) { const p=document.createElement("p"); p.textContent=`Audio indisponible : ${signError.message}`; article.appendChild(p); }
     else { const audio=document.createElement("audio"); audio.controls=true; audio.src=signed.signedUrl; article.appendChild(audio); }
     $("messages").appendChild(article);
   }
 }
 $("loginButton").addEventListener("click", async () => {
   if (!client) return;
   $("loginFeedback").textContent = "Connexion…";
   const { error } = await client.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
   if (error) { $("loginFeedback").textContent = error.message; return; }
   loginPanel.hidden=true; messagesPanel.hidden=false; await loadMessages();
 });
 $("refreshButton").addEventListener("click", loadMessages);
 $("logoutButton").addEventListener("click", async () => { await client.auth.signOut(); messagesPanel.hidden=true; loginPanel.hidden=false; });
})();
