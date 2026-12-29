import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {readFileSync,lstatSync,readdirSync} from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";

// Only the reviewed public Firebase web identifier, in its existing locations.
// Updating this fingerprint or the paths requires a new security review.
const publicFingerprint="e9ee16ac7075f4990ec7e04c0ef28ac81f9d20e9a982bafaa2a626948d22e377";
const reviewed=new Set(["mapa/firebase-config.js","backend/lib/account-service.js","backend/lib/mercadopago-orders-service.js","backend/staging-worker.js","backend/tests/account-service.test.js","backend/tests/staging-build.test.js","scripts/build-staging.mjs"]);
export function sensitiveFilename(path){
  return /(?:^|\/)(?:\.env(?:\..*)?|\.dev\.vars(?:\..*)?|\.wrangler(?:\/.*)?|[^/]*\.(?:pem|p12|pfx|jks|keystore|key)|[^/]*(?:service[-_]?account|firebase-adminsdk|credentials)[^/]*\.json)$/i.test(path);
}
export function inspectSource(path,source){
  const problems=[];
  if(sensitiveFilename(path))problems.push("credential-file");
  for(const key of source.match(/AIza[A-Za-z0-9_-]{35}/g)||[]){
    if(!reviewed.has(path)||createHash("sha256").update(key).digest("hex")!==publicFingerprint)problems.push("unreviewed-google-key");
  }
  if(/-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----(?:\s|\\n)*[A-Za-z0-9+/=]{32,}/.test(source))problems.push("private-key-material");
  if(/\b(?:APP_USR|TEST)-\d{8,}-[A-Za-z0-9_-]{20,}/.test(source))problems.push("payment-token");
  if(/(?:FIREBASE_SERVICE_ACCOUNT_JSON|MP_SANDBOX_ACCESS_TOKEN|MP_SANDBOX_WEBHOOK_SECRET|CLOUDFLARE_API_TOKEN)\s*[:=]\s*["'][A-Za-z0-9_-]{30,}["']/.test(source)&&!path.includes("/tests/"))problems.push("literal-server-secret");
  return [...new Set(problems)];
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.env.ELESFIT_STAGING_BETA_END&&process.env.ELESFIT_STAGING_BETA_END.trim()!==""&&process.env.ELESFIT_ENVIRONMENT!=="staging"){
    console.error("ELESFIT_STAGING_BETA_END is forbidden outside staging");
    process.exitCode=1;
  } else {
    const root=process.argv.includes("--native-web")?"native/www":null;
    function collect(dir){
      const stat=lstatSync(dir);
      if(stat.isSymbolicLink()||!stat.isDirectory()&&!stat.isFile())throw Error("Unsupported native web input");
      if(stat.isFile())return [dir];
      if(sensitiveFilename(dir))throw Error("Credential directory in native web input");
      return readdirSync(dir).flatMap(name=>collect(path.join(dir,name)));
    }
    const files=root?collect(root):execFileSync("git",["ls-files","-z"]).toString().split("\0").filter(Boolean);
    let count=0;
    for(const path of files){
      const data=readFileSync(path);
      const findings=inspectSource(path,data.includes(0)?"":data.toString("utf8"));
      for(const finding of findings){console.error(`${path}: ${finding}`);count++;}
    }
    console.log(`Credential boundary: ${count} finding(s) across ${files.length} ${root?"native web":"tracked"} files`);
    if(count)process.exitCode=1;
  }
}
