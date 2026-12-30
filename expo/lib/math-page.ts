import katex from "katex";
// Only maths, generated locally: this page loads no scripts, fonts or services from the internet.
export function mathPage(text:string,color:string,background:string):string {
 const escape=(s:string)=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
 let out="",cursor=0;
 for(const match of text.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g)) {
  out+=escape(text.slice(cursor,match.index));
  out+=katex.renderToString(match[1]??match[2]??"",{output:"mathml",displayMode:!!match[1],throwOnError:false});
  cursor=match.index+match[0].length;
 }
 out+=escape(text.slice(cursor));
 return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;color:${color};background:${background};font:15px/24px system-ui;white-space:pre-wrap;overflow-wrap:anywhere}math[display=block]{margin:12px 0;max-width:100%;overflow:auto}annotation{display:none}</style></head><body>${out}</body></html>`;
}
