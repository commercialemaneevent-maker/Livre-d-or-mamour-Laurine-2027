(() => {
 const $=id=>document.getElementById(id); let db;
 function init(){
   if(!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_ANON_KEY ||
      window.SUPABASE_URL.startsWith("COLLER_") || window.SUPABASE_ANON_KEY.startsWith("COLLER_"))
     throw new Error("Configurez d’abord config.js.");
   db=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
 }
 function status(t){$("admin-status").textContent=t;}
 async function load(){
   status("Chargement des messages…"); $("messages").replaceChildren();
   const {data,error}=await db.from("voice_messages").select("id,guest_name,audio_path,duration_seconds,created_at").order("created_at",{ascending:false});
   if(error){status(`Impossible de lire les messages : ${error.message}`);return;}
   if(!data.length){status("Aucun message pour le moment.");return;}
   status(`${data.length} message(s)`);
   for(const item of data){
     const row=document.createElement("section"); row.className="message-item";
     const title=document.createElement("strong"); title.textContent=item.guest_name || "Invité sans prénom";
     const detail=document.createElement("p"); detail.textContent=`${item.duration_seconds || 0} seconde(s) · ${new Date(item.created_at).toLocaleString("fr-FR")}`;
     const audio=document.createElement("audio"); audio.controls=true; audio.preload="none";
     const {data:link,error:linkError}=await db.storage.from(window.AUDIO_BUCKET||"voice-messages").createSignedUrl(item.audio_path,86400);
     if(linkError){detail.textContent += ` · Audio indisponible : ${linkError.message}`;}
     else audio.src=link.signedUrl;
     row.append(title,detail); if(audio.src) row.append(audio); $("messages").append(row);
   }
 }
 $("login").addEventListener("click",async()=>{
   try{init(); const {error}=await db.auth.signInWithPassword({email:$("email").value,password:$("password").value});
     if(error) throw error; $("login-panel").hidden=true; $("messages-panel").hidden=false; await load();
   }catch(e){alert(`Connexion impossible : ${e.message}`);}
 });
 $("refresh").addEventListener("click",load);
 $("logout").addEventListener("click",async()=>{await db.auth.signOut();$("messages-panel").hidden=true;$("login-panel").hidden=false;});
})();
