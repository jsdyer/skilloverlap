export function compare(a,b,skills,threshold,mode) {
  const pairs=skills.map((s,i)=>({...s,a:a.values[i],b:b.values[i],gap:b.values[i]-a.values[i]}));
  const common=pairs.filter(p=>Math.min(p.a,p.b)>=threshold);
  const ranked={
    shared: [common,p=>Math.min(p.a,p.b)],
    gap: [pairs,p=>Math.abs(p.gap)],
    gain: [pairs.filter(p=>p.gap>0),p=>p.gap],
    all: [pairs,p=>Math.max(p.a,p.b)]
  }[mode];
  if(!ranked)throw Error("Unknown comparison");
  const [rows,rank]=ranked;
  rows.sort((x,y)=>rank(y)-rank(x)||x.name.localeCompare(y.name));
  return {common:common.length,rows};
}
export function neighbours(a,roles,n){
  return roles.filter(r=>r.code!==a.code).map(r=>({
    role:r, distance:r.values.reduce((sum,x,i)=>sum+Math.abs(x-a.values[i]),0)/r.values.length
  })).sort((x,y)=>x.distance-y.distance||x.role.name.localeCompare(y.role.name)).slice(0,n);
}
export function resolve(roles,code,fallback){
  return roles.find(r=>r.code===code)||roles.find(r=>r.code===fallback)||roles[0];
}
export function filter(roles,query) {
  const terms=query.toLowerCase().trim().split(/\s+/);
  return roles.filter(r=>terms.every(q=>(r.name+" "+r.code).toLowerCase().includes(q)));
}
export function validation(payload){
  if(!Array.isArray(payload?.results)||!payload.results.length||!Number.isFinite(Date.parse(payload.fetchedAt)))return false;
  return payload.results.every(r=>typeof r?.name==="string" && r.name.trim() && Number.isFinite(r.importance)&&r.importance>=0&&r.importance<=100);
}
