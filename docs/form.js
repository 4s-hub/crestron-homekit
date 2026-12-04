const el = id => document.getElementById(id);
let downloadUrl;
function clearResult() {
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = undefined;
  el("result").hidden = true;
  el("download").removeAttribute("href");
  el("key").value = "";
}
el("form").addEventListener("input", () => { clearResult(); el("status").textContent = ""; });
el("form").addEventListener("submit", async event => {
  event.preventDefault();
  clearResult();
  const fields = Object.fromEntries(new FormData(el("form")));
  fields.utcOffsetMinutes = -new Date().getTimezoneOffset();
  el("form").inert = true;
  el("submit").disabled = true;
  el("status").textContent = "Creating license PDF…";
  try {
    const response = await fetch(window.licenseEndpoint, {
      method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(fields)
    });
    if (!response.headers.get("Content-Type")?.includes("application/json"))
      throw new Error("Check the license service URL in config.js.");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not issue license.");
    const bytes = Uint8Array.from(atob(data.pdf), c => c.charCodeAt(0));
    downloadUrl = URL.createObjectURL(new Blob([bytes], {type:"application/pdf"}));
    el("download").href = downloadUrl;
    el("download").download = projectPdfName(fields.project);
    el("key").value = data.key;
    el("result").hidden = false;
    el("download").click();
    el("status").textContent = "Your PDF is ready.";
  } catch (error) { el("status").textContent = error.message; }
  finally { el("form").inert = false; el("submit").disabled = false; }
});
el("copy").onclick = async () => {
  try { await navigator.clipboard.writeText(el("key").value); el("status").textContent = "License key copied."; }
  catch { el("key").select(); el("status").textContent = "Key selected. Use Copy."; }
};

function projectPdfName(project) {
  const name = project.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
    .slice(0, 100).replace(/[. ]+$/, "");
  return (name || "Project") + " Key.pdf";
}

async function showModuleDownloads() {
  const count = el("module-count");
  try {
    const response = await fetch("https://api.github.com/repos/4s-hub/crestron-homekit/releases/tags/installer", {referrerPolicy: "no-referrer"});
    if (!response.ok) throw new Error();
    const release = await response.json();
    const zip = release.assets.find(asset => asset.name === "Download-Modules.zip");
    if (!zip || !Number.isSafeInteger(zip.download_count) || zip.download_count < 0)
      throw new Error();
    el("module-download").href = "https://github.com/4s-hub/crestron-homekit/releases/download/installer/Download-Modules.zip";
    count.textContent = "GitHub release downloads: " + zip.download_count.toLocaleString();
  } catch {
    count.textContent = "";
  }
}
showModuleDownloads();
