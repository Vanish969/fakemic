(function(u,s,C,i,r,I,g){"use strict";
const{View:T,ScrollView:_}=s.ReactNative,{FormText:o,FormSwitchRow:m,FormSection:c}=I.Forms,n=i.storage;
const ce=s.React.createElement;

let unpatches=[];

function getSocket(){
  try{
    const st=C.findByStoreName("GatewayConnectionStore");
    return st?.getSocket?.();
  }catch(e){return null}
}

function startFake(){
  stopFake();
  try{
    const targets=[];
    const sock=getSocket();
    if(sock&&typeof sock.voiceStateUpdate==="function"){
      const own=Object.prototype.hasOwnProperty.call(sock,"voiceStateUpdate");
      targets.push(own?sock:Object.getPrototypeOf(sock));
    }
    try{
      const mod=C.findByProps("voiceStateUpdate");
      if(mod&&typeof mod.voiceStateUpdate==="function"&&targets.indexOf(mod)===-1)targets.push(mod);
    }catch(e){}

    if(!targets.length){
      r.logger.warn("[FakeVoice] voiceStateUpdate not found");
      return;
    }

    targets.forEach(function(t){
      unpatches.push(r.patcher.before("voiceStateUpdate",t,function(args){
        const o=args[0];
        if(!o||typeof o!=="object")return;
        const fm=!!n.fakeMute,fd=!!n.fakeDeaf;
        if(!fm&&!fd)return;
        const mute=fm||fd?true:(o.selfMute??o.self_mute);
        const deaf=fd?true:(o.selfDeaf??o.self_deaf);
        return[Object.assign({},o,{selfMute:mute,self_mute:mute,selfDeaf:deaf,self_deaf:deaf})];
      }));
    });
    r.logger.log("[FakeVoice] Patched "+targets.length+" target(s)");
  }catch(e){
    r.logger.error("[FakeVoice] Failed to patch:",e);
  }
}

function stopFake(){
  unpatches.forEach(function(un){try{un()}catch(e){}});
  unpatches=[];
}

function resendVoiceState(){
  try{
    const sock=getSocket();
    const vc=C.findByStoreName("SelectedChannelStore")?.getVoiceChannelId?.();
    if(!sock||!vc)return;
    const ch=C.findByStoreName("ChannelStore")?.getChannel?.(vc);
    const me=C.findByStoreName("MediaEngineStore");
    sock.voiceStateUpdate({
      guildId:ch?.guild_id??ch?.guildId??null,
      channelId:vc,
      selfMute:me?.isSelfMute?.()??false,
      selfDeaf:me?.isSelfDeaf?.()??false,
      selfVideo:false
    });
  }catch(e){
    r.logger.warn("[FakeVoice] Could not resend voice state:",e);
  }
}

function L(){
  g.useProxy(n);
  return ce(_,{style:{paddingBottom:24}},
    ce(T,{style:{padding:16}},
      ce(c,{title:"Fake Voice"},
        ce(m,{label:"Fake Mute",subLabel:"Others see you as muted, but you can still talk",value:n.fakeMute??!1,onValueChange:function(a){n.fakeMute=a;resendVoiceState()}}),
        ce(m,{label:"Fake Deafen",subLabel:"Others see you as deafened, but you can still hear them",value:n.fakeDeaf??!1,onValueChange:function(a){n.fakeDeaf=a;resendVoiceState()}})
      ),
      ce(o,{style:{marginLeft:16,marginTop:8,fontSize:12,opacity:.7}},"Works while you are in a voice channel. If it doesn't update, toggle the switch again.")
    )
  );
}

var d={
  onLoad(){startFake()},
  onUnload(){stopFake()},
  settings:L
};

return u.default=d,Object.defineProperty(u,"__esModule",{value:!0}),u;
})({},vendetta.metro.common,vendetta.metro,vendetta.plugin,vendetta,vendetta.ui.components,vendetta.storage);
