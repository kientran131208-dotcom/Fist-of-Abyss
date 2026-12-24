// A score names each glove combination explicitly. The three verbs are
// executable attack stages: opener, follow-up, and a stronger finisher.
// The order of the two sockets only changes hand poses.
const styles=[
  ["hook","bind","orbit","prison"],
  ["launch","spring","hammer","drill"],
  ["ember","pyre","rain","blast"],
  ["frost","prism","spikes","shatter"],
  ["spark","flash","web","storm"],
  ["quake","rift","tremor","stone"],
  ["phoenix","wings","rise","dive"],
  ["gravity","sink","collapse","stars"],
  ["tiger","pounce","claws","hunt"],
  ["rocket","salvo","cannon","jet"],
  ["solar","halo","judgment","sun"],
  ["shark","tide","bite","maelstrom"]
];
const moveType={},moveLabels={};
const moveNames=[
  ["Chain Lock","Chain Spin","Sky Net"],
  ["Launch","Hammerfall","Drill"],
  ["Flame Pillar","Fire Rain","Detonate"],
  ["Freeze","Ice Spikes","Shatter"],
  ["Flash","Volt Net","Thunderbolt"],
  ["Earthsplitter","Shockwave","Stone Pillar"],
  ["Spread Wings","Ascend","Dive"],
  ["Pull","Collapse","Meteor"],
  ["Pounce","Claw Flurry","Clone"],
  ["Barrage","Cannon","Rush"],
  ["Halo","Sun Pillar","Flare"],
  ["Tsunami","Bite","Whirlpool"]
];
for (const [row,[type,...moves]] of styles.entries()) moves.forEach((v,i)=>{
  moveType[v]=type;moveLabels[v]=moveNames[row][i];
});
const fusionBook=new Map();
function pairCode(a,b){return [a,b].sort().join("/")}
function registerPair(a,b,title,chain) {
  const key=pairCode(a,b),steps=chain.split(" ");
  const matches=new Set(steps.map(v=>moveType[v]));
  if(fusionBook.has(key)||steps.length!==3||!matches.has(a)||!matches.has(b)||matches.size!==(a===b?1:2))throw Error(title);
  fusionBook.set(key,{title,steps,a,b,key});
}
function score(type,entries) {
  for (const [partner,title,chain] of entries)registerPair(type,partner,title,chain);
}
score("hook",[
 ["hook","Thousand Chains","orbit bind prison"],
 ["launch","Siegebreaker","bind spring hammer"],
 ["ember","Hellfire Shackles","prison pyre blast"],
 ["frost","Frost Prison","orbit prism shatter"],
 ["spark","Soulbound Lightning","bind web storm"],
 ["quake","Mountain Chains","rift bind stone"],
 ["phoenix","Phoenix Snare","orbit wings dive"],
 ["gravity","Bottomless Abyss","prison sink collapse"],
 ["tiger","Soul Ripper","bind hunt claws"],
 ["rocket","Meteor Anchor","jet bind salvo"],
 ["solar","Solar Shackles","halo prison judgment"],
 ["shark","Deep Sea Anchor","orbit tide bite"]
]);
score("launch",[
 ["launch","Cannon Fists","spring hammer drill"],
 ["ember","Heartfire","pyre spring blast"],
 ["frost","Bonecrusher","prism spring hammer"],
 ["spark","Thunder Cannon","flash spring storm"],
 ["quake","Heavenfall","spring hammer tremor"],
 ["phoenix","Cloudpiercer","spring wings drill"],
 ["gravity","Gravity Reversal","sink spring collapse"],
 ["tiger","Sky Tiger","pounce spring claws"],
 ["rocket","Twin Cannons","drill jet cannon"],
 ["solar","Eclipse Hammer","spring halo hammer"],
 ["shark","Crushing Surf","tide spring bite"]
]);
score("ember",[
 ["ember","Nine Hells","rain pyre blast"],
 ["frost","Fire and Ice","prism pyre shatter"],
 ["spark","Thunderfire","web rain storm"],
 ["quake","Volcanic Awakening","rift pyre tremor"],
 ["phoenix","Phoenix Reborn","pyre rise dive"],
 ["gravity","Blackfire Nebula","sink rain collapse"],
 ["tiger","Crimson Tiger","pounce pyre hunt"],
 ["rocket","Rocket Salvo","salvo rain blast"],
 ["solar","Solar Inferno","halo pyre sun"],
 ["shark","Sea of Flames","tide rain bite"]
]);
score("frost",[
 ["frost","Absolute Zero","prism spikes shatter"],
 ["spark","Frozen Thunder","prism storm web"],
 ["quake","Avalanche","stone prism shatter"],
 ["phoenix","Frost Phoenix","wings prism dive"],
 ["gravity","Cold Star Burst","sink spikes shatter"],
 ["tiger","Snow Hunt","hunt prism claws"],
 ["rocket","Icebreaker Cannon","prism salvo cannon"],
 ["solar","Prismatic Ice","prism halo judgment"],
 ["shark","Arctic Hunt","maelstrom spikes bite"]
]);
score("spark",[
 ["spark","Lightning Convergence","flash web storm"],
 ["quake","Thunder Rift","web rift storm"],
 ["phoenix","Stormbird","rise flash dive"],
 ["gravity","Magnetic Storm","web sink storm"],
 ["tiger","Flash Claws","flash claws hunt"],
 ["rocket","Railgun","jet web cannon"],
 ["solar","Divine Judgment","halo storm judgment"],
 ["shark","Tempest Tide","tide web maelstrom"]
]);
score("quake",[
 ["quake","Worldbreaker","rift stone tremor"],
 ["phoenix","Phoenix Descent","rise dive rift"],
 ["gravity","Meteor Quake","stars sink tremor"],
 ["tiger","Tiger Roar","claws pounce rift"],
 ["rocket","Bunker Buster","jet rift salvo"],
 ["solar","Buried Sun","stone tremor sun"],
 ["shark","Ocean Rift","rift tide tremor"]
]);
score("phoenix",[
 ["phoenix","Twin Phoenixes","wings rise dive"],
 ["gravity","Death Star Phoenix","sink wings stars"],
 ["tiger","Tiger and Phoenix","pounce rise hunt"],
 ["rocket","Sonic Phoenix","rise jet dive"],
 ["solar","Sun Crow Rising","wings judgment sun"],
 ["shark","Fire Meets Tide","maelstrom rise bite"]
]);
score("gravity",[
 ["gravity","Cosmic Collapse","stars sink collapse"],
 ["tiger","Void Tiger","sink hunt collapse"],
 ["rocket","Dark Star Cannon","stars jet cannon"],
 ["solar","Total Eclipse","halo sink collapse"],
 ["shark","Abyssal Jaws","sink maelstrom bite"]
]);
score("tiger",[
 ["tiger","Night of Tigers","pounce claws hunt"],
 ["rocket","Rocket Claws","jet pounce claws"],
 ["solar","Sunlit Tiger","hunt halo sun"],
 ["shark","Apex Clash","bite pounce hunt"]
]);
score("rocket",[
 ["rocket","All Out Assault","jet salvo cannon"],
 ["solar","Solar Orbit","salvo halo judgment"],
 ["shark","Death Torpedo","jet tide salvo"]
]);
score("solar",[
 ["solar","Sun God Fist","halo judgment sun"],
 ["shark","Eclipse Tide","halo maelstrom judgment"]
]);
score("shark",[["shark","Devouring Ocean","tide bite maelstrom"]]);
function equippedPair(){return fusionBook.get(pairCode(player.left,player.right))}
