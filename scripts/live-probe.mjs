const out=await Promise.all(Array.from({length:17},async(_,i)=>{
  const d=await (await fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=2&week='+(i+1))).json();
  return d.events.map(e=>[i+1,e.id,e.date,e.competitions[0].competitors.map(c=>c.team.abbreviation+':'+c.score+':'+c.homeAway[0]).join(',')].join(' '));
}));
for(const l of out.flat())console.log('E:'+l);
