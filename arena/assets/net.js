/* غرف اللعب عبر الجوال — اتصال مباشر بين الأجهزة (WebRTC عبر PeerJS) */
(function(){
const PFX="nawabegh-room-";
const NET=window.NET={};
const code=()=>String(Math.floor(1000+Math.random()*9000));

/* المضيف: الشاشة الكبيرة */
NET.host=function({onJoin,onLeave,onMsg,onReady,onError}){
  const H={players:{},code:null,peer:null};
  function open(tries=0){
    H.code=code();
    const p=new Peer(PFX+H.code,{debug:0});H.peer=p;
    p.on("open",()=>onReady&&onReady(H.code));
    p.on("error",e=>{if(e.type==="unavailable-id"&&tries<5){p.destroy();open(tries+1)}else onError&&onError(e)});
    p.on("disconnected",()=>{try{p.reconnect()}catch(e){}});
    p.on("connection",c=>{
      c.on("data",d=>{
        if(d.t==="join"){H.players[c.peer]={id:c.peer,name:d.name,team:d.team,conn:c};onJoin&&onJoin(H.players[c.peer])}
        else onMsg&&onMsg(H.players[c.peer]||{id:c.peer,conn:c},d)});
      c.on("close",()=>{const pl=H.players[c.peer];delete H.players[c.peer];pl&&onLeave&&onLeave(pl)});
    });
  }
  open();
  H.send=(id,d)=>{const p=H.players[id];if(p&&p.conn.open)p.conn.send(d)};
  H.all=d=>Object.values(H.players).forEach(p=>p.conn.open&&p.conn.send(d));
  H.list=()=>Object.values(H.players);
  return H};

/* اللاعب: الجوال */
NET.join=function(room,{onOpen,onMsg,onClose,onError}){
  const p=new Peer({debug:0});const J={peer:p,conn:null};
  p.on("open",()=>{const c=p.connect(PFX+room,{reliable:true});J.conn=c;
    const to=setTimeout(()=>onError&&onError({type:"timeout"}),9000);
    c.on("open",()=>{clearTimeout(to);onOpen&&onOpen()});c.on("data",d=>onMsg&&onMsg(d));c.on("close",()=>onClose&&onClose())});
  p.on("error",e=>onError&&onError(e));
  J.send=d=>{if(J.conn&&J.conn.open)J.conn.send(d)};
  return J};
})();
