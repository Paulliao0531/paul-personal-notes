
"use strict";
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");

const password=process.env.NOTES_PASSWORD;
if (!password) throw Error("Set NOTES_PASSWORD before starting the shared server.");
const store=path.resolve(process.env.NOTES_DATA || path.join(__dirname,"shared-notes.json"));
const host=process.env.NOTES_HOST || "127.0.0.1";
const port=Number(process.env.NOTES_PORT || 8765);
const allowedAuth=Buffer.from("Basic "+Buffer.from("notes:"+password).toString("base64"));
const assets=new Map([
  ["/",["index.html","text/html; charset=utf-8"]],
  ["/index.html",["index.html","text/html; charset=utf-8"]],
  ["/notes-icon.png",["notes-icon.png","image/png"]]
]);
const maxBytes=16*1024*1024;
function validChanges(input) {
  return input && Array.isArray(input.notes) && Array.isArray(input.deleted) &&
    input.notes.every(note => note && typeof note.id==="string" && typeof note.title==="string" &&
      typeof note.body==="string" && typeof note.pinned==="boolean" &&
      Number.isFinite(note.updated) && Math.abs(note.updated)<=8640000000000000) &&
    input.deleted.every(entry => Array.isArray(entry) && typeof entry[0]==="string" && Number.isFinite(entry[1]));
}
function merge(input) {
  const previous=fs.existsSync(store) ? JSON.parse(fs.readFileSync(store,"utf8")) : {notes:[],deleted:[]};
  const records=new Map(previous.notes.map(note=>[note.id,note]));
  const deleted=new Map(previous.deleted);
  for (const [id,time] of input.deleted) {
    if (time >= (records.get(id)?.updated ?? -Infinity) && time > (deleted.get(id) ?? -Infinity)) {
      deleted.set(id,time);
      records.delete(id);
    }
  }
  for (const note of input.notes) {
    if (note.updated > Math.max(records.get(note.id)?.updated ?? -Infinity,deleted.get(note.id) ?? -Infinity)) {
      deleted.delete(note.id);
      records.set(note.id,note);
    }
  }
  const next={notes:[...records.values()],deleted:[...deleted]};
  const output=JSON.stringify(next);
  if (output!==JSON.stringify(previous)) {
    const temporary=store+".tmp";
    fs.writeFileSync(temporary,output,{mode:0o600});
    fs.renameSync(temporary,store);
  }
  return output;
}
http.createServer(async (req,res)=>{
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  const auth=Buffer.from(req.headers.authorization || "");
  if (auth.length!==allowedAuth.length || !crypto.timingSafeEqual(auth,allowedAuth)) {
    res.writeHead(401,{"WWW-Authenticate":'Basic realm="Personal Notes"'});
    return res.end();
  }
  const pathname=new URL(req.url,"http://localhost").pathname;
  try {
    if (pathname==="/api/notes") {
      res.setHeader("Content-Type","application/json");
      if (req.method==="GET") return res.end(fs.existsSync(store) ? fs.readFileSync(store,"utf8") : '{"notes":[],"deleted":[]}');
      if (req.method!=="POST") return res.writeHead(405).end();
      if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] ?? "")) return res.writeHead(415).end();
      const parts=[];
      let bytes=0;
      for await (const chunk of req) {
        bytes+=chunk.length;
        if (bytes>maxBytes) return res.writeHead(413).end();
        parts.push(chunk);
      }
      let input;
      try { input=JSON.parse(Buffer.concat(parts).toString("utf8")); }
      catch { return res.writeHead(400).end(); }
      if (!validChanges(input)) return res.writeHead(400).end();
      return res.end(merge(input));
    }
    const asset=assets.get(pathname);
    if (!asset || req.method!=="GET") return res.writeHead(404).end();
    res.setHeader("Content-Type",asset[1]);
    res.end(fs.readFileSync(path.join(__dirname,asset[0])));
  } catch (error) {
    console.error(error.message);
    res.writeHead(500).end();
  }
}).listen(port,host,()=>console.log("Notes server listening on "+host+":"+port));

