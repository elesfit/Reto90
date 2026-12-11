import {mountMonolito} from "./eps-monolito-view.js";

// W2 session controller; the renderer never decides whether a grant exists.
export function createMonolitoController({host,load,isCurrent}){
  let generation=0;
  function clear(){++generation;host.replaceChildren();}
  async function refresh(){
    const ticket=++generation;
    if(!isCurrent()){host.replaceChildren();return false;}
    mountMonolito(host,{state:"loading"});
    try{
      const result=await load();
      if(ticket!==generation)return false;
      if(!isCurrent()){host.replaceChildren();return false;}
      if(result?.ok!==true||result.version!=="eps-projection-v1"||result.official!==false||!result.monolito){mountMonolito(host,{state:"unavailable"});return false;}
      return mountMonolito(host,{state:"active",projection:result.monolito,size:256});
    }catch{
      if(ticket===generation){if(isCurrent())mountMonolito(host,{state:"unavailable"});else host.replaceChildren();}
      return false;
    }
  }
  return Object.freeze({refresh,clear});
}
