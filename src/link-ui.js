const linkUI=(()=>{
  const caption=$("#linkCaption"),lead=$("#linkLead"),choices=$("#linkChoices");
  const key=side=>side==="left"?"J":"K";
  const other=side=>side==="left"?"right":"left";
  const hand=side=>side==="left"?"Left":"Right";
  function card(side,touch){
    const end=other(side),a=player[side],b=player[end],d=gloveLinks.describe(a,b,side);
    const button=s=>'<kbd style="--ink:'+gloves[player[s]].color+'">'+(touch?hand(s):key(s))+'</kbd>';
    const moves=duetFighting.form(player.hero,d).names.join(" → ");
    const order=button(side)+' → '+button(end);
    return '<div class="linkRow" style="--a:'+gloves[a].color+';--b:'+gloves[b].color+'">'+
      '<span class="linkOrder">'+order+'</span><div><strong>'+d.name+'</strong> '+
      '<em class="formSteps">'+moves+'</em><span>'+d.desc+'</span></div></div>';
  }
  function entries(){
    const touch=battleUI.onTouch();
    const title='<div class="linkHeading"><b>Twin Strike</b><span>Land a hit and switch hands within 1.35s</span></div>';
    const rows=card("left",touch)+card("right",touch);
    $("#linkBook").innerHTML=title+rows;
    $("#linkDrill").innerHTML=title+rows;
  }
  function loadout(){
    gloveLinks.reset();
    entries();
    if(training){
      lead.value=player.left;choices.value=player.right;
      lead.style.color=gloves[player.left].color;
      choices.style.color=gloves[player.right].color;
    }
    for(const side of ["left","right"]){
      const d=gloveLinks.describe(player[side],player[other(side)],side);
      const btn=$(side==="left"?"#attackLeft":"#attackRight");
      btn.title+="\n"+key(side)+" → "+key(other(side))+" · "+d.name+" · "+d.desc;
    }
  }
  function preview(button,side,type){
    const a=side==="left"?type:player.left,b=side==="right"?type:player.right;
    const sig=a+"/"+b;
    if(button.dataset.link===sig)return;
    button.dataset.link=sig;
    const duo=gloveLinks.describe(a,b),back=gloveLinks.describe(b,a,"right");
    let label=button.querySelector("small");
    if(!label){label=document.createElement("small");button.append(label)}
    label.textContent=duo.name;
    label.style.color=gloves[b].color;
    button.title="Left → Right · "+duo.name+" · "+duo.desc+"\nRight → Left · "+back.name+" · "+back.desc;
    button.setAttribute("aria-label","Equip on "+hand(side).toLowerCase()+" hand. "+button.title);
  }
  function hud(left,right,busy){
    const charge=!busy&&!room.cleared&&gloveLinks.primed;
    const next=charge&&(charge.side==="left"?right:left);
    left.classList.toggle("linked",next===left);
    right.classList.toggle("linked",next===right);
    if(next){
      next.style.setProperty("--from",gloves[charge.type].color);
      next.style.setProperty("--remain",Math.ceil(charge.left/gloveLinks.duration*100)+"%");
    }
    const tag=gloveLinks.banner;
    caption.hidden=busy||!tag||room.cleared;
    if(!caption.hidden){
      setLabel(caption,tag.name);
      caption.style.color=tag.color;
    }
  }
  // Two short lists keep every pairing reachable, including duplicates.
  for(const [selector,side] of [[lead,"left"],[choices,"right"]]){
    for(const type of allTypes)selector.append(new Option(gloves[type].name,type));
    selector.addEventListener("change",()=>{
      if(!training||ultimate||currentRite()||!selector.value)return;
      player[side]=selector.value;
      setPracticeHand(side);
      updateGear();
    });
  }
  return {entries,loadout,preview,hud};
})();
