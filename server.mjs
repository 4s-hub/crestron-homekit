import http from "node:http";
import {readFile, readFileSync} from "node:fs";
import {createPrivateKey, createPublicKey, sign, constants} from "node:crypto";
import {spawn} from "node:child_process";
import {fileURLToPath} from "node:url";
import {promisify} from "node:util";

const file = promisify(readFile);
const key = createPrivateKey(process.env.SIGNING_KEY_PATH
  ? readFileSync(process.env.SIGNING_KEY_PATH) : process.env.SIGNING_KEY_PEM);
if (key.asymmetricKeyType !== "rsa" || key.asymmetricKeyDetails.modulusLength !== 2048)
  throw new Error("Set the original 2048-bit RSA signing key for your deployed CLZ.");
const publicKey = createPublicKey(key).export({format:"jwk"});
const expectedModulus = "jAyCZiW1CdpVVQfVHMnE9KeJazWDtkNu+qkfZKFjaxBVjenntQBBXdMrizwshGlw1xA0nCtNjWc6BzVB6p1d+EJqqVWOJdEa2Ec+GS5IVCsOoMI69geQ2MJCObc4XXFhoA7GAsXzLGNDwY1IbLcUvdmRRC054G9Rz4s5FXn4tJ+GLqJEP6xvL9LmLcV6oa/HK8bYE9qzkPmrPz4jBGbMXdoneP+4KF6CIe20KStyCSWd/guBdv4NvTP5Hx19ZPmhTuwclvbAKBPWC9/CCKd55PXuIUtgkcJCfJzIkgbxTP95GIKXHJrPPVbzpIc900qPVblX2IEeKJv4EclOeFVJdQ==";
if (publicKey.n !== Buffer.from(expectedModulus, "base64").toString("base64url") || publicKey.e !== "AQAB")
  throw new Error("Signing PEM does not match the CP4-HomeKit-Final-Modules public key.");

const staticPaths = new Map([["/", "index.html"], ["/index.html","index.html"], ["/config.js","config.js"], ["/form.js","form.js"]]);
const renderer = fileURLToPath(new URL("./certificate.py",import.meta.url));
function render(data) {
  return new Promise((resolve,reject) => {
    const child = spawn(process.env.PYTHON || "python3",[renderer],{
      stdio:["pipe","pipe","ignore"], timeout:30000, killSignal:"SIGKILL",
      env:{...Object.fromEntries(["PATH","SystemRoot","WINDIR","TEMP","TMP"].filter(k => process.env[k]).map(k => [k,process.env[k]])), PYTHONUTF8:"1", LANG:"C.UTF-8"}
    });
    const chunks = [];
    child.stdout.on("data", chunk => chunks.push(chunk));
    child.on("error",reject);
    child.stdin.on("error",reject);
    child.on("close", code => code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error("PDF creation failed")));
    child.stdin.end(JSON.stringify(data));
  });
}
function validate(input) {
  const result = {};
  for (const [field, limit] of Object.entries({name:120, project:160, serial:64, notes:2000})) {
    const raw = input?.[field] ?? (field === "notes" ? "" : null);
    if (typeof raw !== "string" || raw.length > limit) return null;
    const value = raw.replace(/\r\n?/g,"\n").trim();
    if ((!value && field !== "notes") || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)) return null;
    result[field] = value;
  }
  if (!/^[a-zA-Z0-9-]+$/.test(result.serial)) return null;
  result.serial = result.serial.toUpperCase();
  const offset = input.utcOffsetMinutes;
  if (!Number.isInteger(offset) || Math.abs(offset) > 14 * 60) return null;
  result.utcOffsetMinutes = offset;
  return result;
}
let active = 0;
http.createServer(async (req,res) => {
  const json = (status,body) => { res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}); res.end(JSON.stringify(body)); };
  try {
    if (req.method === "GET" && staticPaths.has(req.url)) {
      const name = staticPaths.get(req.url);
      const bytes = await file(new URL("./docs/"+name,import.meta.url));
      res.writeHead(200,{"Content-Type": name.endsWith(".js") ? "text/javascript" : "text/html; charset=utf-8"});
      return res.end(bytes);
    }
    if (req.url !== "/api/license") return json(404,{error:"Unknown path."});
    if (process.env.FORM_ORIGIN && req.headers.origin === process.env.FORM_ORIGIN) {
      res.setHeader("Access-Control-Allow-Origin",process.env.FORM_ORIGIN);
      res.setHeader("Vary","Origin");
      res.setHeader("Access-Control-Allow-Headers","Content-Type");
      res.setHeader("Access-Control-Allow-Methods","POST, OPTIONS");
    }
    if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
    if (req.method !== "POST") return json(405,{error:"Use POST."});
    if (req.headers["content-type"]?.split(";")[0] !== "application/json") return json(415,{error:"Expected JSON."});
    let size = 0; const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 20000) return json(413,{error:"Form too large."});
      chunks.push(chunk);
    }
    let input;
    try { input = JSON.parse(Buffer.concat(chunks)); } catch { return json(400,{error:"Invalid JSON."}); }
    const data = validate(input);
    if (!data) return json(400,{error:"Check the required fields, serial number and field lengths."});
    if (active >= 4) return json(503,{error:"Service busy. Submit again shortly."});
    active++;
    try {
      data.key = sign("sha256", Buffer.from("CP4-HOMEKIT-V2|"+data.serial),{key,padding:constants.RSA_PKCS1_PADDING}).toString("base64");
      const pdf = await render(data);
      return json(200,{serial:data.serial,key:data.key,pdf:pdf.toString("base64")});
    } finally { active--; }
  } catch { return json(500,{error:"PDF creation failed. Check the service configuration."}); }
}).listen(Number(process.env.PORT || 3000));
