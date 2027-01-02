import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const S='https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/2026/segments/0/leaguedefaults/3?view=kona_player_info';
const wl=JSON.parse(readFileSync('data/weekly-lineups.json')).weeks;
const ids=[...new Set(Object.values(wl).flatMap(w=>Object.keys(w).map(Number)))];
const add=[];for(let w=1;w<=17;w++)add.push('112026'+w);
const out={};
for(let i=0;i<ids.length;i+=40){
  const f={players:{filterIds:{value:ids.slice(i,i+40)},filterStatsForTopScoringPeriodIds:{value:17,additionalValue:add}}};
  const r=await fetch(S,{headers:{'x-fantasy-filter':JSON.stringify(f)}});
  if(!r.ok){console.log('HTTP',r.status,(await r.text()).slice(0,300));break;}
  const d=await r.json();
  for(const p of d.players){const q=p.player;out[q.id]={n:q.fullName,t:q.proTeamId,pos:q.defaultPositionId,s:(q.stats||[]).filter(x=>x.statSplitTypeId===1&&x.seasonId===2026).map(x=>[x.scoringPeriodId,x.statSourceId,x.stats,x.externalId])};}
}
console.log('SPIELER',ids.length,Object.keys(out).length,'mit Statistik',Object.values(out).filter(p=>p.s.length).length);
const emit=(name,o)=>{const b=gzipSync(JSON.stringify(o),{level:9}).toString('base64');console.log('BEGIN '+name+' '+b.length);for(let i=0;i<b.length;i+=8000)console.log('D:'+b.slice(i,i+8000));console.log('END '+name);};
emit('stats',out);
const sb=await (await fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=2&week=16')).json();
const plays={};
for(const e of sb.events){
  const all=[];
  for(let pg=1;pg<6;pg++){
    const r=await fetch(`https://sports.core.api.espn.com/v2/sports/football/leagues/nfl/events/${e.id}/competitions/${e.id}/plays?limit=300&page=${pg}`);
    if(!r.ok){console.log('plays',e.id,r.status);break;}
    const d=await r.json(); all.push(...d.items);
    if(pg>=d.pageCount)break;
  }
  plays[e.id]={name:e.shortName,date:e.date,teams:e.competitions[0].competitors.map(c=>[c.team.id,c.team.abbreviation,c.score,c.homeAway]),
   p:all.map(x=>({w:x.wallclock,q:x.period?.number,c:x.clock?.displayValue,ty:x.type?.text,y:x.statYardage,s:x.scoringPlay,h:x.homeScore,a:x.awayScore,tx:x.text,tm:(x.team?.$ref||'').match(/teams\/(\d+)/)?.[1],pp:(x.participants||[]).map(a=>[a.type,(a.athlete?.$ref||'').match(/athletes\/(\d+)/)?.[1]])}))};
}
console.log('SPIELE',Object.values(plays).map(p=>p.name+':'+p.p.length).join(' '));
emit('plays',plays);
