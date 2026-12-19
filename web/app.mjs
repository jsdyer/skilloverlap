import {compare,filter,neighbours,resolve,validation} from "./model.mjs";
import {settings} from "./config.mjs";

const $=id=>document.getElementById(id);
const create=(tag,text,cls)=>{
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  if(cls)el.className=cls;
  return el;
};
const action=(label,fn)=>{
  const el=create("button",label);
  el.type="button";el.addEventListener("click",fn);return el;
};
const link=(url,label)=>{const el=create("a",label);el.href=url;return el};
const source=role=>"https://www.onetonline.org/link/details/"+role.code;
const status={
  missing:"Live O*NET access is not configured yet.",
  rejected:"O*NET Web Services declined the service credential.",
  quota:"The O*NET request limit has been reached.",
  limited:"Too many requests. Try again later.",
  upstream:"The O*NET service is unavailable.",
  invalid:"The live data could not be verified."
};
function setup(data){
  const {skills,roles}=data;
  if(!roles?.length||!skills?.length)throw Error("No profiles");
  const choices=[$("left"),$("right")];
  const params=new URLSearchParams(location.hash.slice(1));
  const profile=i=>resolve(roles,choices[i].value,settings.initial[i]);
  let request,which;
  for(const [i,el] of choices.entries()){
    for(const role of roles)el.add(new Option(role.name,role.code));
    el.value=resolve(roles,params.get(i?"b":"a"),settings.initial[i]).code;
    el.onchange=draw;
  }
  const min=$("threshold");
  min.value=/^([0-9]{1,2}|100)$/.test(params.get('cut'))?params.get('cut'):settings.threshold;
  if([...$("mode").options].some(o=>o.value===params.get('sort')))$("mode").value=params.get('sort');
  $("edition").textContent="O*NET "+data.version+" · "+data.month+" · "+roles.length+" jobs";
  for(const [name,a,b] of settings.presets){
    if([a,b].every(code=>roles.some(r=>r.code===code)))$("pairs").append(action(name,()=>{
      choices[0].value=a;choices[1].value=b;draw();
    }));
  }
  function find(){
    const list=filter(roles,$("search").value);
    $("matches").textContent=list.length+" occupations";
    $("choices").replaceChildren(...list.map(r=>action(r.name+" · "+r.code,()=>{
      choices[which].value=r.code;$("picker").close();draw();choices[which].focus();
    })));
  }
  $("search").oninput=find;
  ["findA","findB"].forEach((id,i)=>$(id).onclick=()=>{
    which=i;$("findtitle").textContent="Choose job "+(i?"B":"A");
    $("search").value="";find();$("picker").showModal();$("search").focus();
  });
  $("swap").onclick=()=>{const a=profile(0).code;choices[0].value=profile(1).code;choices[1].value=a;draw()};
  $("print").onclick=()=>window.print();
  min.oninput=$("mode").onchange=graph;
  $("common").onclick=()=>{$("mode").value="shared";graph();$("mode").focus()};
  function graph(){
    const a=profile(0),b=profile(1),cut=Number(min.value),sort=$("mode").value;
    const {common,rows}=compare(a,b,skills,cut,sort);
    $("permalink").href="#"+new URLSearchParams({a:a.code,b:b.code,cut,sort});
    $("score").textContent=common+" of "+skills.length;
    $("readout").textContent="skills score at least "+cut+" for both jobs."+(a===b?" You’ve selected the same job twice.":"");
    $("matrix").replaceChildren();
    if(!rows.length)$("matrix").append(create("p",sort==="shared"?"Lower the minimum score to see shared skills.":"No skills scored higher in B. Try another view."));
    for(const s of rows){
      const entry=create("details"), summary=create("summary");
      summary.append(create("strong",s.name));
      const both=create("div",undefined,"tracks");
      for(const k of ["a","b"]){
        const line=create("div",undefined,k),bar=create("span"),fill=create("i");
        line.append(create("b",k.toUpperCase()),bar,create("b",s[k]));
        fill.style.width=s[k]+"%";bar.append(fill);both.append(line);
      }
      const delta=create("b",(s.gap>0?"+":"")+s.gap,"change");
      delta.setAttribute("aria-label","B minus A in points "+s.gap);
      summary.append(both,delta);
      const note=create("p",s.text+" ");
      note.append(link("https://www.onetonline.org/find/descriptor/result/"+s.id,"O*NET descriptor "+s.id));
      entry.append(summary,note);$("matrix").append(entry);
    }
  }
  function draw(){
    request?.abort();request=null;$("feedback").textContent="";$("live").replaceChildren();
    const a=profile(0),b=profile(1);
    $("tasks").replaceChildren();
    [a,b].forEach((r,i)=>{
      const letter=i?"B":"A",anchor=$("source"+letter);
      choices[i].title=r.name;
      choices[i].parentElement.dataset.title=r.name.length>26?r.name:"";
      anchor.href=source(r);anchor.textContent=r.code+" · "+r.date;
      const block=create("div");
      block.append(create("h3",letter+" · "+r.name));
      if(!r.tasks.length)block.append(create("p","No tasks marked Core in this edition."));
      for(const [id,text,date] of r.tasks){
        const p=create("p",text+" ");
        p.append(link(source(r)+"#Tasks","Task "+id+" · "+date));
        block.append(p);
      }
      $("tasks").append(block);
    });
    $("suggestions").replaceChildren(...neighbours(a,roles,settings.suggestions).map(({role,distance})=>{
      const btn=action("",()=>{choices[1].value=role.code;draw();choices[1].focus()});
      btn.append(create("span",role.name),create("b",distance.toFixed(1)));return btn;
    }));
    graph();
  }
  async function online(i){
    request?.abort();const controller=new AbortController();request=controller;
    const r=profile(i),label=r.name+" · ";
    $("feedback").textContent=label+"Checking O*NET Web Services…";$("live").replaceChildren();
    const timer=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch(settings.endpoint+"?code="+encodeURIComponent(r.code),{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"});
      const data=await response.json();
      if(request!==controller)return;
      if(controller.signal.aborted)throw Error("Timeout");
      if(!response.ok||!validation(data)){
        const message=Object.hasOwn(status,data?.error?.code)?status[data.error.code]:status.invalid;
        $("feedback").textContent=label+message+" Saved ratings remain available.";return;
      }
      $("feedback").textContent=label+"Live importance · "+data.fetchedAt+(data.truncated?" · Partial result":"");
      for(const s of data.results){
        const row=create("div");row.append(create("span",s.name),create("b",s.importance));$("live").append(row);
      }
    }catch{
      if(request===controller)$("feedback").textContent=label+"Live check unavailable. Saved ratings remain available.";
    }finally{clearTimeout(timer)}
  }
  $("onlineA").onclick=()=>online(0);$("onlineB").onclick=()=>online(1);
  draw();$("loading").hidden=true;$("workspace").hidden=false;
}
fetch("./skills.json").then(r=>r.json()).then(setup).catch(()=>{
  $("loading").textContent="The saved profiles could not be opened. Reload the page or use the O*NET source below.";
});
